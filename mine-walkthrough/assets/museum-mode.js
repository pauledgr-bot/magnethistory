/* © 2026 Paul Ledger — Magnet History. Museum Mode prototype, not production. */
(function(){
'use strict';
const WALK_SPEED=1.45, IDLE_MS=120000, STEP=.85;
const state={active:false,graph:null,path:[],target:null,phase:'idle',timer:0,visits:0,level:-1,seen:new Set(),levelSeen:new Set(),lastInput:performance.now(),auto:true,recordSeen:new Set(),rides:0};
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const pos=()=>[player.x,player.z];
const yawTo=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1]);
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const safe=(geom,p)=>inside(geom,p[0],p[1],PLAYER+.04);
function clearLine(geom,a,b){
 const n=Math.max(1,Math.ceil(dist(a,b)/.23));
 for(let i=0;i<=n;i++){const t=i/n;if(!safe(geom,[mix(a[0],b[0],t),mix(a[1],b[1],t)]))return false}
 return true;
}
// Sample existing centre-lines and walkable stope approaches; link only
// physically clear neighbouring samples, never inferred vertical connections.
function graphFor(geom){
 const nodes=[],buckets=new Map(),cell=1.5;
 const bucket=p=>[Math.floor(p[0]/cell),Math.floor(p[1]/cell)];
 function neighbours(p,r=1){const [x,z]=bucket(p),out=[];for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)out.push(...(buckets.get((x+i)+','+(z+j))||[]));return out}
 function add(p){
  if(!safe(geom,p))return;
  if(neighbours(p).some(i=>dist(nodes[i].p,p)<.16))return;
  const i=nodes.length;nodes.push({p,edges:[]});const key=bucket(p).join(',');if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i);
 }
 for(const [a,b] of [...geom.seg,...stopeCaps(geom)]){const n=Math.max(1,Math.ceil(dist(a,b)/STEP));for(let i=0;i<=n;i++)add([mix(a[0],b[0],i/n),mix(a[1],b[1],i/n)])}
 add(geom.landing);
 for(let i=0;i<nodes.length;i++)for(const j of neighbours(nodes[i].p)){
  if(j<=i||dist(nodes[i].p,nodes[j].p)>1.48||!clearLine(geom,nodes[i].p,nodes[j].p))continue;
  nodes[i].edges.push(j);nodes[j].edges.push(i)
 }
 return {nodes,geom,neighbours}
}
function reachable(graph,start){
 const {nodes,geom}=graph;
 const seeds=graph.neighbours(start,3).map(i=>({i,d:dist(start,nodes[i].p)})).filter(a=>a.d<=3.6).sort((a,b)=>a.d-b.d).filter(a=>clearLine(geom,start,nodes[a.i].p)).slice(0,4);
 const parent=new Map(),depth=new Map(),queue=[];
 for(const {i,d} of seeds){parent.set(i,-1);depth.set(i,d);queue.push(i)}
 for(let k=0;k<queue.length;k++){const i=queue[k];for(const j of nodes[i].edges){if(parent.has(j))continue;parent.set(j,i);depth.set(j,depth.get(i)+dist(nodes[i].p,nodes[j].p));queue.push(j)}}
 function route(i){if(!parent.has(i))return [];let path=[];for(let j=i;j!==-1;j=parent.get(j))path.push(nodes[j].p);return path.reverse()}
 return {queue,depth,route}
}
const style=document.createElement('style');
style.textContent=`
#museumControls{position:fixed;right:18px;bottom:72px;z-index:80;display:flex;align-items:center;gap:9px;padding:7px 9px;border:1px solid #82715b;background:#171a18ed;border-radius:6px;max-width:calc(100vw - 24px);flex-wrap:wrap}
#museumControls label{font-size:12px;white-space:nowrap;display:flex;align-items:center;gap:5px}
#museumControls button{padding:7px 12px}
#museumStatus{position:fixed;top:16%;left:50%;transform:translateX(-50%);z-index:30;background:#131714e9;border:1px solid #927e60;padding:8px 18px;text-align:center;max-width:90vw;pointer-events:none;color:#f5e5c7;font-size:clamp(14px,1.6vw,22px);border-radius:4px}
#museumExhibit{position:fixed;z-index:35;left:50%;bottom:14%;transform:translateX(-50%);width:min(820px,90vw);max-height:58vh;overflow:auto;padding:18px 24px;background:#131714f2;border:1px solid #bda37b;border-radius:6px;box-shadow:0 10px 40px #0008;pointer-events:none;font-size:clamp(14px,1.7vw,21px);line-height:1.4}
#museumExhibit h4{font:normal clamp(23px,3vw,34px) Georgia,serif;color:#f2d49f;margin:4px 0 10px}
#museumExhibit p{margin:8px 0}
#museumExhibit .source,#museumExhibit .note,#museumExhibit .meta{font-size:.77em;color:#c5c0ad}
#museumExhibit img{max-width:45%;max-height:36vh;object-fit:contain;float:left;margin:0 18px 8px 0}
#museumExhibit a{color:inherit}
#museumExhibit[hidden],#museumStatus[hidden]{display:none}
@media(max-width:600px){#museumControls{bottom:64px;right:5px}#museumStatus{top:24%}#museumExhibit{bottom:16%;padding:12px}}
`;
document.head.append(style);
const controls=document.createElement('div');controls.id='museumControls';controls.innerHTML='<button id="museumToggle" class="primary">Start Museum Mode</button><label><input type="checkbox" id="museumIdle" checked> Start after 2 min idle</label>';document.body.append(controls);
const status=document.createElement('div');status.id='museumStatus';status.hidden=true;status.setAttribute('role','status');document.body.append(status);
const exhibit=document.createElement('div');exhibit.id='museumExhibit';exhibit.hidden=true;document.body.append(exhibit);
const button=$('museumToggle');
const announce=t=>{status.textContent=t;status.hidden=false};
function hideExhibit(){exhibit.hidden=true;exhibit.replaceChildren()}
function showExhibit(){
 const num=levels[current].level,records=archiveData.records;
 let options=records.filter(r=>r.levels.includes(num)&&!state.recordSeen.has(r.title));
 if(!options.length)options=records.filter(r=>!r.levels.length&&!state.recordSeen.has(r.title));
 if(!options.length){state.recordSeen.clear();options=records.filter(r=>r.levels.includes(num)||!r.levels.length)}
 // Occasionally show an original archival photograph, with original caption / credit.
 if(archiveData.photos.length&&Math.random()<.24){
  exhibit.innerHTML=photoCard(pick(archiveData.photos));
 }else if(options.length){const r=pick(options);state.recordSeen.add(r.title);exhibit.innerHTML=recCard(r)}
 else {exhibit.innerHTML='<h4>Historical reconstruction</h4><p>Selected routes traced from surviving mine plans. Tunnel interiors and equipment are illustrative.</p>'}
 exhibit.hidden=false;announce('From the historical record · not an exact incident location');
 state.phase='exhibit';state.timer=18;
}
function clearWalk(){keys.clear();walking=false;dragging=false;resetSteps()}
function stop(message=''){
 state.active=false;state.phase='idle';state.path=[];state.target=null;hideExhibit();clearWalk();status.hidden=true;
 button.textContent='Start Museum Mode';state.lastInput=performance.now();
 if(message){announce(message);setTimeout(()=>{if(!state.active)status.hidden=true},5000)}
}
function start(){
 if(state.active||ride||historyOpen||ventMode)return;
 const welcome=!started;
 if(paused&&!welcome)return;
 if(welcome){
  // A click may enable audio; idle startup must not rely on audio autoplay.
  started=true;paused=false;$('start').classList.add('hidden');updateHUD();
 }
 if(document.pointerLockElement)document.exitPointerLock();
 clearWalk();lamp=true;$('lampToggle').textContent='Lamp L';
 state.active=true;state.level=-1;state.phase='choose';state.visits=0;state.path=[];state.target=null;
 button.textContent='Stop Museum Mode';announce('Museum Mode · automatic underground exploration');
}
button.onclick=()=>{if(state.active)stop();else{if(ride||historyOpen||ventMode||(started&&paused)){announce('Resume normal exploration before starting Museum Mode.');return}if(!sound)enableSound();start()}};
$('museumIdle').onchange=e=>{state.auto=e.target.checked;state.lastInput=performance.now()};
function activity(e){
 if(e.target?.closest?.('#museumControls'))return;
 state.lastInput=performance.now();
 if(state.active)stop(ride?'Museum Mode stopped · cage will finish its journey':'Manual control restored');
}
document.addEventListener('pointerdown',activity,true);document.addEventListener('keydown',activity,true);document.addEventListener('wheel',activity,true);
document.addEventListener('pointermove',e=>{if(Math.abs(e.movementX||0)+Math.abs(e.movementY||0)>3)activity(e)},true);
setInterval(()=>{
 if(state.auto&&!state.active&&!ride&&!historyOpen&&!ventMode&&(!started||!paused)&&!document.hidden&&performance.now()-state.lastInput>=IDLE_MS)start()
},1000);
function nextLevel(){
 const all=levels.map((l,i)=>i).filter(i=>i!==current);
 let candidates=all.filter(i=>!state.levelSeen.has(i));
 if(!candidates.length){state.levelSeen.clear();state.levelSeen.add(current);candidates=all}
 // The original cage serves Levels 4–16 only. Upper levels are a separate selection.
 const viaCage=candidates.filter(i=>!levels[i].noCage&&!levels[current].noCage);
 if(viaCage.length&&state.levelSeen.size<13&&Math.random()<.85)candidates=viaCage;
 const stopeLevels=candidates.filter(i=>geometry[i].stopes.length);
 if(stopeLevels.length&&Math.random()<.75)candidates=stopeLevels;
 return pick(candidates);
}
function beginTransfer(i,reason){
 clearWalk();state.target={kind:'transfer',level:i};state.timer=5;state.phase='transfer';
 announce(reason+' · changing to No. '+levels[i].level+' via level selector (not a cage ride)');
}
function routeTo(i,kind,label,reached,extra={}){
 state.path=reached.route(i);state.target={kind,label,...extra};state.phase='walk';announce(label);
}
function choose(){
 if(state.level!==current){
  state.level=current;state.graph=graphFor(g);state.seen.clear();state.visits=0;state.levelSeen.add(current);
 }
 const reached=reachable(state.graph,pos()),nodes=state.graph.nodes;
 if(!reached.queue.length){beginTransfer(nextLevel(),'No connected route from this position');return}
 if(state.visits>=(current===portalLevel?1:2)){
  const i=nextLevel();
  if(levels[i].noCage||levels[current].noCage){beginTransfer(i,'Upper-level reconstruction');return}
  const station=reached.queue.filter(j=>dist(nodes[j].p,g.landing)<.6).sort((a,b)=>dist(nodes[a].p,g.landing)-dist(nodes[b].p,g.landing))[0];
  if(station!==undefined){routeTo(station,'cage','Returning to the main shaft · cage to No. '+levels[i].level,reached,{level:i});return}
  beginTransfer(i,'Shaft approach not connected in this reconstruction');return
 }
 for(const s of (g.stopes||[]).filter(s=>!state.seen.has(s.id))){
  const options=reached.queue.filter(i=>stopeDistance(s,...nodes[i].p)<.8&&stopeRiseFor(s,...nodes[i].p)>1);
  if(options.length){options.sort((a,b)=>stopeRiseFor(s,...nodes[b].p)-stopeRiseFor(s,...nodes[a].p));
   state.seen.add(s.id);routeTo(options[0],'stope','Walking to '+s.name,reached,{stope:s});return}
 }
 // Prefer a walk towards a modelled drill station when reachable, but stop clear of equipment.
 const drills=(g.drills||[]).filter(d=>d.view&&!state.seen.has(d));
 for(const d of drills){
  const options=reached.queue.filter(i=>dist(nodes[i].p,[d.view[0],d.view[2]])<1.5&&dist(pos(),nodes[i].p)>5);
  if(options.length){state.seen.add(d);routeTo(pick(options),'face','Exploring an illustrative working face',reached,{look:[d.x,d.z]});return}
 }
 let options=reached.queue.filter(i=>reached.depth.get(i)>20&&reached.depth.get(i)<105&&!state.seen.has(i));
 if(!options.length)options=reached.queue.filter(i=>reached.depth.get(i)>5&&!state.seen.has(i));
 if(!options.length){state.visits=2;return}
 const i=pick(options);state.seen.add(i);routeTo(i,'explore','Exploring No. '+levels[current].level+' Level',reached);
}
function approachAngle(goal,dt,rate=.95){const a=angle(player.yaw,goal);player.yaw+=clamp(a,-rate*dt,rate*dt);return Math.abs(a)}
function approachPitch(goal,dt){player.pitch+=clamp(goal-player.pitch,-.47*dt,.47*dt)}
function arrived(){
 clearWalk();let t=state.target;
 if(t.kind==='cage'){
  if(nearCage()){state.phase='ride';state.rides++;announce('Entering cage · No. '+levels[t.level].level+' Level');startRide(t.level);if(!ride)beginTransfer(t.level,'Cage unavailable')}
  else beginTransfer(t.level,'Shaft approach incomplete');
  return
 }
 state.visits++;state.phase='look';state.timer=t.kind==='stope'?12:7;state.lookBase=t.look?yawTo(pos(),t.look):player.yaw;
 if(t.kind==='stope')announce(t.stope.name+' · illustrative chamber · '+t.stope.source+' · '+t.stope.note);
 else announce(t.kind==='face'?'Illustrative working face · equipment and miner placement representative':'No. '+levels[current].level+' · selected reconstructed passages');
}
function drive(dt){
 if(!state.path.length){arrived();return}
 // Only shorten paths when the entire shortcut remains in the walkable model.
 let a=pos();while(state.path.length>1&&dist(a,state.path[0])<.08)state.path.shift();
 for(let i=Math.min(4,state.path.length-1);i>0;i--)if(dist(a,state.path[i])<4&&clearLine(g,a,state.path[i])){state.path.splice(0,i);break}
 const p=state.path[0],d=dist(a,p);
 if(d<.055){state.path.shift();return}
 const heading=yawTo(a,p),turn=approachAngle(heading,dt,1.25);approachPitch(.015,dt);
 if(turn>.22){walking=false;return}
 const speed=Math.min(d,WALK_SPEED*dt);
 const b=[a[0]+(p[0]-a[0])*speed/d,a[1]+(p[1]-a[1])*speed/d];
 if(!clearLine(g,a,b)){state.path=[];state.phase='choose';state.visits=2;walking=false;return}
 player.x=b[0];player.z=b[1];player.walked+=speed;headBob+=speed*8.7;walking=true;stepIdle=0;deltaSound+=speed;
 if(deltaSound>=stepTarget){deltaSound-=stepTarget;stepSound(false);stepTarget=.72+(.5-Math.random())*.1}
}
const manualMove=move;
move=function(dt){
 if(!state.active){manualMove(dt);return}
 if(ride)return;
 if(paused||ventMode||historyOpen){stop();return}
 if(state.phase==='ride'){state.phase='choose';state.level=-1}
 if(state.phase==='choose'){choose();return}
 if(state.phase==='walk'){drive(dt);return}
 walking=false;
 if(state.phase==='look'){
  state.timer-=dt;const t=state.target,up=t.kind==='stope';
  approachAngle(state.lookBase+Math.sin(state.timer*.35)*.42,dt,.65);
  approachPitch(up?1.18+Math.sin(state.timer*.6)*.13:t.kind==='face'?-.12:.13*Math.sin(state.timer),dt);
  if(state.timer<=0)showExhibit();return
 }
 if(state.phase==='exhibit'){
  state.timer-=dt;approachPitch(0,dt);
  if(state.timer<=0){hideExhibit();state.phase='choose'}return
 }
 if(state.phase==='transfer'){
  state.timer-=dt;if(state.timer<=0){
   spawn(state.target.level,false);state.level=-1;state.phase='choose';clearWalk()
  }
 }
};
// For repeatable development diagnostics, only exposed on this prototype page.
window.museumDiagnostics=()=>({active:state.active,phase:state.phase,level:levels[current].level,path:state.path.length,rides:state.rides,visits:state.visits,seenLevels:[...state.levelSeen].map(i=>levels[i].level),position:pos(),valid:safe(g,pos())});
window.museumGraphAudit=()=>{
 return geometry.map((geom,i)=>{
  const graph=graphFor(geom),start=[geom.landing[0]+geom.heading[0]*1.15,geom.landing[1]+geom.heading[1]*1.15],r=reachable(graph,start);
  return {level:levels[i].level,nodes:graph.nodes.length,reachable:r.queue.length,cage:r.queue.some(j=>dist(graph.nodes[j].p,geom.landing)<.6),stopes:(geom.stopes||[]).map(s=>({id:s.id,reachable:r.queue.some(j=>stopeDistance(s,...graph.nodes[j].p)<.8&&stopeRiseFor(s,...graph.nodes[j].p)>1)}))};
 })
};
})();
