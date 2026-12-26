// Supabase Edge Function «cz-push»: Push-Erinnerungen für die CZ Apps (SQL-Teil 19).
// Aufrufe (POST, JSON):
//   {action:"key"}   – öffentlicher VAPID-Schlüssel für das Abo im Browser (erzeugt die Schlüssel beim ersten Mal und speichert sie in push_config)
//   {action:"test"}  – Test-Benachrichtigung an alle Geräte des angemeldeten Spielers (Authorization: Bearer <Login-Token>)
//   {action:"cron"}  – vom Zeitplan (pg_cron, alle 5 Min.), Kopfzeile x-cz-cron = push_config.cron_token
// Was verschickt wird (Einstellungen in push_prefs.prefs, je Spieler; Zeiten in seiner Zeitzone):
//   morning – zur gewählten Zeit, nur wenn der Morgen-Check von heute fehlt
//   act     – 10 Min. bis 3 h nach dem Ende eines Teamtrainings/Spiels/eigenen Trainings, wenn es noch nicht bewertet ist
//   week    – am gewählten Wochentag zur gewählten Zeit: Ziel-Reflexion
// JWT-Prüfung der Plattform ausgeschaltet: die Funktion prüft selbst (Token für cron, Login für test).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-cz-cron",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

type Cfg = { vapid_public: string; vapid_private: string; subject: string; cron_token: string };
async function config(): Promise<Cfg> {
  let { data, error } = await sb.from("push_config").select("*").eq("id", 1).single();
  if (error || !data) throw new Error("push_config fehlt (SQL-Teil 19)");
  if (!data.vapid_public || !data.vapid_private) {
    const k = webpush.generateVAPIDKeys();
    await sb.from("push_config").update({ vapid_public: k.publicKey, vapid_private: k.privateKey }).eq("id", 1).is("vapid_public", null);
    ({ data } = await sb.from("push_config").select("*").eq("id", 1).single());
  }
  return data as Cfg;
}

type Payload = { title: string; body: string; tag: string; open?: "app" | "stats"; q?: string; hash?: string };
async function sendTo(cfg: Cfg, uid: string, p: Payload) {
  webpush.setVapidDetails(cfg.subject, cfg.vapid_public, cfg.vapid_private);
  const { data: subs } = await sb.from("push_subs").select("*").eq("user_id", uid);
  let ok = 0;
  for (const s of subs || []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(p), { TTL: 4 * 3600, urgency: "normal" });
      ok++;
      await sb.from("push_subs").update({ last_ok: new Date().toISOString() }).eq("endpoint", s.endpoint);
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await sb.from("push_subs").delete().eq("endpoint", s.endpoint);
    }
  }
  return ok;
}

/* ---------- Zeit in der Zeitzone des Spielers ---------- */
function local(tz: string, at = new Date()) {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short" });
  const p = Object.fromEntries(f.formatToParts(at).map((x) => [x.type, x.value]));
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return { day: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute, wd };
}
const toMin = (v?: string | null) => { const m = /^(\d{1,2}):(\d{2})/.exec(v || ""); return m ? +m[1] * 60 + +m[2] : null; };
const parseDk = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
/* wie slotOn in shared/wellness.js */
function slotOn(s: any, day: string, wd: number) {
  if (!s || s.active === false || wd !== +s.weekday) return false;
  if (s.start_date && day < s.start_date) return false;
  if (s.end_date && day > s.end_date) return false;
  const r = s.repeat || "w1";
  if (r === "w1" || !s.start_date) return true;
  const d = parseDk(day), a = parseDk(s.start_date);
  if (r === "w2") return Math.round((+d - +a) / 864e5 / 7) % 2 === 0;
  if (r === "m") {
    const n = Math.ceil(a.getUTCDate() / 7);
    if (n >= 5) { const x = new Date(+d + 7 * 864e5); return x.getUTCMonth() !== d.getUTCMonth(); }
    return Math.ceil(d.getUTCDate() / 7) === n;
  }
  return true;
}

/* Trainings/Spiele des Spielers an einem Tag, mit demselben Schlüssel wie in der App (Bewertung in wellness_state.rpe) */
async function sessionsOf(uid: string, day: string, wd: number) {
  const out: { key: string; n: string; end: number }[] = [];
  const { data: tp } = await sb.from("team_players").select("team_id").eq("player_id", uid);
  const ids = (tp || []).map((x) => x.team_id);
  const { data: ab } = await sb.from("absences").select("session_key").eq("player_id", uid).eq("date", day);
  const off = new Set((ab || []).map((x) => x.session_key));
  if (ids.length) {
    const [{ data: ts }, { data: sl }] = await Promise.all([
      sb.from("team_sessions").select("id,slot_id,date,start_time,end_time,title,players,cancelled,kind,extra").in("team_id", ids).eq("date", day),
      sb.from("slots").select("*").in("team_id", ids),
    ]);
    for (const x of ts || []) {
      const st = (((x.extra || {}).call || {}).st || {})[uid];
      if (x.cancelled || st === "no" || st === "pik") continue;
      if (!(x.players || []).includes(uid) && st !== "auf") continue;
      const key = "t:" + x.id, alt = x.slot_id ? "t:" + x.slot_id + ":" + day : "";
      if (off.has(key) || (alt && off.has(alt))) continue;
      const a = toMin(x.start_time), b = toMin(x.end_time);
      const end = b ?? (a != null ? a + 90 : null);
      if (end != null) out.push({ key, n: x.title || (x.kind === "spiel" ? "Spiel" : "Training"), end });
    }
    for (const s of sl || []) {
      if (!slotOn(s, day, wd) || !(s.players || []).includes(uid)) continue;
      if ((ts || []).some((x) => x.slot_id === s.id)) continue;
      const key = "t:" + s.id + ":" + day;
      if (off.has(key)) continue;
      const a = toMin(s.start_time), b = toMin(s.end_time);
      const end = b ?? (a != null ? a + 90 : null);
      if (end != null) out.push({ key, n: s.title || "Training", end });
    }
  }
  const { data: own } = await sb.from("player_trainings").select("*").eq("player_id", uid);
  for (const o of own || []) {
    if (o.repeat === "once" ? day !== o.start_date : !slotOn(o, day, wd)) continue;
    const a = toMin(o.start_time), b = toMin(o.end_time);
    const end = b ?? (a != null ? a + 90 : null);
    if (end != null) out.push({ key: "o:" + o.id + ":" + day, n: o.title || "Training", end });
  }
  return out;
}

async function runCron(cfg: Cfg) {
  const { data: subs } = await sb.from("push_subs").select("user_id");
  const uids = [...new Set((subs || []).map((s) => s.user_id))];
  if (!uids.length) return { users: 0, sent: 0 };
  const { data: prefs } = await sb.from("push_prefs").select("*").in("user_id", uids);
  const { data: wel } = await sb.from("wellness_state").select("user_id,data").in("user_id", uids);
  const W = Object.fromEntries((wel || []).map((w) => [w.user_id, w.data || {}]));
  let sent = 0;
  for (const row of prefs || []) {
    const p = row.prefs || {}, tz = row.tz || "Europe/Zurich", now = local(tz);
    const s = { ...(row.sent || {}) };
    const w = W[row.user_id] || {};
    let changed = false;
    // Morgen-Erinnerung
    const mt = toMin(p.morning?.time) ?? 450;
    if (p.morning?.on && now.min >= mt && now.min < mt + 180 && s.morning !== now.day) {
      s.morning = now.day; changed = true;
      if (!(w.days || {})[now.day]) {
        sent += await sendTo(cfg, row.user_id, { title: "Guten Morgen ☀️", body: "Wie fühlst du dich heute? Der Morgen-Check dauert 1 Minute.", tag: "cz-morning", open: "app", q: "czw=check" });
      }
    }
    // Wochen-Reflexion
    const wt = toMin(p.week?.time) ?? 1080, wday = p.week?.day ?? 0;
    if (p.week?.on && now.wd === +wday && now.min >= wt && now.min < wt + 180 && s.week !== now.day) {
      s.week = now.day; changed = true;
      sent += await sendTo(cfg, row.user_id, { title: "Wochen-Reflexion 🎯", body: "Kurz zurückschauen: Wie lief die Woche mit deinen Zielen?", tag: "cz-week", open: "stats", hash: "ziele" });
    }
    // nach Trainings und Spielen bewerten
    if (p.act?.on) {
      if (s.actDay !== now.day) { s.actDay = now.day; s.act = []; changed = true; }
      const done = new Set<string>(s.act || []);
      const rated = w.rpe || {};
      for (const x of await sessionsOf(row.user_id, now.day, now.wd)) {
        if (done.has(x.key) || rated[x.key]) continue;
        if (now.min < x.end + 10 || now.min >= x.end + 180) continue;
        done.add(x.key); changed = true;
        sent += await sendTo(cfg, row.user_id, { title: "Wie streng war es? 💪", body: `${x.n}: Bewerte die Anstrengung – dauert 10 Sekunden.`, tag: "cz-rpe-" + x.key, open: "app", q: "czw=rpe&key=" + encodeURIComponent(x.key) });
      }
      s.act = [...done];
    }
    if (changed) await sb.from("push_prefs").update({ sent: s }).eq("user_id", row.user_id);
  }
  return { users: (prefs || []).length, sent };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const body = await req.json().catch(() => ({}));
    const cfg = await config();
    if (body.action === "key") return json({ key: cfg.vapid_public });
    if (body.action === "cron") {
      if (req.headers.get("x-cz-cron") !== cfg.cron_token) return json({ error: "nicht erlaubt" }, 401);
      return json(await runCron(cfg));
    }
    if (body.action === "test") {
      const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const { data } = await sb.auth.getUser(tok);
      if (!data?.user) return json({ error: "nicht angemeldet" }, 401);
      const n = await sendTo(cfg, data.user.id, { title: "CZ Apps 🔔", body: "So sehen deine Erinnerungen aus. Alles bereit!", tag: "cz-test", open: "app" });
      return json({ sent: n });
    }
    return json({ error: "unbekannte Aktion" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500);
  }
});
