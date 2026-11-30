// CommitVerse: dependency-free SVG renderer. No external images or scripts in generated SVGs.
export const THEMES = {
  snake: {name:'Classic Snake',tag:'ARCADE',desc:'A slow, readable serpent eats each active day and disappears into a portal before the board resets.',accent:'#80f2ad',palette:['#17262a','#184f3b','#20845a','#40be78','#9df6ae'],duration:40},
  muncher: {name:'Commit Muncher',tag:'ARCADE',desc:'An arcade maze with blue walls, power pellets and three trailing ghosts; every route respects the walls.',accent:'#ffdc69',palette:['#222335','#39334b','#645039','#b48735','#ffda71'],duration:36},
  knight: {name:'Commit Knight',tag:'ADVENTURE',desc:'A pixel knight pauses before each sword strike, clearing enemies made from groups of actual contribution days.',accent:'#edbaff',palette:['#261e38','#43305c','#694b9a','#a17ed4','#e9baff'],duration:39},
  miner: {name:'Strip Mine',tag:'ADVENTURE',desc:'A pixel block-world miner carves two underground strips, mines ore, plants TNT, retreats and reveals gems.',accent:'#69d9ff',palette:['#41474d','#bd8d64','#e7bc50','#62d8e9','#7bf3b9'],duration:38},
  blocks: {name:'Commit Blocks',tag:'ARCADE',desc:'Connected groups of your actual contribution cells fall into place and lock into the calendar.',accent:'#aab6ff',palette:['#1c263d','#3866a0','#6087d8','#a18bed','#e8af6d'],duration:30},
  factory: {name:'Commit Factory',tag:'WORLD',desc:'Each active day becomes a crate, carried down to a local processing line.',accent:'#f1cb79',palette:['#27313b','#826849','#b7894b','#d5ad5f','#ffdc88'],duration:34},
  garden: {name:'Commit Garden',tag:'WORLD',desc:'Flowers bloom in scattered waves while fireflies drift through the garden.',accent:'#f7b6ce',palette:['#24322e','#365c43','#4b9963','#7fce8e','#f6b6ce'],duration:25},
  singularity: {name:'Commit Singularity',tag:'SPACE',desc:'Contribution particles spiral into a gravitational well and re-form.',accent:'#c5a4ff',palette:['#282239','#44365f','#7054a3','#a781ed','#edd0ff'],duration:22},
};
const W=980,H=222,X=31,Y=50,P=17,S=13,COLS=53,ROWS=7;
const dayMS=86400000;
const LEVELS={NONE:0,FIRST_QUARTILE:1,SECOND_QUARTILE:2,THIRD_QUARTILE:3,FOURTH_QUARTILE:4};
const xml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const round=n=>Number(n.toFixed(3));
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const pick=(a,i)=>a[((i%a.length)+a.length)%a.length];
const dateString=d=>d.toISOString().slice(0,10);
const num=(v)=>Math.max(0,Math.min(1000000,Number(v)||0));
export function sampleData(end=new Date()){
  const d=new Date(end);d.setUTCHours(0,0,0,0);
  let seed=20261130;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  return Array.from({length:365},(_,i)=>{const dt=new Date(d.getTime()-(364-i)*dayMS);const r=rng();const weekend=[0,6].includes(dt.getUTCDay());let level=r<(weekend?.56:.27)?0:r<.57?1:r<.76?2:r<.9?3:4;if(i>335&&i%5!==0)level=Math.max(level,2);return {date:dateString(dt),count:level===0?0:level*2+Math.floor(rng()*level*2),level};});
}
export function normalizeData(raw,end){
  let a=Array.isArray(raw)?raw:raw?.contributions;
  if(!Array.isArray(a)&&Array.isArray(raw?.weeks)) a=raw.weeks.flatMap(w=>w.contributionDays||[]);
  if(!Array.isArray(a))throw Error('Expected an array of {date, count, level} or a contributions array.');
  const map=new Map();
  for(const x of a){if(!x||!/^\d{4}-\d{2}-\d{2}$/.test(x.date||''))continue;const dt=new Date(x.date+'T00:00:00Z');if(!Number.isFinite(+dt)||dateString(dt)!==x.date)continue;const count=num(x.count??x.contributionCount);let level=x.level??LEVELS[x.contributionLevel];if(!Number.isFinite(+level))level=count===0?0:count<=2?1:count<=5?2:count<=9?3:4;map.set(x.date,{count,level:count===0?0:clamp(Math.round(+level)||1,1,4)});}
  if(!map.size)throw Error('No valid contribution dates were found.');
  const last=end?new Date(end):new Date([...map.keys()].sort().at(-1)+'T00:00:00Z');if(!Number.isFinite(+last))throw Error('Invalid end date.');last.setUTCHours(0,0,0,0);
  const start=new Date(last.getTime()-(last.getUTCDay()+52*7)*dayMS);
  return Array.from({length:COLS*ROWS},(_,i)=>{const d=new Date(start.getTime()+i*dayMS);const date=dateString(d);return {date,count:map.get(date)?.count||0,level:map.get(date)?.level||0,col:Math.floor(i/7),row:i%7,future:d>last};});
}
const cx=c=>X+c.col*P+S/2,cy=c=>Y+c.row*P+S/2;
function duration(theme,options){return round(theme.duration/clamp(Number(options.speed)||1,.5,2));}
function anim(attr,values,times,dur,extra=''){return `<animate attributeName="${attr}" values="${values}" keyTimes="${times}" dur="${dur}s" repeatCount="indefinite" ${extra}/>`;}
function fade(f,dur,low=.09){f=clamp(f,.015,.88);return anim('opacity',`1;1;${low};${low};1`,`0;${round(f)};${round(f+.035)};.96;1`,dur);}
function appear(f,dur){f=clamp(f,.015,.86);return anim('opacity','0;0;1;1;0',`0;${round(f)};${round(f+.06)};.96;1`,dur);}
function phase(c){return c.visit??(.04+c.col/52*.82);}
function text(x,y,s,size,color,extra=''){return `<text x="${x}" y="${y}" fill="${color}" font-family="ui-monospace, SFMono-Regular, Consolas, monospace" font-size="${size}" ${extra}>${xml(s)}</text>`;}
function circle(x,y,r,fill,extra=''){return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;}
function rect(x,y,w,h,fill,extra=''){return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;}
function move(path,dur,delay=0,rotate='0'){return `<animateMotion path="${path}" dur="${dur}s" begin="${round(delay)}s" repeatCount="indefinite" rotate="${rotate}" keyPoints="0;1;1" keyTimes="0;.9;1" calcMode="linear"/>`;}

function motionRandom(seed){
 let h=2166136261;for(const ch of String(seed))h=Math.imul(h^ch.charCodeAt(0),16777619);
 return ()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296;};
}
function fireflies(grid,t,dur){
 const rng=motionRandom(grid.motionSeed+':fireflies');let out='';
 for(let i=0;i<14;i++){const x=35+rng()*900,y=55+rng()*100,dx=18+rng()*45,dy=-10-rng()*20;
 let p='M'+round(x)+' '+round(y)+' q'+round(dx/2)+' '+round(dy)+' '+round(dx)+' 0 q'+round(-dx/2)+' '+round(-dy)+' '+round(-dx)+' 0';
 let period=round(4+rng()*7);out+='<g><animateMotion path="'+p+'" dur="'+period+'s" begin="-'+round(rng()*period)+'s" repeatCount="indefinite"/>'+circle(0,0,4,t.accent,'opacity=".12"')+'<g>'+circle(0,0,1.6,'#fff4bc')+anim('opacity','.15;1;.15','0;.5;1',round(1.8+rng()*2))+'</g></g>';
 }
 return out;
}
function singularityPro(grid,t,dur){
 const ox=W/2,oy=108,rng=motionRandom(grid.motionSeed+':gravity');
 let out='<defs><radialGradient id="gravityGlow"><stop stop-color="#9f67ff" stop-opacity=".22"/><stop offset=".45" stop-color="#7548d4" stop-opacity=".1"/><stop offset="1" stop-color="#7548d4" stop-opacity="0"/></radialGradient><linearGradient id="accretion"><stop stop-color="#8559c8" stop-opacity=".18"/><stop offset=".42" stop-color="#f5e1ff"/><stop offset=".75" stop-color="#ae77ff"/><stop offset="1" stop-color="#633ca7" stop-opacity=".18"/></linearGradient></defs><ellipse cx="'+ox+'" cy="'+oy+'" rx="142" ry="72" fill="url(#gravityGlow)"/>';
 const particles=grid.filter(c=>c.level);
 for(const [i,c] of particles.entries()){
  const x=cx(c),y=cy(c),a=Math.atan2((y-oy)*2,x-ox),radius=Math.max(7,Math.hypot(x-ox,(y-oy)*2)),direction=i%4===0?-1:1,turns=1.1+rng()*.8;
  let p='M'+x+' '+y;
  for(let j=1;j<=24;j++){
   const q=j/24,eased=Math.pow(1-q,1.4),r=radius*eased+3*q,theta=a+direction*q*Math.PI*2*turns;
   const xx=ox+Math.cos(theta)*r,yy=oy+Math.sin(theta)*Math.min(r*.5,57);
   p+=' L'+round(clamp(xx,18,962))+' '+round(clamp(yy,44,168));
  }
  const f=clamp(c.visit??(.025+rng()*.24),.025,.26),g=round(f+.53);
  out+='<g>'+anim('opacity','0;0;1;1;0;0','0;'+round(f)+';'+round(f+.02)+';'+round(g-.025)+';'+g+';1',dur)+'<animateMotion path="'+p+'" keyPoints="0;0;1;1" keyTimes="0;'+round(f)+';'+g+';1" calcMode="linear" dur="'+dur+'s" repeatCount="indefinite"/>'+circle(0,0,1.2+c.level*.38,t.palette[c.level])+'</g>';
 }
 out+='<g transform="translate('+ox+' '+oy+')"><ellipse rx="74" ry="22" transform="rotate(-13)" stroke="#b185ff" stroke-width="13" opacity=".10" fill="none"/><ellipse rx="69" ry="20" transform="rotate(-13)" stroke="url(#accretion)" stroke-width="4.8" fill="none"/><ellipse rx="56" ry="15" transform="rotate(18)" stroke="#a676ef" opacity=".52" stroke-width="1.1" fill="none"/><circle r="25" fill="#06070b" stroke="#c9a2ff" stroke-width="1.35"/><path d="M-56 11Q-12 35 62 -15" stroke="#f0d4ff" stroke-width="2" stroke-linecap="round" opacity=".9" fill="none"/><g><animateTransform attributeName="transform" type="rotate" values="0;360" dur="5s" repeatCount="indefinite"/>'+circle(28,0,1.7,'#fff3ff')+'</g><circle r="27" fill="none" stroke="#c6a2ff" stroke-width="2" opacity="0">'+anim('opacity','0;0;.75;0;0','0;.75;.8;.98;1',dur)+'<animate attributeName="r" values="25;25;35;100;100" keyTimes="0;.75;.8;.98;1" dur="'+dur+'s" repeatCount="indefinite"/></circle></g>';
 return out;
}


function baseGrid(grid,t,dur,kind,light){return grid.filter(c=>!c.future).map(c=>{const tile=rect(X+c.col*P,Y+c.row*P,S,S,light&&!c.level?'#e4e9ee':t.palette[c.level],'rx="2"');return kind==='singularity'&&c.level?'<g>'+tile+fade(phase(c),dur)+'</g>':tile;}).join('');}
function garden(grid,t,dur){return grid.filter(c=>c.level).map(c=>{const x=cx(c),y=cy(c),h=4+c.level*1.7,f=phase(c);const color=c.level===4?'#f5b3d0':c.level===3?'#c3edac':'#81d893';return `<g transform="translate(${x} ${y+5})"><g>${anim('opacity','0;0;1;1;0',`0;${round(f)};${round(f+.065)};.96;1`,dur)}<animateTransform attributeName="transform" type="scale" values="0.1 0.1;0.1 0.1;1 1;1 1;0.1 0.1" keyTimes="0;${round(f)};${round(f+.065)};.96;1" dur="${dur}s" repeatCount="indefinite"/><path d="M0 0V-${h}M0 -3q-5 -5-6 -2q2 5 6 3M0 -4q5 -5 6 -2q-2 5 -6 3" stroke="#7ece90" fill="#55a96d" stroke-width=".85"/>${c.level>=3?Array.from({length:5},(_,i)=>circle(round(Math.cos(i*2*Math.PI/5)*3),round(-h+Math.sin(i*2*Math.PI/5)*3),2.3,color)).join('')+circle(0,-h,1.7,'#ffe1a2'):circle(0,-h,2.1,color)}</g></g>`;}).join('');}

const sec=v=>Number(v.toFixed(6));
const at=(s,d)=>sec(clamp(s/d,0,1));
function timeline(attr,entries,d,extra=''){
 const e=entries.slice().sort((a,b)=>a[0]-b[0]);
 if(e[0][0]>0)e.unshift([0,e[0][1]]);
 if(e.at(-1)[0]<d)e.push([d,e.at(-1)[1]]);
 return anim(attr,e.map(v=>v[1]).join(';'),e.map(v=>at(v[0],d)).join(';'),d,extra);
}
function pulse(s,d,attack=.10,decay=.35){
 return timeline('opacity',[[0,0],[s,0],[s+attack,1],[s+attack+decay,0],[d,0]],d);
}
function clearCell(s,d,low=.10){
 if(s==null)return '';
 const reset=Math.max(s+.21,d-.9+((s*7)%1)*.28);
 return timeline('opacity',[[0,1],[Math.max(0,s-.045),1],[s+.15,low],[Math.max(s+.2,reset),low],[d-.18,1],[d,1]],d);
}
function scenePlan(pace, minimum, speed){
 let points=[],time=0,distance=0;const events=[];
 function go(x,y){
  if(!points.length){points.push({x,y,time:0,dist:0});return;}
  const prev=points.at(-1),dist=Math.hypot(x-prev.x,y-prev.y);
  if(dist<.001)return;
  distance+=dist;time+=dist/P*pace;points.push({x,y,time,dist:distance});
 }
 function hold(s){time+=s;if(points.length)points.push({...points.at(-1),time});}
 function done(){
  const end=time;const total=Math.max(minimum,end+4.3);
  const scale=1/speed;
  // If a sparse calendar finishes early, retain a readable pace rather than slowing it unnaturally.
  const length=Math.max(end+4.3,Math.min(total,end+8));
  const d=sec(length*scale);const e=points.map(p=>({...p,time:p.time*scale}));
  if(!distance){go(points[0].x+1,points[0].y);return done();}
  return {points:e,path:e.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' '),
   keys:e.map(p=>sec(p.dist/distance)).concat(1).join(';'),
   times:e.map(p=>at(p.time,d)).concat(1).join(';'),
   end:end*scale,d,events:events.map(ev=>({...ev,at:ev.at*scale,hit:ev.hit*scale})),scale};
 }
 return {go,hold,done,events,get time(){return time;}};
}
const id=c=>c.col*7+c.row;
const edge=(a,b)=>a<b?a+':'+b:b+':'+a;
function adjacency(grid,blocked=new Set()){
 return grid.map(c=>[[c.col-1,c.row],[c.col+1,c.row],[c.col,c.row-1],[c.col,c.row+1]].filter(([x,y])=>x>=0&&x<COLS&&y>=0&&y<ROWS).map(([x,y])=>x*7+y).filter(j=>!blocked.has(edge(id(c),j))));
}
function makeMaze(grid,rng){
 const all=adjacency(grid),allowed=new Set(),seen=new Set([0]),stack=[0];
 while(stack.length){const i=stack.at(-1),n=all[i].filter(j=>!seen.has(j));if(!n.length){stack.pop();continue;}const j=n[Math.floor(rng()*n.length)];allowed.add(edge(i,j));seen.add(j);stack.push(j);}
 const blocked=new Set();
 for(let i=0;i<all.length;i++)for(const j of all[i])if(i<j&&!allowed.has(edge(i,j))&&rng()<.70)blocked.add(edge(i,j));
 return {blocked,adj:adjacency(grid,blocked)};
}
function bfs(adj,start,rng){
 const queue=[start],parent=new Map([[start,-1]]),dist=new Map([[start,0]]);
 for(let i=0;i<queue.length;i++){const v=queue[i],n=adj[v].slice();if(rng()<.5)n.reverse();for(const j of n)if(!parent.has(j)){parent.set(j,v);dist.set(j,dist.get(v)+1);queue.push(j);}}
 return {parent,dist};
}
function shortest(parent,target){let p=[];for(let j=target;j!==-1&&parent.has(j);j=parent.get(j))p.push(j);return p.reverse();}
function walkPlan(grid,kind,speed){
 const rng=motionRandom(grid.motionSeed+':'+kind),maze=kind==='muncher'?makeMaze(grid,rng):null,adj=maze?.adj??adjacency(grid);
 const active=grid.filter(c=>c.level&&!c.future);
 const remaining=new Set(active.map(id)),first=active.length?active[Math.floor(rng()*Math.min(16,active.length))]:grid[0];
 const plan=scenePlan(kind==='snake'?.22:.23,12,speed);let pos=id(first),visited=new Map();
 const portal=(c)=>({x:cx(c),y:c.row<3?46:174});
 const entrance=portal(first);
 if(kind==='snake'){plan.go(entrance.x,entrance.y);plan.hold(.5);const entryRow=first.row<3?0:6,dir=Math.sign(first.row-entryRow);for(let row=entryRow;;row+=dir){const c=grid[first.col*7+row];plan.go(cx(c),cy(c));if(remaining.delete(id(c)))visited.set(id(c),plan.time);if(row===first.row)break;}}else{plan.go(cx(first),cy(first));plan.hold(.5);}
 plan.go(cx(first),cy(first));if(!visited.has(pos))visited.set(pos,plan.time);remaining.delete(pos);
 while(remaining.size){
  const search=bfs(adj,pos,rng);
  const candidates=[...remaining].map(j=>({j,cost:search.dist.get(j)+rng()*1.35})).sort((a,b)=>a.cost-b.cost);
  const target=candidates[0].j;
  for(const j of shortest(search.parent,target).slice(1)){
   const c=grid[j];plan.go(cx(c),cy(c));pos=j;if(remaining.delete(j))visited.set(j,plan.time);
  }
 }
 if(kind==='snake'){plan.hold(.55);const exit=portal(grid[pos]);plan.go(exit.x,exit.y);}
 else plan.hold(.85);
 const p=plan.done();p.maze=maze;p.entrance=entrance;p.exit=portal(grid[pos]);p.cleared=Math.max(...visited.values())/speed;
 for(const [j,s] of visited)if(grid[j].level)grid[j].visit=s/speed;
 return p;
}
function motion(p,delay=0,rotate='0'){
 return '<animateMotion path="'+p.path+'" keyPoints="'+p.keys+'" keyTimes="'+p.times+'" calcMode="linear" dur="'+p.d+'s" begin="'+sec(delay)+'s" repeatCount="indefinite" rotate="'+rotate+'"/>';
}
function actorVisibility(p,delay=0){
 return timeline('opacity',[[0,0],[.05*p.scale,0],[.45*p.scale,1],[p.end,1],[Math.min(p.d-.4,p.end+.55*p.scale),0],[p.d,0]],p.d,'begin="'+sec(delay)+'s"');
}
function stageClear(p,light,label='ALL CLEAR'){
 const f=p.end+1.05*p.scale,stop=Math.min(p.d-.3,f+1.4*p.scale);
 if(stop<=f)return '';
 return '<g opacity="0">'+timeline('opacity',[[0,0],[f,0],[f+.25*p.scale,1],[stop,0],[p.d,0]],p.d)+rect(421,174,138,18,light?'#e0eee8':'#152b22','rx="9" stroke="#61d693" stroke-width=".7"')+text(490,186,label,9,light?'#217443':'#a3f7bf','text-anchor="middle" font-weight="bold" letter-spacing="1.5"')+'</g>';
}
function cellBlocks(grid,t,d,light,p){
 return grid.filter(c=>!c.future).map(c=>{
 const base=rect(X+c.col*P,Y+c.row*P,S,S,light&&!c.level?'#e6eaf0':t.palette[c.level],'rx="2"');
 if(!c.level)return base;
 return '<g>'+base+clearCell(c.visit,d)+'</g>';
 }).join('');
}
function snakeScene(grid,t,p,light){
 let out=cellBlocks(grid,t,p.d,light,p);
 const portal=(v)=>'<g><ellipse cx="'+v.x+'" cy="'+v.y+'" rx="8" ry="3.5" fill="#122e24" stroke="#66d79c" stroke-width="1"/><ellipse cx="'+v.x+'" cy="'+v.y+'" rx="5" ry="1.6" fill="#0b1418"/></g>';
 out+=portal(p.entrance)+portal(p.exit);
 for(let i=8;i>=0;i--){
  const delay=i*.105*p.scale;
  const sprite=i?rect(-5.4,-5.2,10.8,10.4,i%2?'#39b96d':'#51d181','rx="3.6" stroke="#145438" stroke-width=".7"')+rect(-2.8,-3.7,5.6,1.4,'#a6f6c1','rx=".7" opacity=".55"'):rect(-8,-6.6,16,13.2,'#8af5b0','rx="4.8" stroke="#d2ffdf" stroke-width="1"')+circle(3,-3,1.8,'#10271f')+circle(3,3,1.8,'#10271f')+'<path d="M8 0h4m0 0 2-2m-2 2 2 2" stroke="#ff919c" fill="none" stroke-width="1.2" stroke-linecap="round"/>';
  out+='<g opacity="0">'+motion(p,delay,'auto')+actorVisibility(p,delay)+sprite+'</g>';
 }
 return out+stageClear(p,light);
}
function muncherScene(grid,t,p,light){
 const d=p.d,wall=light?'#305da6':'#4975e3',wallLight=light?'#7eabf4':'#81a8ff';
 let out=rect(X-6,Y-6,COLS*P+8,ROWS*P+8,light?'#e9eefc':'#10152b','rx="7" stroke="'+wall+'" stroke-width="2.4"');
 let walls='';
 for(const e of p.maze.blocked){const [a,b]=e.split(':').map(Number),c=grid[a],n=grid[b],x=(cx(c)+cx(n))/2,y=(cy(c)+cy(n))/2;
 walls+=c.col===n.col?'M'+(x-P/2)+' '+y+'h'+P:'M'+x+' '+(y-P/2)+'v'+P;
 }
 out+='<path d="'+walls+'" stroke="'+wall+'" stroke-width="2.8" stroke-linecap="round" fill="none"/><path d="'+walls+'" stroke="'+wallLight+'" stroke-width=".65" stroke-linecap="round" fill="none" opacity=".7"/>';
 for(const c of grid.filter(c=>c.level&&!c.future)){
 const pellet=c.level>=4?circle(cx(c),cy(c),4.15,'#ffeb91','stroke="#fff9c6" stroke-width=".7"'):circle(cx(c),cy(c),1.6+c.level*.60,t.palette[c.level]);
 out+='<g>'+pellet+clearCell(c.visit,d,0)+'</g>';
 }
 const ghost=(color)=>'<path d="M-6.2 6V-1a6.2 6.2 0 0 1 12.4 0V6l-3.1-2.5L0 6l-3.1-2.5z" fill="'+color+'" stroke="#11182d" stroke-width=".75"/>'+circle(-2,-1,1.85,'#fff')+circle(2.5,-1,1.85,'#fff')+circle(-1.5,-1,1,'#203357')+circle(3,-1,1,'#203357');
 for(const [i,color] of ['#ef7188','#85d6fa','#b894ff'].entries()){let delay=(.7+i*.55)*p.scale;out+='<g opacity="0">'+motion(p,delay)+actorVisibility(p,delay)+ghost(color)+'</g>';}
 out+='<g opacity="0">'+motion(p,0,'auto')+actorVisibility(p)+'<path d="M0 0L5.8 -4A7.1 7.1 0 1 0 5.8 4Z" fill="#ffdc54" stroke="#fff4ad" stroke-width=".6"><animate attributeName="d" values="M0 0L5.8 -4A7.1 7.1 0 1 0 5.8 4Z;M0 0L7 -1A7.1 7.1 0 1 0 7 1Z;M0 0L5.8 -4A7.1 7.1 0 1 0 5.8 4Z" dur=".35s" repeatCount="indefinite"/></path></g>';
 return out+stageClear(p,light,'MAZE CLEAR');
}
function knightPlan(grid,speed){
 const rng=motionRandom(grid.motionSeed+':encounters'),plan=scenePlan(.20,12,speed),targets=[];
 for(let col=0;col<COLS;col+=3){const group=grid.filter(c=>c.col>=col&&c.col<col+3&&c.level&&!c.future);if(!group.length)continue;const c=group.slice().sort((a,b)=>b.level-a.level||b.count-a.count||id(a)-id(b))[Math.floor(rng()*Math.min(2,group.length))];targets.push({c,group});}
 const reverse=rng()<.5;if(reverse)targets.reverse();
 let x=reverse?945:24,y=110;plan.go(x,y);plan.hold(.6);
 for(const {c,group} of targets){const nx=cx(c)-7,ny=cy(c);plan.go(nx,y);plan.go(nx,ny);const at=plan.time;plan.hold(.58);const hit=plan.time;plan.hold(.55);plan.events.push({c,group,at,hit});x=nx;y=ny;}
 plan.go(reverse?22:949,y);const p=plan.done();for(const e of p.events)for(const c of e.group)c.visit=e.hit;return p;
}
function pixelKnight(p){
 const angles=[[0,-30]];for(const e of p.events)angles.push([e.at,-30],[e.hit-.12*p.scale,-78],[e.hit+.05*p.scale,68],[e.hit+.38*p.scale,-30]);angles.push([p.d,-30]);const sw='<animateTransform attributeName="transform" type="rotate" values="'+angles.map(v=>v[1]).join(";")+'" keyTimes="'+angles.map(v=>at(v[0],p.d)).join(";")+'" dur="'+p.d+'s" repeatCount="indefinite"/>';
 return '<g shape-rendering="crispEdges">'+rect(-5,-9,11,3,'#c9e0ef')+rect(-7,-6,15,9,'#8099b4')+rect(-5,-6,11,7,'#b9cee1')+rect(-4,-4,10,3,'#29344e')+rect(1,-4,2,2,'#f7f7ff')+rect(-4,2,10,7,'#8ea6bf')+rect(-7,3,4,7,'#744f9e')+rect(-5,9,4,3,'#61708b')+rect(2,9,4,3,'#61708b')+rect(5,2,3,5,'#d2e2f1')+'<g transform="translate(7 4)"><g>'+sw+'<path d="M-1 1l2-13 2-1 2 2-2 13z" fill="#e4effa" stroke="#809bb8" stroke-width=".5"/><path d="M-3 0h8" stroke="#e7b96e" stroke-width="2"/></g></g></g>';
}
function knightScene(grid,t,p,light){
 const d=p.d;let out=cellBlocks(grid,t,d,light,p);
 for(const e of p.events){const x=cx(e.c)+7,y=cy(e.c),hp=e.group.reduce((n,c)=>n+c.count,0);
 const body='<g shape-rendering="crispEdges">'+rect(x-5,y-6,10,10,'#ac65d9')+rect(x-7,y-3,14,5,'#8246b4')+rect(x-4,y-8,3,3,'#d5a1ec')+rect(x+2,y-8,3,3,'#d5a1ec')+rect(x-3,y-3,2,2,'#1b172d')+rect(x+2,y-3,2,2,'#1b172d')+rect(x-5,y+4,3,3,'#6c388e')+rect(x+3,y+4,3,3,'#6c388e')+'</g>';
 out+='<g>'+body+rect(x-7,y-12,14,2,'#34243e','rx="1"')+rect(x-7,y-12,14,2,'#f18d97','rx="1"')+clearCell(e.hit,d,0)+'</g>';
 const slash='<path d="M'+(x-15)+' '+(y-10)+' Q'+(x+8)+' '+(y-15)+' '+(x+6)+' '+(y+9)+'" fill="none" stroke="#f7e4ff" stroke-width="3.2" stroke-linecap="round"/><path d="M'+(x-13)+' '+(y-10)+' Q'+(x+6)+' '+(y-12)+' '+(x+4)+' '+(y+7)+'" fill="none" stroke="#d49dff" stroke-width="1.2"/>';
 out+='<g opacity="0">'+pulse(e.hit-.08*p.scale,d,.075*p.scale,.36*p.scale)+slash+text(x,e.c.row===0?y+17:y-17,'+'+hp,8,light?'#7c36a6':'#f4d8ff','text-anchor="middle" font-weight="bold"')+'</g>';
 }
 out+='<g opacity="0">'+motion(p)+actorVisibility(p)+pixelKnight(p)+'</g>';
 return out+stageClear(p,light,'DUNGEON CLEAR');
}
function minerPlan(grid,speed){
 const rng=motionRandom(grid.motionSeed+':strip-mine'),plan=scenePlan(.20,12,speed);let pos={col:0,row:1};plan.go(cx(pos),cy(pos));plan.hold(.45);
 for(let lane=0;lane<2;lane++){
  const row=lane?5:1,cols=Array.from({length:Math.ceil(COLS/5)},(_,i)=>i*5);if(lane)cols.reverse();
  plan.go(cx(pos),cy({row}));pos.row=row;
  for(const col of cols){const group=grid.filter(c=>c.col>=col&&c.col<col+5&&(lane?c.row>=4:c.row<4)&&!c.future);
   const ores=group.filter(c=>c.level);if(!ores.length)continue;
   const target=clamp(col+2+Math.floor(rng()*2),0,52);plan.go(cx({col:target}),cy({row}));const at=plan.time;
   const tnt=ores.length>=4||ores.some(c=>c.level===4);
   if(!tnt){for(const c of ores){plan.go(cx(c),cy({row}));plan.go(cx(c),cy(c));const start=plan.time;plan.hold(.58);const hit=plan.time;plan.hold(.42);plan.events.push({c,group:[c],ores:[c],at:start,hit,tnt:false});plan.go(cx(c),cy({row}));pos.col=c.col;}continue;}
   plan.hold(.48);
   if(tnt){const retreat=clamp(target+(lane?(target<50?3:-3):(target>2?-3:3)),0,52);plan.go(cx({col:retreat}),cy({row}));pos.col=retreat;plan.hold(.48);}else {pos.col=target;plan.hold(.20);}
   const hit=plan.time;plan.hold(tnt?.67:.4);
   plan.events.push({c:{col:target,row},group,ores,at,hit,tnt});
  }
 }
 plan.go(cx(pos),175);const p=plan.done();
 for(const e of p.events)for(const c of e.group)c.visit=e.hit;
 for(let i=1;i<p.points.length;i++){const a=p.points[i-1],b=p.points[i];for(const c of grid){if(c.future||c.level)continue;const x=cx(c),y=cy(c);if(Math.abs(a.y-b.y)<.001&&Math.abs(y-a.y)<.1&&x>=Math.min(a.x,b.x)&&x<=Math.max(a.x,b.x)){const f=Math.abs(x-a.x)/Math.max(.001,Math.abs(b.x-a.x));const time=a.time+(b.time-a.time)*f;c.visit=Math.min(c.visit??Infinity,Math.max(0,time-.12*p.scale));}}}
 return p;
}
function oreTile(c,light){
 const x=X+c.col*P,y=Y+c.row*P,stone=['#41474d','#4b5056','#41484d','#4b4d52','#3e444a'][(c.col*7+c.row*13)%5],colors=['','#bd8d64','#e7bc50','#62d8e9','#7bf3b9'];
 let s=rect(x,y,S,S,stone,'stroke="#222a31" stroke-width=".6"')+rect(x+.8,y+.7,11.3,1.6,'#71767b','opacity=".52"')+rect(x+2,y+4,4,2,'#2e353b','opacity=".8"')+rect(x+8,y+8,4,3,'#2e353b','opacity=".66"');
 if(c.level)for(const [dx,dy,w,h] of [[2,3,3,3],[8,5,3,4],[4,9,3,2]])s+=rect(x+dx,y+dy,w,h,colors[c.level])+rect(x+dx,y+dy,1,1,'#eef3d8','opacity=".75"');
 return s;
}
function miningSprite(p){
 const angles=[[0,0]];for(const e of p.events.filter(e=>!e.tnt))angles.push([e.at,0],[e.hit-.10*p.scale,-65],[e.hit+.03*p.scale,55],[e.hit+.30*p.scale,0]);angles.push([p.d,0]);const swing='<animateTransform attributeName="transform" type="rotate" values="'+angles.map(v=>v[1]).join(';')+'" keyTimes="'+angles.map(v=>at(v[0],p.d)).join(';')+'" dur="'+p.d+'s" repeatCount="indefinite"/>';
 return '<g shape-rendering="crispEdges">'+rect(-6,-10,12,3,'#7ca9a1')+rect(-5,-7,10,7,'#d4a581')+rect(2,-5,2,2,'#263d48')+rect(-6,-8,12,2,'#655142')+rect(-6,0,12,7,'#3bb5b5')+rect(-8,1,3,6,'#d4a581')+rect(6,1,3,6,'#d4a581')+rect(-5,7,4,5,'#49529c')+rect(1,7,4,5,'#49529c')+rect(-5,12,4,2,'#353745')+rect(1,12,4,2,'#353745')+'<g transform="translate(7 4)"><g>'+swing+'<path d="M0 0l6-10" stroke="#b58c58" stroke-width="2"/><path d="M0 -12h10v3h-3v-1H0z" fill="#a6eaf4"/></g></g></g>';
}
function mineScene(grid,t,p,light){
 const d=p.d;
 let out=rect(X-5,Y-5,COLS*P+7,ROWS*P+9,'#242a2f','rx="2" stroke="#515b60" stroke-width="1"');
 // Original contribution days become distinct ore blocks at their original locations.
 for(const c of grid.filter(c=>!c.future)){const x=X+c.col*P,y=Y+c.row*P;out+=rect(x,y,S,S,'#1a2025','stroke="#333b3d" stroke-width=".6"')+'<g>'+oreTile(c,light)+clearCell(c.visit,d,0)+'</g>';
 if(c.level&&c.visit!=null){const color=['','#bd8d64','#e7bc50','#62d8e9','#7bf3b9'][c.level];const s=c.visit;out+='<g opacity="0">'+timeline('opacity',[[0,0],[s,0],[s+.22*p.scale,1],[Math.max(s+.24*p.scale,d-1.4),1],[d-.3,0],[d,0]],d)+'<path d="M'+cx(c)+' '+(cy(c)-4)+'l4 4-4 4-4-4z" fill="'+color+'" stroke="#d9f4e8" stroke-width=".5"/></g>';}}
 for(const e of p.events){const x=cx(e.c),y=cy(e.c),f=e.hit;
 if(e.tnt){const tx=clamp(x-15,35,930),ty=y+8;out+='<g opacity="0">'+timeline('opacity',[[0,0],[f+.35*p.scale,0],[f+.65*p.scale,1],[d-1,1],[d-.2,0],[d,0]],d)+circle(tx,ty-5,5,'#ffc46b','opacity=".12"')+rect(tx-1,ty-4,2,6,'#9d6b41')+rect(tx-2,ty-7,4,4,'#f3b54b')+rect(tx-1,ty-7,2,2,'#ffefb1')+'</g>';}
 if(e.tnt){out+='<g opacity="0">'+timeline('opacity',[[0,0],[e.at,0],[e.at+.10*p.scale,1],[f-.12*p.scale,1],[f,0],[d,0]],d)+rect(x-7,y-7,14,14,'#b74440','stroke="#e69a87" stroke-width=".75"')+rect(x-7,y-1.8,14,5,'#f8e7cc')+text(x,y+2,'TNT',4.8,'#35262a','text-anchor="middle" font-weight="bold"')+'<g opacity="0">'+rect(x-7,y-7,14,14,'#fff9e0','opacity=".85"')+anim('opacity','0;.85;0','0;.6;1',.34)+'</g></g>';
 const radius=31;out+='<g opacity="0">'+pulse(f,d,.11*p.scale,.42*p.scale)+'<path d="M'+x+' '+(y-radius)+'l7 17 18-9-8 17 20 6-20 6 8 17-18-9-7 17-7-17-18 9 8-17-20-6 20-6-8-17 18 9z" fill="#ffcf68" stroke="#fff4b4" stroke-width="2"/>'+rect(x-5,y-5,10,10,'#fff6d2')+'</g>';
 for(let j=0;j<8;j++){const a=j*Math.PI/4,dx=sec(Math.cos(a)*24),dy=sec(Math.sin(a)*16);out+='<g opacity="0">'+pulse(f,d,.12*p.scale,.54*p.scale)+'<animateTransform attributeName="transform" type="translate" values="0 0;0 0;'+dx+' '+dy+';'+dx+' '+dy+'" keyTimes="0;'+at(f,d)+';'+at(f+.66*p.scale,d)+';1" dur="'+d+'s" repeatCount="indefinite"/>'+rect(x-2,y-2,4,4,j%2?'#e8a75f':'#8c969b')+'</g>';}
 }else out+='<g opacity="0">'+pulse(f,d,.10*p.scale,.3*p.scale)+'<path d="M'+(x-7)+' '+(y-7)+'l14 14m0 -14-14 14" stroke="#b8f4fc" stroke-width="2"/></g>';
 out+='<g opacity="0">'+pulse(f,d,.10*p.scale,.5*p.scale)+text(x,y-14,'+'+e.ores.reduce((n,c)=>n+c.count,0),8,'#ffe0a0','text-anchor="middle" font-weight="bold"')+'</g>';
 }
 out+='<g opacity="0">'+motion(p)+actorVisibility(p)+miningSprite(p)+'</g>';
 return out+stageClear(p,light,'MINE CLEARED');
}
function blocksScene(grid,t,d,light){
 const rng=motionRandom(grid.motionSeed+':blocks'),active=grid.filter(c=>c.level&&!c.future),remaining=new Set(active.map(id)),groups=[];
 const adj=adjacency(grid);
 while(remaining.size){const j=[...remaining][Math.floor(rng()*remaining.size)],g=[grid[j]];remaining.delete(j);
  const size=2+Math.floor(rng()*3);
  while(g.length<size){const next=[...new Set(g.flatMap(c=>adj[id(c)]))].filter(k=>remaining.has(k));if(!next.length)break;const k=next[Math.floor(rng()*next.length)];remaining.delete(k);g.push(grid[k]);}groups.push(g);
 }
 let out=grid.filter(c=>!c.future).map(c=>rect(X+c.col*P,Y+c.row*P,S,S,light?'#e4e9f2':'#172034','rx="1" stroke="'+(light?'#d4ddeb':'#273550')+'" stroke-width=".6"')).join('');
 for(const [i,g] of groups.entries()){const f=(.035+i/Math.max(1,groups.length)*.70)*d,land=f+.55,reset=d-1.3;
  let pieces=g.map(c=>{const x=X+c.col*P,y=Y+c.row*P;return rect(x,y,S,S,t.palette[c.level],'rx="1" stroke="#131a32" stroke-width=".65"')+rect(x+1,y+1,S-2,2,'#fff','opacity=".36"')+rect(x+S-3,y+3,2,S-4,'#1c2640','opacity=".25"');}).join('');
  out+='<g opacity="0">'+timeline('opacity',[[0,0],[f,0],[f+.06,1],[reset,1],[d-.15,0],[d,0]],d)+'<animateTransform attributeName="transform" type="translate" values="0 -105;0 -105;0 0;0 0" keyTimes="0;'+at(f,d)+';'+at(land,d)+';1" calcMode="spline" keySplines="0 0 1 1;.25 .12 .65 1;0 0 1 1" dur="'+d+'s" repeatCount="indefinite"/>'+pieces+'</g>';
 }
 return '<g clip-path="url(#calendarClip)">'+out+'</g>';
}
function factoryScene(grid,t,d,light){
 const rng=motionRandom(grid.motionSeed+':factory'),active=grid.filter(c=>c.level&&!c.future),base=178;
 let out=grid.filter(c=>!c.future).map(c=>rect(X+c.col*P,Y+c.row*P,S,S,light?'#e4e9ed':'#1d2931','rx="1.4"')).join('');
 for(let i=0;i<7;i++){const x=X+i*8*P,end=Math.min(X+(i+1)*8*P-4,X+COLS*P-5),w=end-x;if(w<=0)continue;const machine=end-17;
  out+=rect(x,base-3,w,8,'#45525b','rx="2" stroke="#73818a" stroke-width=".6"')+'<path d="M'+x+' '+(base+1)+'H'+end+'" stroke="#e0c57a" stroke-width="1.4" stroke-dasharray="4 5"><animate attributeName="stroke-dashoffset" from="0" to="-9" dur=".46s" repeatCount="indefinite"/></path>'+rect(machine,base-14,17,19,'#63747e','rx="2" stroke="#a5b5b8" stroke-width=".8"')+rect(machine+3,base-9,11,8,'#27363d','rx="1"')+'<g>'+circle(machine+13,base-11,1.5,'#f6cb67')+anim('opacity','.35;1;.35','0;.5;1',1.6,'begin="-'+i*.17+'s"')+'</g>';
 }
 for(const c of active){const x=cx(c),y=cy(c),machine=Math.min(X+(Math.floor(c.col/8)+1)*8*P-15,X+COLS*P-16),f=.06*d+rng()*.62*d,fall=.65+(c.row<3?.3:0),belt=.65+Math.abs(machine-x)/90,hit=f+fall+belt;
 const crate=rect(-5,-5,10,10,t.palette[c.level],'rx="1" stroke="#d9c192" stroke-width=".5"')+rect(-1,-5,2,10,'#e9d09a','opacity=".72"')+rect(-5,-1,10,2,'#e9d09a','opacity=".5"');
 out+='<g>'+rect(x-5,y-5,10,10,t.palette[c.level],'rx="1" stroke="#b7a471" stroke-width=".5"')+clearCell(f,d,0)+'</g>';
 out+='<g opacity="0">'+timeline('opacity',[[0,0],[f,0],[f+.08,1],[hit-.08,1],[hit,0],[d,0]],d)+'<animateMotion path="M'+x+' '+y+' L'+x+' '+base+' L'+machine+' '+base+'" keyPoints="0;0;1;1" keyTimes="0;'+at(f,d)+';'+at(hit,d)+';1" calcMode="linear" dur="'+d+'s" repeatCount="indefinite"/>'+crate+'</g>';
 }
 return out;
}
function makeScene(grid,key,t,options,light){
 const speed=clamp(Number(options.speed)||1,.5,2);
 if(key==='snake'||key==='muncher'){const p=walkPlan(grid,key,speed);return {dur:p.d,fx:key==='snake'?snakeScene(grid,t,p,light):muncherScene(grid,t,p,light),ownGrid:true};}
 if(key==='knight'){const p=knightPlan(grid,speed);return {dur:p.d,fx:knightScene(grid,t,p,light),ownGrid:true};}
 if(key==='miner'){const p=minerPlan(grid,speed);return {dur:p.d,fx:mineScene(grid,t,p,light),ownGrid:true};}
 const dur=duration(t,options);
 if(key==='blocks')return {dur,fx:blocksScene(grid,t,dur,light),ownGrid:true};
 if(key==='factory')return {dur,fx:factoryScene(grid,t,dur,light),ownGrid:true};
 const rng=motionRandom(grid.motionSeed+':'+key);
 if(key==='garden')for(const c of grid)c.visit=.035+rng()*.73;
 if(key==='singularity')for(const c of grid)c.visit=.025+rng()*.235;
 return {dur,fx:key==='garden'?garden(grid,t,dur)+fireflies(grid,t,dur):singularityPro(grid,t,dur),ownGrid:false};
}

export function renderSVG(raw,options={}){
 const key=Object.hasOwn(THEMES,options.theme)?options.theme:'snake',t=THEMES[key],grid=normalizeData(raw,options.end),light=options.mode==='light',bg=light?'#f9fbfd':'#0b1018',ink=light?'#293649':'#e8eef7',muted=light?'#5b6879':'#8a9ab1';const username=String(options.username||'sample').slice(0,80),total=grid.reduce((n,c)=>n+c.count,0),active=grid.filter(c=>c.level).length;
 const monthStarts=grid.filter(c=>c.row===0&&(c.col===0||c.date.slice(5,7)!==grid[(c.col-1)*7]?.date.slice(5,7)));
 const labels=monthStarts.filter((c,i)=>!(i===0&&monthStarts[1]?.col<3)).map(c=>text(X+c.col*P,40,new Date(c.date+'T00:00:00Z').toLocaleString('en',{month:'short',timeZone:'UTC'}),9,muted)).join('');
 grid.motionSeed=String(options.seed??'default')+':'+username+':'+grid[0].date+':'+grid.map(c=>c.level).join('');
 const scene=makeScene(grid,key,t,options,light),dur=scene.dur,graph=scene.ownGrid?'':baseGrid(grid,t,dur,key,light),fx=scene.fx;
 const frame=options.frame!==false;
 return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" data-duration="${dur}" role="img" aria-labelledby="title description"><title id="title">${xml(t.name)} · ${xml(username)}</title><desc id="description">${xml(t.desc)} ${total} contributions on ${active} active days. Animated calendar.</desc><defs><clipPath id="frame"><rect width="${W-2}" height="${H-2}" x="1" y="1" rx="12"/></clipPath><clipPath id="calendarClip"><rect x="${X-10}" y="${Y-5}" width="${COLS*P+14}" height="${ROWS*P+10}"/></clipPath></defs><g clip-path="url(#frame)"><rect width="${W}" height="${H}" rx="12" fill="${bg}"/>${frame?`<rect x=".5" y=".5" width="${W-1}" height="${H-1}" rx="12" fill="none" stroke="${light?'#d7dfe9':'#263344'}"/>`:''}${text(X,23,t.name.toUpperCase(),12,ink,'font-weight="bold" letter-spacing="1.3"')}${text(W-X,23,`${username} / ${total.toLocaleString('en-US')} contributions`,10,muted,'text-anchor="end"')}${labels}${['M','W','F'].map((s,i)=>text(14,Y+(i*2+1)*P+10,s,9,muted,'text-anchor="middle"')).join('')}<g opacity="${['garden','singularity'].includes(key)?'.36':'1'}">${graph}</g><g>${fx}</g>${text(X,207,`${active} active days · ${t.tag}`,10,muted)}${text(W-X-78,207,'Less',9,muted,'text-anchor="end"')}${t.palette.map((color,i)=>rect(W-X-70+i*13,197,10,10,light&&i===0?'#e4e9ee':color,'rx="2"')).join('')}${text(W-X,207,'More',9,muted,'text-anchor="start"')}</g></svg>`;
}
