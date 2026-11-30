// CommitVerse: dependency-free SVG renderer. No external images or scripts in generated SVGs.
export const THEMES = {
  snake: {name:'Classic Snake',tag:'ARCADE',desc:'A luminous serpent hunts commits along a unique winding route.',accent:'#80f2ad',palette:['#17262a','#184f3b','#20845a','#40be78','#9df6ae'],duration:40},
  muncher: {name:'Commit Muncher',tag:'ARCADE',desc:'A chomping arcade explorer collects pellets while ghosts give chase.',accent:'#ffdc69',palette:['#222335','#39334b','#645039','#b48735','#ffda71'],duration:36},
  knight: {name:'Commit Knight',tag:'ADVENTURE',desc:'A tiny knight clears a dungeon of contribution-powered monsters.',accent:'#edbaff',palette:['#261e38','#43305c','#694b9a','#a17ed4','#e9baff'],duration:39},
  miner: {name:'Commit Miner',tag:'ADVENTURE',desc:'A prospector cracks ore blocks into sparkling gems.',accent:'#69d9ff',palette:['#202c37','#2c4b5a','#30718b','#39a6c2','#8cf0ff'],duration:38},
  city: {name:'Commit City',tag:'WORLD',desc:'Each week builds a skyline; the busiest weeks reach the highest.',accent:'#72e6f8',palette:['#1c293b','#27475b','#2b7389','#3ca7b7','#8cecf3'],duration:26},
  express: {name:'Commit Express',tag:'WORLD',desc:'A miniature railway winds through the calendar, visiting illuminated stations.',accent:'#ffb97d',palette:['#292a32','#49433e','#76563b','#bf8955','#ffca8b'],duration:28},
  garden: {name:'Commit Garden',tag:'WORLD',desc:'Flowers bloom in scattered waves while fireflies drift through the garden.',accent:'#f7b6ce',palette:['#24322e','#365c43','#4b9963','#7fce8e','#f6b6ce'],duration:25},
  matrix: {name:'Commit Matrix',tag:'SYSTEM',desc:'The calendar becomes falling streams of digital glyphs.',accent:'#83ffb2',palette:['#182b25','#1d5038','#267c4d','#33c973','#b3ffcb'],duration:15},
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
function points(grid,kind='snake'){
 if(grid.route)return grid.route;
 const rng=motionRandom(grid.motionSeed+':'+kind), active=grid.filter(c=>!c.future&&c.level);
 const remaining=new Set(active), cells=new Map(active.map(c=>[c.col+','+c.row,c]));
 const first=active.length?active[Math.floor(rng()*active.length)]:grid[Math.floor(grid.length/2)];
 let pos={col:first.col,row:first.row},distance=0;
 const path=[{x:cx(pos),y:cy(pos),dist:0,cell:first}];
 remaining.delete(first);const visited=new Map([[first,0]]);
 const push=(col,row)=>{
  if(col===pos.col&&row===pos.row)return;
  distance+=P;pos={col,row};const c=cells.get(col+','+row);
  path.push({x:cx(pos),y:cy(pos),dist:distance,cell:c});
  if(c&&remaining.delete(c))visited.set(c,distance);
 };
 let prevDir=[0,0],step=0;
 while(remaining.size){
  let nearest=[...remaining].map(c=>{
   const dx=c.col-pos.col,dy=c.row-pos.row,dist=Math.abs(dx)+Math.abs(dy);
   const dot=dx*prevDir[0]+dy*prevDir[1];
   const bias=kind==='knight'?-c.level*.55:kind==='miner'?-c.level*.38:kind==='muncher'?(dot<0?-1.4:0):0;
   return {c,score:dist+bias+rng()*(kind==='muncher'?4.8:kind==='miner'?2.6:3.3)};
  }).sort((a,b)=>a.score-b.score);
  // Occasional detours and backtracking break the monotonous column sweep.
  const pickIndex=step++%9===5?Math.min(nearest.length-1,2+Math.floor(rng()*3)):0;
  const target=nearest[pickIndex].c;
  while(pos.col!==target.col||pos.row!==target.row){
   const dx=Math.sign(target.col-pos.col),dy=Math.sign(target.row-pos.row);
   const horizontal=dx!==0&&(dy===0||rng()<(kind==='miner'?.42:.54));
   prevDir=horizontal?[dx,0]:[0,dy];push(pos.col+prevDir[0],pos.row+prevDir[1]);
  }
 }
 // Return home on the calendar itself. The wrap is spatially continuous.
 while(pos.row!==first.row)push(pos.col,pos.row+Math.sign(first.row-pos.row));
 while(pos.col!==first.col)push(pos.col+Math.sign(first.col-pos.col),pos.row);
 if(distance===0){push(Math.max(0,Math.min(52,pos.col===52?pos.col-1:pos.col+1)),pos.row);push(first.col,first.row);}
 for(const [c,d] of visited)c.visit=clamp(d/Math.max(distance,1)*.90,.015,.88);
 grid.route=path;return path;
}
function burst(x,y,t,dur,f,index=0){
 const start=clamp(f,.012,.88),peak=round(start+.012),end=round(start+.055);
 let svg='<g>'+anim('opacity','0;0;1;0;0','0;'+round(start)+';'+peak+';'+end+';1',dur);
 for(let j=0;j<4;j++){
  const a=(j*Math.PI/2)+(index%7)*.32,dx=round(Math.cos(a)*11),dy=round(Math.sin(a)*11);
  svg+='<g><animateTransform attributeName="transform" type="translate" values="0 0;0 0;'+dx+' '+dy+';'+dx+' '+dy+'" keyTimes="0;'+round(start)+';'+end+';1" dur="'+dur+'s" repeatCount="indefinite"/>'+circle(x,y,j===0?1.8:1.1,j===0?'#fff':t.accent)+'</g>';
 }
 return svg+'</g>';
}
function impacts(grid,t,dur){
 const active=grid.filter(c=>c.level&&Number.isFinite(c.visit));
 return active.filter((c,i)=>c.level>=3||i%5===0).filter((c,i)=>i%Math.max(1,Math.ceil(active.length/150))===0).map((c,i)=>burst(cx(c),cy(c),t,dur,c.visit,i)).join('');
}
function worldBackdrop(key,t,light){
 const c=light?'#dfe9ee':'#182a3b',base=light?'#f6f9fc':'#090e17';
 const y=key==='express'?175:166;
 let out='<defs><linearGradient id="worldFade" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+t.accent+'" stop-opacity="'+(light?.08:.14)+'"/><stop offset=".55" stop-color="'+base+'" stop-opacity="0"/><stop offset="1" stop-color="'+t.accent+'" stop-opacity="'+(light?.025:.07)+'"/></linearGradient></defs><rect x="1" y="1" width="978" height="220" rx="12" fill="url(#worldFade)"/>';
 if(['city','express','garden','singularity'].includes(key)){
  const rng=motionRandom(key+':ambient');
  for(let i=0;i<48;i++){const x=round(30+rng()*910),yy=round(43+rng()*125);out+=circle(x,yy,.45+rng()*.75,light?c:t.accent,'opacity="'+round(.08+rng()*.20)+'"');}
 }
 return out;
}
function cityPro(grid,t,dur,light){
 const rng=motionRandom(grid.motionSeed+':districts'),base=166;
 const columns=Array.from({length:COLS},(_,i)=>i);for(let i=columns.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[columns[i],columns[j]]=[columns[j],columns[i]];}
 const order=new Map(columns.map((c,i)=>[c,i]));
 let back='',front='',traffic='';
 const colors=['#27506c','#306c84','#425889','#2c8290','#446e9b'];
 for(let col=0;col<COLS;col++){
  const total=grid.filter(c=>c.col===col).reduce((a,c)=>a+c.count,0);if(!total)continue;
  const x=X+col*P,h=clamp(14+Math.sqrt(total)*11,16,112),f=.025+order.get(col)/52*.67,stop=round(f+.13);
  const color=colors[Math.floor(rng()*colors.length)],w=12+(col%3),roof=col%5===0;
  back+=rect(x-3,base-h*.6,16,h*.6,light?'#dce5ef':'#183149','opacity=".45" rx="2"');
  let building=rect(0,-h,w,h,color,'rx="1" stroke="#80cbdc" stroke-width=".55"')+rect(w-3,-h,3,h,'#142b47','opacity=".55"')+rect(1,-h,1.2,h,'#b5e5ed','opacity=".5"');
  if(roof)building+='<path d="M2 -'+h+'l'+(w/2-2)+' -7 '+(w/2-2)+' 7z" fill="#557eac"/>';
  for(let row=0;row<Math.floor((h-9)/9);row++)for(let side=0;side<2;side++){
   let window=rect(3+side*5,-h+6+row*9,2.6,3.7,(row+col+side)%5===0?'#ffd99a':'#a3ebf0','rx=".6"');
   if((row+col+side)%8===0)window='<g>'+window+anim('opacity','.35;1;.35','0;.5;1',round(2.1+rng()*3),'begin="-'+round(rng()*3)+'s"')+'</g>';
   building+=window;
  }
  if(col%7===0)building+='<path d="M6 -'+h+'v-9" stroke="#a8d4e1" stroke-width="1"/><g>'+circle(6,-h-9,1.5,'#ff9c8a')+anim('opacity','.3;1;.3','0;.5;1',2.4)+'</g>';
  front+='<g transform="translate('+x+' '+base+')"><g>'+anim('opacity','0;0;1;1;0','0;'+round(f)+';'+stop+';.94;1',dur)+'<animateTransform attributeName="transform" type="scale" values="1 .01;1 .01;1 1;1 1;1 .01" keyTimes="0;'+round(f)+';'+stop+';.94;1" calcMode="spline" keySplines="0 0 1 1;.2 .7 .2 1;0 0 1 1;.5 0 1 1" dur="'+dur+'s" repeatCount="indefinite"/>'+building+'</g></g>';
 }
 for(let i=0;i<7;i++){
 const rev=i%2===0,yy=rev?175:181,period=round(8+i*.9),path=rev?'M15 '+yy+' H970':'M970 '+yy+' H15';
 traffic+='<g><animateMotion path="'+path+'" dur="'+period+'s" begin="-'+round(i*1.4)+'s" repeatCount="indefinite" rotate="auto"/>'+rect(-7,-1.5,13,3.2,i%3?'#77dbe9':'#ffb777','rx="1.5"')+circle(5,-.6,1,'#fff')+'</g>';
 }
 return back+'<path d="M26 167H946M26 173H946M26 185H946" stroke="'+(light?'#9aaabb':'#426179')+'" stroke-width=".8" opacity=".75"/>'+front+traffic;
}
function expressPro(grid,t,dur){
 const rng=motionRandom(grid.motionSeed+':rails'),xs=[42,120,200,280,360,440,520,600,680,760,840,928],ys=xs.map((x,i)=>i===0||i===xs.length-1?110:74+Math.round(rng()*70));
 let path='M'+xs[0]+' '+ys[0];for(let i=1;i<xs.length;i++){const m=(xs[i-1]+xs[i])/2;path+=' C'+m+' '+ys[i-1]+' '+m+' '+ys[i]+' '+xs[i]+' '+ys[i];}
 path+=' C951 110 951 176 916 176 H62 C23 176 22 110 42 110 Z';
 let out='<path d="'+path+'" fill="none" stroke="#302a28" stroke-width="13" stroke-linejoin="round"/><path d="'+path+'" fill="none" stroke="#ab8a6e" stroke-width="12" stroke-dasharray="1.5 7" opacity=".65"/><path d="'+path+'" fill="none" stroke="#c3b4a7" stroke-width="7"/><path d="'+path+'" fill="none" stroke="#3a3535" stroke-width="4"/>';
 const stationCols=[6,15,24,33,42,49];stationCols.forEach((col,i)=>{const x=X+col*P,near=xs.findIndex(a=>a>=x),y=ys[Math.max(0,near)]-20;out+='<g>'+rect(x-9,y-4,18,9,'#39434c','rx="2" stroke="#c1a27d" stroke-width=".7"')+rect(x-8,y-5,16,3,'#bd875d','rx="1"')+'<g>'+circle(x+7,y,1.8,'#ffdc9c')+anim('opacity','.2;1;.2','0;.5;1',round(2.5+i*.4),'begin="-'+i+'s"')+'</g></g>';});
 const active=grid.filter(c=>c.level>=3);
 active.filter((c,i)=>i%3===0).forEach((c,i)=>{const f=.04+(c.col/52)*.40;out+=burst(cx(c),cy(c),t,dur,f,i);});
 for(let i=3;i>=0;i--){
 let wagon=i?rect(-10,-4.5,20,9,'#ad7153','rx="2" stroke="#f3c597" stroke-width=".8"')+rect(-8,-3,16,6,'#503f3e','rx="1"')+rect(-7,-2,6,4,'#ffcb8c','rx="1"')+rect(1,-2,6,4,'#dc9462','rx="1"'):rect(-12,-5,23,10,'#be7753','rx="3" stroke="#ffe0ae" stroke-width="1"')+rect(-9,-4,7,8,'#8bc9d7','rx="1"')+rect(0,-4,7,8,'#e3a26a','rx="2"')+circle(5,0,2,'#ffd89d')+'<path d="M10 -4L19 -8L19 8L10 4Z" fill="#ffdd99" opacity=".13"/>';
 out+='<g><animateMotion path="'+path+'" dur="'+dur+'s" begin="-'+round(dur-i*.42)+'s" rotate="auto" repeatCount="indefinite"/>'+wagon+'</g>';
 }
 return out;
}
function fireflies(grid,t,dur){
 const rng=motionRandom(grid.motionSeed+':fireflies');let out='';
 for(let i=0;i<14;i++){const x=35+rng()*900,y=55+rng()*100,dx=18+rng()*45,dy=-10-rng()*20;
 let p='M'+round(x)+' '+round(y)+' q'+round(dx/2)+' '+round(dy)+' '+round(dx)+' 0 q'+round(-dx/2)+' '+round(-dy)+' '+round(-dx)+' 0';
 let period=round(4+rng()*7);out+='<g><animateMotion path="'+p+'" dur="'+period+'s" begin="-'+round(rng()*period)+'s" repeatCount="indefinite"/>'+circle(0,0,4,t.accent,'opacity=".12"')+'<g>'+circle(0,0,1.6,'#fff4bc')+anim('opacity','.15;1;.15','0;.5;1',round(1.8+rng()*2))+'</g></g>';
 }
 return out;
}
function matrixPro(grid,t,dur,light){
 const rng=motionRandom(grid.motionSeed+':digital'),chars='01アカサタナハマヤラワ<>/{}',out=[];
 for(let col=0;col<COLS;col++){
  const cells=grid.filter(c=>c.col===col&&c.level);if(!cells.length)continue;
  const period=round(2.6+rng()*5.2),delay=round(rng()*period),dir=col%5===0?-1:1,x=X+col*P+6;
  let glyphs='';const n=5+Math.floor(rng()*5);
  for(let i=0;i<n;i++){const c=cells[i%cells.length],ch=chars[Math.floor(rng()*chars.length)];glyphs+=text(0,-i*14*dir,ch,11,i===0?(light?'#0e7447':'#e0ffe6'):t.palette[Math.max(2,c.level)],'text-anchor="middle" opacity="'+round(1-i/(n+1))+'" font-weight="'+(i===0?'bold':'normal')+'"');}
  out.push('<g transform="translate('+x+' 0)"><g><animateTransform attributeName="transform" type="translate" values="0 '+(dir===1?25:195)+';0 '+(dir===1?285:-75)+'" dur="'+period+'s" begin="-'+delay+'s" repeatCount="indefinite"/>'+glyphs+'</g></g>');
 }
 return out.join('');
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

const pathFrom=p=>p.map((v,i)=>`${i?'L':'M'}${v.x} ${v.y}`).join(' ');
function baseGrid(grid,t,dur,kind,light){return grid.map(c=>{if(c.future)return '';const f=kind==='muncher'&&c.level?`<circle cx="${cx(c)}" cy="${cy(c)}" r="${2+c.level*.8}" fill="${t.palette[c.level]}">${fade(phase(c),dur)}</circle>`:rect(X+c.col*P,Y+c.row*P,S,S,light&&!c.level?'#e4e9ee':t.palette[c.level],`rx="2" opacity="${c.level?1:'.85'}"`);if(kind==='muncher'&&c.level)return rect(X+c.col*P,Y+c.row*P,S,S,light?'#e9e4f1':'#222335','rx="2"')+f;if(!c.level||['city','garden','matrix'].includes(kind))return f;return `<g>${f}${fade(phase(c),dur)}</g>`;}).join('');}
function spark(x,y,t,dur,f){return `<g>${appear(f,dur)}<path d="M${x-5} ${y}h10 M${x} ${y-5}v10" stroke="${t.accent}" stroke-width="1.2" stroke-linecap="round"/>${circle(x+5,y-4,1.2,t.accent)}${circle(x-5,y+4,1,t.accent)}</g>`;}
function snake(grid,t,dur){const p=points(grid),path=pathFrom(p);let out='';const spacing=clamp(11*dur*.9/Math.max(1,p.at(-1).dist),.025,.35);for(let i=6;i>=1;i--)out+=`<g opacity="${round(1-i*.075)}">${move(path,dur,-(dur-i*spacing))}${rect(-6.6,-6.6,13.2,13.2,i%2?'#39b875':'#50ca7f','rx="4" stroke="#0c3924" stroke-width=".8"')}</g>`;return out+`<g>${move(path,dur,0,'auto')}${rect(-9,-8,18,16,'#8af5b0','rx="5" stroke="#e2ffe7" stroke-width="1.2"')}${circle(3,-3,1.7,'#0c3120')}${circle(3,3,1.7,'#0c3120')}<path d="M9 0h5l3 -2m-3 2 3 2" fill="none" stroke="#fa8e91" stroke-width="1.5" stroke-linecap="round"/></g>`;}
function muncher(grid,t,dur){const path=pathFrom(points(grid));const ghosts=[['#d18bff',.55],['#ff898e',1.15],['#79d6f6',1.75]].map(([color,delay])=>`<g>${move(path,dur,-(dur-delay))}<path d="M-7 7V-1a7 7 0 0 1 14 0V7l-4-3-3 3-3-3z" fill="${color}" stroke="#16172c" stroke-width="1.2"/>${circle(-2,-1,2,'#fff')}${circle(3,-1,2,'#fff')}${circle(-1.2,-1,1,'#243045')}${circle(3.8,-1,1,'#243045')}</g>`).join('');return ghosts+`<g>${move(path,dur,0,'auto')}<path fill="#ffdc69" stroke="#fff1a6" stroke-width=".8" d="M0 0L8 -5A9 9 0 1 0 8 5Z"><animate attributeName="d" values="M0 0L8 -5A9 9 0 1 0 8 5Z;M0 0L9 -1A9 9 0 1 0 9 1Z;M0 0L8 -5A9 9 0 1 0 8 5Z" dur=".32s" repeatCount="indefinite"/></path>${circle(0,-4,1.2,'#2d2935')}</g>`;}
function knight(grid,t,dur){const path=pathFrom(points(grid));const enemies=grid.filter(c=>c.level>=3&&c.col%2===0).map(c=>`<g>${fade(phase(c),dur)}<path d="M${cx(c)-5} ${cy(c)+4}v-5l2-4h6l2 4v5z" fill="#d299ff" stroke="#291a44" stroke-width=".8"/>${circle(cx(c)-2,cy(c)-1,1,'#241a36')}${circle(cx(c)+2,cy(c)-1,1,'#241a36')}</g>`).join('');return enemies+`<g>${move(path,dur)}<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur=".35s" repeatCount="indefinite"/><path d="M-9 -2l-5 11 10-3z" fill="#d482b4"/><path d="M-5 4l-2 8h5l3-6 3 6h5L6 4z" fill="#979ebd" stroke="#2a2544" stroke-width="1"/><path d="M-7 -12h12l4 5v9H-8V-7z" fill="#d8e4f3" stroke="#4c5270" stroke-width="1.2"/><path d="M-6 -5h13v4H-6z" fill="#45415c"/><path d="M-4 -4h2m3 0h2" stroke="#fff" stroke-width="1.4"/><path d="M-10 1l5 1v7l-5 3-5-3V2z" fill="#a17ed4" stroke="#eac9ff" stroke-width="1"/><g transform="translate(7 4)"><g><animateTransform attributeName="transform" type="rotate" values="-18;55;-18" dur=".55s" repeatCount="indefinite"/><path d="M0 3V-13l2-4 2 4V3z" fill="#e7f3ff" stroke="#9db4d3" stroke-width=".7"/><path d="M-4 2h12M2 2v5" stroke="#e9b86e" stroke-width="2" stroke-linecap="round"/></g></g></g></g>`;}
function miner(grid,t,dur){const path=pathFrom(points(grid));const gems=grid.filter(c=>c.level>=2&&c.col%2===0).map(c=>`<g>${appear(phase(c),dur)}<path d="M${cx(c)} ${cy(c)-5}l5 4-5 6-5-6z" fill="${t.palette[c.level]}" stroke="#d7f8ff" stroke-width=".75"/>${circle(cx(c)+5,cy(c)-5,1.3,'#fff')}</g>`).join('');return gems+`<g>${move(path,dur)}<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur=".4s" repeatCount="indefinite"/><path d="M-5 3h10v9h-4l-1-5-1 5h-4z" fill="#a8c5df"/><path d="M-6 -2h12v7H-6z" fill="#e29a61" stroke="#342c28" stroke-width=".8"/>${circle(3,0,1.1,'#242a33')}<path d="M-9 -4h18v3H-9zM-7 -4v-5q7-5 14 0v5z" fill="#efbc66" stroke="#81572d" stroke-width="1"/>${rect(0,-8,5,4,'#effeff','rx="1"')}${rect(-6,4,12,3,'#47798e','rx="1"')}<g transform="translate(8 3)"><g><animateTransform attributeName="transform" type="rotate" values="-65;35;-65" dur=".55s" repeatCount="indefinite"/><path d="M0 5L0 -13" stroke="#aa8052" stroke-width="2.7"/><path d="M-8 -12Q0 -19 8 -12L5 -10Q0 -14 -5 -10Z" fill="#c1e8f5" stroke="#597e8f" stroke-width=".8"/></g></g></g></g>`;}
function garden(grid,t,dur){return grid.filter(c=>c.level).map(c=>{const x=cx(c),y=cy(c),h=4+c.level*1.7,f=phase(c);const color=c.level===4?'#f5b3d0':c.level===3?'#c3edac':'#81d893';return `<g transform="translate(${x} ${y+5})"><g>${anim('opacity','0;0;1;1;0',`0;${round(f)};${round(f+.065)};.96;1`,dur)}<animateTransform attributeName="transform" type="scale" values="0.1 0.1;0.1 0.1;1 1;1 1;0.1 0.1" keyTimes="0;${round(f)};${round(f+.065)};.96;1" dur="${dur}s" repeatCount="indefinite"/><path d="M0 0V-${h}M0 -3q-5 -5-6 -2q2 5 6 3M0 -4q5 -5 6 -2q-2 5 -6 3" stroke="#7ece90" fill="#55a96d" stroke-width=".85"/>${c.level>=3?Array.from({length:5},(_,i)=>circle(round(Math.cos(i*2*Math.PI/5)*3),round(-h+Math.sin(i*2*Math.PI/5)*3),2.3,color)).join('')+circle(0,-h,1.7,'#ffe1a2'):circle(0,-h,2.1,color)}</g></g>`;}).join('');}
const effects={snake,muncher,knight,miner,city:cityPro,express:expressPro,garden:(g,t,d)=>garden(g,t,d)+fireflies(g,t,d),matrix:matrixPro,singularity:singularityPro};
export function renderSVG(raw,options={}){
 const key=Object.hasOwn(THEMES,options.theme)?options.theme:'snake',t=THEMES[key],dur=duration(t,options),grid=normalizeData(raw,options.end),light=options.mode==='light',bg=light?'#f9fbfd':'#0b1018',ink=light?'#293649':'#e8eef7',muted=light?'#5b6879':'#8a9ab1';const username=String(options.username||'sample').slice(0,80),total=grid.reduce((n,c)=>n+c.count,0),active=grid.filter(c=>c.level).length;
 const monthStarts=grid.filter(c=>c.row===0&&(c.col===0||c.date.slice(5,7)!==grid[(c.col-1)*7]?.date.slice(5,7)));
 const labels=monthStarts.filter((c,i)=>!(i===0&&monthStarts[1]?.col<3)).map(c=>text(X+c.col*P,40,new Date(c.date+'T00:00:00Z').toLocaleString('en',{month:'short',timeZone:'UTC'}),9,muted)).join('');
 grid.motionSeed=String(options.seed??'default')+':'+username+':'+grid[0].date+':'+grid.map(c=>c.level).join('');
 const rng=motionRandom(grid.motionSeed+':'+key);
 if(['snake','muncher','knight','miner'].includes(key))points(grid,key);
 else if(key==='garden')for(const c of grid)c.visit=.035+rng()*.73;
 else if(key==='singularity')for(const c of grid)c.visit=.025+rng()*.235;
 const graph=baseGrid(grid,t,dur,key,light);let fx=effects[key](grid,t,dur,light);if(['snake','muncher','knight','miner'].includes(key))fx=impacts(grid,t,dur)+fx;if(key==='matrix')fx=fx.replace(/<g clip-path="url\(#calendarClip\)">/g,'<g>'); // clipping applied to the complete effect, in user space
 const frame=options.frame!==false;
 return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title description"><title id="title">${xml(t.name)} · ${xml(username)}</title><desc id="description">${xml(t.desc)} ${total} contributions on ${active} active days. Animated calendar.</desc><defs><clipPath id="frame"><rect width="${W-2}" height="${H-2}" x="1" y="1" rx="12"/></clipPath><clipPath id="calendarClip"><rect x="${X-10}" y="${Y-5}" width="${COLS*P+14}" height="${ROWS*P+10}"/></clipPath></defs><g clip-path="url(#frame)"><rect width="${W}" height="${H}" rx="12" fill="${bg}"/>${worldBackdrop(key,t,light)}${frame?`<rect x=".5" y=".5" width="${W-1}" height="${H-1}" rx="12" fill="none" stroke="${light?'#d7dfe9':'#263344'}"/>`:''}${text(X,23,t.name.toUpperCase(),12,ink,'font-weight="bold" letter-spacing="1.3"')}${text(W-X,23,`${username} / ${total.toLocaleString('en-US')} contributions`,10,muted,'text-anchor="end"')}${labels}${['M','W','F'].map((s,i)=>text(14,Y+(i*2+1)*P+10,s,9,muted,'text-anchor="middle"')).join('')}<g opacity="${['city','garden','matrix','singularity'].includes(key)?'.36':'1'}">${graph}</g><g ${key==='matrix'?'clip-path="url(#calendarClip)"':''}>${fx}</g>${text(X,207,`${active} active days · ${t.tag}`,10,muted)}${text(W-X-78,207,'Less',9,muted,'text-anchor="end"')}${t.palette.map((color,i)=>rect(W-X-70+i*13,197,10,10,light&&i===0?'#e4e9ee':color,'rx="2"')).join('')}${text(W-X,207,'More',9,muted,'text-anchor="start"')}</g></svg>`;
}
