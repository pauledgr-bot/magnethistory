/* © 2026 Paul Ledger — Magnet History. Isolated interpretive engineering studies.
   Sources: Mines report 1914 p32; Advocate 20 Dec 1932 p8; auction lots 316,318,358,360;
   Nye GSB33 (1923) pp161,165. No new surveyed coordinates or tunnel connectivity. */
let engineeringStudy=null;
const engineeringStudies=[
 {id:'winder',level:4,name:'No. 4 · winding chamber',source:'Mines report 1914, p. 32 · 1940 auction lot 318',note:'Chamber recorded on No. 4. Exact position, dimensions and association with the auction winch are unverified. This is a separate interpretation.',details:'Salisbury’s Foundry double-drum steam winch converted to electricity; 66 × 22 inch drums, 6 ft spur wheel, 2,500 ft wire rope. Frames, drive, cable routing and room layout are representative.'},
 {id:'pump',level:10,name:'No. 10 · pumping chamber',source:'Advocate, 20 Dec 1932, p. 8 · 1940 auction lots 358, 360',note:'Two pumps reported in the No. 10 pump chamber in 1932. Exact chamber position, dimensions and pump identities are unknown.',details:'Two representative Kelly & Lewis six-stage pump units with flanged pipework, motor housings and switchgear, based on auction descriptions: 6 in pumps, 175 HP electric motors, 15,000 gal/hour and approximately 900 ft lift. Arrangement and dimensions besides recorded specifications are illustrative.',url:'https://trove.nla.gov.au/newspaper/article/67989930'},
 {id:'trucks',level:null,name:'Mining trucks and ore handling',source:'1940 auction lot 316 · Nye 1923, GSB33 pp. 161, 165',note:'Separate example of underground ore handling; no specific location or chute design is verified. The display track is 20 inches (508 mm) gauge.',details:'Catalogue: 40 steel end-tipping mining trucks, one-third cubic yard capacity (0.255 m³), flanged wheels and axles. Body proportions and loading chute are representative; Nye reports that first- and second-class ores were trucked separately.'}
];
let enterEngineeringStudy=()=>false;
if(typeof gl!=='undefined'&&gl){
 const originalInside=inside, originalSpawn=spawn, originalHUD=updateHUD,originalVent=enterVentStudy,originalSeparate=enterSeparateStope,originalReset=resetLanding,originalRailTimber=railAndTimber;
 const room={xmin:-3.9,xmax:3.9,zmin:-6.4,zmax:5.0,h:3.35};
 let blockers=[];
 function obstacle(x,z,w,d){blockers.push({x,z,w,d})}
 inside=function(gg,x,z,margin=0){
  if(!gg.engineering)return originalInside(gg,x,z,margin);
  const m=margin;return x>=room.xmin+.23+m&&x<=room.xmax-.23-m&&z>=room.zmin+.23+m&&z<=room.zmax-.23-m&&(m<=0||!blockers.some(b=>Math.abs(x-b.x)<b.w/2+m&&Math.abs(z-b.z)<b.d/2+m));
 };
 function leaveEngineering(){engineeringStudy=null;blockers=[]}
 spawn=function(...args){leaveEngineering();return originalSpawn(...args)};
 enterVentStudy=function(...args){leaveEngineering();return originalVent(...args)};
 enterSeparateStope=function(...args){leaveEngineering();return originalSeparate(...args)};
 resetLanding=function(){if(g.engineering){player.x=g.landing[0];player.z=g.landing[1];player.yaw=g.startYaw;player.pitch=-.1;resetSteps();updateHUD();drawMap();return}return originalReset()};
 updateHUD=function(){originalHUD();if(!engineeringStudy)return;
  $('levelName').textContent=engineeringStudy.name;$('levelInfo').textContent='Independent historical interpretation · not a mapped location';$('sourcePlan').textContent=engineeringStudy.source;
  $('mapTitle').textContent='Engineering study · local layout only';$('return').textContent='Return to study start · R';$('cageButton').classList.add('hidden');
 };
 // Tubes, cast flange rings, bolted joints and forged fittings.
 function tube(m,a,b,r,mat=3,n=22){metalLink(m,a,b,r,r,mat,n)}
 function flange(m,a,b,r){tube(m,a,b,r,3.25,24);const axis=norm(sub(b,a)),u=norm(cross(axis,Math.abs(axis[1])>.85?[1,0,0]:[0,1,0])),v=cross(axis,u);for(let i=0;i<8;i++){let t=i*TAU/8,q=a.map((x,k)=>x+.78*r*(u[k]*Math.cos(t)+v[k]*Math.sin(t)));tube(m,q.map((x,k)=>x-axis[k]*.019),q.map((x,k)=>x+axis[k]*(Math.hypot(...sub(b,a))+.019)),.025,3,6)}}
 function pipe(m,pts,r=.08){for(let i=1;i<pts.length;i++){tube(m,pts[i-1],pts[i],r);let p=pts[i];if(i<pts.length-1){let a=p.map((x,k)=>x-.035*norm(sub(p,pts[i-1]))[k]);flange(m,a,p,r*1.45)}}}
 function handwheel(m,p,r=.16,axis=[0,1,0]){const u=norm(cross(axis,Math.abs(axis[1])>.85?[1,0,0]:[0,1,0])),v=cross(axis,u),q=t=>p.map((a,k)=>a+r*(Math.cos(t)*u[k]+Math.sin(t)*v[k]));for(let i=0;i<20;i++)tube(m,q(i*TAU/20),q((i+1)*TAU/20),.020,8,8);for(let i=0;i<4;i++)tube(m,p,q(i*TAU/4),.017,3,8)}
 function motor(m,x,y,z,r,len){tube(m,[x-len/2,y,z],[x+len/2,y,z],r,16);for(let k=0;k<12;k++){const a=k*TAU/12,yy=y+Math.sin(a)*(r+.025),zz=z+Math.cos(a)*(r+.025);tube(m,[x-len*.39,yy,zz],[x+len*.39,yy,zz],.025,3,8)}for(let side of [-1,1])flange(m,[x+side*(len/2-.034),y,z],[x+side*(len/2+.034),y,z],r*1.05);m.box(x,y+r+.12,z,.3,.22,.26,3);m.box(x,y-r-.025,z,len*.73,.11,r*1.3,3)}
 function base(m,x,z,w,d){m.box(x,.12,z,w,.24,d,19);m.box(x,.28,z,w-.09,.08,d-.09,3);for(const a of [-1,1])for(const b of [-1,1])tube(m,[x+a*(w/2-.12),.28,z+b*(d/2-.12)],[x+a*(w/2-.12),.35,z+b*(d/2-.12)],.035,3.25,6)}
 function lampAt(m,x,z){fixedMineLamp(m,g,x,z,2.45,3.00,.95,[x<0?1:-1,0],.55)}
 function cabinet(m,x,z){m.box(x,.89,z,.79,1.63,.48,16);m.box(x,1.42,z+.25,.64,.42,.035,3);for(let k=0;k<3;k++){let xx=x+(k-1)*.18;tube(m,[xx,1.45,z+.27],[xx,1.45,z+.285],.061,7,18);m.box(xx,1.42,z+.294,.012,.065,.013,3,.12)}for(let i=0;i<3;i++){m.box(x+(i-1)*.17,1.01,z+.27,.07,.10,.055,3.25)}pipe(m,[[x-.25,1.72,z],[x-.25,2.3,z],[x-.25,2.3,z-.45]],.032);obstacle(x,z,.79,.52)}
 function rockRoom(m){
  const {xmin:a,xmax:b,zmin:c,zmax:d,h}=room;
  const meshWall=(f,wa,ha,n,mat=0)=>{const nx=Math.ceil(wa/.56),ny=Math.ceil(ha/.56),p=(i,j)=>f(i/nx,j/ny);for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)m.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),mat,n)};
  const wave=(u,v)=>.07*Math.sin(u*33+v*25)+.045*Math.sin(u*83-v*39);
  meshWall((u,v)=>[a+wave(u,v),v*h,c+(d-c)*u],d-c,h,[1,0,0]);meshWall((u,v)=>[b-wave(u,v),v*h,c+(d-c)*u],d-c,h,[-1,0,0]);
  meshWall((u,v)=>[a+(b-a)*u,v*h,c+wave(u,v)],b-a,h,[0,0,1]);meshWall((u,v)=>[a+(b-a)*u,v*h,d-wave(u,v)],b-a,h,[0,0,-1]);
  meshWall((u,v)=>{const x=a+(b-a)*u,z=c+(d-c)*v;return [x,floorY(x,z),z]},b-a,d-c,[0,1,0],1);
  meshWall((u,v)=>[a+(b-a)*u,h+wave(u,v),c+(d-c)*v],b-a,d-c,[0,-1,0]);
  for(let z of [-5.65,-2.55,.55,3.65]){
   for(let x of [-3.54,3.54])roughTimber(m,[x,0,z],[x,3.11,z],.30,.29);
   roughTimber(m,[-3.67,3.13,z],[3.67,3.13,z],.35,.32);
   for(let side of [-1,1])roughTimber(m,[side*3.51,2.5,z],[side*2.92,3.12,z],.18,.18);
  }
  lampAt(m,-2.75,-2.55);lampAt(m,2.75,0.55);
 }
 // Spare wire rope and small lubricant tin: examples of documented mine stock,
 // not exact catalogue items or established underground storage positions.
 function ropeCoil(m,x,z){
  for(let i=0;i<96;i++){const point=k=>{let a=k*TAU/24,r=.27+.013*k/24;return [x+Math.cos(a)*r,.055+.012*k/24,z+Math.sin(a)*r]};tube(m,point(i),point(i+1),.013,3,6)}
 }
 function oilTin(m,x,z){tube(m,[x,.03,z],[x,.24,z],.10,3,16);tube(m,[x,.24,z],[x,.26,z],.104,3.25,16);tube(m,[x,.26,z],[x,.30,z],.033,3,12);tube(m,[x-.045,.27,z],[x+.07,.37,z],.009,3,8)}
 function winder(m){
  ropeCoil(m,-3.12,2.45);oilTin(m,-3.18,1.75);
  base(m,0,-2.2,5.45,2.65);obstacle(0,-2.2,5.45,2.65);
  const yy=1.23,zz=-2.2; tube(m,[-2.56,yy,zz],[2.56,yy,zz],.09,3.25);
  for(let x of [-.68,.68]){
   const l=x-.279,r=x+.279;tube(m,[l,yy,zz],[r,yy,zz],.697,3,32);
   for(let a of [l,r]){tube(m,[a-.035,yy,zz],[a+.035,yy,zz],.838,3.25,40);tube(m,[a-.045,yy,zz],[a+.045,yy,zz],.18,3,16)}
   for(let k=0;k<18;k++){let t=l+.038+k*.028;for(let j=0;j<32;j++){let a=j*TAU/32,b=(j+1)*TAU/32;tube(m,[t,yy+.704*Math.cos(a),zz+.704*Math.sin(a)],[t,yy+.704*Math.cos(b),zz+.704*Math.sin(b)],.012,3,5)}}
   pipe(m,[[x,yy+.705,zz],[x,2.02,-3.25],[x,2.11,-5.9]],.011);
  }
  for(let x of [-1.56,1.56]){m.box(x,.73,zz,.25,.92,1.3,3);m.box(x,1.1,zz,.35,.31,.42,3.25)}
  const gx=-1.98; tube(m,[gx-.10,yy,zz],[gx+.10,yy,zz],.91,3,40);
  for(let k=0;k<44;k++){let a=k*TAU/44;m.box(gx,yy+.93*Math.sin(a),zz+.93*Math.cos(a),.23,.075,.075,3.25)}
  for(let k=0;k<8;k++){let a=k*TAU/8;tube(m,[gx+.112,yy,zz],[gx+.112,yy+.75*Math.sin(a),zz+.75*Math.cos(a)],.048,3.25)}
  motor(m,1.95,.78,-2.84,.32,.92);tube(m,[1.35,.78,-2.84],[1.60,.78,-2.84],.12,3.25);cabinet(m,2.8,-5.67);
  // Representative wire-rope guide and braking mechanism, not a surveyed shaft position.
  for(let x of [-.68,.68]){tube(m,[x-.11,2.13,-5.7],[x+.11,2.13,-5.7],.23,3.25,24);m.box(x,1.95,-5.82,.34,.5,.26,3)}
 }
 function pumps(m){
  oilTin(m,3.32,-1.55);
  for(const z of [-3.2,-.2]){
   base(m,0,z,4.55,1.40);obstacle(0,z,4.55,1.40);
   const y=.81; // Six stacked stage housings, not a manufacturer's exact casting.
   for(let i=0;i<6;i++){let x=-1.88+i*.25;tube(m,[x-.13,y,z],[x+.13,y,z],.265,16,24);flange(m,[x+.09,y,z],[x+.15,y,z],.34)}
   tube(m,[-2.15,y,z],[-1.95,y,z],.11);flange(m,[-2.17,y,z],[-2.09,y,z],.18);
   tube(m,[-.41,y,z],[.26,y,z],.075,3.25);flange(m,[-.31,y,z],[-.22,y,z],.17);motor(m,.96,y,z,.43,1.34);
   pipe(m,[[-2.15,y,z],[-2.83,y,z],[-2.83,.33,z],[-3.31,.33,z]],.083);
   pipe(m,[[-.90,1.05,z],[-.90,1.67,z],[-.90,2.45,z],[-3.25,2.45,z]],.083);
   tube(m,[-.90,1.47,z],[-.90,1.72,z],.15,3.25);tube(m,[-.90,1.84,z],[-.90,2.02,z],.055);handwheel(m,[-.90,2.05,z]);
   flange(m,[-.90,1.28,z],[-.90,1.34,z],.15);flange(m,[-.90,2.27,z],[-.90,2.33,z],.15);
  }
  pipe(m,[[-3.25,2.45,1.5],[-3.25,2.45,-5.7],[-3.25,3.0,-5.7]],.113);cabinet(m,2.97,-5.6);
  // Damp drainage channel and illustrative sump grill, flush with floor (not a surveyed sump).
  m.box(-2.95,.014,2.85,1.03,.036,1.65,6);for(let z=2.13;z<=3.6;z+=.12)m.box(-2.95,.045,z,1.03,.05,.035,3);
 }
 function cart(m,x,z,loaded){
  // Interior nominal width .65 × length 1.0 × average depth .39 ≈ 0.255 m³.
  const y=.39,w=.65,l=1.0,lo=.48,top=.85,bottom=.38; m.box(x,.34,z,.74,.095,1.13,3);
  const p=(a,b,c)=>[x+a,b,z+c];m.box(x,bottom,z,lo,.045,.86,3);
  for(let side of [-1,1]){
   m.quad(p(side*lo/2,bottom,-.43),p(side*lo/2,bottom,.43),p(side*w/2,top,.5),p(side*w/2,top,-.5),8,[side,0,0]);
   m.quad(p(-lo/2,bottom,side*.43),p(lo/2,bottom,side*.43),p(w/2,top,side*.5),p(-w/2,top,side*.5),8,[0,0,side]);
   m.box(x+side*w/2,top,z,.045,.045,1.04,3);m.box(x,top,z+side*.5,.69,.045,.045,3);
  }
  for(let dz of [-.35,.35]){tube(m,[x-.35,.215,z+dz],[x+.35,.215,z+dz],.039,3);for(let side of [-1,1]){let xx=x+side*.254;tube(m,[xx-.045,.215,z+dz],[xx+.045,.215,z+dz],.139,3.25,20);let f=xx-side*.048;tube(m,[f-.012,.215,z+dz],[f+.012,.215,z+dz],.155,3,20)}}
  for(let side of [-1,1])tube(m,[x,.36,z+side*.54],[x,.36,z+side*.69],.045,3);
  if(loaded)for(let i=0;i<22;i++){const a=(Math.sin(i*22.3)*.5)*.53,b=(Math.sin(i*8.91)*.5)*.89;const h=.69+.09*timberSeed(i,1,3);m.box(x+a,h,z+b,.13+.07*timberSeed(i,2,4),.11,.14,9+(i%2),i*.88)}
  obstacle(x,z,.82,1.38);
 }
 function trucks(m){
  // Spare short railway timber alongside the outer wall.
  roughTimber(m,[3.20,.09,-3.90],[3.20,.09,-2.89],.17,.16);
  roughTimber(m,[3.43,.10,-3.60],[3.43,.10,-2.59],.17,.16);
  const x=-.65;for(let z=-5.5;z<4.5;z+=.48)m.box(x,.033,z,.90,.064,.13,20);
  for(let s of [-1,1]){m.box(x+s*.277,.074,-.6,.032,.046,9.8,3);m.box(x+s*.277,.104,-.6,.046,.022,9.8,3.25)}
  cart(m,x,-2.0,true);cart(m,x,1.05,false);
  // Typical wooden ore chute cross-section, not assigned to a named pass.
  for(let xx of [x-.64,x+.64])roughTimber(m,[xx,0,-4.9],[xx,3.13,-4.9],.21,.22);
  m.box(x,2.56,-5.21,1.05,.14,1.36,2);
  for(let side of [-1,1])m.box(x+side*.47,2.55,-5.16,.12,1.25,.85,2);
  m.box(x,1.86,-4.79,.88,.65,.105,20);m.box(x,1.54,-4.65,.9,.075,.48,20);
  for(let side of [-1,1])tube(m,[x+side*.42,1.43,-4.85],[x+side*.42,2.12,-4.89],.037,3);
  obstacle(x,-5.03,1.50,1.32);m.box(x,2.5,-5.68,.85,1.3,.14,12);
 }
 enterEngineeringStudy=function(id){
  if(!started||ride||historyOpen)return false;const s=engineeringStudies.find(a=>a.id===id);if(!s)return false;
  // Build and upload before releasing the currently visible mine or study mesh.
  const nextLevel=s.level===null?current:levels.findIndex(l=>l.level===s.level);if(nextLevel<0)return false;
  const priorG=g,priorBlockers=blockers;let nextMesh,nextG,nextBlockers;
  try{
   blockers=[];g={engineering:true,seg:[[[0,4],[0,-5.5]]],landing:[1.85,3.25],heading:[0,-1],stationRadius:1.2,drills:[],drips:[],stopes:[],sleepers:[],trackInteractive:[],startYaw:-.27};
   const m=new Mesh();rockRoom(m);if(id==='winder')winder(m);else if(id==='pump')pumps(m);else trucks(m);
   nextMesh=m.upload();nextG=g;nextBlockers=blockers;
  }finally{g=priorG;blockers=priorBlockers}
  clearPointBuffers();clearVentAudio();clearVentVisuals();if(mesh)mesh.free();
  extraStudy=null;ventLayout=originalVentLayout;ventMode=false;ventDoorOpen=false;ventDoorAngle=0;
  current=nextLevel;engineeringStudy=s;stopeStudy=s;g=nextG;blockers=nextBlockers;
  mesh=nextMesh;miners=[];player.x=g.landing[0];player.z=g.landing[1];player.yaw=g.startYaw;player.pitch=-.12;paused=false;resetSteps();updateHUD();drawMap();scene.focus();return true;
 };
 // Nye 1923 p161 describes timbering on crosscuts 40–60 ft before cutting the lode.
 // Main shaft crosscut endpoint is the approximate lode approach, not a surveyed support station.
 function reinforcement(m,gg){
  const i=geometry.indexOf(gg);if(i<0)return;const l=levels[i];if(l.level<9||l.level>14)return;
  const line=l.lines.find(x=>/^(Main )?(shaft )?crosscut$/i.test(x.label));if(!line)return;
  const pts=line.points.map(xz),fromEnd=metres=>{let left=metres;for(let j=pts.length-1;j>0;j--){const a=pts[j],b=pts[j-1],len=Math.hypot(...sub(b,a));if(len>=left)return {p:along(a,b,left/len),v:norm(sub(b,a))};left-=len}return null};
  gg.engineeringTimber=[];
  // Keep the full vertical timber footprint clear of every intersecting tramway.
  // The nominal rail gauge is 0.68 m; the conservative 0.80 m centreline and
  // 0.34 m rail-line margins include the rough-hewn post's width and warp.
  const trackPlan=railJunctionPlan(gg);
  const paths=trackPlan.plans.map(q=>smoothRailPath(q.p));
  const rails=junctionRailLines(trackPlan).map(q=>q.points);
  const clearOf=(p,lines,margin)=>lines.every(line=>line.slice(1).every((b,i)=>distance2(...p,line[i],b)>=margin*margin));
  const postClear=p=>gg.seg.every(([a,b])=>distance2(...p,a,b)>=.80*.80)&&clearOf(p,paths,.80)&&clearOf(p,rails,.34);
  for(const d of [12.4,14.9,17.4]){const q=fromEnd(d);if(!q)continue;const {p,v}=q,r=[-v[1],v[0]];
   if((gg.pipeTimberSites||[]).some(a=>Math.hypot(...sub(a,p))<.60))continue;
   if(![1,-1].every(s=>originalInside(gg,p[0]+s*r[0]*1.10,p[1]+s*r[1]*1.10,0)))continue;
   if(![-1,1].every(s=>postClear(p.map((x,i)=>x+s*r[i]*1.13))))continue;
   for(let sign of [-1,1]){const x=p[0]+sign*r[0]*1.13,z=p[1]+sign*r[1]*1.13;roughTimber(m,[x,-.025,z],[x,2.50,z],.29,.27)}
   timberCross(m,p,r,1.24,2.48,.33,.29);gg.engineeringTimber.push(p);
  }
 }
 railAndTimber=function(m,gg){originalRailTimber(m,gg);reinforcement(m,gg)};
}

