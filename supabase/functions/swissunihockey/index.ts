// Supabase Edge Function «swissunihockey»: Zwischenschritt zur freien API von swissunihockey.ch (wc.swissunihockey.ch).
// Falls der Browser die API nicht direkt abfragen darf (CORS). Diese Funktion holt die Daten
// und gibt sie mit CORS-Kopfzeilen zurück. Nur lesen, nur Vereine, Teams, Spiele und Tabellen (rankings).
// Aufruf: GET https://<projekt>.supabase.co/functions/v1/swissunihockey?p=<pfad>
//   z. B. p=clubs?season=2026  ·  p=teams?mode=by_club&club_id=411&season=2026  ·  p=games?mode=team&team_id=4321&season=2026  ·  p=rankings?season=2026&league=2&game_class=11&group=1
// Einrichten: siehe docs/supabase.md («Edge Function swissunihockey»). JWT-Prüfung ausschalten (öffentliche Daten).

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
const ALLOW = /^(clubs|teams|games|rankings)(\?[A-Za-z0-9_=&%.\-+]*)?$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const p = new URL(req.url).searchParams.get("p") || "";
  if (!ALLOW.test(p)) {
    return new Response(JSON.stringify({ error: "nicht erlaubt" }), { status: 400, headers: { ...CORS, "Content-Type": "application/json" } });
  }
  try {
    const r = await fetch("https://api-v2.swissunihockey.ch/api/" + p, { headers: { Accept: "application/json" } });
    const body = await r.text();
    return new Response(body, {
      status: r.status,
      headers: { ...CORS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=1800" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 502, headers: { ...CORS, "Content-Type": "application/json" } });
  }
});
