import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {verifyIdentity,themeMask,handleRequest} from './worker.mjs';
const id='c5df788d-0ca3-4c46-a2f0-950d3d301deb';
const epoch=Math.floor(Date.now()/1000);
const keypair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',keypair.publicKey),kid:'test',alg:'RS256'};
const claims={iss:'https://token.actions.githubusercontent.com',aud:'commitverse-heartbeat-v1',iat:epoch-5,exp:epoch+300,nbf:epoch-5,repository_visibility:'public',repository_id:'1234',repository:'example/example',event_name:'schedule',ref_type:'branch'};
async function token(overrides={}) {
 const h=Buffer.from(JSON.stringify({alg:'RS256',kid:'test'})).toString('base64url');
 const p=Buffer.from(JSON.stringify({...claims,...overrides})).toString('base64url');
 const s=Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',keypair.privateKey,new TextEncoder().encode(h+'.'+p))).toString('base64url');
 return [h,p,s].join('.');
}
const verify=jwt=>verifyIdentity(jwt,async()=>[jwk],epoch);
test('valid GitHub OIDC claims and real RSA signature are checked',async()=>{
 const jwt=await token();assert.equal(await verify(jwt),'1234');
 const [h,p,s]=jwt.split('.');const altered=Buffer.from(JSON.stringify({...claims,repository_id:'9999'})).toString('base64url');
 await assert.rejects(verify([h,altered,s].join('.')));
 for(const bad of [{aud:'different'},{repository_visibility:'private'},{repository:'example/project'},{exp:epoch-1},{event_name:'pull_request'},{ref_type:'tag'},{iat:epoch-1000}])await assert.rejects(verify(await token(bad)));
});
test('UUID and themes are validated and repeated theme keys deduplicated',()=>{
 assert.equal(themeMask({installationId:id,themes:['snake','garden','snake']}),33);
 assert.throws(()=>themeMask({installationId:'not-an-id',themes:['garden']}));
 assert.throws(()=>themeMask({installationId:id,themes:['unknown']}));
});
test('heartbeat updates one installation, switches themes, and aggregates active counts',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
 const env={REPOSITORY_HASH_KEY:'test-only-secret-at-least-32-characters',DB:{prepare(sql){return{bind(...args){return{async run(){return db.prepare(sql).run(...args)},async first(){return db.prepare(sql).get(...args)}}}}}}};
 const jwt=await token();
 const request=(themes,authorization='Bearer '+jwt,installationId=id)=>new Request('https://test.example/heartbeat',{method:'POST',headers:{'content-type':'application/json',authorization},body:JSON.stringify({installationId,themes})});
 const send=(themes,auth,installationId)=>handleRequest(request(themes,auth,installationId),env,verify);
 assert.equal((await send(['garden'])).status,200);
 assert.equal((await send(['garden'])).status,200);
 assert.equal((await send(['snake','knight'],undefined,'ef33c418-8359-48a8-9c50-1092a9ffae38')).status,200);
 assert.equal((await send(['garden'],'Bearer invalid')).status,401);
 assert.equal((await send(['bogus'])).status,400);
 assert.equal((await send(['garden'],'')).status,401);
 let result=await handleRequest(new Request('https://test.example/stats'),env,verify);
 let stats=await result.json();
 assert.equal(stats.installations,1);assert.equal(stats.themes.garden,0);assert.equal(stats.themes.snake,1);assert.equal(stats.themes.knight,1);
 const row=db.prepare('SELECT * FROM installations').get();
 assert.match(row.repo_key,/^[a-f0-9]{64}$/);assert.equal(Object.keys(row).length,3);
 db.prepare('UPDATE installations SET last_seen=?').run(epoch-8*86400);
 result=await handleRequest(new Request('https://test.example/stats'),env,verify);
 assert.equal((await result.json()).installations,0);
 db.close();
});
