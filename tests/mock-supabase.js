(function(){
/* Supabase-Ersatz für Tests: die «Datenbank» liegt in localStorage (__mockdb), vom Test vorbelegt */
function db(){return JSON.parse(localStorage.getItem("__mockdb")||'{"users":[],"t":{}}')}
function put(d){localStorage.setItem("__mockdb",JSON.stringify(d))}
function T(d,n){return d.t[n]=d.t[n]||[]}
const PK={planner_state:["user_id"],nutrition_state:["user_id"],app_state:["user_id"],wellness_state:["user_id"],private_state:["user_id"],profiles:["id"],assignments:["coach_id","player_id","sid"],group_members:["group_id","player_id"],team_coaches:["team_id","coach_id"],team_players:["team_id","player_id"],team_player_info:["team_id","player_id"]};
class Q{constructor(c,t){this.c=c;this.t=t;this.f=[];this.op="select";this.one=false}
 select(){return this} eq(k,v){this.f.push(r=>r[k]===v);return this} neq(k,v){this.f.push(r=>r[k]!==v);return this}
 in(k,a){this.f.push(r=>a.includes(r[k]));return this} gte(k,v){this.f.push(r=>r[k]==null||r[k]>=v);return this} lte(k,v){this.f.push(r=>r[k]==null||r[k]<=v);return this} order(){return this} limit(){return this}
 maybeSingle(){this.one=true;return this} single(){this.one=true;return this}
 upsert(rows,o){this.op="upsert";this.rows=Array.isArray(rows)?rows:[rows];this.oc=o&&o.onConflict?o.onConflict.split(","):null;return this}
 insert(rows){this.op="insert";this.rows=Array.isArray(rows)?rows:[rows];return this}
 update(v){this.op="update";this.val=v;return this} delete(){this.op="delete";return this}
 then(res,rej){return Promise.resolve().then(()=>this.run()).then(res,rej)}
 run(){const d=db();const me=this.c._uid();if(!me)return {data:null,error:{message:"not authenticated"}};
  const tb=T(d,this.t),m=r=>this.f.every(f=>f(r));
  if(this.op==="select"){const rows=tb.filter(m);return {data:this.one?(rows[0]||null):rows,error:null}}
  if(this.op==="insert"&&this.rows.some(r=>tb.some(x=>(PK[this.t]||["id"]).every(k=>x[k]===r[k]&&r[k]!==undefined))))return {data:null,error:{code:"23505",message:"duplicate key"}};
  if(this.op==="insert"&&this.t==="teams")this.rows.forEach(r=>{const tc=T(d,"team_coaches");if(r.created_by&&!tc.some(x=>x.team_id===r.id&&x.coach_id===r.created_by))tc.push({team_id:r.id,coach_id:r.created_by})});
  if(this.op==="upsert"||this.op==="insert"){const pk=this.oc||PK[this.t]||["id"];this.rows.forEach(r=>{r=Object.assign({id:r.id||Math.random().toString(36).slice(2)},r);const i=tb.findIndex(x=>pk.every(k=>x[k]===r[k]));if(i>=0)tb[i]=Object.assign(tb[i],r);else tb.push(r)});put(d);return {data:null,error:null}}
  if(this.op==="update"){tb.filter(m).forEach(r=>Object.assign(r,this.val));put(d);return {data:null,error:null}}
  if(this.op==="delete"){d.t[this.t]=tb.filter(r=>!m(r));put(d);return {data:null,error:null}}}}
function createClient(u,k,o){const key=(o&&o.auth&&o.auth.storageKey)||"sb";const c={
 _uid(){try{const s=JSON.parse(localStorage.getItem(key)||"null");return s&&s.user&&s.user.id}catch(e){return null}},
 from(t){return new Q(c,t)},
 async rpc(n){const d=db(),me=c._uid(),u=d.users.find(x=>x.id===me);
  if(n==="is_coach")return {data:!!(u&&u.coach),error:null};
  if(n==="cz_sql_version")return {data:13,error:null};
  if(n==="coach_list")return {data:u&&u.coach?d.users.filter(x=>x.coach).map(x=>({coach_id:x.id,name:x.name})):[],error:null};
  if(n==="coach_players"||n==="my_players")return {data:u&&u.coach?d.users.filter(x=>!x.coach).map(x=>({player_id:x.id,name:x.name,email:x.email,shares:!x.optout,confirmed:true})):[],error:null};
  return {data:[],error:null}},
 auth:{async getSession(){const s=JSON.parse(localStorage.getItem(key)||"null");return {data:{session:s}}},
  onAuthStateChange(){return {data:{subscription:{unsubscribe(){}}}}},
  async signInWithPassword({email,password}){const d=db(),u=d.users.find(x=>x.email===email&&x.pw===password);if(!u)return {data:{},error:{message:"Invalid login credentials"}};
   const user={id:u.id,email:u.email,user_metadata:{name:u.name}};localStorage.setItem(key,JSON.stringify({user}));return {data:{user,session:{user}},error:null}},
  async signUp(){return {data:{},error:{message:"no"}}},async signOut(){localStorage.removeItem(key);return {error:null}}}};return c}
window.supabase={createClient};
})();
