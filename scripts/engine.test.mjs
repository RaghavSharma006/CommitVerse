import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, sampleData, normalizeData, renderSVG } from '../src/engine.mjs';
const data=sampleData(new Date('2026-11-30T00:00:00Z'));
test('calendar is 53 weeks and aligned to Sundays',()=>{const cells=normalizeData(data);assert.equal(cells.length,371);assert.equal(new Date(cells[0].date+'T00:00:00Z').getUTCDay(),0);assert.equal(cells.filter(c=>c.future).length,5);});
test('sample generator is deterministic',()=>assert.deepEqual(data,sampleData(new Date('2026-11-30T00:00:00Z'))));
for(const theme of Object.keys(THEMES))test(`${theme}: animated, standalone, safe`,()=>{const s=renderSVG(data,{theme,username:'<demo>&',speed:1.5});assert.match(s,/<svg xmlns=/);assert.match(s,/<animate(?:Motion|Transform)? /);assert.match(s,/&lt;demo&gt;&amp;/);assert.doesNotMatch(s,/<script|<foreignObject|<image|https?:\/\/(?!www\.w3\.org)/i);assert.match(s,/<\/svg>$/);assert.doesNotMatch(s,/NaN|undefined/);assert.ok(s.length<1200000);});
test('handles all-zero contributions',()=>{for(const t of Object.keys(THEMES))assert.doesNotThrow(()=>renderSVG(data.map(c=>({...c,count:0,level:0})),{theme:t}));});
test('GraphQL data accepted',()=>{const grid=normalizeData({weeks:[{contributionDays:[{date:'2026-11-30',contributionCount:9,contributionLevel:'THIRD_QUARTILE'}]}]});assert.equal(grid.find(c=>c.date==='2026-11-30').level,3);});
test('empty or malformed data rejected',()=>assert.throws(()=>normalizeData([])));


const getRoute=(svg)=>[...svg.matchAll(/<animateMotion path="([^"]+)"/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
const durationOf=s=>Number(s.match(/data-duration="([0-9.]+)"/)[1]);
test('seven themes; retired themes excluded',()=>assert.deepEqual(Object.keys(THEMES),['snake','muncher','knight','miner','factory','garden','singularity']));
for(const theme of ['snake','muncher'])test(theme+' visits all active days in four directions and moves slowly',()=>{
 const svg=renderSVG(data,{theme,seed:'test'}),path=getRoute(svg);
 const points=[...path.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map(m=>[+m[1],+m[2]]);
 const visits=new Set(points.map(p=>p.join(',')));
 for(const c of normalizeData(data).filter(c=>c.level))assert.ok(visits.has([31+c.col*17+6.5,50+c.row*17+6.5].join(',')),c.date);
 for(const [axis,sign] of [[0,1],[0,-1],[1,1],[1,-1]])assert.ok(points.some((p,i)=>i&&Math.sign(p[axis]-points[i-1][axis])===sign));
 assert.ok(durationOf(svg)>40);
 assert.equal(path,getRoute(renderSVG(data,{theme,seed:'test'})));
 assert.notEqual(path,getRoute(renderSVG(data,{theme,seed:'other'})));
});
test('muncher paths never cross a maze wall',()=>{
 const svg=renderSVG(data,{theme:'muncher',seed:'wall-check'}),path=getRoute(svg),pts=[...path.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map(m=>[+m[1],+m[2]]);
 const wall=svg.match(/<path d="([^"]+)" stroke="#4975e3"/)[1],walls=new Set([...wall.matchAll(/M([\d.]+) ([\d.]+)([hv])17/g)].map(m=>[+m[1]+(m[3]==='h'?8.5:0),+m[2]+(m[3]==='v'?8.5:0),m[3]].join(',')));
 for(let i=1;i<pts.length;i++){const [x1,y1]=pts[i-1],[x2,y2]=pts[i];if(x1===x2&&y1===y2)continue;assert.ok(!walls.has([(x1+x2)/2,(y1+y2)/2,x1===x2?'h':'v'].join(',')));}
});
test('miner stages TNT, ore and explosions; knight pauses and swings',()=>{const mine=renderSVG(data,{theme:'miner'}),knight=renderSVG(data,{theme:'knight'});assert.match(mine,/>TNT</);assert.match(mine,/>MINE CLEARED</);assert.match(knight,/>DUNGEON CLEAR</);assert.match(knight,/type="rotate" values="-30;/);for(const s of [mine,knight]){const a=s.match(/<animateMotion[^>]*keyPoints="([^"]+)"/)[1].split(';');assert.ok(a.some((v,i)=>i>0&&a[i-1]===v));}});
test('all themes respond to shuffle seed',()=>{for(const theme of Object.keys(THEMES)){assert.notEqual(renderSVG(data,{theme,seed:'1'}),renderSVG(data,{theme,seed:'2'}));assert.equal(renderSVG(data,{theme,seed:'1'}),renderSVG(data,{theme,seed:'1'}));}});
test('all animation keyTimes are ordered and bounded at supported speeds',()=>{for(const theme of Object.keys(THEMES))for(const speed of [.5,1,2]){const s=renderSVG(data,{theme,seed:'42',speed});assert.ok(Number.isFinite(durationOf(s)));for(const match of s.matchAll(/keyTimes="([^"]+)"/g)){const times=match[1].split(';').map(Number);assert.equal(times[0],0);assert.equal(times.at(-1),1);assert.ok(times.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=1&&(!i||v>=times[i-1])),theme+' '+match[1]);}}});
test('sparse and maximum-density calendars render safely',()=>{const sparse=data.map((c,i)=>({...c,count:i===30?1:0,level:i===30?1:0})),dense=data.map(c=>({...c,count:40,level:4}));for(const theme of Object.keys(THEMES))for(const raw of [sparse,dense]){const s=renderSVG(raw,{theme});assert.doesNotMatch(s,/NaN|undefined|Infinity/);assert.ok(s.length<1200000);}});

test('robot logistics: eleven working lifts and every contribution is carried and delivered exactly once',()=>{
 for(const speed of [.5,1,2]){const svg=renderSVG(data,{theme:'factory',seed:'robot-test',speed});
 const deliveries=[...svg.matchAll(/data-package="([^"]+)" data-count="(\d+)" data-pickup="([^"]+)" data-load="([^"]+)" data-delivery="([^"]+)"/g)];
 const expected=normalizeData(data).filter(c=>c.level&&!c.future);
 assert.equal((svg.match(/data-robot="/g)||[]).length,11);assert.equal((svg.match(/data-lift="/g)||[]).length,11);
 assert.equal(deliveries.length,expected.length);assert.deepEqual(deliveries.map(m=>m[1]).sort(),expected.map(c=>c.date).sort());
 assert.equal(deliveries.reduce((sum,m)=>sum+Number(m[2]),0),expected.reduce((sum,c)=>sum+c.count,0));
 for(const m of deliveries)assert.ok(+m[3]<+m[4]&&+m[4]<+m[5]&&+m[5]<durationOf(svg),m[0]);
 }
});
test('strip mine: every ore is collected after its reveal, and the miner returns after each blast',()=>{
 for(const speed of [.5,1,2]){const svg=renderSVG(data,{theme:'miner',seed:'mine-test',speed}),ores=[...svg.matchAll(/data-ore="([^"]+)" data-count="(\d+)" data-reveal="([^"]+)" data-pickup="([^"]+)"/g)],bombs=[...svg.matchAll(/data-bomb="1" data-plant="([^"]+)" data-blast="([^"]+)" data-return="([^"]+)" data-complete="([^"]+)"/g)],expected=normalizeData(data).filter(c=>c.level&&!c.future);
 assert.equal(ores.length,expected.length);assert.deepEqual(ores.map(m=>m[1]).sort(),expected.map(c=>c.date).sort());assert.equal(ores.reduce((n,m)=>n+Number(m[2]),0),expected.reduce((n,c)=>n+c.count,0));
 for(const m of ores)assert.ok(+m[3]<+m[4]&&+m[4]<durationOf(svg),m[0]);
 assert.ok(bombs.length>0);for(const m of bombs)assert.ok(+m[1]<+m[2]&&+m[2]<+m[3]&&+m[3]<+m[4],m[0]);
 }
});
