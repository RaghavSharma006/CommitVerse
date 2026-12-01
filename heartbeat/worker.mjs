const THEMES = ['snake','muncher','knight','miner','factory','garden','singularity'];
const ISSUER = 'https://token.actions.githubusercontent.com';
const AUDIENCE = 'commitverse-heartbeat-v1';
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const WEEK = 7 * 86400;
let cachedKeys, keysUntil = 0;
const now = () => Math.floor(Date.now()/1000);
const json = (data,status=200,extra={}) => new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...extra}});
const statsHeaders = {'Access-Control-Allow-Origin':'*','Cache-Control':'public, max-age=60'};

function bytes(base64url) {
  if (!/^[A-Za-z0-9_-]+$/.test(base64url)) throw Error('Invalid JWT');
  return Uint8Array.from(atob(base64url.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
}
async function loadKeys() {
  if (cachedKeys && now()<keysUntil) return cachedKeys;
  const response=await fetch(ISSUER+'/.well-known/jwks',{signal:AbortSignal.timeout(8000),redirect:'error'});
  if (!response.ok) throw Error('Identity provider unavailable');
  const {keys}=await response.json();
  if (!Array.isArray(keys)) throw Error('Identity provider unavailable');
  cachedKeys=keys;keysUntil=now()+3600;return keys;
}
export async function verifyIdentity(jwt, getKeys=loadKeys, timestamp=now()) {
  if (typeof jwt!=='string'||jwt.length>16000) throw Error('Invalid identity');
  const segments=jwt.split('.');
  if (segments.length!==3) throw Error('Invalid identity');
  const [h,p,s]=segments;
  const header=JSON.parse(decoder.decode(bytes(h)));
  const claim=JSON.parse(decoder.decode(bytes(p)));
  if (header.alg!=='RS256'||typeof header.kid!=='string'||claim.iss!==ISSUER||
      claim.aud!==AUDIENCE||!Number.isFinite(claim.exp)||claim.exp<=timestamp||
      !Number.isFinite(claim.iat)||claim.iat>timestamp+60||claim.iat<timestamp-900||
      (claim.nbf!==undefined&&(!Number.isFinite(claim.nbf)||claim.nbf>timestamp+60))||
      claim.repository_visibility!=='public'||!/^\d{1,20}$/.test(claim.repository_id||'')||
      !['schedule','workflow_dispatch'].includes(claim.event_name)||
      claim.ref_type!=='branch') throw Error('Invalid identity');
  const [owner,repo,...rest]=String(claim.repository||'').split('/');
  if (!owner||!repo||rest.length||owner.toLowerCase()!==repo.toLowerCase()) throw Error('Not a profile repository');
  const keys=await getKeys();
  const jwk=keys.find(k=>k.kid===header.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256'));
  if (!jwk) throw Error('Unrecognized signing key');
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,bytes(s),encoder.encode(h+'.'+p))) throw Error('Invalid signature');
  return String(claim.repository_id);
}
export function themeMask(body) {
  if (!body||typeof body!=='object'||!UUID.test(body.installationId||'')||!Array.isArray(body.themes)||body.themes.length<1||body.themes.length>7||body.themes.some(t=>typeof t!=='string'||!THEMES.includes(t))) throw Error('Invalid heartbeat');
  return body.themes.reduce((mask,t)=>mask|(1<<THEMES.indexOf(t)),0);
}
async function repositoryKey(id,secret) {
  if (typeof secret!=='string'||secret.length<32) throw Error('Missing server secret');
  const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const signature=await crypto.subtle.sign('HMAC',key,encoder.encode('commitverse:'+id));
  return Array.from(new Uint8Array(signature),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function handleRequest(request,env,verify=verifyIdentity) {
  const path=new URL(request.url).pathname;
  if(path==='/stats'&&request.method==='GET') {
    try {
      const threshold=now()-WEEK;
      const expressions=THEMES.map((theme,i)=>'COALESCE(SUM(CASE WHEN (theme_mask & '+(1<<i)+') != 0 THEN 1 ELSE 0 END),0) AS '+theme);
      const row=await env.DB.prepare('SELECT COUNT(*) AS installations, '+expressions.join(', ')+' FROM installations WHERE last_seen >= ?').bind(threshold).first();
      return json({status:'ready',activeWindowDays:7,installations:Number(row?.installations||0),themes:Object.fromEntries(THEMES.map(k=>[k,Number(row?.[k]||0)])),updatedAt:new Date().toISOString()},200,statsHeaders);
    } catch { return json({error:'Stats unavailable'},503,statsHeaders); }
  }
  if(path!=='/heartbeat'||request.method!=='POST') return json({error:'Not found'},404);
  const auth=request.headers.get('authorization')||'';
  if(!auth.startsWith('Bearer ')) return json({error:'Identity required'},401);
  let mask;
  try {
    if (!request.headers.get('content-type')?.includes('application/json')) throw Error('Invalid content type');
    const reader=request.body?.getReader();
    if(!reader) throw Error('Missing body');
    let size=0;const chunks=[];
    while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){await reader.cancel();throw Error('Too large');}chunks.push(value);}
    const body=new Uint8Array(size);let offset=0;for(const c of chunks){body.set(c,offset);offset+=c.length;}
    mask=themeMask(JSON.parse(decoder.decode(body)));
  } catch {return json({error:'Invalid heartbeat'},400);}
  let repositoryId;
  try {repositoryId=await verify(auth.slice(7));}catch{return json({error:'Invalid identity'},401);}
  try {
    const key=await repositoryKey(repositoryId,env.REPOSITORY_HASH_KEY);
    await env.DB.prepare('INSERT INTO installations (repo_key,theme_mask,last_seen) VALUES (?,?,?) ON CONFLICT(repo_key) DO UPDATE SET theme_mask=excluded.theme_mask,last_seen=excluded.last_seen WHERE excluded.last_seen >= installations.last_seen').bind(key,mask,now()).run();
    return json({ok:true});
  }catch{return json({error:'Heartbeat unavailable'},503);}
}
export default {
  fetch(request,env){return handleRequest(request,env);},
  async scheduled(_controller,env){await env.DB.prepare('DELETE FROM installations WHERE last_seen < ?').bind(now()-30*86400).run();}
};
