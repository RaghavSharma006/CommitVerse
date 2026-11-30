import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { THEMES, renderSVG, sampleData } from '../src/engine.mjs';
const {values:o}=parseArgs({options:{username:{type:'string'},theme:{type:'string',default:'all'},mode:{type:'string',default:'dark'},speed:{type:'string',default:'1'},seed:{type:'string',default:'default'},out:{type:'string',default:'assets/commitverse'},data:{type:'string'},sample:{type:'boolean'},help:{type:'boolean'},'no-frame':{type:'boolean'}}});
if(o.help){console.log('node scripts/generate.mjs --username USER --theme all|snake|muncher|knight|miner|city|express|garden|matrix|singularity --mode dark|light --speed 0.5..2 [--seed STRING] --out assets/commitverse [--data file.json | --sample] [--no-frame]');process.exit(0);}
const user=o.username||process.env.GITHUB_REPOSITORY_OWNER;
if(!o.sample&&!o.data&&(!user||!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(user)))throw Error('Specify a valid GitHub username.');
const themes=o.theme==='all'?Object.keys(THEMES):o.theme.split(',');
if(themes.some(t=>!Object.hasOwn(THEMES,t)))throw Error('Unknown theme. Use --help for supported themes.');
if(!['dark','light'].includes(o.mode))throw Error('Mode must be dark or light.');
if(!Number.isFinite(+o.speed)||+o.speed<.5||+o.speed>2)throw Error('Speed must be between 0.5 and 2.');
const token=process.env.CONTRIBUTION_TOKEN||process.env.GITHUB_TOKEN;
async function load(){
 if(o.data)return JSON.parse(await readFile(o.data,'utf8'));
 if(o.sample)return sampleData();
 if(token){
  try{
   const to=new Date(),from=new Date(to);from.setUTCDate(from.getUTCDate()-364);
   const response=await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json','User-Agent':'CommitVerse'},signal:AbortSignal.timeout(20000),body:JSON.stringify({query:'query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){contributionCalendar{weeks{contributionDays{date contributionCount contributionLevel}}}}}}',variables:{login:user,from:from.toISOString(),to:to.toISOString()}})});
   const result=await response.json();const calendar=result?.data?.user?.contributionsCollection?.contributionCalendar;
   if(response.ok&&calendar?.weeks?.length)return calendar;
   throw Error(result?.errors?.[0]?.message||`GraphQL HTTP ${response.status}`);
  }catch(e){console.warn(`GitHub GraphQL unavailable (${e.message}); trying public contributions API.`);}
 }
 const response=await fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(user)}?y=last`,{headers:{'User-Agent':'CommitVerse'},signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error(`Public contributions API returned HTTP ${response.status}. No sample data will be substituted.`);
 const data=await response.json();if(!Array.isArray(data.contributions)||!data.contributions.length)throw Error('Public contribution calendar unavailable. No SVGs were overwritten.');return data;
}
const raw=await load();await mkdir(o.out,{recursive:true});
for(const theme of themes){const file=join(o.out,`${theme}.svg`);await writeFile(file,renderSVG(raw,{theme,username:user||(o.sample?'demo':'imported'),mode:o.mode,speed:+o.speed,seed:o.seed,frame:!o['no-frame']}));console.log(`Generated ${file}`);}
