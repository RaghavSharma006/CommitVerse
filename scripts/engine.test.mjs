import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THEMES, sampleData, normalizeData, renderSVG } from '../src/engine.mjs';
const data=sampleData(new Date('2026-11-30T00:00:00Z'));
test('calendar is 53 weeks and aligned to Sundays',()=>{const cells=normalizeData(data);assert.equal(cells.length,371);assert.equal(new Date(cells[0].date+'T00:00:00Z').getUTCDay(),0);assert.equal(cells.filter(c=>c.future).length,5);});
test('sample generator is deterministic',()=>assert.deepEqual(data,sampleData(new Date('2026-11-30T00:00:00Z'))));
for(const theme of Object.keys(THEMES))test(`${theme}: animated, standalone, safe`,()=>{const s=renderSVG(data,{theme,username:'<demo>&',speed:1.5});assert.match(s,/<svg xmlns=/);assert.match(s,/<animate(?:Motion|Transform)? /);assert.match(s,/&lt;demo&gt;&amp;/);assert.doesNotMatch(s,/<script|<foreignObject|<image|https?:\/\/(?!www\.w3\.org)/i);assert.match(s,/<\/svg>$/);assert.doesNotMatch(s,/NaN|undefined/);assert.ok(s.length<400000);});
test('handles all-zero contributions',()=>{for(const t of Object.keys(THEMES))assert.doesNotThrow(()=>renderSVG(data.map(c=>({...c,count:0,level:0})),{theme:t}));});
test('GraphQL data accepted',()=>{const grid=normalizeData({weeks:[{contributionDays:[{date:'2026-11-30',contributionCount:9,contributionLevel:'THIRD_QUARTILE'}]}]});assert.equal(grid.find(c=>c.date==='2026-11-30').level,3);});
test('empty or malformed data rejected',()=>assert.throws(()=>normalizeData([])));

const getRoute=(svg)=>[...svg.matchAll(/<animateMotion path="([^"]+)"/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
for(const theme of ['snake','muncher','knight','miner'])test(theme+' visits every active day and moves in four directions',()=>{
 const s=renderSVG(data,{theme,seed:'route-check'}),path=getRoute(s);
 const points=[...path.matchAll(/[ML]([\d.]+) ([\d.]+)/g)].map(m=>[+m[1],+m[2]]);
 const visits=new Set(points.map(p=>p.join(',')));const cells=normalizeData(data).filter(c=>c.level);
 for(const c of cells)assert.ok(visits.has([31+c.col*17+6.5,50+c.row*17+6.5].join(',')),c.date);
 assert.deepEqual(points[0],points.at(-1));
 for(const [axis,sign] of [[0,1],[0,-1],[1,1],[1,-1]])assert.ok(points.some((p,i)=>i&&Math.sign(p[axis]-points[i-1][axis])===sign));
 assert.equal(path,getRoute(renderSVG(data,{theme,seed:'route-check'})));
 assert.notEqual(path,getRoute(renderSVG(data,{theme,seed:'different'})));
});
test('each moving character has a distinct route',()=>{const routes=['snake','muncher','knight','miner'].map(theme=>getRoute(renderSVG(data,{theme})));assert.equal(new Set(routes).size,4);});
test('all themes respond to shuffle seed',()=>{for(const theme of Object.keys(THEMES)){assert.notEqual(renderSVG(data,{theme,seed:'1'}),renderSVG(data,{theme,seed:'2'}));assert.equal(renderSVG(data,{theme,seed:'1'}),renderSVG(data,{theme,seed:'1'}));}});
test('all animation keyTimes are ordered and bounded',()=>{for(const theme of Object.keys(THEMES)){const s=renderSVG(data,{theme,seed:'42'});for(const match of s.matchAll(/keyTimes="([^"]+)"/g)){const times=match[1].split(';').map(Number);assert.equal(times[0],0);assert.equal(times.at(-1),1);assert.ok(times.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=1&&(!i||v>=times[i-1])),theme+' '+match[1]);}}});
