
/* © 2026 Paul Ledger — Magnet History. All rights reserved. Original project contributions only; third-party materials retain their respective rights and licences. */

'use strict';
const $=id=>document.getElementById(id), scene=$('scene'), mapCanvas=$('map'), mapCtx=mapCanvas.getContext('2d');
const data=JSON.parse($('mineData').textContent), levels=data.levels;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const TAU=Math.PI*2, WIDTH=1.42, HEIGHT=2.72, EYE=1.65, PLAYER=.29, GRID=.52;
const gl=scene.getContext('webgl',{antialias:true,alpha:false,depth:true,preserveDrawingBuffer:true});
if(!gl){$('error').classList.remove('hidden');throw Error('WebGL unavailable')}
const vs=`
attribute vec3 aPos;attribute vec3 aNormal;attribute float aMat;
uniform mat4 uVP;
varying vec3 vPos;varying vec3 vNorm;varying float vMat;
void main(){vPos=aPos;vNorm=aNormal;vMat=aMat;gl_Position=uVP*vec4(aPos,1.0);}
`;
const fs=`
precision highp float;
varying vec3 vPos;varying vec3 vNorm;varying float vMat;
uniform vec3 uEye,uForward,uStation,uLanding,uMiner0,uMiner1,uWorkLight;uniform float uStopeView,uLamp,uRide,uTime,uShaftShift,uLandingOn,uMinerOn0,uMinerOn1,uWorkOn;
uniform vec4 uFixed0,uFixed1,uFixed2;
uniform sampler2D uRock,uMiners,uDriller,uYardAtlas;uniform float uYardReady;uniform vec4 uPortal;uniform float uPortalOn;
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
// Three-dimensional surface materials use a compact shared diffuse atlas.
vec3 yardSample(vec2 uv,vec2 tile){vec2 z=1.-abs(mod(uv,2.)-1.);return texture2D(uYardAtlas,tile*.5+vec2(.006)+z*.488).rgb;}
 // Sparse representative fixed incandescent fixtures, independent of the visitor's lamp.
float fixedLight(vec4 l,vec3 p,vec3 n){vec3 delta=l.xyz-p;float d=length(delta);return l.w*(.40+.60*max(0.,dot(n,delta/max(.05,d))))/(1.+d*.45+d*d*.55);}
void main(){
 vec3 p=vPos,n=normalize(vNorm);vec3 delta=p-uEye;float d=max(.15,length(delta));vec3 dir=delta/d;
 // Daylit yard: textured materials and soft contact shadows without extra downloads.
 if(vMat>29.5){
  float q=texture2D(uRock,p.xz*.83).r,b=noise(p*.42);
  vec2 rel=p.xz-uPortal.xy, axis=uPortal.zw;
  float x=dot(rel,vec2(-axis.y,axis.x)),t=dot(rel,axis);
  vec3 c;float spec=0.,gloss=14.,occ=1.;
  float side=abs(dot(n,vec3(-axis.y,0.,axis.x)));
  if(vMat<30.5)c=mix(vec3(.17,.15,.13),vec3(.39,.35,.28),q*.7+b*.3);
  else if(vMat<31.5|| (vMat>43.5&&vMat<44.5)){
   // Grain aligned with upright or cross members; splitting, knots and faded weathering.
   vec3 wq=vMat<31.5?vec3(x*15.,p.y*.74,t*15.):vec3(x*.78,p.y*15.,t*8.);
   float grain=noise(wq+vec3(noise(p*.9)*1.7,0.,b*.6));
   float fine=noise(wq*3.1),split=pow(clamp(1.-abs(grain-.49)*7.,0.,1.),3.);
   float fade=noise(p*2.8);float streak=noise(vec3(x*8.,p.y*.45,t*8.));
   c=mix(vec3(.105,.078,.051),vec3(.48,.38,.27),clamp(grain*.55+fine*.18+q*.27,0.,1.));
   c*=1.-.35*split;c=mix(c,vec3(.30,.29,.255)*(.65+.55*q),smoothstep(.48,.77,fade)*.67);
   c*=.88+.18*streak;spec=.035;gloss=13.;
  }else if(vMat<32.5){
   // Aged galvanized corrugations: dull zinc, rust spots, worn streaks.
   float oxide=smoothstep(.43,.75,noise(p*2.1+vec3(4.3,1.8,0.7)));
   float mottled=noise(p*25.);float streak=noise(vec3(x*2.0,p.y*.8,t*17.));
   c=mix(vec3(.25,.29,.29),vec3(.56,.59,.57),q*.43+mottled*.28+streak*.29);
   c=mix(c,vec3(.32,.18,.095)*(.72+.60*mottled),oxide*.82);
   spec=.23;gloss=28.;
  }else if(vMat<33.5){
   float leaf=noise(p*vec3(14.,18.,14.)),mottle=noise(p*4.2);
   c=mix(vec3(.048,.079,.033),vec3(.34,.38,.18),leaf*.52+mottle*.30+q*.18);
   c*=.78+.25*noise(p*31.);spec=.025;
  }else if(vMat<34.5){
   float grain=noise(vec3(x*8.,p.y*19.,t*3.)),bark=noise(p*19.);
   c=mix(vec3(.11,.092,.072),vec3(.48,.40,.31),grain*.42+bark*.26+q*.32);
   c*=.78+.28*noise(p*5.);spec=.04;
  }else if(vMat<35.5){
   gl_FragColor=vec4(mix(vec3(.66,.71,.72),vec3(.80,.81,.77),smoothstep(.2,.8,b)),1.);return;
  }else if(vMat<36.5){c=mix(vec3(.105,.085,.068),vec3(.29,.28,.24),q);spec=.19;gloss=38.;}
  else if(vMat<37.5)c=vec3(.038,.034,.028);
  else if(vMat<39.5){
   vec3 blend=pow(abs(n)+.001,vec3(3.));blend/=blend.x+blend.y+blend.z;
   vec3 a=texture2D(uRock,p.zy*.77).rgb,bb=texture2D(uRock,p.xz*.77+vec2(.37,.19)).rgb,cc=texture2D(uRock,p.xy*.77+vec2(.13,.59)).rgb;
   float rough=a.r*blend.x+bb.r*blend.y+cc.r*blend.z;
   vec3 grad=vec3(0.,a.b-.5,a.g-.5)*blend.x+vec3(bb.g-.5,0.,bb.b-.5)*blend.y+vec3(cc.g-.5,cc.b-.5,0.)*blend.z;
   n=normalize(n-(grad-dot(grad,n)*n)*1.16);
   float oxide=smoothstep(.47,.8,noise(p*.7+vec3(4.,5.,3.)));
   float fine=noise(p*19.);
   c=mix(vec3(.105,.12,.114),vec3(.51,.50,.45),rough*.78+b*.16+fine*.06);
   c=mix(c,vec3(.34,.29,.20)*(.7+.45*rough),oxide*.26);
   float fissure=pow(clamp(1.-abs(noise(vec3(p.x*1.2,p.y*3.6,p.z*.92))-.51)*18.,0.,1.),4.);c*=1.-.15*fissure;
   spec=.07;
  }else if(vMat<40.5){c=mix(vec3(.30,.225,.14),vec3(.68,.55,.39),q*.74+b*.26);spec=.02;}
  else if(vMat<41.5){c=mix(vec3(.65,.65,.59),vec3(.91,.90,.82),q);spec=.16;gloss=28.;}
  else if(vMat<42.5){c=mix(vec3(.30,.32,.32),vec3(.66,.66,.61),q);spec=.30;gloss=35.;}
  else if(vMat>44.5&&vMat<45.5){
   // Muddy gravel, fine stones and subdued dampness under the shelter and log stacks.
   float gravel=noise(p*vec3(31.,3.,31.)),patch=noise(p*vec3(4.,1.,4.));
   float damp=smoothstep(.48,.73,noise(p*vec3(.82,1.,1.3)));
   c=mix(vec3(.115,.106,.088),vec3(.43,.40,.34),q*.32+gravel*.46+patch*.22);
   c=mix(c,vec3(.10,.112,.11),damp*.36);spec=.06+.13*damp;gloss=mix(15.,40.,damp);
   float shed=(1.-smoothstep(1.10,1.65,abs(x+3.20)))*(1.-smoothstep(1.65,2.36,abs(t-6.7)));
   float logs=(1.-smoothstep(1.1,2.0,abs(x-3.0)))*(1.-smoothstep(.50,1.25,abs(t-6.95)));
   float logs2=(1.-smoothstep(.70,1.25,abs(x-4.15)))*(1.-smoothstep(1.08,1.8,abs(t-4.8)));
   occ=1.-.45*shed-.36*logs-.32*logs2;
  }else if(vMat<46.5){c=mix(vec3(.25,.26,.25),vec3(.48,.48,.43),q);spec=.28;gloss=58.;}
  else c=mix(vec3(.23,.165,.103),vec3(.43,.32,.20),q);
  if(uYardReady>.5){
   float lateral=abs(dot(n,vec3(-axis.y,0.,axis.x)));
   float u=mix(x,t,step(.55,lateral));
   if(vMat>30.5&&vMat<31.5){vec3 tex=yardSample(vec2(u*1.45,p.y*.68),vec2(0.,0.));c=mix(c,tex,.77);}
   else if(vMat>31.5&&vMat<32.5){vec3 tex=yardSample(vec2(x*1.2+p.y*.23,t*1.2+p.y*.69),vec2(1.,0.));c=mix(c,tex,.77);}
   else if(vMat>32.5&&vMat<33.5){
    vec3 weights=pow(abs(n)+.005,vec3(2.5));weights/=weights.x+weights.y+weights.z;vec3 tex=yardSample(p.zy*.70,vec2(1.,1.))*weights.x+yardSample(p.xz*.70,vec2(1.,1.))*weights.y+yardSample(p.xy*.70,vec2(1.,1.))*weights.z;c=mix(c,tex,.73);
   }else if(vMat>33.5&&vMat<34.5){vec3 tex=yardSample(vec2(p.y*1.6+u*.13,u*.74+t*.18),vec2(0.,0.));c=mix(c,tex*.88,.67);}
   else if(vMat>43.5&&vMat<44.5){vec3 tex=yardSample(vec2(p.y*1.65+t*.92,x*.62+t*.28),vec2(0.,0.));c=mix(c,tex,.75);}
   else if(vMat>44.5&&vMat<45.5){vec3 tex=yardSample(vec2(x*1.08,t*1.08),vec2(0.,1.));c=mix(c,tex,.78);}
  }
  // Broad overcast sky retains surface detail; ground-contact shading anchors geometry.
  if(vMat>30.5&&vMat<35.5&&t>4.7&&t<8.7&&x>-4.7&&x<-1.89&&p.y<2.27)occ*=.70+.16*smoothstep(.0,.9,p.y);
  float lit=.79+.28*max(0.,dot(n,normalize(vec3(.38,.88,.27))))+.11*abs(n.y);
  if(vMat>37.5&&vMat<39.5)occ*=.85+.15*smoothstep(0.,1.1,p.y);
  vec3 sunDir=normalize(vec3(.38,.88,.27));float shine=pow(max(0.,dot(n,normalize(sunDir-dir))),gloss)*spec;
  c=c*lit*max(.28,occ)+shine*vec3(.94,.96,1.);
  c=mix(c,vec3(.65,.69,.65),smoothstep(27.,100.,d)*.62);
  gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.91)),1.);return;
 }
 // Photographic cutouts: alpha-tested world-space figures, lit by the visitor's lamp.
 if(vMat>=27.0){
  float edge=1.-smoothstep(.05,.5,length(vNorm.xy-vec2(.5)));
  float intensity=.55+.45*uLamp;
  gl_FragColor=vec4(vec3(.46,.43,.36)*intensity,edge*clamp(vMat-27.,0.,.20));
  return;
 }
 if(vMat>=23.0){
  bool worker=vMat>=25.;
  vec4 f=worker?texture2D(uDriller,vNorm.xy):texture2D(uMiners,vNorm.xy);
  if(f.a<.11)discard;
  float aimed=smoothstep(.63,.965,dot(dir,uForward));
  float fall=1./(1.+d*.12+d*d*.013);
  float head=uLamp*aimed*fall;
  float station=.18/(1.+dot(p-uStation,p-uStation)*.15);
  float hand=1./(1.+dot(p-uMiner0,p-uMiner0)*5.);
  vec3 tint=vec3(.97,.87,.72);
  float sepia=dot(f.rgb,vec3(.299,.587,.114));
  vec3 color=mix(f.rgb,vec3(sepia*.96,sepia*.92,sepia*.83),.24);
  float work=uWorkOn/(1.+dot(p-uWorkLight,p-uWorkLight)*.5);
  color*=tint*(.18+1.28*head+station+(worker?.54*work:.16*hand));
  // Warm light local to the hand-carried lamp; photograph itself is not emissive.
  if(!worker){color+=vec3(.095,.047,.012)*hand; color+=vec3(.70,.34,.08)*exp(-dot(p-uMiner0,p-uMiner0)*650.);} else color+=vec3(.047,.024,.009)*work;
  color=mix(color,vec3(.009,.013,.014),1.-exp(-d*.042));
  gl_FragColor=vec4(clamp(color,0.,1.),f.a*clamp(vMat-(worker?25.:23.),0.,1.));
  return;
 }

 vec3 q=p;if(uRide>.5&&vMat<1.5)q.y+=uShaftShift;
 // Triplanar, seamless procedural mineral rock, with texture-derived micro normals.
 vec3 blend=pow(abs(n)+.001,vec3(3.0));blend/=blend.x+blend.y+blend.z;
 vec3 a=texture2D(uRock,q.zy*.66).rgb,b=texture2D(uRock,q.xz*.66+vec2(.37,.19)).rgb,c=texture2D(uRock,q.xy*.66+vec2(.13,.59)).rgb;
 float rough=a.r*blend.x+b.r*blend.y+c.r*blend.z;
 vec3 grad=vec3(0.,a.b-.5,a.g-.5)*blend.x+vec3(b.g-.5,0.,b.b-.5)*blend.y+vec3(c.g-.5,c.b-.5,0.)*blend.z;
 float broad=noise(q*.72),vein=noise(vec3(q.x*2.6+q.y*.74,q.y*4.5,q.z*1.8-q.y*.9));
 float minerals=noise(q*6.2),stone=clamp(.75*rough+.25*broad,0.,1.);
 float quartz=smoothstep(.78,.91,vein)*smoothstep(.43,.67,minerals);
 float oxidised=smoothstep(.49,.78,noise(q*.55+vec3(2.3,7.4,9.6)));
 vec3 base=mix(vec3(.038,.051,.052),vec3(.47,.47,.43),stone*1.16);
 base=mix(base,vec3(.34,.26,.18)*(.5+.6*rough),oxidised*.50);
 base=mix(base,vec3(.64,.65,.59),quartz*.65);
 float wet=smoothstep(.49,.72,noise(q*vec3(2.4,.47,2.4)))*.62;
 float puddle=0.0,roughness=.59;
 if(vMat<.5){n=normalize(n-(grad-dot(grad,n)*n)*1.30);base*=1.-wet*.31;roughness=mix(.63,.24,wet);}
 else if(vMat<1.5){
  base=mix(vec3(.046,.050,.048),vec3(.27,.25,.20),rough);
  puddle=smoothstep(.55,.67,noise(vec3(q.x*1.2,7.1,q.z*1.5)))*smoothstep(.25,.48,noise(q*.7+3.0));
  base=mix(base,vec3(.041,.063,.066),puddle*.91);
  float ripple=sin(q.x*22.+q.z*17.+uTime*3.5)*.024+sin(length(fract(q.xz*.55)-.5)*60.-uTime*5.)*.028;
  n=normalize(n-(grad-dot(grad,n)*n)*(.55*(1.-puddle))+vec3(ripple,0.,ripple*.7)*puddle);
  wet=max(wet,puddle);roughness=mix(.78,.12,puddle);
 }
 else if(vMat<2.5||(vMat>19.5&&vMat<20.5)){
  bool upright=vMat<2.5;vec3 woodQ=upright?vec3(p.x*23.,p.y*.83,p.z*23.):vec3(p.x*.74,p.y*31.,p.z*.74);
  float grainWood=noise(woodQ+vec3(noise(p*.7)*2.4,0.,noise(p*.9)*2.1));
  float splits=pow(clamp(1.-abs(grainWood-.46)*8.,0.,1.),3.);
  float patina=noise(p*3.1),streak=noise(woodQ*2.4);
  base=mix(vec3(.036,.025,.017),vec3(.33,.24,.14),clamp(.47*grainWood+.29*patina+.24*rough,0.,1.));
  base*=1.-.47*splits;base*=.77+.23*streak;
  base=mix(base,vec3(.23,.23,.19)*(.48+.45*rough),smoothstep(.55,.87,patina)*.64);
  roughness=.87;wet=.11;
 }
 else if(vMat<3.5){base=mix(vec3(.056,.064,.065),vec3(.28,.27,.24),noise(p*11.));roughness=.26;wet=.32;if(vMat>3.1){base=mix(vec3(.21,.22,.22),vec3(.44,.43,.39),noise(p*7.));roughness=.23;}}
 else if(vMat<4.5){base=mix(vec3(.10,.076,.036),vec3(.32,.24,.12),rough);roughness=.46;wet=.15;}
 else if(vMat<5.5){base=vec3(.83,.53,.16);roughness=.3;}
 else if(vMat<6.5){base=vec3(.20,.32,.36);roughness=.1;wet=.9;}
 else if(vMat<7.5){base=vec3(.66,.61,.44);roughness=.67;}
 else if(vMat<8.5){base=vec3(.40,.24,.15)*(.79+.21*noise(p*25.));roughness=.69;wet=.08;}
 else if(vMat<9.5){base=vec3(.145,.15,.137)*(.80+.20*rough);roughness=.91;}
 else if(vMat<10.5){base=vec3(.34,.32,.245)*(.81+.19*rough);roughness=.92;}
 else if(vMat<11.5){base=vec3(.145,.157,.133)*(.80+.20*rough);roughness=.86;}
 else if(vMat<12.5){base=vec3(.072,.056,.037)*(.76+.24*rough);roughness=.59;wet=.15;}
 else if(vMat<13.5){base=vec3(.23,.16,.088)*(.8+.20*rough);roughness=.83;}
 else if(vMat<14.5){base=mix(vec3(.11,.105,.075),vec3(.35,.27,.125),rough);roughness=.32;wet=.25;}
 else if(vMat<15.5){base=vec3(.91,.55,.14);roughness=.18;}
 else if(vMat<16.5){base=mix(vec3(.11,.13,.128),vec3(.30,.32,.30),rough);roughness=.34;wet=.25;}
 else if(vMat<17.5){base=vec3(.055,.041,.030)*(.8+.2*rough);roughness=.91;}
 else if(vMat<18.5){base=vec3(.24,.29,.28)*(.77+.23*rough);roughness=.92;}
 else if(vMat<19.5){base=vec3(.23,.205,.166)*(.77+.23*rough);roughness=.90;}
 else if(vMat<21.5){float rings=abs(sin(length(fract(p.xz*4.)-.5)*31.+noise(p*12.)*2.));base=mix(vec3(.13,.085,.04),vec3(.32,.24,.13),.65*rings+.35*rough);roughness=.85;}
 else if(vMat>21.55&&vMat<21.85){float ripple=noise(p*vec3(17.,.6,17.)+vec3(uTime*.24,0.,-uTime*.30));base=mix(vec3(.024,.038,.036),vec3(.095,.117,.107),ripple);roughness=.14;wet=.86;n=normalize(n+vec3(.05*sin(p.x*22.+uTime*1.4),0.,.04*sin(p.z*24.-uTime*1.8)));}
 else if(vMat>21.95&&vMat<22.15){base=vec3(.72,.48,.14);roughness=.36;wet=.0;}
 else if(vMat>22.25&&vMat<23.0){
  float grime=noise(q*5.6),oil=noise(q*vec3(2.,12.,3.));
  base=mix(vec3(.032,.039,.042),vec3(.16,.17,.16),rough*.60+grime*.28);
  base=mix(base,vec3(.22,.135,.074),smoothstep(.60,.83,grime)*.43);
  base*=.65+.35*oil;roughness=.49;wet=.24;
 }
 else {base=vec3(.22,.17,.11)*(.78+.22*rough);roughness=.92;}
 // A warm headlamp with a soft hotspot and penumbra; deliberately darker away from the beam.
 vec3 toLamp=-dir;float fac=max(0.,dot(n,toLamp));float beamAngle=dot(dir,uForward);
 float hotspot=smoothstep(.70,.965,beamAngle),spill=.18*smoothstep(.36,.83,beamAngle);
 float flicker=1.+.035*sin(uTime*4.7)+.018*sin(uTime*11.3);
 float beam=uLamp*(hotspot+spill)*(.20+.80*fac)*flicker*(4.1/(1.+d*.18+d*d*.035));
 float stationD=length(p-uStation);float station=(uRide>.5?.48:(uFixed0.w>0.?.20:.48))/(1.+stationD*stationD*.31);
 float landingD=length(p-uLanding);float landing=uLandingOn*.80/(1.+landingD*landingD*.30);
 float ambient=.033+.034*rough+(uRide*.038)+uStopeView*uLamp*.11;
 vec3 ml0=uMiner0-p,ml1=uMiner1-p;
 float md0=length(ml0),md1=length(ml1);
 float miner0=uMinerOn0*(.28+.72*max(0.,dot(n,ml0/max(.05,md0))))*.68/(1.+md0*.7+md0*md0*.80);
 float miner1=uMinerOn1*(.28+.72*max(0.,dot(n,ml1/max(.05,md1))))*1.05/(1.+md1*.7+md1*md1*.80);
 vec3 wl=uWorkLight-p;float wd=length(wl);
 float work=uWorkOn*(.25+.75*max(0.,dot(n,wl/max(wd,.05))))*.94/(1.+wd*.46+wd*wd*.55);
 float fixedFlicker=1.+.012*sin(uTime*.87)+.006*sin(uTime*3.1);
 float fixedGlow=(fixedLight(uFixed0,p,n)+fixedLight(uFixed1,p,n)+fixedLight(uFixed2,p,n))*fixedFlicker;
 vec3 col=base*(fixedGlow*vec3(1.15,.78,.38)+ambient+station*vec3(1.24,.83,.47)+landing*vec3(1.14,.86,.53)+beam*vec3(1.08,.97,.79)+(miner0+miner1+work)*vec3(1.28,.85,.42));
 // In the headlamp, damp mineral faces, rail heads and puddles produce subdued glints.
 float gloss=mix(8.,75.,1.-roughness);
 float spec=pow(max(0.,dot(n,toLamp)),gloss)*wet*(uLamp*hotspot)*1.0/(1.+d*.10+d*d*.038);
 col+=spec*vec3(1.0,.91,.77);
 if(vMat>.5&&vMat<1.5){float glimmer=pow(clamp(noise(q*vec3(6.,.3,9.)+uTime*.055),0.,1.),4.);col+=puddle*(.045+.17*glimmer)*uLamp*spill*vec3(.52,.69,.71)/(1.+d*.13); }
 if(vMat>21.95&&vMat<22.15)col+=vec3(.66,.40,.105)*fixedFlicker;
 if(vMat>4.5&&vMat<5.5)col+=vec3(.77,.44,.095)*(.68+.035*sin(uTime*5.));
 if(vMat>5.5&&vMat<6.5)col+=vec3(.20,.31,.34)*(.32+hotspot*.65);
 if(vMat>6.5&&vMat<7.5)col+=vec3(.035,.029,.017);
 if(vMat>14.5&&vMat<15.5)col+=vec3(.88,.46,.10);
 float fog=1.-exp(-d*.026);
 col=mix(col,vec3(.009,.013,.014),fog*.85);
 float pa=dot(p.xz-uPortal.xy,uPortal.zw),pd=length(p.xz-uPortal.xy);
 float sunlight=uPortalOn*exp(-max(0.,-pa)*.69)*exp(-max(0.,pd-1.8)*.25);
 col+=base*vec3(.86,.95,1.02)*sunlight*(.45+.55*max(0.,dot(n,vec3(uPortal.z,.22,uPortal.w))));
 col=col/(1.+col*.43);col=pow(clamp(col,0.,1.),vec3(.83));
 gl_FragColor=vec4(col,1.);
}
`;
function shader(type,source){let sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
let program=gl.createProgram();try{gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))}catch(e){$('errorText').textContent='Unable to initialise the 3D renderer: '+e.message;$('error').classList.remove('hidden');throw e}
gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(.009,.012,.012,1);
const loc={};for(let k of ['aPos','aNormal','aMat'])loc[k]=gl.getAttribLocation(program,k);for(let k of ['uVP','uEye','uForward','uStation','uLamp','uRide','uTime','uShaftShift','uRock','uMiners','uDriller','uWorkLight','uWorkOn','uLanding','uLandingOn','uStopeView','uMiner0','uMiner1','uMinerOn0','uMinerOn1','uPortal','uPortalOn','uYardAtlas','uYardReady','uFixed0','uFixed1','uFixed2'])loc[k]=gl.getUniformLocation(program,k);
// A wholly offline, repeatable procedural texture; no external requests.
const rockTex=gl.createTexture();
gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rockTex);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
gl.uniform1i(loc.uRock,0);
const yardTexture=gl.createTexture();let yardReady=false;
gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,yardTexture);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([110,105,95]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.activeTexture(gl.TEXTURE0);gl.uniform1i(loc.uYardAtlas,4);
if(window.MAGNET_YARD_ATLAS){const img=new Image();img.onload=()=>{gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,yardTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.activeTexture(gl.TEXTURE0);yardReady=true};img.onerror=()=>console.warn('No. 4 yard material atlas unavailable; procedural materials retained');img.src=window.MAGNET_YARD_ATLAS;}
const rockImage=new Image();
rockImage.onload=()=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rockTex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,rockImage);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)};
rockImage.src="assets/rock.png";

// Embedded RGBA photographic atlas. No external assets or requests.
const minerTex=gl.createTexture();let actorsReady=false;
gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,minerTex);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.uniform1i(loc.uMiners,1);gl.activeTexture(gl.TEXTURE0);
const minerImage=new Image();
minerImage.onload=()=>{gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,minerTex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,minerImage);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.activeTexture(gl.TEXTURE0);actorsReady=true};
minerImage.onerror=()=>{actorsReady=false;$('minersToggle').textContent='Miners unavailable';$('minersToggle').disabled=true};
minerImage.src="assets/miner.png";


// Second photographic-style atlas: representative miner at a mounted rock drill.
const drillerTex=gl.createTexture();let drillerReady=false;
gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,drillerTex);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
gl.uniform1i(loc.uDriller,2);gl.activeTexture(gl.TEXTURE0);
const drillerImage=new Image();
drillerImage.onload=()=>{gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,drillerTex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,drillerImage);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.activeTexture(gl.TEXTURE0);drillerReady=true};
drillerImage.src="assets/driller.png";

const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
function mul(a,b){let r=new Float32Array(16);for(let c=0;c<4;c++)for(let row=0;row<4;row++)for(let i=0;i<4;i++)r[c*4+row]+=a[i*4+row]*b[c*4+i];return r}
function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),a=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*a,-1,0,0,2*far*near*a,0])}
function look(eye,forward){const z=norm(forward.map(x=>-x)),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
class Mesh{
 constructor(){this.v=[]}
 tri(a,b,c,m,n){n=n||norm(cross(sub(b,a),sub(c,a)));if(Math.hypot(...n)<.5)return;for(const p of [a,b,c])this.v.push(...p,...n,m)}
 triN(a,b,c,m,na,nb,nc){for(let [p,n] of [[a,na],[b,nb],[c,nc]])this.v.push(...p,...n,m)}
 quad(a,b,c,d,m,n){this.tri(a,b,c,m,n);this.tri(a,c,d,m,n)}
 quadN(a,b,c,d,m,na,nb,nc,nd){this.triN(a,b,c,m,na,nb,nc);this.triN(a,c,d,m,na,nc,nd)}
 box(x,y,z,w,h,d,m,rot=0){const c=Math.cos(rot),s=Math.sin(rot);const pt=(ix,iy,iz)=>[x+ix*w/2*c-iz*d/2*s,y+iy*h/2,z+ix*w/2*s+iz*d/2*c];const a=pt(-1,-1,-1),b=pt(1,-1,-1),c1=pt(1,-1,1),d1=pt(-1,-1,1),e=pt(-1,1,-1),f=pt(1,1,-1),g=pt(1,1,1),h1=pt(-1,1,1);this.quad(a,b,c1,d1,m);this.quad(e,h1,g,f,m);this.quad(a,e,f,b,m);this.quad(d1,c1,g,h1,m);this.quad(a,d1,h1,e,m);this.quad(b,f,g,c1,m)}
 upload(){this.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);const arr=new Float32Array(this.v);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);this.count=arr.length/7;this.v=[];return this}
 draw(){if(!this.buffer)return;gl.bindBuffer(gl.ARRAY_BUFFER,this.buffer);for(let [k,n,offset] of [['aPos',3,0],['aNormal',3,12],['aMat',1,24]]){gl.enableVertexAttribArray(loc[k]);gl.vertexAttribPointer(loc[k],n,gl.FLOAT,false,28,offset)}gl.drawArrays(gl.TRIANGLES,0,this.count)}
 free(){if(this.buffer)gl.deleteBuffer(this.buffer)}
}
function xz(p){return [p[0],-p[1]]}
function distance2(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],den=dx*dx+dz*dz;const t=den?clamp(((x-a[0])*dx+(z-a[1])*dz)/den,0,1):0;return (x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2}
function routeGeometry(level){
 let seg=[];for(let line of level.lines){for(let i=1;i<line.points.length;i++){let a=xz(line.points[i-1]),b=xz(line.points[i]);if(Math.hypot(b[0]-a[0],b[1]-a[1])>.001)seg.push([a,b])}}
 const landing=xz(level.landing);let nearest=seg[0];let min=Infinity;for(let s of seg){let ds=distance2(...landing,...s);if(ds<min){nearest=s;min=ds}}
 const d0=Math.hypot(landing[0]-nearest[0][0],landing[1]-nearest[0][1]),d1=Math.hypot(landing[0]-nearest[1][0],landing[1]-nearest[1][1]);const towards=d0<d1?nearest[1]:nearest[0],heading=norm([towards[0]-landing[0],towards[1]-landing[1]]);
 const stationRadius=2.20;
 return {seg,landing,heading,stationRadius}
}
const geometry=levels.map(routeGeometry);
// 1929 No.16 surveyed pump-house footprint, registered relative to shaft station 1600.
const pump16={center:[19.6,-202.5],u:[.63,-.776595],v:[.776595,.63],half:[4.14,4.16],entry:[19.15,-208.55],threshold:[19.0,-206.7],view:[19.6,-202.5],machines:[[-.8,-1.8],[-.8,1.8]]};
function pumpPoint(u,v){return [pump16.center[0]+u*pump16.u[0]+v*pump16.v[0],pump16.center[1]+u*pump16.u[1]+v*pump16.v[1]]}
function pumpLocal(x,z){let dx=x-pump16.center[0],dz=z-pump16.center[1];return [dx*pump16.u[0]+dz*pump16.u[1],dx*pump16.v[0]+dz*pump16.v[1]]}
function pumpSdf(x,z){let [u,v]=pumpLocal(x,z);let a=Math.abs(u)-pump16.half[0],b=Math.abs(v)-pump16.half[1];return Math.min(Math.hypot(Math.max(0,a),Math.max(0,b))+Math.min(0,Math.max(a,b)),Math.sqrt(distance2(x,z,pump16.entry,pump16.threshold))-1.07)}
function pumpBlocked(x,z,margin){const [u,v]=pumpLocal(x,z);return pump16.machines.some(([a,b])=>Math.abs(u-a)<1.65+margin&&Math.abs(v-b)<.52+margin)}
function pumpPaths(g){return g.pump16?[[pump16.entry,pump16.threshold],[pump16.threshold,pumpPoint(2.7,0)],[pumpPoint(2.7,0),pump16.view],[pump16.view,pumpPoint(-3,0)]]:[]}
function pumpCorners(){return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>pumpPoint(a*pump16.half[0],b*pump16.half[1]))}
geometry[levels.findIndex(l=>l.level===16)].pump16=true;
function pumpPipe(m,pts,r,mat){
 for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],t=norm(sub(b,a));const u=norm(cross(t,Math.abs(t[1])>.9?[1,0,0]:[0,1,0])),v=cross(t,u);const ring=(p,k)=>p.map((q,j)=>q+r*(u[j]*Math.cos(k*TAU/12)+v[j]*Math.sin(k*TAU/12)));for(let k=0;k<12;k++)m.quad(ring(a,k),ring(a,k+1),ring(b,k+1),ring(b,k),mat)}
}
function addPump16(m,g){
 if(!g.pump16)return;
 const rot=Math.atan2(pump16.u[1],pump16.u[0]),pt=(u,y,v)=>{const [x,z]=pumpPoint(u,v);return [x,y,z]},box=(u,y,v,w,h,d,mat)=>m.box(...pt(u,y,v),w,h,d,mat,rot);
 // A pair of representative motor/pump trains on foundations, not identified makes.
 for(const [u,v] of pump16.machines){
  box(u,.14,v,3.2,.28,1.02,1);
  box(u-.85,.49,v,1.15,.42,.8,3);
  pumpPipe(m,[pt(u-.85-.51,.81,v),pt(u-.85+.51,.81,v)],.34,3);
  for(let k=0;k<7;k++)pumpPipe(m,[pt(u-1.3+k*.14,.81,v),pt(u-1.26+k*.14,.81,v)],.36,3.25);
  pumpPipe(m,[pt(u-.24,.78,v),pt(u+.24,.78,v)],.10,3.25);
  box(u+.78,.43,v,1.13,.30,.83,3);
  pumpPipe(m,[pt(u+.38,.81,v),pt(u+1.12,.81,v)],.42,3);
  pumpPipe(m,[pt(u+1.12,.81,v),pt(u+1.32,.81,v),pt(u+1.32,1.5,v),pt(u+1.32,1.5,v>0?3.65:-3.65)],.13,3);
  for(const a of [-1.42,1.42])for(const b of [-.39,.39])box(u+a,.31,v+b,.10,.08,.10,3.25);
 }
 // Wall-side header and vertical valves, clear of walking aisle.
 for(const v of [-3.65,3.65]){
  pumpPipe(m,[pt(-3.55,1.5,v),pt(3.45,1.5,v)],.12,3);
  for(const u of [-2.5,0,2.5]){pumpPipe(m,[pt(u,.3,v),pt(u,1.5,v)],.08,3);box(u,1.64,v,.18,.16,.18,3.25)}
 }
 for(const u of [-2.8,2.3]){box(u,2.88,0,.23,.13,.23,3);box(u,2.74,0,.14,.13,.14,5)}
}

// Experimental No. 13 north stope. The survey drive ends at N208.6;
// MRT 040_030 section hatch begins at approx N212 at the floor.
// No surveyed E tie or entrance exists. The short link and chamber are illustrative.
const stope13={id:"S13N",level:13,approach:[-46.738, -208.615],mouth:[-49.58,-212.128],far:[-45.5,-222.0],r:2.1,
  name:'No. 13 north stope',source:'MRT 040_030 · 31 March 1933'};
stope13.path=[stope13.mouth,stope13.far];stope13.note='Estimated short approach beyond mapped tip. Chamber illustrative.';
// Nye, 1923, Geological Survey Bulletin 33, p.173: actual maximum width stoped at northern apex.
// Location, cross-section measurement plane, height, shape and surviving void are unverified.
// Centre is a surveyed No.13 northern drive vertex; circular plan is a representative width study only.
stope13.apex={center:[-49.408,-194.447],r:36*.3048/2,rise:5,source:'P. B. Nye, Bulletin 33 (1923), p. 173',label:'Northern apex · 36 ft (10.97 m) recorded maximum stoped width · approximate location and illustrative void'};
const stopeExperiments=[stope13,...[{"id":"S14S","level":14,"name":"No. 14 south \u2014 towards No. 13","path":[[-76.851,-188],[-76.915,-187.761],[-78.41,-181.992],[-78.024,-175.725],[-77.799,-168.102],[-77.618,-162]],"r":1.85,"peak":18,"section":[[156.219,-139.923],[152.827,-126.404],[172.232,-126.898],[172.368,-112.684],[192.451,-112.64],[196.658,-140.098]],"baseZ":-140.208,"source":"MRT 040_030 \u00b7 31 March 1933","note":"Illustrative chamber over a selected portion of the existing drive; section association approximate."},{"id":"S14N","level":14,"name":"No. 14 north","path":[[-75.47,-200.5],[-75.471,-200.647],[-79.418,-203.505],[-84.742,-208.05],[-89.96,-213]],"r":1.95,"peak":5.6,"section":[[200.322,-140.198],[199.779,-132.234],[231.126,-131.426],[234.925,-140.292]],"baseZ":-140.208,"source":"MRT 040_030 \u00b7 31 March 1933","note":"Illustrative chamber over a selected portion of the existing drive; section association approximate."},{"id":"S15S","level":15,"name":"No. 15 south \u2014 towards No. 14","path":[[-101.319,-185],[-110.67,-166]],"r":1.85,"peak":18,"section":[[163.683,-170.469],[159.476,-155.732],[178.067,-155.968],[173.589,-142.165],[186.752,-142.182],[193.537,-155.166],[197.879,-155.127],[201.543,-170.535]],"baseZ":-170.688,"source":"MRT 040_030 \u00b7 31 March 1933","note":"Illustrative chamber over a selected portion of the existing drive; section association approximate."},{"id":"S15N","level":15,"name":"No. 15 north \u2014 towards No. 14","path":[[-93.17,-205.8],[-92.212,-208.297],[-91.098,-214.9]],"r":1.95,"peak":17,"section":[[205.75,-170.631],[203.307,-154.68],[205.614,-154.66],[204.121,-143.093],[226.919,-142.892],[235.332,-158.39],[243.882,-158.315],[244.967,-157.773],[272.243,-157.665],[274.957,-164.962],[273.6,-170.431]],"baseZ":-170.688,"source":"MRT 040_030 \u00b7 31 March 1933","note":"Illustrative chamber over a selected portion of the existing drive; section association approximate."},{"id":"S16M","level":16,"name":"No. 16 south \u2014 main lode","path":[[-130.8,-182.5],[-130.847,-181.356],[-132.248,-176.49],[-133.998,-170.652],[-135.574,-165.255],[-137.133,-160]],"r":2.15,"peak":18.8,"section":[[159.883,-201.115],[159.476,-179.038],[172.096,-178.924],[173.453,-176.745],[183.088,-176.658],[184.445,-178.407],[192.18,-178.608],[193.401,-196.615],[204.664,-196.649],[205.614,-200.84]],"baseZ":-201.168,"source":"MRT 040_030 \u00b7 31 March 1933","note":"Illustrative chamber over a selected portion of the existing drive; section association approximate."}],{"id":"S8S","level":8,"name":"No. 8 south \u2014 stope study","path":[[15.496,-119],[18.242,-125.946],[21.701,-135.963],[22.076,-137]],"r":1.85,"peak":5.3,"section":[[119,0],[137,0],[137,10],[119,10]],"baseZ":0,"source":"MRT 0040_034 (1924) / 0040_045 p1","note":"Illustrative only: plan hatching and rises, no surveyed chamber height. No connection to No. 7."}];
const newStopeStudies=[{"id":"S8N","level":8,"name":"No. 8 north — new study","mapLabel":"North stope*","approach":[25.207,-180.271],"mouth":[25.8,-183.4],"path":[[25.8,-183.4],[26.7,-190.5],[28.5,-197],[30.5,-204],[33.4,-212]],"r":1.85,"peak":5.7,"section":[[183.4,0],[183.4,9.5],[212,9.5],[212,0]],"baseZ":0,"source":"MRT 0040_034 (1924) / 0040_045 p1","note":"Northern plan hatch; short estimated approach from existing drive. Height, width, open-void condition and timber are illustrative.","new":true},{"id":"S15F","level":15,"name":"No. 15 far south — separate study","mapLabel":"Far south study*","path":[[-165.357,-115.846],[-163.233,-118.991],[-160.79,-122.896],[-158.029,-127.343]],"r":1.65,"peak":1.25,"section":[[115.846,-170.688],[115.846,-166.25],[127.343,-166.25],[127.343,-170.688]],"baseZ":-170.688,"source":"MRT 040_006 (1929) / 040_014 (Feb 1930)","note":"Detached far-south stoping near station 1512, about 380–420 ft North. Local drive traced approximately; no confirmed connection to existing routes. Shallow chamber height and width are illustrative, not measured.","new":true,"separate":true},{"id":"S16B","level":16,"name":"No. 16 back lode — separate study","mapLabel":"Back lode study*","path":[[-118.2,-211],[-114.5,-219],[-109.8,-228.8],[-106,-238],[-104.5,-245]],"r":1.7,"peak":3.45,"section":[[210.364,-201.168],[210.092,-196.736],[227.055,-196.583],[228.819,-194.535],[242.389,-194.413],[246.053,-198.851],[245.917,-200.884]],"baseZ":-201.168,"source":"MRT 040_030 · 31 March 1933","note":"Documented longitudinal back-lode outline. East–west alignment and route to main lode unresolved; isolated reconstruction, no connecting tunnel. Width, timber and opening condition illustrative.","new":true,"separate":true},{"id":"S9C","level":9,"name":"No. 9 central main-lode study","mapLabel":"Central stope*","path":[[14.951,-145.689],[16.219,-150.73],[18.328,-155.616],[20.091,-161.167],[21.18,-167.043],[22.431,-173.255]],"r":1.8,"peak":8,"section":[[145.689,-19.812],[145.689,-9.162],[173.255,-9.162],[173.255,-19.812]],"baseZ":-19.812,"source":"MRT 0040_042 (1924) / 0040_015 (1926)","note":"The 5 March 1924 plan shows hatched ground around this existing drive; MRT 040_015 (1926), main-lode stoping above No. 9, supports the inter-level association. The Examiner (15 July and 29 October 1929) records No. 2 S.C. fourth-floor work at No. 9 (October specifies main lode). The exact named stope is not located; height, width, open-void condition and stulls are illustrative.","new":true},{"id":"S10N","level":10,"name":"No. 10 northern main-lode study","mapLabel":"Northern stope*","path":[[3.503,-193.805],[5.269,-201.267],[6.009,-209.393],[7.787,-216.009],[10.419,-222.128]],"r":1.9,"peak":7.5,"section":[[193.805,-38.1],[193.805,-28.2],[222.128,-28.2],[222.128,-38.1]],"baseZ":-38.1,"source":"MRT 0040_040 (1924) / 0040_015 (1926)","note":"Hatching lies along this existing northern drive on 8 May 1924 plan; MRT 040_015 (1926) shows main-lode stoping above No. 10. The reports identify No. 1 stope (1915), wing and leading stopes (1928), but these cannot be individually matched to this selected location. Height, width, open-void condition and stulls are illustrative.","new":true},{"id":"S1S","level":1,"name":"No. 1 southern workings study","mapLabel":"South stope*","path":[[-14.668,47.798],[-7.179,37.512],[-3.059,30.983]],"r":1.45,"peak":2,"section":[[-47.798,135.636],[-47.798,139.456],[-30.983,139.456],[-30.983,135.636]],"baseZ":135.636,"source":"Nye GSB33 Plate XXII (1923); MRT 040_015 (1926 section)","note":"Examiner 19 May 1898, manager report dated 14 May, explicitly records stoping in No. 1 tunnel south level yielding sulphide and oxidised ores. Nye GSB33 Plate XXII maps the selected approximate upper drive; the 1926 longitudinal section 040_015 shows shallow main-lode stoping above the southern No. 1 workings. This is a representative study, not an individually surveyed cavity. Height, width, stulls and open-void condition are illustrative.","new":true},{"id":"S2N","level":2,"name":"No. 2 northern workings study","mapLabel":"North stope*","path":[[113.161,-199.32],[114.101,-206.997],[118.633,-224.252]],"r":1.7,"peak":6.65,"section":[[199.32,114.3],[199.32,123.55],[224.252,123.55],[224.252,114.3]],"baseZ":114.3,"source":"Nye GSB33 Plate XXII (1923); MRT 040_015 (1926 section)","note":"The database cites the 3 June 1898 report for No. 2 northern stoping, lode about 8 ft (not cavity width); the original June clipping was not recovered in this pass. The 1926 section shows stoped ground above the northern No. 2 drive mapped on Nye Plate XXII. The February 1902 report records a 53 ft opened length of lower stope but its location and distinction from earlier workings remain unresolved. This study does not identify that lower stope. Height, width, stulls and open-void condition are illustrative.","new":true},{"id":"S4N","level":4,"name":"No. 4 northern — towards No. 3 study","mapLabel":"No. 3–4 stope*","path":[[88.366,-183.409],[87.381,-191.345],[86.003,-197.435],[87.852,-203.603]],"r":1.65,"peak":5.4,"section":[[183.409,79.248],[183.409,87.248],[203.603,87.248],[203.603,79.248]],"baseZ":79.248,"source":"MRT 040_015 (1926) / 040_017 (600 North); Nye GSB33 Plate XXII (1923)","note":"MRT 040_015 (1926 longitudinal section) shows main-lode stoped ground between Nos. 3 and 4 across this north-grid band. MRT 040_017 (600 North cross-section) corroborates the dipping lode between the levels; Nye GSB33 Plate XXII supplies the approximate drive route. Magnet Research Database L-00065 records the last stope below No. 3 being worked in 1926; the original report was not reopened during this pass and its individual position is unresolved. The chamber is a simplified illustrative vertical envelope over the existing No. 4 drive, not a surveyed dipping cavity or a connection to No. 3. Height, width, stulls and open-void condition are illustrative.","new":true},{"id":"S3N","level":3,"name":"No. 3 northern lode study","mapLabel":"Northern stope*","path":[[78.944,-147.972],[83.052,-154.195],[88.892,-163.522],[92.449,-172.181],[97.62,-180.879]],"r":1.67,"peak":6.6,"section":[[147.972,99.06],[147.972,109.47999999999999],[180.879,109.47999999999999],[180.879,99.06]],"baseZ":99.06,"source":"Nye GSB33 Plate XXII (1923); MRT 040_015 (1926)","note":"Main-lode hatching above No. 3 in the 1926 longitudinal section coincides with the north-grid band of this approximate route. Selected span, height, width, timber and open-void condition are interpretive; no surveyed vertical connection is implied.","new":true},{"id":"S5C","level":5,"name":"No. 5 central workings study","mapLabel":"Central stope*","path":[[68.147,-152.302],[68.006,-148.624],[65.893,-143.98],[62.406,-137.16],[59.636,-132.194],[55.886,-126.898]],"r":1.65,"peak":5.2,"section":[[126.898,59.436],[126.898,68.45599999999999],[152.302,68.45599999999999],[152.302,59.436]],"baseZ":59.436,"source":"Nye GSB33 Plate XXII (1923); MRT 040_015 (1926)","note":"Overlapping Main Lode and Western Branch stoping hatches above No. 5 support this approximate central north-grid band; exact lode identity unresolved. Selected span, height, width, timber and open-void condition are interpretive; no surveyed vertical connection is implied.","new":true},{"id":"S6S","level":6,"name":"No. 6 southern workings study","mapLabel":"South stope*","path":[[45.489,-141.647],[45.23,-134.906],[44.314,-127.842],[40.146,-120.086]],"r":1.65,"peak":6.5,"section":[[120.086,39.624],[120.086,49.944],[141.647,49.944],[141.647,39.624]],"baseZ":39.624,"source":"Nye GSB33 Plate XXII (1923); MRT 040_015 (1926)","note":"Main-lode hatching above No. 6 in the 1926 longitudinal section supports the southern north-grid band; lateral alignment approximate. Selected span, height, width, timber and open-void condition are interpretive; no surveyed vertical connection is implied.","new":true},{"id":"S7S","level":7,"name":"No. 7 southern drive study","mapLabel":"South stope*","path":[[23.036,-127.937],[19.068,-125.391],[16.286,-120.119],[13.516,-115.153],[10.446,-110.792],[5.763,-106.392]],"r":1.8,"peak":8,"section":[[106.392,19.812],[106.392,31.632],[127.937,31.632],[127.937,19.812]],"baseZ":19.812,"source":"Nye GSB33 Plate XXII (1923); MRT 040_015 (1926)","note":"Main-lode hatching between Nos. 6 and 7 in the 1926 longitudinal section supports the southern north-grid band along the existing drive. Selected span, height, width, timber and open-void condition are interpretive; no surveyed vertical connection is implied.","new":true},{"id":"S11N","level":11,"name":"No. 11 northern main workings study","mapLabel":"Northern stope*","path":[[-14.492,-203.107],[-11.303,-211.733],[-11.547,-218.608],[-7.098,-222.087],[-4.198,-225.209]],"r":1.85,"peak":9.5,"section":[[203.107,-59.436],[203.107,-46.116],[225.209,-46.116],[225.209,-59.436]],"baseZ":-59.436,"source":"MRT 0040_041 (1923); MRT 040_015 (1926)","note":"The No. 11 level plan depicts hatched stoped ground along the selected north-drive band, corroborated by the section. Distinct from the separate 1933 Back Lode study. Selected span, height, width, timber and open-void condition are interpretive; no surveyed vertical connection is implied.","new":true},{"id":"S12C","level":12,"name":"No. 12 central main-lode study","mapLabel":"Central stope*","path":[[-34.693,-157.749],[-35.906,-166.601],[-37.295,-175.786]],"r":1.8,"peak":11,"section":[[157.749,-82.296],[157.749,-67.47600000000001],[175.786,-67.47600000000001],[175.786,-82.296]],"baseZ":-82.296,"source":"MRT 0040_031 (1924); MRT 040_015 (1926); Nye GSB33 pp.172–174","note":"Hatched stoped ground in the No. 12 plan and 1926 section overlaps the existing main-drive band. This is not identified as the 1939 C Lode. Selected span, height, width, timber and open-void condition are interpretive; no surveyed vertical connection is implied.","new":true},{"id":"S13S","level":13,"name":"No. 13 central-south main-lode study","mapLabel":"South stope*","path":[[-56.556,-148.569],[-56.071,-155.821],[-55.418,-163.58],[-54.942,-173.531]],"r":1.9,"peak":12.4,"section":[[148.569,-111.252],[148.569,-95.032],[173.531,-95.032],[173.531,-111.252]],"baseZ":-111.252,"source":"MRT 0040_037 (1924); MRT 040_015 (1926); Nye GSB33 pp.172–174","note":"Plan hatching and the 1926 section align with the selected main-drive band, separate from the existing No. 13 north study. It is not identified as the reported West Lode. Selected span, height, width, timber and open-void condition are interpretive; no surveyed vertical connection is implied.","new":true}];
stopeExperiments.push(...newStopeStudies);
// R.G. Hales, 1924 Mines Department annual report, p.7: north and south drives
// at No.14 were stoped across widths of 18–48 feet, with mullock used for filling.
// Which drive carried either endpoint of the range is not stated. Both examples
// below are illustrative cross-sections centred on existing mapped drive vertices.
const width14=[
 {id:'S14S',center:[-77.799,-168.102],ft:18,rise:4.0,yaw:Math.PI/2,fill:[{p:[-79.80,-168.45],r:.48,h:.46}]},
 {id:'S14N',center:[-84.742,-208.05],ft:48,rise:5.0,yaw:Math.PI/2,fill:[{p:[-88.85,-204.58],r:1.22,h:1.05},{p:[-87.75,-203.65],r:.93,h:.82},{p:[-89.9,-205.7],r:.85,h:.66}]}
];
for(const a of width14){
 const st=stopeExperiments.find(s=>s.id===a.id);
 st.apex={...a,r:a.ft*.3048/2,source:'R. G. Hales, Mines Department AR1924, p. 7',shortSource:'Hales (1924), p. 7',title:'No. 14 '+(a.id==='S14N'?'north':'south')+' · '+a.ft+' ft width example',label:'No. 14 '+a.ft+' ft worked-width example · recorded range 18–48 ft; location and partial mullock fill illustrative'};
}
// No.14: R.G. Hales, AR1922 pp.13–14 and AR1923 p.8.
 // These are representative local sections, not newly surveyed stopes or chronological layers.
const extra14=[
 {id:'S14WING',center:[-76.33934,-201.27576],r:15*.3048/2,upperR:20*.3048/2,rise:15*.3048,ft:15,yaw:Math.PI/2,pitch:.45,wing:true,source:'R. G. Hales, Mines Department AR1922, pp. 13–14',shortSource:'Hales (1922), pp. 13–14',title:'No. 14 · 1922 wing stoping (15 / 20 ft)',label:'1922 wing stoping · 15 ft at floor; 20 ft above drive back, 15 ft high · location, shape and retained void illustrative'},
 {id:'S14_30',center:[-75.419,-193.361],r:30*.3048/2,rise:4,ft:30,yaw:Math.PI/2,pitch:.24,source:'R. G. Hales, Mines Department AR1923, p. 8',shortSource:'Hales (1923), p. 8',title:'No. 14 · 1923 worked width (30–33 ft)',label:'1923 · 30 ft extracted; 33 ft stope width also reported · 30 ft modelled; location, height and surviving void illustrative'}
];
stopeExperiments.find(s=>s.id==='S14N').extraWidths=extra14;
function widthStudies(s){return s.extraWidths?(s.apex?[s.apex,...s.extraWidths]:s.extraWidths):s.apex?[s.apex]:[]}
function widthStudyAt(g,x,z){return (g.stopes||[]).flatMap(widthStudies).filter(a=>Math.hypot(x-a.center[0],z-a.center[1])<=a.r).sort((a,b)=>Math.hypot(x-a.center[0],z-a.center[1])-Math.hypot(x-b.center[0],z-b.center[1]))[0]}
function extraWidthRise(a,x,z){
 const d=Math.hypot(x-a.center[0],z-a.center[1]);
 if(a.wing){const f=clamp(1-(d-a.r)/1.5,0,1);return a.rise*f*f*(3-2*f)}
 const u=clamp(d/a.r,0,1);return a.rise*(1-u*u)*(1-u*u)
}
// Widen only the raised wall/roof. Floor collision remains the recorded 15-foot width.
function wingWarp(a,x,z,f){
 if(!a||!f)return [x,z];const dx=x-a.center[0],dz=z-a.center[1],d=Math.hypot(dx,dz);
 if(d<.00001||d>=a.r+1.8)return [x,z];
 const w=d<=a.r?d/a.r:1-(d-a.r)/1.8,delta=(a.upperR-a.r)*w*f;
 return [x+dx/d*delta,z+dz/d*delta]
}
const stopeDisplayHeights={"S8S":30,"S13N":58,"S14S":74,"S14N":26,"S15S":73,"S15N":69,"S16M":76,"S8N":30,"S15F":14,"S16B":21,"S9C":34,"S10N":32,"S1S":12,"S2N":29,"S4N":25,"S3N":34,"S5C":30,"S6S":34,"S7S":39,"S11N":44,"S12C":49,"S13S":53};
function stopeHeightLabel(s){const ft=stopeDisplayHeights[s.id];return '≈ '+ft+' ft ('+Math.round(ft*.3048)+' m)'}
function stopeHeightHistory(level){const items=stopeExperiments.filter(s=>s.level===level);return items.length?'<p class="archive-note"><strong>Approximate modelled chamber heights</strong> (floor to highest rendered ceiling; not measured cavities):</p><ul>'+items.map(s=>'<li>'+escHTML(s.name)+': '+escHTML(stopeHeightLabel(s))+(s.new?' · '+escHTML(s.note)+' · '+escHTML(s.source):'')+(widthStudies(s).map(a=>' · '+escHTML(a.label)+' · '+escHTML(a.source)+'; exact placement and shape not established.').join(''))+'</li>').join('')+'</ul>':''}
for(const gg of geometry){gg.stopes=[]}
for(const s of stopeExperiments){if(s.separate)continue;const gg=geometry[levels.findIndex(l=>l.level===s.level)];gg.stopes.push(s);gg.stope=gg.stopes[0]}
function stopeSegments(s){return [...s.path.slice(1).map((b,i)=>[s.path[i],b,s.r]),...widthStudies(s).map(a=>[a.center,a.center,a.r])]}
function stopeDistance(s,x,z){return Math.sqrt(Math.min(...stopeSegments(s).map(([a,b])=>distance2(x,z,a,b)),...(s.approach?[distance2(x,z,s.approach,s.mouth)]:[])))}
function nearbyStope(g,x,z){return (g.stopes||[]).map(s=>({s,d:stopeDistance(s,x,z)})).sort((a,b)=>a.d-b.d).find(a=>a.d<Math.max(5,a.s.apex?.r||0))?.s||null}

function stopeCaps(g){return (g.stopes||[]).flatMap(s=>[...(s.approach?[[s.approach,s.mouth,WIDTH]]:[]),...stopeSegments(s)])}
function stopeRiseFor(s,x,z){
 if(s.id==='S13N'){
  let t=clamp((-z-209.4)/5.1,0,1);t=t*t*(3-2*t);
  let d=Math.sqrt(distance2(x,z,s.mouth,s.far));let edge=clamp((3.8-d)/1.9,0,1);
  const old=t*edge*(13.1+1.1*Math.sin(x*.83+z*.48)+.65*Math.sin(z*1.47));
  const a=s.apex;if(!a)return old;
  const u=clamp(Math.hypot(x-a.center[0],z-a.center[1])/a.r,0,1);
  return Math.max(old,a.rise*(1-u*u)*(1-u*u));
 }
 // Draw height is an illustrative selection beneath the longitudinal hatch limits.
 // Fade into the ordinary drive at each end; no hole down or route to above levels.
 const lo=Math.min(...s.path.map(p=>-p[1])),hi=Math.max(...s.path.map(p=>-p[1])),n=-z;
 const f=clamp(Math.min(n-lo,hi-n)/Math.min(2.6,(hi-lo)*.23),0,1),blend=f*f*(3-2*f);
 const d=s.apex?Math.sqrt(Math.min(...s.path.slice(1).map((b,i)=>distance2(x,z,s.path[i],b)))):stopeDistance(s,x,z),edge=clamp((s.r+1.6-d)/1.9,0,1);
 const heights=[];for(let i=0;i<s.section.length;i++){const a=s.section[i],b=s.section[(i+1)%s.section.length];if(n>=Math.min(a[0],b[0])&&n<=Math.max(a[0],b[0])&&a[0]!==b[0])heights.push(mix(a[1],b[1],(n-a[0])/(b[0]-a[0])))}
 const cap=heights.length?Math.max(0,Math.max(...heights)-s.baseZ-HEIGHT-.45):0;
 const original=blend*edge*Math.max(0,Math.min(cap,s.peak+1.1*Math.sin(x*.83+z*.48)+.55*Math.sin(z*1.47)));
 const a=s.apex;if(!a)return original;
 const u=clamp(Math.hypot(x-a.center[0],z-a.center[1])/a.r,0,1);
 return Math.max(original,Math.min(cap,a.rise*(1-u*u)*(1-u*u)),...(s.extraWidths||[]).map(a=>extraWidthRise(a,x,z)))
}
function stopeRise(g,x,z){return Math.max(g.pump16&&pumpSdf(x,z)<.15?.65:0,...(g.stopes||[]).map(s=>stopeRiseFor(s,x,z)))}
function stopeNear(g,x,z){return !!nearbyStope(g,x,z)}
function dripSites(g){let pts=[],dist=0;for(let [a,b] of g.seg){let d=Math.hypot(b[0]-a[0],b[1]-a[1]);dist+=d;if(dist<5.2)continue;dist=0;let t=.25+.5*(.5+.5*Math.sin(a[0]*2.1+a[1]*5.2));let p=along(a,b,t),v=norm(sub(b,a)),side=Math.sin(a[0]*2.8+a[1])>0?1:-1;p=[p[0]-v[1]*side*.83,p[1]+v[0]*side*.83];if(inside(g,p[0],p[1],.15))pts.push({x:p[0],z:p[1],phase:Math.abs(Math.sin(p[0]*13.3+p[1]*9.1)*10)%1.3})}return pts}
for(let gg of geometry)gg.drips=dripSites(gg);
function makeDrips(t){let m=new Mesh();for(let site of g.drips){if(Math.hypot(site.x-player.x,site.z-player.z)>21)continue;let phase=(t*.74+site.phase)%1.7;if(phase>1.05)continue;let y=2.53-2.49*phase*phase;let x=site.x,z=site.z;m.box(x,y,z,.014,.075+.095*phase,.014,6)}return m}

// Cosmetic, bounded cleanup of isolated sub-metre rock splinters created by
// overlapping illustrative tunnel envelopes. Never alter surveyed centrelines.
function cleanShellIslands(g,f,nx,nz,ox,oz,recessCaps){
 g.shellCleanup=null;
 if(g.ventRecesses)return;
 const visited=new Uint8Array(f.length),changed=[];
 for(let k=0;k<f.length;k++){
  if(visited[k]||f[k]<=0||f[k]>.50)continue;
  const group=[k];visited[k]=1;let protectedIsland=false;
  for(let q=0;q<group.length;q++){
   const n=group[q],i=n%nx,j=Math.floor(n/nx),x=ox+i*GRID,z=oz+j*GRID;
   if(i===0||j===0||i===nx-1||j===nz-1||Math.hypot(x-g.landing[0],z-g.landing[1])<g.stationRadius+.8||recessCaps.some(([a,b,r])=>distance2(x,z,a,b)<(r+.8)**2))protectedIsland=true;
   for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
    if(!di&&!dj||i+di<0||i+di>=nx||j+dj<0||j+dj>=nz)continue;
    const l=n+dj*nx+di;
    if(f[l]<=0)continue;
    if(f[l]>.50){protectedIsland=true;continue;}
    if(!visited[l]){visited[l]=1;group.push(l)}
   }
  }
  // Retain substantial pillars, long ribs, and rock attached to the country rock.
  if(!protectedIsland&&group.length*GRID*GRID<=4){
   for(const n of group){changed.push([ox+(n%nx)*GRID,oz+Math.floor(n/nx)*GRID]);f[n]=-.22}
  }
 }
 if(changed.length)g.shellCleanup={changed,f,nx,nz,ox,oz};
}
function nearShellCleanup(g,x,z,r=1.4){return !!g.shellCleanup?.changed.some(p=>(x-p[0])**2+(z-p[1])**2<r*r)}
function shellField(g,x,z){
 const s=g.shellCleanup;if(!s)return Infinity;
 const u=(x-s.ox)/GRID,v=(z-s.oz)/GRID,i=Math.floor(u),j=Math.floor(v);
 if(i<0||j<0||i>=s.nx-1||j>=s.nz-1)return Infinity;
 const k=j*s.nx+i;return mix(mix(s.f[k],s.f[k+1],u-i),mix(s.f[k+s.nx],s.f[k+s.nx+1],u-i),v-j)
}
function shellLocalClearance(g,x,z,margin){
 if(!nearShellCleanup(g,x,z,.85))return false;
 // Only the already enclosed splinter footprint gets local collision clearance.
 if(shellField(g,x,z)>-.04)return false;
 for(let i=0;i<8;i++){const a=i*Math.PI/4;if(shellField(g,x+margin*Math.cos(a),z+margin*Math.sin(a))>-.015)return false}
 return true
}

function inside(g,x,z,margin=0){if(margin>0&&(g.stopes||[]).some(s=>s.apex?.fill?.some(f=>Math.hypot(x-f.p[0],z-f.p[1])<f.r+margin)))return false;if(g.pump16&&margin>0&&pumpBlocked(x,z,margin))return false;if(g.pump16&&pumpSdf(x,z)<=-margin)return true;if(margin>0&&g.ventRecesses){for(const p of ventLayout){const dx=x-p.center[0],dz=z-p.center[1],u=dx*p.side[0]+dz*p.side[1],v=dx*p.tangent[0]+dz*p.tangent[1];if(Math.abs(u)<.72+margin&&Math.abs(v)<.84+margin)return false;}}if(margin>0&&g.ventDoorBlocked){const p=xz(ventData.door),a=xz(ventData.branch.at(-2)),v=norm(sub(p,a));if((x-p[0])*v[0]+(z-p[1])*v[1]>-.25&&Math.hypot(x-p[0],z-p[1])<2.2)return false;}if(margin>0&&g.prop&&Math.hypot(x-g.prop.x,z-g.prop.z)<g.prop.r+margin)return false;const rr=(WIDTH-margin)**2, sr=(g.stationRadius-margin)**2;if((x-g.landing[0])**2+(z-g.landing[1])**2<=sr)return true;for(let [a,b] of g.seg)if(distance2(x,z,a,b)<=rr)return true;for(const [a,b,r] of stopeCaps(g))if(distance2(x,z,a,b)<=(r-margin)**2)return true;return manwayWalkable(g,x,z,margin)||shellLocalClearance(g,x,z,margin)}
function rockN(x,z,h){return Math.sin(x*6.2+z*3.1+h*.9)*.045+Math.sin(x*2.7-z*3.8+h*5.)*.036}
function floorY(x,z){return .03*Math.sin(x*2.9+z*.7)+.022*Math.sin(z*4.7-x*.9)}
// No. 4 Adit surface impression: illustrative scenery only, no surveyed routes altered.
const portalLevel=levels.findIndex(l=>l.level===4);
let portalEntry,portalOut,portalRight,activePortalLevel=-1;
function setPortal(i){
 const L=levels[i];activePortalLevel=[1,2,4].includes(L.level)?i:-1;
 const route=L.level===2?L.lines.find(l=>l.id==='L2-P01'):L.lines[0];
 const p=activePortalLevel<0?levels[portalLevel].entry:route.points[0],q=activePortalLevel<0?levels[portalLevel].lines[0].points[1]:route.points[1];
 portalEntry=xz(p);portalOut=norm(sub(portalEntry,xz(q)));portalRight=[-portalOut[1],portalOut[0]];
}
setPortal(portalLevel);
function addTentativePortal(m){
 const p=(x,y,t)=>[portalEntry[0]+portalRight[0]*x+portalOut[0]*t,y,portalEntry[1]+portalRight[1]*x+portalOut[1]*t];
 const rot=Math.atan2(portalRight[1],portalRight[0]),box=(x,y,t,w,h,d,mat)=>m.box(...p(x,y,t),w,h,d,mat,rot);
 m.quad(p(-12,-.08,.55),p(12,-.08,.55),p(12,-.3,12),p(-12,-.3,12),30);
 box(-3.3,1.4,.98,4,3,.85,38);box(3.3,1.4,.98,4,3,.85,38);box(0,3.35,.98,10,1.4,.9,38);
 for(const x of [-1.2,1.2])box(x,1.28,.69,.21,2.56,.28,31);box(0,2.53,.69,2.62,.23,.27,31);
}
function portalAx(p){return dot(sub(p,portalEntry),portalOut)}
function portalClip(a,b){
 if(Math.min(Math.hypot(...sub(a.slice(0,2),portalEntry)),Math.hypot(...sub(b.slice(0,2),portalEntry)))>3)return [a,b];
 const da=portalAx(a.slice(0,2))-.66,db=portalAx(b.slice(0,2))-.66;
 if(da>0&&db>0)return null;
 if((da>0)!==(db>0)){const q=a.map((v,i)=>mix(v,b[i],da/(da-db)));return da>0?[q,b]:[a,q]}
 return [a,b]
}
function addPortalYard(m){
 const p=(x,y,t)=>[portalEntry[0]+portalRight[0]*x+portalOut[0]*t,y,portalEntry[1]+portalRight[1]*x+portalOut[1]*t];
 const rot=Math.atan2(portalRight[1],portalRight[0]);
 const box=(x,y,t,w,h,d,mat,angle=0)=>m.box(...p(x,y,t),w,h,d,mat,rot+angle);
 const quad=(a,b,c,d,mat)=>m.quad(p(...a),p(...b),p(...c),p(...d),mat);
 const tri=(a,b,c,mat)=>m.tri(p(...a),p(...b),p(...c),mat);
 const rod=(a,b,r1,r2,mat,sides=10)=>metalLink(m,p(...a),p(...b),r1,r2,mat,sides);
 const rand=(a,b)=>{let v=Math.sin(a*73.23+b*143.71+19.2)*43758.5453;return v-Math.floor(v)};
 // Photo-informed No. 4 Adit timber yard, using Paul's confirmed archival view.
 // Camera-facing direction and exterior placement are interpreted, not surveyed.
 quad([-27,-.075,.45],[27,-.075,.45],[27,-.075,25],[-27,-.075,25],45);
 // Keep the established portal aperture clear; retain weathered timber set.
 box(-3.31,1.43,.98,3.98,3.1,.75,38);box(3.31,1.43,.98,3.98,3.1,.75,38);
 box(0,3.42,.98,10,1.4,.82,38);
 for(const x of [-1.20,1.20]){box(x,1.28,.69,.21,2.56,.28,31);
  rod([x,1.94,.65],[x*.52,2.54,.65],.085,.085,31,4);}
 box(0,2.53,.69,2.62,.23,.27,44);
 // Continuous 680 mm illustrative rail gauge; turn left into the yard.
 const path=t=>-Math.min(6,Math.max(0,t-2.2)**2*.030);
 function track(t,side){let x=path(t),der=(path(t+.025)-path(t-.025))/.05,den=Math.hypot(der,1);return [x+side/den,t-side*der/den]}
 // Continuous profiled rail head, web and foot. Each cross-section follows the curve.
 for(let t=.35;t<19;t+=.38){let u=Math.min(19,t+.38);
  for(const side of [-.34,.34]){
   for(const [lo,hi,y0,y1] of [[-.055,.055,.035,.052],[-.015,.015,.052,.104],[-.030,.030,.104,.132]]){
    const at=(v,x,y)=>{let q=track(v,side+x);return [q[0],y,q[1]]};
    quad(at(t,lo,y1),at(t,hi,y1),at(u,hi,y1),at(u,lo,y1),46);
    quad(at(t,lo,y0),at(t,lo,y1),at(u,lo,y1),at(u,lo,y0),36);
    quad(at(t,hi,y0),at(u,hi,y0),at(u,hi,y1),at(t,hi,y1),36);
   }
  }
 }
 for(let t=.45;t<19;t+=.72){
  let a=track(t,-.54),b=track(t,.54);
  let c=track(t-.085,-.54),d=track(t-.085,.54),e=track(t+.085,-.54),f=track(t+.085,.54);
  quad([c[0],.045,c[1]],[d[0],.045,d[1]],[f[0],.045,f[1]],[e[0],.045,e[1]],44);
  for(const [p1,p2] of [[c,d],[d,f],[f,e],[e,c]])quad([p1[0],-.035,p1[1]],[p2[0],-.035,p2[1]],[p2[0],.045,p2[1]],[p1[0],.045,p1[1]],44);
  for(const side of [-.34,.34]){const a=track(t,side);box(a[0],.052,a[1],.15,.012,.10,36);}
 }
 // Actual photograph shows a steep, fragmented rock cutting to the right.
 // Triangulated rock strata with alternating ridges, not a flat photo plane.
 const cliff=(y,t)=>4.55+y*.40+.45*Math.sin(t*.66+y*.96)+.29*Math.cos(t*1.31-y*2.8)+.16*Math.sin(t*3.0+y*1.2);
 for(let t=2.5;t<19;t+=1.1)for(let y=0;y<8.3;y+=.92){
  const a=[cliff(y,t),y-.06,t],b=[cliff(y+.92,t),y+.86,t],c=[cliff(y+.92,t+1.1),y+.86,t+1.1],d=[cliff(y,t+1.1),y-.06,t+1.1];
  const mid=[(a[0]+b[0]+c[0]+d[0])/4-.16-.44*rand(t,y),y+.40,t+.5];
  tri(a,b,mid,38);tri(b,c,mid,38);tri(c,d,mid,38);tri(d,a,mid,38);
 }
 // Rough stacked round mine timber. Log caps are separate end-grain material.
 function log(a,b,r){
  rod(a,b,r,r*.90,34,12);
  const d=norm(sub(p(...b),p(...a))),u=norm(cross(d,Math.abs(d[1])>.85?[1,0,0]:[0,1,0])),v=cross(d,u);
  for(const [at,s,rr] of [[p(...a),-1,r],[p(...b),1,r*.90]]){
   const c=at.map((x,j)=>x+d[j]*s*.004);
   const ring=(k,radius)=>c.map((q,j)=>q+rr*radius*(u[j]*Math.cos(k*TAU/16)+v[j]*Math.sin(k*TAU/16)));
   for(let i=0;i<16;i++){
    m.tri(c,ring(i,.28),ring(i+1,.28),40);
    for(const [a,b,mat] of [[.28,.32,47],[.32,.52,40],[.52,.56,47],[.56,.76,40],[.76,.80,47],[.80,.94,40],[.94,1,34]])m.quad(ring(i,a),ring(i+1,a),ring(i+1,b),ring(i,b),mat);
   }
  }
 }
 // Horizontal crib bench: 2 courses of timber, front row at t=6.65.
 for(let j=0;j<2;j++)for(let k=0;k<3;k++){let t=6.65+k*.36+j*.10,y=.13+j*.245;log([1.43,y,t],[4.42,y+.008,t+.025],.145)}
 // Stacked heavier rough-hewn wood to right of the seat.
 for(let j=0;j<4;j++)for(let k=0;k<4-j;k++){let x=3.65+k*.32+j*.15,t=3.4+.16*rand(j,k),y=.14+j*.255;log([x,y,t],[x+.06,y+.04,t+2.7+rand(k,j)*.4],.145+.016*rand(j,k))}
 // Squared mine timbers farther behind, staggered ends.
 for(let j=0;j<5;j++)for(let k=0;k<4;k++)box(2.25+k*.31, .10+j*.22,9.65+.11*rand(j,k),.29,.20,2.0+.50*rand(k,j),31);
 // Open-sided timber work shelter. Photo-derived period details; dimensions interpreted.
 const l=-4.40,r=-2.0,f=4.9,b=8.5;
 const roofY=x=>2.58-(x-l)*.13;
 // Raised uneven plank sill, heavy posts and exposed rafters.
 for(const t of [f,b])for(const x of [l,r]){
  box(x,1.10,t,.20,2.28,.21,31);
  box(x,.04,t,.27,.12,.28,38);
 }
 for(const x of [l,r]){
  box(x,roofY(x)-.14,(f+b)/2,.15,.20,b-f+.27,44);
  box(x,1.26,b,.13,2.37,.14,31);
 }
 for(const t of [f,f+1.17,f+2.34,b]){
  box((l+r)/2,2.39,t,r-l+.45,.16,.13,44);
  rod([l,1.75,t],[l+.60,2.37,t],.068,.068,31,4);
  rod([r,1.70,t],[r-.63,2.36,t],.068,.068,31,4);
 }
 // Dark interior, weathered split slabs with visible gaps and two cross rails.
 quad([l-.015,.10,b+.02],[r+.015,.10,b+.02],[r+.015,2.42,b+.02],[l-.015,2.42,b+.02],37);
 for(let x=l+.10,k=0;x<r-.06;x+=.19,k++){
  let h=2.05+.11*rand(k,2),w=.14+.035*rand(k,4);
  box(x,h/2+.14,b-.03,w,h,.085,31);
  if(k%3===0){box(x,.53,b-.081,.026,.026,.012,37);box(x,1.69,b-.081,.026,.026,.012,37);}
 }
 for(const y of [.49,1.67])box((l+r)/2,y,b-.095,r-l+.03,.10,.105,44);
 // Left wall: mismatched vertical slabs with darker battens; open front and near side.
 for(let t=f+.10,k=0;t<b;t+=.17,k++){
  let h=2.18+.08*rand(k,3);box(l-.03,h/2+.08,t,.085,h,.14+.015*rand(k,7),31);
  if(k%5===0)box(l+.035,1.1,t,.035,2.04,.06,44);
 }
 // Partial corrugated galvanised iron wall on the far half of the right side.
 for(let t=b-1.16;t<b+.015;t+=.055){
  let x=r+.035+.026*Math.sin((t-b)*TAU/.155),x2=r+.035+.026*Math.sin((t-b+.055)*TAU/.155);
  quad([x,.16,t],[x2,.16,t+.055],[x2,2.26,t+.055],[x,2.26,t],32);
 }
 for(const y of [.17,2.28])box(r+.04,y,b-.59,.09,.08,1.28,44);
 // Corrugations are real folded geometry, with sheet laps and exposed timber fascia.
 const rf=f-.35,rb=b+.37,x0=l-.33,x1=r+.38;
 for(let t=rf,k=0;t<rb;t+=.041,k++){
  const t2=Math.min(t+.041,rb),h1=.027*Math.sin((t-rf)*TAU/.145),h2=.027*Math.sin((t2-rf)*TAU/.145);
  for(const [a,c] of [[x0,(l+r)*.5],[(l+r)*.5,x1]]){
   quad([a,roofY(a)+h1,t],[c,roofY(c)+h1,t],[c,roofY(c)+h2,t2],[a,roofY(a)+h2,t2],32);
  }
 }
 box((l+r)/2,2.45,rf+.04,x1-x0,.16,.13,44,.0);
 box(r+.30,roofY(r+.30)-.07,(rf+rb)/2,.09,.17,rb-rf,44);
 for(let t=f+.18;t<b;t+=1.2)box(r+.32,roofY(r+.32)-.10,t,.018,.022,.022,37);
 // Work bench, low timber rail and period barrel inside the open bay.
 box(l+.58,.82,b-.63,.92,.12,1.02,44);
 for(const dx of [-.32,.32])for(const dt of [-.40,.40])box(l+.58+dx,.42,b-.63+dt,.085,.79,.085,31);
 const barrel=[l+.55,0,f+1.15];
 rod(barrel,[barrel[0],.72,barrel[2]],.25,.26,34,16);
 for(const y of [.13,.59])rod([barrel[0],y,barrel[2]],[barrel[0],y+.046,barrel[2]],.268,.268,36,16);
 rod([barrel[0],.721,barrel[2]],[barrel[0],.735,barrel[2]],.257,.257,44,16);
 // Small stacks of sawn offcuts and a metal tin under the roof.
 for(let i=0;i<6;i++)box(l+.45+.10*rand(i,4),.07+i*.075,b-.25,.38,.065,.62+.10*rand(i,9),44);
 rod([l+.65,.89,b-.63],[l+.65,1.08,b-.63],.085,.085,42,14);
 // Tall pole/wooden crossbar and period white porcelain insulators.
 for(const [x,t,h] of [[-3.20,4.25,3.35],[-3.3,12,3.8]]){
  rod([x,-.06,t],[x,h,t],.10,.075,34);
  box(x,h-.13,t,1.48,.14,.13,31);
  for(const dx of [-.53,.53]){rod([x+dx,h-.06,t],[x+dx,h+.10,t],.075,.055,41,10);rod([x+dx,h+.02,t],[x+dx,h+.08,t],.095,.095,41,10);}
 }
 for(const dx of [-.53,.53])for(let k=0;k<9;k++){
  const a=k/9,b=(k+1)/9,wire=t=>[-3.20+dx-.10*t,3.45+.45*t-.52*t*(1-t),4.25+7.75*t];rod(wire(a),wire(b),.012,.012,37,5);
 }
 // Crib tins on the stack and ground beside the seated figures.
 for(const [x,y,t] of [[2.57,.45,6.43],[3.36,.0,5.90]]){
  rod([x,y+.02,t],[x,y+.20,t],.085,.087,42,12);
  rod([x-.08,y+.18,t],[x,y+.31,t],.012,.012,36,6);rod([x,y+.31,t],[x+.08,y+.18,t],.012,.012,36,6);
 }
 // Uneven spoil and a little drainage beside the rails.
 for(let i=0;i<125;i++){let t=2+rand(i,8)*19,x=(rand(i,4)-.5)*17;if(Math.abs(x-path(t))<.79)continue;let h=.035+rand(i,2)*.20,r=.09+rand(i,6)*.24;
  tri([x-r,-.02,t-r],[x+r,-.01,t-r*.6],[x,h,t+r*.15],38);tri([x+r,-.01,t-r*.6],[x-r*.2,-.02,t+r],[x,h,t+r*.15],38);}
 // Vegetated slope and irregular trees behind the cutting.
 const hill=(x,t)=>-.075+Math.max(0,t-12)*.44+Math.max(0,x-4)*.26+Math.max(0,-x-7)*.18+Math.max(0,t-12)*.052*Math.sin(x*.5+t*.67);
 for(let t=12;t<65;t+=3.5)for(let x=-30;x<30;x+=3.5)quad([x,hill(x,t),t],[x+3.5,hill(x+3.5,t),t],[x+3.5,hill(x+3.5,t+3.5),t+3.5],[x,hill(x,t+3.5),t+3.5],33);
 function crown(cx,cy,ct,r,h,key){
  const ring=(j,k)=>{const a=k*TAU/9,phi=j*Math.PI/4,rr=r*(.82+.30*rand(key+j,k));return [cx+Math.cos(a)*Math.sin(phi)*rr,cy+Math.cos(phi)*h*(.90+.22*rand(k,key+j)),ct+Math.sin(a)*Math.sin(phi)*rr]};
  for(let j=0;j<4;j++)for(let k=0;k<9;k++)quad(ring(j,k),ring(j,k+1),ring(j+1,k+1),ring(j+1,k),33);
 }
 function tree(x,t,h){
  const y=hill(x,t),tx=x+(rand(x,t)-.5)*.6;rod([x,y-.1,t],[tx,y+h*.96,t+.1],.14,.045,34,7);
  for(let k=0;k<4;k++){let angle=k*TAU/4+rand(t,x),r=h*(.14+.06*rand(k,t)),cx=tx+Math.cos(angle)*h*.14,ct=t+Math.sin(angle)*h*.14,cy=y+h*(.68+.08*rand(x,k));
   rod([tx,y+h*.48,t+.1],[cx,cy,ct],.075,.03,34,5);crown(cx,cy,ct,r,h*.22,k+t);}
 }
 for(let i=0;i<82;i++){let x=(rand(i,11)-.5)*49,t=14+rand(i,19)*44;tree(x,t,2.6+rand(i,13)*5.2)}
 for(let i=0;i<38;i++){let t=12.6+rand(i,12)*13,x=(rand(i,14)-.5)*18;if(x>3.8&&x<7)continue;crown(x,hill(x,t)+.38,t,.48+rand(i,19)*.53,.45+rand(i,11)*.4,i+30);}
 // Ferns and low scrub around the cutting, against the timber yard.
 for(let k=0;k<24;k++){
  let x=4.2+rand(k,3)*.65,t=3+rand(k,7)*13,y=.0,h=.18+.36*rand(k,8);
  if(x<4.6&&t<8.1)continue;
  for(let j=0;j<7;j++){let a=j*TAU/7+rand(k,j),dx=Math.cos(a),dz=Math.sin(a);
   for(let n=1;n<=5;n++){let u=n/5,L=h*.9,px=x+dx*L*u,pt=t+dz*L*u,py=y+h*Math.sin(u*1.6),w=.09*(1-u*.6);
    tri([px,py,pt],[px-dz*w-dx*.055,py-.018,pt+dx*w-dz*.055],[px-dx*.055,py-.035,pt-dz*.055],33);
    tri([px,py,pt],[px+dz*w-dx*.055,py-.018,pt-dx*w-dz*.055],[px-dx*.055,py-.035,pt-dz*.055],33);
   }
  }
 }
 // Single narrow trunk and sparse bush close to the photographed rock cutting.
 tree(.85,14.2,8.3);
 for(let i=0;i<24;i++){let t=8+rand(i,5)*12,x=5+rand(i,7)*2.4,y=1+rand(i,1)*7;
  for(let j=0;j<5;j++){let a=j*TAU/5;tri([x-.1,y,t],[x+.15,y+.34,t+.16],[x-.55,y+.15+rand(i,j)*.23,t+.42*Math.sin(a)],33)}}
 quad([-58,-14,72],[58,-14,72],[58,45,72],[-58,45,72],35);
}

function shellMesh(g){
 const recessCaps=[...stopeCaps(g),...(g.ventRecesses||[]),...(g.manwayCaps||[])];
 const wing=(g.stopes||[]).flatMap(widthStudies).find(a=>a.wing);
 const m=new Mesh(), p=g.seg.flat().concat([g.landing],recessCaps.flatMap(s=>s.slice(0,2)),g.pump16?pumpCorners():[]);const pad=g.stopes?.some(s=>s.apex)?Math.max(4,...recessCaps.map(s=>s[2]+GRID*2)):4;
 const ox=Math.floor((Math.min(...p.map(v=>v[0]))-pad)/GRID)*GRID,oz=Math.floor((Math.min(...p.map(v=>v[1]))-pad)/GRID)*GRID;
 const nx=Math.ceil((Math.max(...p.map(v=>v[0]))+pad-ox)/GRID)+1,nz=Math.ceil((Math.max(...p.map(v=>v[1]))+pad-oz)/GRID)+1;
 let f=new Float32Array(nx*nz);f.fill(8);
 function raster(a,b,r){const pad=r+GRID*2;let i0=clamp(Math.floor((Math.min(a[0],b[0])-pad-ox)/GRID),0,nx-1),i1=clamp(Math.ceil((Math.max(a[0],b[0])+pad-ox)/GRID),0,nx-1),j0=clamp(Math.floor((Math.min(a[1],b[1])-pad-oz)/GRID),0,nz-1),j1=clamp(Math.ceil((Math.max(a[1],b[1])+pad-oz)/GRID),0,nz-1);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.sqrt(distance2(ox+i*GRID,oz+j*GRID,a,b))-r,k=j*nx+i;if(d<f[k])f[k]=d}}
 for(let [a,b] of g.seg)raster(a,b,WIDTH);raster(g.landing,g.landing,g.stationRadius);for(const [a,b,r] of recessCaps)raster(a,b,r);
 if(g.pump16)for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*nx+i;f[k]=Math.min(f[k],pumpSdf(ox+i*GRID,oz+j*GRID))}
 cleanShellIslands(g,f,nx,nz,ox,oz,recessCaps);
 function vertex(i,j){return [ox+i*GRID,oz+j*GRID,f[j*nx+i]]}
 function cut(a,b){const t=a[2]/(a[2]-b[2]);return [mix(a[0],b[0],t),mix(a[1],b[1],t),0]}
 function surface(v,ceil){const q=ceil&&wing?wingWarp(wing,v[0],v[1],1):v;return [q[0],ceil?HEIGHT+.12*Math.sin(v[0]*2.3+v[1]*3.1)+.07*Math.sin(v[0]*5.1-v[1]*2.7)+stopeRise(g,v[0],v[1]):floorY(v[0],v[1]),q[1]]}
 const dirCache=new Map();
 function wallDirection(p){let key=p[0].toFixed(4)+','+p[1].toFixed(4);if(dirCache.has(key))return dirCache.get(key);let bx=g.landing[0]-p[0],bz=g.landing[1]-p[1],best=Math.hypot(bx,bz)-g.stationRadius;
  for(let [a,b] of g.seg){let dx=b[0]-a[0],dz=b[1]-a[1],den=dx*dx+dz*dz,t=den?clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/den,0,1):0;
   let x=a[0]+dx*t-p[0],z=a[1]+dz*t-p[1],d=Math.hypot(x,z)-WIDTH;if(d<best){best=d;bx=x;bz=z}}
  for(const [a,b,r] of recessCaps){let dx=b[0]-a[0],dz=b[1]-a[1],den=dx*dx+dz*dz,t=den?clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/den,0,1):0;let x=a[0]+dx*t-p[0],z=a[1]+dz*t-p[1],d=Math.hypot(x,z)-r;if(d<best){best=d;bx=x;bz=z}}
  if(g.pump16&&pumpSdf(...p)<best){const h=.05;bx=pumpSdf(p[0]-h,p[1])-pumpSdf(p[0]+h,p[1]);bz=pumpSdf(p[0],p[1]-h)-pumpSdf(p[0],p[1]+h)}
  if(nearShellCleanup(g,p[0],p[1])){const h=.26,dx=shellField(g,p[0]+h,p[1])-shellField(g,p[0]-h,p[1]),dz=shellField(g,p[0],p[1]+h)-shellField(g,p[0],p[1]-h);if(Math.hypot(dx,dz)>.05){bx=-dx;bz=-dz}}
  const r=norm([bx,bz]);dirCache.set(key,r);return r}
 function wall(a,b,inPt){
 if(g.manwayLandings){const clipped=manwayClipWall(g,a,b);if(!clipped)return;[a,b]=clipped;}
 if(g===geometry[activePortalLevel]){const pair=portalClip(a,b);if(!pair)return;[a,b]=pair;}
  let dx=b[0]-a[0],dz=b[1]-a[1];let inward=norm([-dz,dx]);let mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if((inPt[0]-mx)*inward[0]+(inPt[1]-mz)*inward[1]<0)inward=inward.map(v=>-v);
  const tall=Math.max(stopeRise(g,a[0],a[1]),stopeRise(g,b[0],b[1]))>.001;
  // Uniform band count for all No.13 boundaries gives watertight seams.
  const hs=g.stope?[0,.25,.74,1.25,1.79,2.23,...Array.from({length:14},(_,i)=>mix(2.23,HEIGHT+.25,(i+1)/14))]:[0,.25,.74,1.25,1.79,2.23,2.55,HEIGHT+.25];
  function pt(p,k){const f=clamp((hs[k]-2.23)/(HEIGHT+.25-2.23),0,1);
   const y=hs[k]+stopeRise(g,p[0],p[1])*f,rough=rockN(p[0],p[1],y);let d=wallDirection(p);
   let bulge=.068*Math.sin(p[0]*5.1+p[1]*4.6+y*4.9)+.058*Math.sin(p[0]*2.9-p[1]*2.7+y*2.2)+.033*Math.sin(p[0]*.8+p[1]*1.8+y*5.1);
   let arch=g.stope?.29*f:k>4?(k-4)*.095:0,shift=bulge+arch;if(nearShellCleanup(g,p[0],p[1]))shift*=.55;
   if(g.stope)shift+=.17*Math.sin(y*.81+p[0]*1.9+p[1]*.7)*Math.sin(f*Math.PI)*clamp(stopeRise(g,p[0],p[1])/3,0,1);
   if(wing){const wd=Math.hypot(p[0]-wing.center[0],p[1]-wing.center[1]),w=clamp(1-(wd-wing.r)/1.8,0,1);
    if(w>0){const q=wingWarp(wing,p[0],p[1],f),top=surface(p,true)[1];
     const yy=k===0?floorY(p[0],p[1])-.12:k===hs.length-1?mix(y,top,w):y+rough;
     return [q[0]+d[0]*shift*(1-w),yy,q[1]+d[1]*shift*(1-w)]}
   }
   return [p[0]+d[0]*shift,k===0?floorY(p[0],p[1])-.12:k===hs.length-1?y:y+rough,p[1]+d[1]*shift]}
  for(let k=0;k<hs.length-1;k++){let a0=pt(a,k),b0=pt(b,k),a1=pt(a,k+1),b1=pt(b,k+1);function nn(p,h){let d=wallDirection(p);let y=h>4?-.30-(h-4)*.085:0;return norm([d[0],y,d[1]])}m.quadN(a0,b0,b1,a1,0,nn(a,k),nn(b,k),nn(b,k+1),nn(a,k+1))}
 }
 function triangle(vs){
  let poly=[];const edges=[];let ins=null;
  for(let i=0;i<3;i++){let a=vs[i],b=vs[(i+1)%3];if(a[2]<=0){poly.push(a);ins=a}if((a[2]<=0)!==(b[2]<=0)){const q=cut(a,b);poly.push(q);edges.push(q)}}
  if(g.manwayLandings)poly=manwayClipSurface(g,poly);
  if(poly.length>=3)for(let i=1;i<poly.length-1;i++){m.tri(surface(poly[0],false),surface(poly[i],false),surface(poly[i+1],false),1,[0,1,0]);m.tri(surface(poly[0],true),surface(poly[i+1],true),surface(poly[i],true),0,[0,-1,0])}
  if(edges.length===2&&ins)wall(edges[0],edges[1],ins)
 }
 for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){let a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);if(Math.min(a[2],b[2],c[2],d[2])>0)continue;triangle([a,b,c]);triangle([a,c,d])}
 addWidthFill(m,g);
 return m
}
function addWidthFill(m,g){
 // Low irregular illustrative mullock heaps. No inference of actual fill quantity.
 for(const s of g.stopes||[])for(const f of s.apex?.fill||[]){
  const n=11,rings=[],seed=Math.abs(Math.sin(f.p[0]*2.719+f.p[1]*1.37))*17;
  for(const [rr,hh] of [[1,.04],[.64,.36],[.29,.78]]){
   const ring=[];for(let i=0;i<n;i++){const t=TAU*i/n,rad=f.r*rr*(.78+.19*Math.sin(t*3+seed)+.035*Math.cos(t*7));const x=f.p[0]+rad*Math.cos(t),z=f.p[1]+rad*Math.sin(t);ring.push([x,floorY(x,z)+f.h*hh*(.9+.1*Math.sin(t*4+seed)),z]);}
   rings.push(ring);
  }
  const top=[f.p[0],floorY(...f.p)+f.h,f.p[1]];
  for(let i=0;i<n;i++){let k=(i+1)%n;for(let j=0;j<2;j++)m.quad(rings[j][k],rings[j][i],rings[j+1][i],rings[j+1][k],1);m.tri(rings[2][k],rings[2][i],top,1);}
 }
}
function along(a,b,t){return [mix(a[0],b[0],t),mix(a[1],b[1],t)]}
// Rough-hewn shaft timber and mine sets; the cuts and bark remnants are illustrative.
// Each face has an independently irregular section and longitudinal grain shading.
function timberSeed(x,y,z){let v=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453123;return v-Math.floor(v)}
function roughTimber(m,a,b,width,depth=width){
 const v=norm(sub(b,a)),ref=Math.abs(v[1])>.88?[1,0,0]:[0,1,0],u=norm(cross(v,ref)),w=norm(cross(v,u));
 const crossSection=[[-.50,-.36],[-.35,-.50],[.36,-.50],[.50,-.34],[.50,.35],[.34,.50],[-.36,.50],[-.50,.34]];
 const rings=[0,.19,.43,.67,.86,1],verts=[],vertical=Math.abs(v[1])>.67,mat=vertical?2:20;
 const seed=timberSeed(a[0],a[1],a[2]);
 for(let j=0;j<rings.length;j++){const t=rings[j],center=a.map((x,i)=>mix(x,b[i],t));let bow=Math.sin(t*Math.PI)*(.025+.014*seed),warp=1+.07*Math.sin(seed*31+t*9);
  let ring=[];for(let k=0;k<crossSection.length;k++){let [x,z]=crossSection[k],noise=timberSeed(a[0]+k*1.7,a[1]+j*.46,a[2]+seed)*.12-.06;
   ring.push(center.map((value,i)=>value+u[i]*(x*width*warp+noise*width+bow)+w[i]*(z*depth*warp-noise*depth)));}
  verts.push(ring);
 }
 for(let j=0;j<verts.length-1;j++)for(let k=0;k<8;k++){let l=(k+1)%8;m.quad(verts[j][k],verts[j][l],verts[j+1][l],verts[j+1][k],mat)}
 // Grain on the exposed cut ends, rather than the glossy side material.
 for(let k=1;k<7;k++){m.tri(verts[0][0],verts[0][k+1],verts[0][k],21);const q=verts.at(-1);m.tri(q[0],q[k],q[k+1],21)}
}
function stopeStulls(m,g){
 for(const s of g.stopes||[]){
  if(s.id==='S13N'){
   const v=norm(sub(s.far,s.mouth)),r=[-v[1],v[0]];
   for(const [t,y] of [[.38,4.6],[.72,7.4]]){const p=along(s.mouth,s.far,t),w=s.r+.08;
     roughTimber(m,[p[0]-r[0]*w,y,p[1]-r[1]*w],[p[0]+r[0]*w,y+.14,p[1]+r[1]*w],.24,.22)}
   continue
  }
  let a=s.path[0],b=s.path.at(-1),v=norm(sub(b,a)),r=[-v[1],v[0]];
  for(const t of [.40,.64]){
   const n=mix(a[1],b[1],t),seg=stopeSegments(s).find(([a,b])=>n>=Math.min(a[1],b[1])&&n<=Math.max(a[1],b[1]));
   if(!seg)continue;const q=along(seg[0],seg[1],(n-seg[0][1])/(seg[1][1]-seg[0][1]));
   v=norm(sub(seg[1],seg[0]));r=[-v[1],v[0]];
   if(s.level===14&&widthStudies(s).some(a=>Math.hypot(...sub(q,a.center))<(a.upperR||a.r)+.5))continue;
   const roof=HEIGHT+stopeRiseFor(s,...q),y=roof>10?(t<.5?4.7:7.1):3.7,w=s.r+.15;
   if(roof<y+1)continue;
   roughTimber(m,[q[0]-r[0]*w,y,q[1]-r[1]*w],[q[0]+r[0]*w,y+.13,q[1]+r[1]*w],.24,.22)
  }
 }
}
function timberCross(m,pt,dir,half,y,w=.22,d=.20){const a=[pt[0]-dir[0]*half,y,pt[1]-dir[1]*half],b=[pt[0]+dir[0]*half,y+.025*Math.sin(pt[0]*2.2),pt[1]+dir[1]*half];roughTimber(m,a,b,w,d)}

// Visual-only rail sweep: connected survey segments share a continuous rail profile.
// At a junction pair the most nearly aligned runs; unregistered switches remain illustrative.
function railPaths(seg){
 const nodes=new Map(),edges=[],seen=new Set(),key=p=>p.map(x=>Math.round(x*1000)).join(',');
 function node(p){let k=key(p);if(!nodes.has(k))nodes.set(k,{p,edges:[],pair:new Map()});return nodes.get(k)}
 for(const [a,b] of seg){if(Math.hypot(b[0]-a[0],b[1]-a[1])<.001)continue;const ka=key(a),kb=key(b),k=[ka,kb].sort().join('|');if(ka===kb||seen.has(k))continue;seen.add(k);const A=node(a),B=node(b),e={a:A,b:B,used:false};edges.push(e);A.edges.push(e);B.edges.push(e)}
 const other=(e,n)=>e.a===n?e.b:e.a;
 for(const n of nodes.values()){let pairs=[];for(let i=0;i<n.edges.length;i++)for(let j=i+1;j<n.edges.length;j++){const a=n.edges[i],b=n.edges[j],u=norm(sub(other(a,n).p,n.p)),v=norm(sub(other(b,n).p,n.p)),d=dot(u,v);if(d<.5)pairs.push([d,a,b])}
 pairs.sort((a,b)=>a[0]-b[0]);for(const [,a,b] of pairs)if(!n.pair.has(a)&&!n.pair.has(b)){n.pair.set(a,b);n.pair.set(b,a)}}
 const paths=[];
 function walk(n,e){const p=[n.p];while(e&&!e.used){e.used=true;n=other(e,n);p.push(n.p);e=n.pair.get(e)}if(p.length>1)paths.push(p)}
 for(const n of nodes.values())for(const e of n.edges)if(!e.used&&!n.pair.has(e))walk(n,e);
 for(const e of edges)if(!e.used)walk(e.a,e);
 return paths
}
// Round moderate bends by at most half a metre; preserve all original endpoints.
// Very short or tight bends use a bounded miter instead of an unstable offset curve.
function smoothRailPath(p){
 let q=[p[0]];
 for(let i=1;i<p.length-1;i++){
  const a=p[i-1],b=p[i],c=p[i+1],u=norm(sub(b,a)),v=norm(sub(c,b)),angle=Math.acos(clamp(dot(u,v),-1,1));
  const trim=Math.min(.52,Math.hypot(...sub(b,a))*.28,Math.hypot(...sub(c,b))*.28);
  if(angle<.12||angle>1.8||trim<.43*Math.tan(angle/2)){q.push(b);continue}
  const A=b.map((x,k)=>x-u[k]*trim),B=b.map((x,k)=>x+v[k]*trim),steps=Math.max(2,Math.ceil(angle/.30));
  for(let j=0;j<=steps;j++){const t=j/steps;q.push(A.map((x,k)=>(1-t)*(1-t)*x+2*(1-t)*t*b[k]+t*t*B[k]))}
 }
 q.push(p.at(-1));return q;
}
function railSections(path,prepared=false){
 const p=prepared?path:smoothRailPath(path),closed=Math.hypot(...sub(p[0],p.at(-1)))<.0001;
 return p.map((x,i)=>{
 const a=i?p[i-1]:closed?p.at(-2):p[0],b=i<p.length-1?p[i+1]:closed?p[1]:p.at(-1);
 const u=norm(sub(x,a)),v=norm(sub(b,x));
 const n1=[-u[1],u[0]],n2=[-v[1],v[0]],n=i===0&&!closed?n2:i===p.length-1&&!closed?n1:norm([n1[0]+n2[0],n1[1]+n2[1]]);
 const factor=(i===0||i===p.length-1)&&!closed?1:1/Math.max(.58,dot(n,n2));
 return {p:x,n:n.map(a=>a*factor)}
 })
}
function sweepRails(m,seg){
 // Representative light mine rail, same nominal 680 mm model gauge (not a measured rail gauge).
 const profile=[[-.040,.043],[.040,.043],[.040,.052],[.013,.059],[.013,.089],[.029,.094],[.029,.109],[-.029,.109],[-.029,.094],[-.013,.089],[-.013,.059],[-.040,.052]];
 for(const path of railPaths(seg)){
  const sections=railSections(path);
  for(const side of [-.34,.34]){
   const rings=sections.map(({p,n})=>profile.map(([w,h])=>[p[0]+n[0]*(side+w),h,p[1]+n[1]*(side+w)]));
   for(let i=1;i<rings.length;i++){const a=rings[i-1],b=rings[i];for(let j=0;j<profile.length;j++){const k=(j+1)%profile.length;m.quad(a[j],b[j],b[k],a[k],j===6?3.25:3)}}
   // Ends alone have a cap; internal vertices share the exact same cross-section.
   for(let j=1;j<profile.length-1;j++){m.tri(rings[0][0],rings[0][j+1],rings[0][j],3);const r=rings.at(-1);m.tri(r[0],r[j],r[j+1],3)}
  }
 }
}

// Representative model railway fittings: no change to surveyed route or player navigation.
// Join small drafting gaps in the representative track graph only. Keep g.seg, survey
// coordinates, rock shell, collision, minimap and service pipework unchanged.
function connectedRailSegments(g){
 const key=p=>p.map(x=>Math.round(x*1000)).join(','),nodes=new Map(),seen=new Set(),edges=[];
 function node(p){let k=key(p);if(!nodes.has(k))nodes.set(k,{p:p.slice(),edges:[]});return nodes.get(k)}
 // No. 4, station 418: keep the surveyed short crosscut walkable, but
 // represent the tramway as a single road turning into the east extension.
 // Match the three surveyed trace edges before changing the track-only graph.
 const edgeMatch=(edge,a,b)=>(key(edge[0])===key(a)&&key(edge[1])===key(b))||(key(edge[0])===key(b)&&key(edge[1])===key(a));
 const approach=[70.616,-141.034],oldEnd=[73.849,-132.846],bend=[72.89,-135.275],east=[83.349,-134.915],stub=[74.334,-127.483];
 let railSeg=g.seg;
 const incoming=railSeg.find(e=>edgeMatch(e,approach,oldEnd)),spur=railSeg.find(e=>edgeMatch(e,bend,stub)),continuing=railSeg.find(e=>edgeMatch(e,bend,east));
 if(incoming&&spur&&continuing)railSeg=railSeg.filter(e=>e!==spur).map(e=>e===incoming?[approach,bend]:e);
 // Illustrative No.14 north track set-back; do not move the surveyed heading.
 const northTip=[-90.07,-213.104],northPrev=[-84.742,-208.05];
 if(railSeg.some(e=>edgeMatch(e,northPrev,northTip))&&railSeg.filter(e=>e.some(p=>key(p)===key(northTip))).length===1){
  const shortened=along(northTip,northPrev,Math.min(.8,3.2/Math.hypot(...sub(northTip,northPrev))));
  railSeg=railSeg.map(e=>edgeMatch(e,northPrev,northTip)?[northPrev,shortened]:e);
 }
 for(const [a,b] of railSeg){const A=node(a),B=node(b),k=[key(a),key(b)].sort().join('|');if(A===B||seen.has(k))continue;seen.add(k);const e={a:A,b:B};edges.push(e);A.edges.push(e);B.edges.push(e)}
 // Only genuine free ends may be adjusted, and only within 0.60 m of another trace.
 const ends=[...nodes.values()].filter(n=>n.edges.length===1);
 for(const n of ends){
  if(n.edges.length!==1)continue;const own=n.edges[0],other=own.a===n?own.b:own.a;
  let best=null;
  for(const e of edges){if(e===own||e.a===n||e.b===n||e.a===other||e.b===other)continue;
   const a=e.a.p,b=e.b.p,v=sub(b,a),d=dot(v,v);if(d<.001)continue;
   const t=clamp(dot(sub(n.p,a),v)/d,0,1),q=a.map((x,k)=>x+t*v[k]),gap=Math.hypot(...sub(n.p,q));
   if(gap>.60||best&&gap>=best.gap||Math.hypot(...sub(n.p,g.landing))<3.5)continue;
   if((g.ventRecesses||[]).some(([a,b,r])=>distance2(...q,a,b)<(r+1.4)**2))continue;
   best={e,t,q,gap};
  }
  if(!best)continue;const {e,t,q}=best,d=Math.hypot(...sub(e.a.p,e.b.p));
  let target=t*d<.24?e.a:(1-t)*d<.24?e.b:null;
  if(!target){target=node(q);if(target===n)continue;const old=e.b;e.b=target;old.edges=old.edges.filter(x=>x!==e);target.edges.push(e);const tail={a:target,b:old};edges.push(tail);target.edges.push(tail);old.edges.push(tail)}
  if(target===other)continue;
  if(own.a===n)own.a=target;else own.b=target;
  target.edges.push(own);n.edges=[];
 }
 return edges.filter(e=>e.a!==e.b&&Math.hypot(...sub(e.a.p,e.b.p))>.001).map(e=>[e.a.p,e.b.p])
}

// V28: representative track only. The 2 m screening floor is a modelling
// choice, not a documented historical vehicle limit. Never change g.seg.
const MIN_RAIL_RADIUS=2.0;
function railClear(g,p,margin=1.20){
 return g.seg.some(([a,b])=>distance2(...p,a,b)<=margin*margin);
}
function railCurve(a,b,c,trim){
 const u=norm(sub(b,a)),v=norm(sub(c,b)),theta=Math.acos(clamp(dot(u,v),-1,1));
 const sign=Math.sign(u[0]*v[1]-u[1]*v[0]);
 if(!sign||theta<.00001||theta>Math.PI-.00001)return null;
 const radius=trim/Math.tan(theta/2);
 const A=b.map((x,i)=>x-u[i]*trim),B=b.map((x,i)=>x+v[i]*trim);
 const C=[A[0]-sign*u[1]*radius,A[1]+sign*u[0]*radius];
 const start=Math.atan2(A[1]-C[1],A[0]-C[0]);
 const steps=Math.max(3,Math.ceil(theta/.09),Math.ceil(radius*theta/.65));
 const curve=Array.from({length:steps+1},(_,i)=>{
  const t=start+sign*theta*i/steps;return [C[0]+radius*Math.cos(t),C[1]+radius*Math.sin(t)]
 });
 curve[0]=A;curve[steps]=B;
 return {A,B,curve,radius,theta};
}
function fitRailCurve(g,a,b,c,maxTrim,forbidden=()=>false){
 const u=norm(sub(b,a)),v=norm(sub(c,b)),theta=Math.acos(clamp(dot(u,v),-1,1));
 const minTrim=MIN_RAIL_RADIUS*Math.tan(theta/2);
 if(!Number.isFinite(minTrim)||maxTrim+1e-8<minTrim||theta<.00001)return null;
 // Search from the widest fit to the documented model-screening minimum.
 const tries=Math.max(1,Math.ceil((maxTrim-minTrim)/.12));
 for(let k=0;k<=tries;k++){
  const t=mix(maxTrim,minTrim,k/tries),arc=railCurve(a,b,c,t);
  if(!arc)continue;
  const safe=arc.curve.every((p,i)=>{
   const dir=norm(sub(arc.curve[Math.min(i+1,arc.curve.length-1)],arc.curve[Math.max(i-1,0)])),n=[-dir[1],dir[0]];
   return !forbidden(p)&&[-.54,0,.54].every(o=>railClear(g,p.map((x,j)=>x+o*n[j])));
  });
  if(safe)return arc;
 }
 return null;
}
// Prepare track polylines before making rail rings. Acute corners that cannot
// support a plausible curve are two independent rail ends, not a right-angle rail.
function fittedRailPieces(g,plan,stats){
 const p=plan.p,pieces=[];let q=[p[0]];
 const push=x=>{if(Math.hypot(...sub(q.at(-1),x))>1e-5)q.push(x)};
 const finish=()=>{if(q.length>=2)pieces.push({id:plan.id,p:q,start:null,end:null});q=[]};
 for(let i=1;i<p.length-1;i++){
  const a=p[i-1],b=p[i],c=p[i+1],u=norm(sub(b,a)),v=norm(sub(c,b)),theta=Math.acos(clamp(dot(u,v),-1,1));
  // Dense samples of the circular turnout have angles under .09 rad;
  // leave those exact, and retain insignificant survey deflections.
  if(theta<.12){push(b);continue}
  const da=Math.hypot(...sub(b,a)),db=Math.hypot(...sub(c,b));
  // No. 8 central branch (MRT 0040_034): the turnout already uses part of
  // the western leg. Permit the remaining short tangent to contribute up to
  // 70% only at this surveyed bend; keep the 2 m radius and wall-clearance
  // tests. No change to g.seg, tunnel shell, other junctions or navigation.
  const level8Bend=Math.hypot(...sub(b,[29.958,-141.985]))<.001;
  const turnoutEnd=p=>Math.hypot(...sub(p,[26.9121,-142.8056]))<.001;
  const candidate=fitRailCurve(g,a,b,c,Math.min(4.5,da*(level8Bend&&turnoutEnd(a)?.70:.45),db*(level8Bend&&turnoutEnd(c)?.70:.45)));
  if(candidate){for(const sample of candidate.curve)push(sample);stats.curves.push({p:b,radius:candidate.radius});continue}
  const left=Math.min(1.0,da*.45),right=Math.min(1.0,db*.45);
  push(b.map((x,j)=>x-u[j]*left));finish();
  q=[b.map((x,j)=>x+v[j]*right)];
  stats.breaks.push({p:b,angle:theta});
 }
 push(p.at(-1));finish();
 if(pieces.length){pieces[0].start=plan.start;pieces.at(-1).end=plan.end}
 return pieces;
}

function railJunctionPlan(g){
 const trackSeg=connectedRailSegments(g),paths=railPaths(trackSeg),key=p=>p.map(x=>Math.round(x*1000)).join(','),nodes=new Map(),junctions=[],turnouts=[];
 const add=(a,b)=>{let k=key(a);if(!nodes.has(k))nodes.set(k,{p:a,near:new Map()});nodes.get(k).near.set(key(b),b)};
 for(const [a,b] of trackSeg){if(key(a)===key(b))continue;add(a,b);add(b,a)}
 const original=paths.map(p=>p.slice()),plans=paths.map((p,id)=>({id,p:p.slice(),start:null,end:null}));
 const forbidden=p=>Math.hypot(...sub(p,g.landing))<3.5||(g.ventRecesses||[]).some(([a,b,r])=>Math.sqrt(distance2(...p,a,b))<r+1.4);
 const clear=p=>g.seg.some(([a,b])=>distance2(...p,a,b)<1.30**2);
 for(const n of nodes.values()){
  const p=n.p,k=key(p),near=[...n.near.values()];if(near.length<3||forbidden(p))continue;
  let main=-1,mi=-1,branch=-1,atStart=false;
  for(let i=0;i<original.length;i++){const q=original[i];for(let j=1;j<q.length-1;j++)if(key(q[j])===k){const u=norm(sub(q[j-1],p)),v=norm(sub(q[j+1],p));if(main<0||dot(u,v)<dot(norm(sub(original[main][mi-1],p)),norm(sub(original[main][mi+1],p)))){main=i;mi=j}}}
  if(main<0)continue;
  const a=original[main][mi-1],b=original[main][mi+1],u=norm(sub(a,p)),v=norm(sub(b,p)),jct={p,axis:dot(u,v)<-.5?norm(sub(b,a)):v,kind:'crossing',main};
  if(near.length!==3||dot(u,v)>-.50){junctions.push(jct);continue}
  for(let i=0;i<original.length;i++)if(i!==main){const q=original[i];if(key(q[0])===k){branch=i;atStart=true;break}if(key(q.at(-1))===k){branch=i;atStart=false;break}}
  if(branch<0){junctions.push(jct);continue}
  const q=original[branch],exit=atStart?q[1]:q.at(-2),d=norm(sub(exit,p)),stem=dot(u,d)<dot(v,d)?a:b,t=norm(sub(stem,p));
  const stemLen=Math.hypot(...sub(stem,p)),exitLen=Math.hypot(...sub(exit,p));
  const maxTrim=Math.min(4.5,stemLen*.45,exitLen*.45);
  const arc=fitRailCurve(g,stem,p,exit,maxTrim,forbidden);
  if(!arc||Math.hypot(...sub(arc.A,p))<.85){
   // Stop the unsurveyed branch before the through road, leaving an open
   // pedestrian passage. No simulated switch with an impossible radius.
   const dist=Math.min(exitLen*.62,Math.max(1.2,1.02/Math.max(.15,Math.abs(d[0]*t[1]-d[1]*t[0]))));
   const z=p.map((x,i)=>x+d[i]*dist);
   if(atStart)plans[branch].p[0]=z;else plans[branch].p[plans[branch].p.length-1]=z;
   junctions.push({...jct,kind:'limited',branchIndex:branch});continue
  }
  const {A,B,curve,radius}=arc;
  const entry={...jct,kind:'turnout',A,B,curve,radius,stem:t,branch:d,branchIndex:branch};
  if(atStart){plans[branch].p.splice(0,1,...curve);plans[branch].start=entry}else{plans[branch].p.splice(plans[branch].p.length-1,1,...curve.slice().reverse());plans[branch].end=entry}
  turnouts.push(entry);junctions.push(entry)
 }
 const stats={curves:[],breaks:[]};
 const fitted=plans.flatMap(q=>fittedRailPieces(g,q,stats));
 return {plans:fitted,junctions,turnouts,stats}
}
const TRACK_PROFILE=[[-.040,.043],[.040,.043],[.040,.052],[.013,.059],[.013,.089],[.029,.094],[.029,.109],[-.029,.109],[-.029,.094],[-.013,.089],[-.013,.059],[-.040,.052]];
function junctionRailLines(plan){
 const lines=[];
 for(const q of plan.plans){
  const id=q.id,sections=railSections(q.p,true);
  for(const side of [-.34,.34]){
   const points=sections.map(({p,n})=>p.map((x,i)=>x+n[i]*side));
   lines.push({id,side,points,sections,sideOffset:side,cuts:[],taperStart:false,taperEnd:false,start:q.start,end:q.end})
  }
 }
 // Strip the coincident portion of each branch rail. Taper its first exposed section into a point blade.
 for(const r of lines){
  let lo=0,hi=r.points.length-1;
  const separation=(p,j)=>{const main=lines.filter(a=>a.id===j.main);return Math.sqrt(Math.min(...main.flatMap(a=>a.points.slice(1).map((b,i)=>distance2(...p,a.points[i],b)))))};
  const apart=(p,j)=>separation(p,j)>.030;
  if(r.start){while(lo<hi-1&&!apart(r.points[lo],r.start))lo++;r.taperStart=true}
  if(r.end){while(hi>lo+1&&!apart(r.points[hi],r.end))hi--;r.taperEnd=true}
  // Interpolate the first exposed blade section so it meets the stock rail cleanly.
  const interp=(i,j,study)=>{let a=0,b=1;for(let k=0;k<15;k++){const t=(a+b)/2,p=r.points[i].map((x,k)=>mix(x,r.points[j][k],t));if(apart(p,study))b=t;else a=t}const t=b,section={p:r.sections[i].p.map((x,k)=>mix(x,r.sections[j].p[k],t)),n:r.sections[i].n.map((x,k)=>mix(x,r.sections[j].n[k],t))};return {point:section.p.map((x,k)=>x+section.n[k]*r.side),section}};
  const first=r.start&&lo>0?interp(lo-1,lo,r.start):null,last=r.end&&hi<r.points.length-1?interp(hi+1,hi,r.end):null;
  r.points=r.points.slice(lo,hi+1);r.sections=r.sections.slice(lo,hi+1);
  if(first&&Math.hypot(...sub(first.point,r.points[0]))>.0001){r.points.unshift(first.point);r.sections.unshift(first.section)}
  if(last&&Math.hypot(...sub(last.point,r.points.at(-1)))>.0001){r.points.push(last.point);r.sections.push(last.section)}
  r.dist=[0];for(let i=1;i<r.points.length;i++)r.dist.push(r.dist.at(-1)+Math.hypot(...sub(r.points[i],r.points[i-1])));
 }
 return lines
}
function railCross(a,b,c,d){
 const u=sub(b,a),v=sub(d,c),cross2=(x,y)=>x[0]*y[1]-x[1]*y[0],den=cross2(u,v),lu=Math.hypot(...u),lv=Math.hypot(...v);
 if(lu<.001||lv<.001||Math.abs(den)/(lu*lv)<.24)return null;const k=sub(c,a),t=cross2(k,v)/den,s=cross2(k,u)/den;
 if(t<.00001||t>1.00001||s<.00001||s>1.00001)return null;
 return {t,s,p:a.map((x,i)=>x+u[i]*t),sin:Math.abs(den)/(lu*lv)}
}
function junctionCrossings(lines,junctions){
 const out=[];
 for(let a=0;a<lines.length;a++)for(let b=a+1;b<lines.length;b++){
  const A=lines[a],B=lines[b];if(A.id===B.id)continue;
  for(let i=1;i<A.points.length;i++)for(let j=1;j<B.points.length;j++){
   const x=railCross(A.points[i-1],A.points[i],B.points[j-1],B.points[j]);if(!x||!junctions.some(k=>Math.hypot(...sub(x.p,k.p))<3.5))continue;
   const da=A.dist[i-1]+x.t*(A.dist[i]-A.dist[i-1]),db=B.dist[j-1]+x.s*(B.dist[j]-B.dist[j-1]);
   if(da<.09||db<.09||A.dist.at(-1)-da<.09||B.dist.at(-1)-db<.09||out.some(y=>Math.hypot(...sub(y.p,x.p))<.07))continue;
   const gap=Math.min(.105,.035/x.sin);A.cuts.push([da-gap,da+gap]);B.cuts.push([db-gap,db+gap]);out.push({...x,A,B,i,j})
  }
 }
 return out
}
function railRing(r,i,t,motion=null){
 const a=r.sections[i-1],b=r.sections[i],x=a.p.map((v,k)=>mix(v,b.p[k],t)),n=a.n.map((v,k)=>mix(v,b.n[k],t)),dist=mix(r.dist[i-1],r.dist[i],t);
 const taper=Math.min(1,r.taperStart?Math.max(.10,dist/.48):1,r.taperEnd?Math.max(.10,(r.dist.at(-1)-dist)/.48):1);
 const d=motion?(motion.start?dist:r.dist.at(-1)-dist):0,k=motion?Math.max(0,1-d/motion.span):0;return TRACK_PROFILE.map(([w,h])=>[x[0]+n[0]*(r.side+w*taper)+(motion?motion.shift[0]*k:0),h,x[1]+n[1]*(r.side+w*taper)+(motion?motion.shift[1]*k:0)])
}
function renderJunctionRail(m,r,from=0,to=r.dist.at(-1),motion=null){
 for(let i=1;i<r.points.length;i++){
  const a=r.dist[i-1],b=r.dist[i],d=b-a;if(d<.00001)continue;
  let ranges=[[Math.max(a,from),Math.min(b,to)]].filter(([x,y])=>y-x>.00001);
  for(const [x,y] of r.cuts){ranges=ranges.flatMap(([l,h])=>y<=l||x>=h?[[l,h]]:[...(x>l?[[l,x]]:[]),...(y<h?[[y,h]]:[])])}
  for(const [l,h] of ranges){const A=railRing(r,i,(l-a)/d,motion),B=railRing(r,i,(h-a)/d,motion);
   for(let j=0;j<TRACK_PROFILE.length;j++){const k=(j+1)%TRACK_PROFILE.length;m.quad(A[j],B[j],B[k],A[k],j===6?3.25:3)}
   if((l>a+.00001&&Math.abs(l-from)>.00001)||(i===1&&from===0))for(let j=1;j<A.length-1;j++)m.tri(A[0],A[j+1],A[j],3);
   if((h<b-.00001&&Math.abs(h-to)>.00001)||(i===r.points.length-1&&to===r.dist.at(-1)))for(let j=1;j<B.length-1;j++)m.tri(B[0],B[j],B[j+1],3);
  }
 }
}
// Each representative mechanism has independent state for this visit, retained across level changes.
const pointPositions=new Map();
let pointBuffers=new Set();
function pointKey(j){return levels[current].level+':'+j.p.map(v=>v.toFixed(3)).join(',')}
function preparePoint(j,g){
 const t=j.stem,n=[-t[1],t[0]],sgn=dot(n,j.branch)>0?-1:1,p=j.A.map((x,i)=>x+n[i]*sgn*.89+t[i]*.16);
 if(!g.seg.some(([a,b])=>distance2(...p,a,b)<1.10**2)||(g.ventRecesses||[]).some(([a,b,r])=>distance2(...p,a,b)<(r+.45)**2))return null;
 return {p,t,n,sgn,key:pointKey(j),phase:pointPositions.get(pointKey(j))??0,target:pointPositions.get(pointKey(j))??0,parts:[],mesh:null,last:-1};
}
function pointRod(m,a,b,width,mat=3){
 const v=norm(sub(b,a)),u=norm(cross(v,[0,0,1])),r=Math.hypot(...u)<.5?norm(cross(v,[1,0,0])):u,w=norm(cross(v,r));
 const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>p.map((a,i)=>a+width*.5*(r[i]*x+w[i]*y)));
 const A=ring(a),B=ring(b);for(let i=0;i<4;i++){let k=(i+1)%4;m.quad(A[i],B[i],B[k],A[k],mat)}m.quad(A[0],A[3],A[2],A[1],mat);m.quad(B[0],B[1],B[2],B[3],mat);
}
function pointMechanismMesh(j,phase){
 const s=j.point,m=new Mesh();
 // The two tips translate together across the sleepers, tapering to zero movement at the fixed heel.
 for(const part of s.parts){const shift=s.n.map(a=>a*s.sgn*.11*(phase-.5));renderJunctionRail(m,part.rail,part.from,part.to,{start:part.start,span:part.to-part.from,shift})}
 const {p,t,n,sgn}=s,angle=(phase-.5)*1.47,a=Math.atan2(t[1],t[0]),pivot=[p[0],.25,p[1]],tip=[p[0]+n[0]*sgn*Math.sin(angle)*.53,.25+Math.cos(angle)*.53,p[1]+n[1]*sgn*Math.sin(angle)*.53];
 pointRod(m,pivot,tip,.048,3);m.box(tip[0],tip[1],tip[2],.16,.055,.055,3.25,a);
 const off=(phase-.5)*.11,mid=p.map((x,i)=>x-n[i]*sgn*(.46-off));m.box(mid[0],.074,mid[1],.94,.035,.045,3,a+Math.PI/2);
 return m;
}
function clearPointBuffers(){for(const m of pointBuffers)m.free();pointBuffers.clear();for(const j of g?.trackInteractive||[]){j.point.mesh=null;j.point.last=-1}}
function nearestPoint(){
 if(!started||paused||ride||ventMode||stopeStudy||historyOpen)return null;
 let found=null,best=3.15;
 for(const j of g.trackInteractive||[]){const s=j.point,d=Math.min(Math.hypot(player.x-s.p[0],player.z-s.p[1]),Math.hypot(player.x-j.A[0],player.z-j.A[1]));if(d<best){best=d;found=j}}
 return found;
}
function throwPoints(){
 const j=nearestPoint();if(!j)return false;const s=j.point;if(Math.abs(s.phase-s.target)>.015)return true;
 s.target=1-s.target;pointPositions.set(s.key,s.target);
 if(sound&&ac){noiseHit(.22,.07,1250,'bandpass');tone(235,.026,.20,'triangle',94)}
 return true;
}
function drawPoints(dt){
 for(const j of g.trackInteractive||[]){
  const s=j.point,delta=s.target-s.phase,distance=Math.hypot(player.x-j.A[0],player.z-j.A[1]),near=distance<25;
  if(Math.abs(delta)>.0001){const prior=s.phase;s.phase+=Math.sign(delta)*Math.min(Math.abs(delta),dt*1.85);if(Math.abs(s.target-s.phase)<.0001&&Math.abs(prior-s.target)>.0001&&!paused&&near&&sound&&ac){noiseHit(.16,.13,1720,'bandpass');tone(128,.042,.19,'triangle',62)}}
  if(distance>94){if(s.mesh){s.mesh.free();pointBuffers.delete(s.mesh);s.mesh=null;s.last=-1}continue}
  if(!s.mesh||Math.abs(s.phase-s.last)>.024||s.phase===s.target&&s.last!==s.phase){if(s.mesh){s.mesh.free();pointBuffers.delete(s.mesh)}s.mesh=pointMechanismMesh(j,s.phase).upload();pointBuffers.add(s.mesh);s.last=s.phase}if(s.mesh)s.mesh.draw();
 }
}

function junctionTrackwork(m,g){
 const plan=railJunctionPlan(g),rails=junctionRailLines(plan),crossings=junctionCrossings(rails,plan.junctions);
 for(const j of plan.turnouts)j.point=preparePoint(j,g);
 g.trackInteractive=plan.turnouts.filter(j=>j.point);
 for(const rail of rails){const end=rail.dist.at(-1),span=Math.min(.95,end*.40),a=rail.start?.point?span:0,b=rail.end?.point?end-span:end;
  if(a>0)rail.start.point.parts.push({rail,from:0,to:a,start:true});
  if(b<end)rail.end.point.parts.push({rail,from:b,to:end,start:false});
  renderJunctionRail(m,rail,a,b);
 }
 for(const x of crossings){
  // Small base plate and flangeway gap, with a short check rail beside the opposite running rail.
  const v=norm(sub(x.A.points[x.i],x.A.points[x.i-1])),r=[-v[1],v[0]],ang=Math.atan2(v[1],v[0]);
  m.box(x.p[0],.038,x.p[1],.22,.025,.16,3,ang);
  const opposite=x.A.side>0?-.60:.60,dir=norm(sub(x.A.sections[x.i].p,x.A.sections[x.i-1].p)),n=[-dir[1],dir[0]],q=x.p.map((a,i)=>a+n[i]*opposite);
  if(g.seg.some(([a,b])=>distance2(...q,a,b)<1.0))m.box(q[0],.081,q[1],.48,.045,.035,3,ang);
 }
 g.trackJunctions=plan.junctions;g.trackTurnouts=plan.turnouts;
 for(const j of plan.junctions){
  if(j.kind!=='turnout'||!j.point)continue;
  const {p,t}=j.point,a=Math.atan2(t[1],t[0]);m.box(p[0],.065,p[1],.32,.12,.22,3,a);m.box(p[0],.20,p[1],.15,.23,.16,3,a);
 }
 return {plan,rails,crossings}
}

// Representative service pipework, not a survey of historical pipe positions.
// Static, shared-ring steel tubes; no changes to the mine or railway geometry.
const PIPE_Y=2.08, PIPE_R=.055, PIPE_SIDE=.84, PIPE_SIDES=8;
function pipeClear(g,p){
 if(Math.hypot(...sub(p,g.landing))<2.65)return false;
 if((g.ventRecesses||[]).some(([a,b,r])=>distance2(...p,a,b)<(r+.28)**2))return false;
 if(g.ventDoorBlocked&&Math.hypot(...sub(p,xz(ventData.door)))<1.55)return false;
 // Extra wall clearance for irregular rock, especially near the ceiling.
 return g.seg.some(([a,b])=>distance2(...p,a,b)<(WIDTH-.30)**2);
}
function pipeSegmentClear(g,a,b){
 const l=Math.hypot(...sub(b,a)),n=Math.max(1,Math.ceil(l/.24));
 for(let i=0;i<=n;i++)if(!pipeClear(g,along(a,b,i/n)))return false;
 return true;
}
function pipeProjection(p,a,b){
 const d=sub(b,a),den=dot(d,d),t=den?clamp(dot(sub(p,a),d)/den,0,1):0;
 return {p:along(a,b,t),t,u:norm(d)};
}
function pipeLength(p){return p.slice(1).reduce((sum,b,i)=>sum+Math.hypot(...sub(b,p[i])),0)}
function pipeDistinct(p){return p.filter((a,i)=>!i||Math.hypot(...sub(a,p[i-1]))>.015)}
function pipeRound(p){
 const out=[p[0]];
 for(let i=1;i<p.length-1;i++){
  const a=p[i-1],b=p[i],c=p[i+1],u=norm(sub(b,a)),v=norm(sub(c,b)),angle=Math.acos(clamp(dot(u,v),-1,1));
  const trim=Math.min(.43,Math.hypot(...sub(b,a))*.32,Math.hypot(...sub(c,b))*.32);
  if(angle<.08||angle>2.85||trim<.025){out.push(b);continue}
  const A=b.map((x,k)=>x-u[k]*trim),B=b.map((x,k)=>x+v[k]*trim),n=Math.max(3,Math.ceil(angle/.24));
  for(let j=0;j<=n;j++){const t=j/n;out.push(A.map((x,k)=>(1-t)**2*x+2*t*(1-t)*b[k]+t*t*B[k]))}
 }
 out.push(p.at(-1));return pipeDistinct(out)
}
function pipeOffset(g,path,side){
 return path.map((p,i)=>{
  const a=path[i-1]||p,b=path[i+1]||p,u=norm(sub(p,a)),v=norm(sub(b,p));
  const n1=[-u[1],u[0]],n2=[-v[1],v[0]],n=i===0?n2:i===path.length-1?n1:norm(n1.map((x,k)=>x+n2[k]));
  const factor=(i===0||i===path.length-1)?1:Math.min(1.22,1/Math.max(.6,dot(n,n2)));
  for(const scale of [1,.8,.55,.25,0]){
   const q=p.map((x,k)=>x+n[k]*side*PIPE_SIDE*factor*scale);if(pipeClear(g,q))return q
  }
  // Preserve original clipping at protected station/vent zones.
  return p.map((x,k)=>x+n[k]*side*PIPE_SIDE)
 })
}
function studyServiceAreas(g){return (g.stopes||[]).flatMap(widthStudies)}
function serviceWallField(g,p,caps){
 let d=Math.hypot(...sub(p,g.landing))-g.stationRadius;
 for(const [a,b] of g.seg)d=Math.min(d,Math.sqrt(distance2(...p,a,b))-WIDTH);
 for(const [a,b,r] of caps)d=Math.min(d,Math.sqrt(distance2(...p,a,b))-r);
 return d
}
function serviceManwayClear(g,p){
 return !(g.manwayLandings||[]).some(h=>{
  const [d,u]=manwayExtent(h,p);
  return (d>-.65&&d<1.65&&Math.abs(u)<1.28)||distance2(...p,h.anchor,h.end)<.66**2
 })
}
// A line at 2.08 m is overhead on the approach, not a floor obstacle.
// Protect the actual framed opening and the ladder itself; the older,
// wider ground-level exclusion still applies to mounting brackets.
function servicePipeOpeningClear(g,p){
 return !(g.manwayLandings||[]).some(h=>{
  const [d,u]=manwayExtent(h,p);
  return d>-.76&&d<1.65&&Math.abs(u)<1.35;
 })
}
function serviceManwayBypass(g,p){
 let q=p;
 for(const h of g.manwayLandings||[]){
  const u=dot(sub(p,h.anchor),h.side),d=dot(sub(q,h.anchor),h.out);
  if(Math.abs(u)>=3.15||Math.abs(d)>2.4)continue;
  const paired=(g.manwayLandings||[]).some(k=>k!==h&&Math.hypot(...sub(k.anchor,h.anchor))<.9&&dot(k.out,h.out)<-.5);
  const target=paired?.04:-.62;
  const t=clamp((3.15-Math.abs(u))/2.40,0,1),w=t*t*(3-2*t);
  // A shallow dogleg moves the pipe towards the opposite side for a single
  // entry, or the high centre of the road between opposing openings.
  if(d>target)q=q.map((x,i)=>x-h.out[i]*(d-target)*w);
 }
 return q
}
function serviceNearStudy(areas,p,extra=0){return areas.some(a=>Math.hypot(...sub(p,a.center))<a.r+extra)}
function serviceWallAnchor(g,p,caps,max=.91){
 // Find the nearest actual union-shell boundary, not the former narrow drive wall.
 let best=null;
 for(let i=0;i<24;i++){
  const ang=i*TAU/24,v=[Math.cos(ang),Math.sin(ang)],q=t=>p.map((x,k)=>x+t*v[k]);
  let hi=.12;while(hi<=max+.001&&serviceWallField(g,q(hi),caps)<0)hi+=.12;
  if(hi>max+.12||serviceWallField(g,q(Math.min(hi,max)),caps)<0)continue;
  hi=Math.min(hi,max);let lo=0;for(let j=0;j<9;j++){const t=(lo+hi)/2;if(serviceWallField(g,q(t),caps)<0)lo=t;else hi=t}
  if(!best||hi<best.d)best={d:hi,wall:q(hi+.10),v};
 }
 return best
}
function refineStudyServiceRuns(g,runs){
 const areas=studyServiceAreas(g);if(!areas.length)return runs;
 const caps=[...stopeCaps(g),...(g.manwayCaps||[])];
 const no13=areas.find(a=>!a.id&&a.r>5),north=areas.find(a=>a.id==='S14N');
 const out=[];
 for(const run of runs){
  let p=run.p.slice();
  // The No.13 crosscut pipe takes a slightly inner parallel arc where the
  // two service routes share the same chamber margin; no surveyed claim.
  const crosscut=!!no13&&Math.abs(p[0][0]-p.at(-1)[0])>65;
  // Cap the No.14 northern service run before the end of the trackless heading.
  if(north){
   for(const reverse of [false,true]){
    if(reverse)p.reverse();
    if(Math.hypot(...sub(p.at(-1),[-90.07,-213.104]))<2){
     let trim=5.5;
     while(p.length>2&&Math.hypot(...sub(p.at(-1),p.at(-2)))<trim){trim-=Math.hypot(...sub(p.at(-1),p.at(-2)));p.pop()}
     const a=p.at(-1),b=p.at(-2);p[p.length-1]=along(a,b,Math.min(.82,trim/Math.hypot(...sub(a,b))));
    }
    if(reverse)p.reverse()
   }
  }
  const samples=[];
  for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i],local=areas.some(q=>distance2(...q.center,a,b)<(q.r+.6)**2)||(g.manwayLandings||[]).some(h=>distance2(...h.anchor,a,b)<4.5**2);
   const n=local?Math.max(1,Math.ceil(Math.hypot(...sub(a,b))/.36)):1;
   if(i===1)samples.push(a);
   for(let j=1;j<=n;j++)samples.push(along(a,b,j/n))
  }
  const moved=samples.map(p=>{
   // Keep the crosscut service continuous as a separate wall-side run.
   let q=p;
   for(const a of areas){
    const d=Math.hypot(...sub(q,a.center)),r=a.r-(crosscut&&a===no13?.66:.36);
    if(d<r&&d>.12)q=a.center.map((x,k)=>x+(q[k]-x)*r/d);
    else if(d<=.12)return null;
   }
   q=serviceManwayBypass(g,q);
   if(!servicePipeOpeningClear(g,q))return null;
   if(serviceWallField(g,q,caps)>-.23)return null;
   return q
  });
  // Break and cap where the optional run cannot be routed safely. Keep the
  // unmodified long drive segments and never bridge a ladder opening.
  let active=[];
  const flush=()=>{
   if(active.length>1&&pipeLength(active)>1.05){
    const pts=[active[0]];
    for(let i=1;i<active.length-1;i++){
     const p=active[i],a=pts.at(-1),b=active[i+1];
     if(distance2(...p,a,b)>.012**2||Math.hypot(...sub(b,a))>.60&&serviceNearStudy(areas,p,.6))pts.push(p)
    }
    pts.push(active.at(-1));out.push({p:pipeDistinct(pts),nodes:run.nodes})
   }
   active=[]
  };
  for(const q of moved){
   if(!q){flush();continue}
   if(active.length){
    const a=active.at(-1),n=Math.max(1,Math.ceil(Math.hypot(...sub(a,q))/.16));
    let ok=true;
    for(let i=0;i<=n;i++){const p=along(a,q,i/n);if(!servicePipeOpeningClear(g,p)||serviceWallField(g,p,caps)>-.23){ok=false;break}}
    if(!ok)flush()
   }
   active.push(q)
  }
  flush()
 }
 return out
}
function pipePlan(g){
 const paths=railPaths(g.seg).sort((a,b)=>pipeLength(b)-pipeLength(a));let runs=[],tees=[];
 const key=p=>p.map(x=>Math.round(x*1000)).join(',');
 function attachment(node,end,accepted){
  let best=null;const k=key(node);
  for(const run of accepted){if(!run.nodes.has(k))continue;
   for(let i=1;i<run.p.length;i++){
    const q=pipeProjection(node,run.p[i-1],run.p[i]);
    if(Math.hypot(...sub(q.p,node))>1.55||!pipeSegmentClear(g,end,q.p))continue;
    const d=Math.hypot(...sub(q.p,end))+.4*Math.hypot(...sub(q.p,node));
    if(!best||d<best.d)best={...q,d,run}
   }
  }
  return best;
 }
 // Clip straight or curved runs only at protected fixtures or where the tube
 // would intersect rock. Keep continuous rings through every valid bend.
 function clip(points){
  const out=[];let active=[];
  function flush(){if(active.length>1&&pipeLength(active)>.32)out.push(pipeDistinct(active));active=[]}
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],d=Math.hypot(...sub(b,a));
   if(d<.015)continue;
   if(pipeSegmentClear(g,a,b)){if(!active.length)active.push(a);active.push(b);continue}
   const n=Math.max(1,Math.ceil(d/.22));
   for(let j=0;j<n;j++){const A=along(a,b,j/n),B=along(a,b,(j+1)/n);if(pipeSegmentClear(g,A,B)){if(!active.length)active.push(A);active.push(B)}else flush()}
  }
  flush();return out
 }
 for(const path of paths){
  let best=null;
  for(const side of [-1,1]){
   const p=pipeDistinct(pipeOffset(g,path,side));if(p.length<2)continue;
   const start=attachment(path[0],p[0],runs),end=attachment(path.at(-1),p.at(-1),runs);
   const q=p.slice();if(start){if(Math.hypot(...sub(q[0],start.p))<.15)q[0]=start.p;else q.unshift(start.p)}
   if(end){if(Math.hypot(...sub(q.at(-1),end.p))<.15)q[q.length-1]=end.p;else q.push(end.p)}
   const rounded=pipeRound(pipeDistinct(q)),clipped=clip(rounded);
   const total=clipped.reduce((n,p)=>n+pipeLength(p),0);
   // Prefer the longest safe route and the side requiring shorter junction tails.
   const score=total+(start?1.2-.6*start.d:0)+(end?1.2-.6*end.d:0)-clipped.length*.20;
   if(!best||score>best.score)best={score,clipped,start,end};
  }
  if(!best)continue;
  const nodes=new Set(path.map(key));
  for(const p of best.clipped){
   const run={p,nodes};runs.push(run);
   for(const [j,q,other] of [[best.start,p[0],p[1]],[best.end,p.at(-1),p.at(-2)]]){
    if(!j||Math.hypot(...sub(j.p,q))>.025)continue;
    const v=norm(sub(other,q));
    tees.push({p:q,u:j.u,v}); 
   }
  }
 }
 // Local presentation-only rerouting. Do not alter the route graph.
 if(studyServiceAreas(g).length){
  runs=refineStudyServiceRuns(g,runs);
  tees=tees.filter(t=>runs.filter(r=>r.p.slice(1).some((p,i)=>distance2(...t.p,r.p[i],p)<.04**2)).length>=2);
 }
 // Where independent service runs cross, represent a cast cross fitting.
 // These are illustrative pipe connections, not new surveyed tunnel links.
 const crosses=[];
 for(let i=0;i<runs.length;i++)for(let j=i+1;j<runs.length;j++){
  const A=runs[i].p,B=runs[j].p;
  for(let a=1;a<A.length;a++)for(let b=1;b<B.length;b++){
   const p=A[a-1],q=B[b-1],u=sub(A[a],p),v=sub(B[b],q),d=sub(q,p),det=u[0]*v[1]-u[1]*v[0];
   if(Math.abs(det)<1e-7)continue;
   const t=(d[0]*v[1]-d[1]*v[0])/det,k=(d[0]*u[1]-d[1]*u[0])/det;
   if(t<.0001||t>.9999||k<.0001||k>.9999)continue;
   const x=along(p,A[a],t);
   if(tees.some(s=>Math.hypot(...sub(s.p,x))<.18)||crosses.some(s=>Math.hypot(...sub(s.p,x))<.18))continue;
   crosses.push({p:x,u:norm(u),v:norm(v)});
  }
 }
 return {runs,tees,crosses};
}
function pipeSweep(m,p,r=PIPE_R,mat=3,cap=true){
 const rings=p.map((q,i)=>{
  const a=p[i-1]||q,b=p[i+1]||q,u=norm(sub(q,a)),v=norm(sub(b,q)),t=i===0?v:i===p.length-1?u:norm(u.map((x,k)=>x+v[k]));
  const side=[-t[1],t[0]],ring=[],normals=[];
  for(let j=0;j<PIPE_SIDES;j++){const k=j*Math.PI*2/PIPE_SIDES,n=[side[0]*Math.cos(k),Math.sin(k),side[1]*Math.cos(k)];normals.push(n);ring.push([q[0]+r*n[0],PIPE_Y+r*n[1],q[1]+r*n[2]])}
  return {ring,normals,t};
 });
 for(let i=1;i<rings.length;i++){const a=rings[i-1],b=rings[i];for(let j=0;j<PIPE_SIDES;j++){const k=(j+1)%PIPE_SIDES;m.quadN(a.ring[j],b.ring[j],b.ring[k],a.ring[k],mat,a.normals[j],b.normals[j],b.normals[k],a.normals[k])}}
 if(cap)for(const [r,sgn] of [[rings[0],-1],[rings.at(-1),1]]){const n=[r.t[0]*sgn,0,r.t[1]*sgn];for(let j=1;j<PIPE_SIDES-1;j++)m.tri(r.ring[0],r.ring[j],r.ring[j+1],mat,n)}
}
function pipeFitting(m,p,v,len=.13,r=.072,mat=3.25){
 const a=p.map((x,k)=>x-v[k]*len/2),b=p.map((x,k)=>x+v[k]*len/2);
 pipeSweep(m,[a,b],r,mat);
}
function renderServicePipes(m,g){
 const plan=pipePlan(g),areas=studyServiceAreas(g),caps=[...stopeCaps(g),...(g.manwayCaps||[])];
 const mounted=[],bypassHangers=[];
 function wallBracket(p,v){
  if(!serviceManwayClear(g,p)||mounted.some(q=>Math.hypot(...sub(p,q))<.85))return false;
  const a=serviceWallAnchor(g,p,caps);if(!a||!serviceManwayClear(g,a.wall))return false;
  if([...plan.tees,...plan.crosses].some(j=>Math.hypot(...sub(j.p,p))<.23))return false;
  const mid=along(p,a.wall,.5),ang=Math.atan2(a.v[1],a.v[0]);
  m.box(mid[0],PIPE_Y-.065,mid[1],a.d+.10,.055,.060,3,ang);
  m.box(a.wall[0]-.09*a.v[0],PIPE_Y-.065,a.wall[1]-.09*a.v[1],.045,.16,.15,3,ang);
  pipeFitting(m,p,v,.085,.067,3);
  mounted.push(p);return true
 }
 for(const run of plan.runs){
  pipeSweep(m,run.p);
  let dist=0,nextCollar=4.5,nextBracket=2.5,nextStudy=.30;
  if(areas.length)for(const [p,q] of [[run.p[0],run.p[1]],[run.p.at(-1),run.p.at(-2)]]){
   if(serviceNearStudy(areas,p,1.8)||(g.manwayLandings||[]).some(h=>Math.hypot(...sub(h.mouth,p))<2.3))wallBracket(p,norm(sub(q,p)))
  }
  for(let i=1;i<run.p.length;i++){
   const a=run.p[i-1],b=run.p[i],len=Math.hypot(...sub(b,a)),u=norm(sub(b,a));if(len<.015)continue;
   function places(next,spacing,fn){while(next<=dist+len){const f=(next-dist)/len;if(f>=.12/len&&f<=1-.12/len)fn(along(a,b,f),u);next+=spacing}return next}
   nextCollar=places(nextCollar,8.5,(p,v)=>{if(![...plan.tees,...plan.crosses].some(j=>Math.hypot(...sub(j.p,p))<.35))pipeFitting(m,p,v)});
   if(areas.length)while(nextStudy<=dist+len){const p=along(a,b,clamp((nextStudy-dist)/len,0,1));if(serviceNearStudy(areas,p,1.0)&&!mounted.some(q=>Math.hypot(...sub(p,q))<1.90))wallBracket(p,u);nextStudy+=.55;}
   // Reuse compact ceiling hangers in the manway approach where the pipe
   // is overhead and a nearby ordinary ceiling is available. No post.
   if(areas.length){
    const near=(g.manwayLandings||[]).some(h=>distance2(...h.anchor,a,b)<3.4**2);
    if(near){
     const p=along(a,b,.5);
     if(servicePipeOpeningClear(g,p)&&!serviceManwayClear(g,p)&&!bypassHangers.some(q=>Math.hypot(...sub(p,q))<1.65)&&!mounted.some(q=>Math.hypot(...sub(p,q))<.8)&&stopeRise(g,...p)<.25){
      const top=HEIGHT+.12*Math.sin(p[0]*2.3+p[1]*3.1)+.07*Math.sin(p[0]*5.1-p[1]*2.7)+stopeRise(g,...p);
      if(top>PIPE_Y+.13){m.box(p[0],(top+PIPE_Y)/2,p[1],.035,top-PIPE_Y+.07,.035,3);pipeFitting(m,p,u,.085,.067,3);bypassHangers.push(p)}
     }
    }
   }
   nextBracket=places(nextBracket,5.0,(p,v)=>{
    if(areas.length&&(serviceNearStudy(areas,p,1.0)||!serviceManwayClear(g,p)))return;
    // In the illustrative wide apex, support the existing side pipe from the floor.
    // Never put a post on the running rails or create a full-width unsupported beam.
    const apex=widthStudyAt(g,...p);
    if(apex&&Math.hypot(...sub(p,apex.center))<apex.r&&stopeRise(g,...p)>.30){
     const clearance=Math.sqrt(Math.min(...g.seg.map(([a,b])=>distance2(...p,a,b))));
     if(clearance>=.68&&inside(g,...p,.18)&&!(g.pipeTimberSites||[]).some(t=>Math.hypot(...sub(t,p))<1.25)&&![...plan.tees,...plan.crosses].some(j=>Math.hypot(...sub(j.p,p))<.45)){
      roughTimber(m,[p[0],floorY(...p)-.03,p[1]],[p[0],PIPE_Y-PIPE_R,p[1]],.14,.14);
      pipeFitting(m,p,v,.11,.068,3);
     }
     return;
    }
    // High stopes have no ordinary roof close enough to hang from.
    if(stopeRise(g,...p)>.30||nearShellCleanup(g,...p,1.4)||[...plan.tees,...plan.crosses].some(j=>Math.hypot(...sub(j.p,p))<.45)||(g.pipeTimberSites||[]).some(t=>Math.hypot(...sub(t,p))<1.45))return;
    pipeFitting(m,p,v,.075,.069,3);
    // Slender hanger to the irregular roof, not a heavy square timber post.
    m.box(p[0],2.49,p[1],.035,.73,.035,3);m.box(p[0],2.78,p[1],.14,.055,.10,3,Math.atan2(v[1],v[0]));
   });
   dist+=len;
  }
 }
 for(const j of plan.tees){
  // Enlarged through-body and branch socket give a legible cast tee.
  pipeFitting(m,j.p,j.u,.19,.086,3);
  const q=j.p.map((x,k)=>x+j.v[k]*.088);pipeFitting(m,q,j.v,.16,.077,3.25)
 }
 for(const j of plan.crosses){
  pipeFitting(m,j.p,j.u,.24,.086,3);
  pipeFitting(m,j.p,j.v,.24,.086,3);
 }
 plan.studyWallBrackets=mounted;plan.manwayHangers=bypassHangers;return plan;
}

// Sleepers follow the tangent of the fitted rails, including bends.
// Main roads first; avoid placing a second sleeper through a shared switch heel.
function fittedSleepers(m,g,plan){
 const sleepers=[],seen=new Map(),cell=.55;
 const key=(i,j)=>i+':'+j;
 function tooNear(pt){
  const i=Math.floor(pt[0]/cell),j=Math.floor(pt[1]/cell);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const q of seen.get(key(i+a,j+b))||[])
   if(Math.hypot(...sub(q,pt))<.55)return true;
  return false;
 }
 const paths=plan.plans.slice().sort((a,b)=>Number(!!(a.start||a.end))-Number(!!(b.start||b.end)));
 for(const q of paths){
  const d=[0];for(let i=1;i<q.p.length;i++)d.push(d.at(-1)+Math.hypot(...sub(q.p[i],q.p[i-1])));
  const length=d.at(-1);if(length<.22)continue;
  const count=Math.max(1,Math.round(length/.82));let i=1;
  for(let k=0;k<count;k++){
   const t=(k+.5)*length/count;
   while(i<d.length-1&&d[i]<t)i++;
   const a=q.p[i-1],b=q.p[i],v=norm(sub(b,a)),n=[-v[1],v[0]];
   const f=(t-d[i-1])/Math.max(1e-9,d[i]-d[i-1]),pt=a.map((x,j)=>mix(x,b[j],f));
   if(tooNear(pt))continue;
   const near=plan.junctions.some(j=>Math.hypot(...sub(pt,j.p))<1.55);
   let half=near?.75:.5;
   const safe=h=>[-h,h].every(o=>railClear(g,pt.map((x,j)=>x+n[j]*o)));
   if(!safe(half))half=.5;
   if(!safe(half))continue;
   const width=.13+.035*timberSeed(pt[0],0,pt[1]),rot=Math.atan2(v[1],v[0]);
   m.box(pt[0],.025,pt[1],width,.074,half*2,20,rot);
   sleepers.push({x:pt[0],z:pt[1],width,rot});
   const cellKey=key(Math.floor(pt[0]/cell),Math.floor(pt[1]/cell));
   if(!seen.has(cellKey))seen.set(cellKey,[]);seen.get(cellKey).push(pt);
  }
 }
 g.sleepers=sleepers;
}
function railAndTimber(m,g){
 g.fixedLights=[];g.sleepers=[];g.pipeTimberSites=[];const track=junctionTrackwork(m,g);fittedSleepers(m,g,track.plan);
 // Illustrative light rail only along sufficiently separated mapped routes;
 // placement is procedural, not evidence of exact rail or timber layout.
 const seen=new Set();
 for(let [a,b] of g.seg){const d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<.2)continue;const v=[(b[0]-a[0])/d,(b[1]-a[1])/d],r=[-v[1],v[0]],ang=Math.atan2(v[1],v[0]);
 const c=along(a,b,.5);
 

 // Timber sets at 8m intervals in straight drives, excluding cramped junctions.
 if(d>3.5){let n=Math.floor(d/7.5);for(let j=0;j<n;j++){const pt=along(a,b,(j+.5)/Math.max(n,1));if(Math.hypot(pt[0]-g.landing[0],pt[1]-g.landing[1])<5||g.ventRecesses&&ventLayout.some(r=>Math.hypot(pt[0]-r.foot[0],pt[1]-r.foot[1])<1.9))continue;let isolated=true;for(let [aa,bb] of g.seg){if(aa===a&&bb===b)continue;if(distance2(pt[0],pt[1],aa,bb)<2.3){isolated=false;break}}if(!isolated||nearShellCleanup(g,pt[0],pt[1],1.8)||g.manwayLandings?.some(h=>Math.hypot(...sub(pt,h.anchor))<1.15))continue;g.pipeTimberSites.push(pt);for(let t of [-1.13,1.13]){let bx=pt[0]+r[0]*t,bz=pt[1]+r[1]*t;roughTimber(m,[bx,-.035,bz],[bx-r[0]*t*.035,2.54,bz-r[1]*t*.035],.23,.22)}
 timberCross(m,pt,r,1.25,2.47,.25,.23);
 for(let side of [-1,1]){let bx=pt[0]+r[0]*side*1.13,bz=pt[1]+r[1]*side*1.13;roughTimber(m,[bx,2.12,bz],[bx-r[0]*side*.31,2.50,bz-r[1]*side*.31],.145,.13)}}}
 }
 renderServicePipes(m,g);
 // A single representative overhead fixture near selected lower crosscut junctions,
 // attached to an existing timber set. Not a mapped historical installation.
 const lev=levels[geometry.indexOf(g)];
 if(lev&&lev.level>=9&&lev.level<=14){
  const line=lev.lines.find(l=>/^(Main )?(shaft )?crosscut$/i.test(l.label));
  if(line){const end=xz(line.points.at(-1));
   const sites=g.pipeTimberSites.filter(p=>Math.hypot(...sub(p,g.landing))>10&&Math.hypot(...sub(p,end))<22).sort((a,b)=>Math.hypot(...sub(a,end))-Math.hypot(...sub(b,end)));
   if(sites.length){const p=sites[0],seg=g.seg.reduce((a,b)=>distance2(...p,...a)<distance2(...p,...b)?a:b),v=norm(sub(seg[1],seg[0])),r=[-v[1],v[0]];
    fixedMineLamp(m,g,p[0]+r[0]*.60,p[1]+r[1]*.60,2.13,2.36,.65,r,.43);
    crosscutDetails(m,g,p,v,r,lev.level);
   }
  }
 }
}
const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
function numberSign(m,num,x,y,z,rot=0,scale=1){let str=String(num),c=Math.cos(rot),s=Math.sin(rot),wid=(str.length*4+1)*.075*scale;function point(u,v){return [x+c*u,y+v,z+s*u]}
 m.box(x,y,z,wid,.52*scale,.055*scale,2,rot);
 for(let k=0;k<str.length;k++)for(let j=0;j<15;j++){if(digits[+str[k]][j]!=='1')continue;let u=((k*4+j%3)-(str.length*4-2)/2)*.073*scale,v=(2-Math.floor(j/3))*.072*scale;
 for(let side of [-1,1]){let pt=point(u,v);m.box(pt[0]-s*.032*side*scale,pt[1],pt[2]+c*.032*side*scale,.0725*scale,.0715*scale,.012,7,rot)}
 }}
// Period-inspired porcelain holder, small pear-shaped glass bulb and dark suspension.
function fixedMineLamp(m,g,x,z,y=2.18,top=2.48,power=.84,wireDir=null,wireLength=.5){
 const pts=[[-.095,.018],[-.079,.048],[-.042,.068],[.005,.069],[.045,.048],[.075,.029],[.093,.027]];
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i];
  metalLink(m,[x,y+a[0],z],[x,y+b[0],z],a[1],b[1],22.05,12);
 }
 metalLink(m,[x,y+.081,z],[x,y+.132,z],.039,.039,7,12);
 metalLink(m,[x,y+.132,z],[x,y+.157,z],.045,.045,3,12);
 if(top>y+.158)metalLink(m,[x,y+.157,z],[x,top,z],.012,.012,3,8);
 if(wireDir){
  // Short lead and porcelain stand-offs secured beneath the existing beam.
  const q=(d,h)=>[x+wireDir[0]*d,h,z+wireDir[1]*d],wy=top-.065;
  metalLink(m,[x,y+.157,z],q(.075,wy),.009,.009,3,6);
  for(let d of [.10,wireLength-.075]){metalLink(m,q(d,top+.018),q(d,wy-.018),.027,.027,7,10);metalLink(m,q(d,wy+.007),q(d,wy-.012),.034,.034,7,10)}
  metalLink(m,q(.075,wy),q(wireLength,wy+.008),.009,.009,3,8);
  metalLink(m,q(wireLength,wy+.008),q(wireLength,top+.018),.009,.009,3,8);
 }
 (g.fixedLights||(g.fixedLights=[])).push([x,y,z,power]);
}
// Modest representative tool and maintenance details; no changes to surveyed passages.
function crosscutDetails(m,g,p,v,r,level){
 const q=(f,s,y=0)=>{let x=p[0]+v[0]*f+r[0]*s,z=p[1]+v[1]*f+r[1]*s;return [x,floorY(x,z)+y,z]};
 // Two timber offcuts tucked out of the central walking route, beside the existing set.
 if(level%2===1){
  for(let i=0;i<2;i++){const a=q(.30+i*.20,-1.06,.075),b=q(.75+i*.21,-1.04,.078);
   if(inside(g,a[0],a[2],.12)&&inside(g,b[0],b[2],.12))roughTimber(m,a,b,.115,.10);
  }
 }else{
  // A short narrow runnel at the wall, not a surveyed drain. Fades into existing wet floor.
  for(let i=0;i<15;i++){const a=-1.4+i*.16,b=a+.16;
   const width=f=>.045+.036*Math.sin(Math.PI*(f+1.4)/2.4);
   const points=[q(a,1.02-width(a),.055),q(b,1.02-width(b),.055),q(b,1.02+width(b),.055),q(a,1.02+width(a),.055)];
   if(points.every(x=>inside(g,x[0],x[2],.12)))m.quad(...points,21.7,[0,1,0]);
  }
 }
}
function faceHandTool(m,g,d,kind){
 // Handle and head lie against the drive side, away from the rails and operator.
 const side=1.10,base=drillPt(d,-3.1,side,0),head=drillPt(d,-2.77,side+.025,1.06);
 base[1]=floorY(base[0],base[2])+.055;
 if(!inside(g,base[0],base[2],.12)||!inside(g,head[0],head[2],.12))return;
 if(kind==='pick'){
  metalLink(m,base,head,.023,.019,2,10);
  const tip1=drillPt(d,-3.03,side+.025,1.01),tip2=drillPt(d,-2.49,side+.025,1.02);
  metalLink(m,tip1,head,.006,.036,3,10);metalLink(m,head,tip2,.036,.008,3,10);
 }else{
  // Shovel blade gives a broad rounded-off iron profile at floor level.
  const p=(f,y)=>drillPt(d,f,side,y);
  const h=base[1],neck=p(-3.1,h+.24),a=p(-3.22,h+.04),b=p(-2.98,h+.04),c=p(-2.94,h+.22),e=p(-3.26,h+.22);
  m.quad(a,b,c,e,3);m.quad(e,c,b,a,3);metalLink(m,neck,head,.020,.019,2,10);
  const t1=p(-2.84,1.09),t2=p(-2.70,1.09);metalLink(m,head,t1,.016,.016,3,8);metalLink(m,head,t2,.016,.016,3,8);metalLink(m,t1,t2,.019,.019,2,8);
 }
}
function addStation(m,g,level){
 const [x,z]=g.landing,v=g.heading,r=[-v[1],v[0]],angle=Math.atan2(v[1],v[0]);
 // Cage reconstructed from the 1906 Salisbury Foundry drawing; open end faces the landing.
 const cx=x-v[0]*1.03,cz=z-v[1]*1.03;
 if(window.magnetCage1906){window.magnetCage1906.add(m,false,0,cx,cz,v);window.magnetCage1906.add(m,true,1,cx,cz,v)}
 else{
 m.box(cx,.08,cz,1.15,.16,1.45,3,angle);
 m.box(cx,2.47,cz,1.18,.18,1.45,3,angle);
 for(let u of [-.62,.62])for(let t of [-.66,.66])m.box(cx+v[0]*u+r[0]*t,1.28,cz+v[1]*u+r[1]*t,.075,2.42,.075,3);
 for(let t of [-.58,-.29,0,.29,.58])m.box(cx-v[0]*.57+r[0]*t,1.27,cz-v[1]*.57+r[1]*t,.055,2.22,.055,3);
 m.box(cx,1.24,cz,1.18,.09,.07,3,angle);
 }
 let lx=x+r[0]*1.42,lz=z+r[1]*1.42;fixedMineLamp(m,g,lx,lz,2.18,2.36,.84,[-r[0],-r[1]],.57);
 // timber lintel, deliberately illustrative
 timberCross(m,[x,z],r,1.64,2.46,.25,.22);
 numberSign(m,level,x-v[0]*.78,2.08,z-v[1]*.78,angle+Math.PI/2,.92);
 if(level===8){const tx=x-r[0]*1.12+v[0]*.25,tz=z-r[1]*1.12+v[1]*.25;g.prop={x:tx,z:tz,r:.45};
  m.box(tx,.30,tz,.92,.13,.72,3,angle);m.box(tx,.58,tz,.85,.12,.63,3,angle);
  for(let sign of [-1,1]){m.box(tx+r[0]*sign*.32,.56,tz+r[1]*sign*.32,.84,.50,.075,3,angle);m.box(tx+v[0]*sign*.40,.56,tz+v[1]*sign*.40,.08,.50,.70,3,angle)}
  for(let a of [-.27,.27])for(let b of [-.30,.30]){const xx=tx+v[0]*a+r[0]*b,zz=tz+v[1]*a+r[1]*b;let sides=12,ax=r,rad=.14;
   function w(t,k){return [xx+v[0]*Math.cos(t)*rad+ax[0]*k,.18+Math.sin(t)*rad,zz+v[1]*Math.cos(t)*rad+ax[1]*k]}
   for(let k=0;k<sides;k++){let t=k*TAU/sides,t2=(k+1)*TAU/sides;m.quad(w(t,-.045),w(t2,-.045),w(t2,.045),w(t,.045),3);m.tri([xx-ax[0]*.045,.18,zz-ax[1]*.045],w(t2,-.045),w(t,-.045),3);m.tri([xx+ax[0]*.045,.18,zz+ax[1]*.045],w(t,.045),w(t2,.045),3)}
  }
 }
}

// AI-generated photographic-style miner; four camera angles with alternating steps.
// The figure is a depth-tested 2.5D sprite, not an identified miner or a 3D body.
let showMiners=true,miners=[],minerMesh=null,minerStep=0;
$('minersToggle').onclick=()=>{showMiners=!showMiners;$('minersToggle').textContent=showMiners?'Miners on':'Miners off';$('minersToggle').setAttribute('aria-pressed',String(showMiners));};
function getPatrol(level,g){
 let best=null,bd=Infinity;for(let line of level.lines){let p=line.points.map(xz),d0=Math.hypot(p[0][0]-g.landing[0],p[0][1]-g.landing[1]),d1=Math.hypot(p.at(-1)[0]-g.landing[0],p.at(-1)[1]-g.landing[1]);if(Math.min(d0,d1)<bd){bd=Math.min(d0,d1);best=d0<d1?p:p.reverse()}}
 if(!best||best.length<2)return null;
 let pts=[best[0]],s=[0];for(let i=1;i<best.length;i++){let d=Math.hypot(best[i][0]-pts.at(-1)[0],best[i][1]-pts.at(-1)[1]);if(d>.05){pts.push(best[i]);s.push(s.at(-1)+d)}}
 return {pts,s,length:s.at(-1)}
}
function samplePatrol(path,d){let s=clamp(d,0,path.length),i=1;while(i<path.s.length-1&&s>path.s[i])i++;let len=path.s[i]-path.s[i-1],t=len?(s-path.s[i-1])/len:0;return along(path.pts[i-1],path.pts[i],clamp(t,0,1))}
function sampleTangent(path,d){return norm(sub(samplePatrol(path,d+.48),samplePatrol(path,d-.48)))}

// One real, GPU-skinned 3D character. Meshy CC BY 4.0 source; local geometry reduction,
// photographic concept projection and representative rear colours. No external dependencies.
let rigMiner=null,rigMiner2=null;
function minerBytes(s){const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
function minerTyped(s,C){return new C(minerBytes(s).buffer)}
function minerQmul(a,b){return [a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]}
function minerAxis(axis,a){const s=Math.sin(a/2);return [axis[0]*s,axis[1]*s,axis[2]*s,Math.cos(a/2)]}
function minerTR(q,t){const [x,y,z,w]=q,xx=x*x,yy=y*y,zz=z*z;
 return new Float32Array([1-2*(yy+zz),2*(x*y+z*w),2*(x*z-y*w),0,2*(x*y-z*w),1-2*(xx+zz),2*(y*z+x*w),0,2*(x*z+y*w),2*(y*z-x*w),1-2*(xx+yy),0,t[0],t[1],t[2],1])
}
function minerPose(man){
 const t=man.phase||0,breath=Math.sin(t*1.72),sway=Math.sin(t*.67+.5),turn=man.headYaw||0,pose=[],matrices=new Float32Array(rigAsset.bones.length*16);
 const add3=(a,b)=>a.map((v,i)=>v+b[i]),sub3=(a,b)=>a.map((v,i)=>v-b[i]),scale3=(a,s)=>a.map(v=>v*s),dot3=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const cross3=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit3=a=>scale3(a,1/Math.max(1e-8,Math.hypot(...a))),pos=m=>[m[12],m[13],m[14]],col=(m,i)=>[m[4*i],m[4*i+1],m[4*i+2]];
 const matrix=(p,x,y,z)=>new Float32Array([...x,0,...y,0,...z,0,...p,1]);
 const point=(m,p)=>add3(pos(m),add3(scale3(col(m,0),p[0]),add3(scale3(col(m,1),p[1]),scale3(col(m,2),p[2]))));
 // Rotate a rest-frame bone to the solved direction, preserving its natural roll.
 function alignBone(m,origin,dir){
  const y=unit3(dir),old=col(m,1),v=cross3(old,y),d=clamp(dot3(old,y),-1,1);
  const rotate=a=>d>-.9999?add3(a,add3(cross3(v,a),scale3(cross3(v,cross3(v,a)),1/(1+d)))):scale3(a,-1);
  const x=unit3(rotate(col(m,0))),z=unit3(cross3(x,y));
  return matrix(origin,unit3(cross3(y,z)),y,z);
 }
 // Fixed pocket targets attached to the hips, with elbows beside the torso rather than tucked behind it.
 // The two-bone solution keeps the original humerus and forearm lengths.
 function armTargets(shoulder,sign,l1,l2){
  const hip=pose[0],wrist=point(hip,man.seated?[sign*.14,.075,.36]:[sign*.119,sign===1?.058:.044,sign===1?.082:.061]),d=sub3(wrist,shoulder),dist=Math.min(Math.hypot(...d),l1+l2-.002),axis=unit3(d);
  const pole=[sign*.70,-.24,-.40],bend=unit3(sub3(pole,scale3(axis,dot3(pole,axis))));
  const along=(l1*l1-l2*l2+dist*dist)/(2*dist),out=Math.sqrt(Math.max(0,l1*l1-along*along));
  return {elbow:add3(shoulder,add3(scale3(axis,along),scale3(bend,out))),wrist:add3(shoulder,scale3(axis,dist))};
 }
 let targets={};
 for(let i=0;i<rigAsset.bones.length;i++){
  const b=rigAsset.bones[i],name=b.name;let q=b.q.slice(),trans=b.t.slice();
  const rot=(axis,angle)=>{q=minerQmul(minerAxis(b.axes[axis],angle),q)};
  if(name==='Hips'){trans[0]+=.009+.004*sway;trans[1]-=man.seated?.39:.004;rot(2,-.012);}
  if(name==='LeftUpLeg'){rot(2,.045);rot(0,.008);}
  if(name==='RightUpLeg'){rot(2,-.037);rot(0,-.015);}
  if(name==='LeftLeg')rot(2,-.028);
  if(name==='RightLeg')rot(2,.025);
  if(name==='Spine1'){rot(2,.018*sway-.012);rot(0,.012*breath)}
  if(name==='Spine2'){rot(0,-.011*breath);rot(1,.025*sway+turn*.10)}
  if(name==='Neck'){rot(1,turn*.21);rot(0,.018*Math.sin(t*.96))}
  if(name==='Head'){rot(1,turn*.69);rot(0,.028*Math.sin(t*.89));rot(2,.015*sway)}
  const local=minerTR(q,trans);let m=b.parent<0?local:mul(pose[b.parent],local);
  let sign=name.startsWith('Left')?1:-1;
  if(man.seated&&(name==='LeftUpLeg'||name==='RightUpLeg')){
   m=alignBone(m,pos(m),[sign*.13,-.12,1]);
  }else if(man.seated&&(name==='LeftLeg'||name==='RightLeg')){
   m=alignBone(m,pos(m),[0,-1,-.10]);
  }else if(man.seated&&(name==='LeftFoot'||name==='RightFoot')){
   m=alignBone(m,pos(m),[0,-.60,.80]);
  }else if(name==='LeftArm'||name==='RightArm'){
   const shoulder=pos(m),target=armTargets(shoulder,sign,Math.hypot(...rigAsset.bones[i+1].t),Math.hypot(...rigAsset.bones[i+2].t));targets[sign]=target;
   m=alignBone(m,shoulder,sub3(target.elbow,shoulder));
  }else if(name==='LeftForeArm'||name==='RightForeArm'){
   const target=targets[sign];m=alignBone(m,target.elbow,sub3(target.wrist,target.elbow));
  }else if(name==='LeftHand'||name==='RightHand'){
   const target=targets[sign];
   // Fingers down inside the jacket pocket, palm turned toward the body.
   const y=unit3([-sign*.08,-.61,-.79]),x0=[0,0,sign],x=unit3(sub3(x0,scale3(y,dot3(x0,y))));
   m=matrix(target.wrist,x,y,unit3(cross3(x,y)));
  }
  pose[i]=m;matrices.set(mul(m,rigMiner.bind.subarray(i*16,i*16+16)),i*16);
 }
 return {matrices,pose}
}
function rigMinerSetup(asset=rigAsset,variant=false){
 const rv=`
 attribute vec3 aPosition,aShape,aNorm,aBase;attribute vec4 aJoint,aWeight;
 uniform mat4 uBones[28],uVP;uniform vec2 uFacing;uniform vec3 uOrigin;uniform float uScale;uniform mediump float uVariant;
 varying vec3 vWorld,vNormal,vRest,vRestNorm,vBase;
 void main(){vec4 w=aWeight/max(dot(aWeight,vec4(1.)),.0001);
 mat4 sk=uBones[int(aJoint.x)]*w.x+uBones[int(aJoint.y)]*w.y+uBones[int(aJoint.z)]*w.z+uBones[int(aJoint.w)]*w.w;
 vec3 p=(sk*vec4(aShape,1.)).xyz;vec3 n=(sk*vec4(aNorm,0.)).xyz;
 // A stockier labourer's silhouette: broad back/chest, slightly fuller legs,
 // natural neck transition and unchanged head/height. Shape applied after skinning.
 float torso=smoothstep(.72,1.12,p.y)*(1.-smoothstep(1.46,1.63,p.y));
 float limbs=smoothstep(.10,.30,p.y)*(1.-smoothstep(.92,1.13,p.y));
 float broad=1.+(1.-uVariant)*(.17*torso+.08*limbs);float deep=1.+(1.-uVariant)*(.13*torso+.06*limbs);
 p.x*=broad;p.z*=deep;n.x/=broad;n.z/=deep;p*=uScale;
 vWorld=uOrigin+vec3(p.x*uFacing.y+p.z*uFacing.x,p.y,-p.x*uFacing.x+p.z*uFacing.y);
 vNormal=vec3(n.x*uFacing.y+n.z*uFacing.x,n.y,-n.x*uFacing.x+n.z*uFacing.y);
 vRest=aPosition;vRestNorm=aNorm;vBase=aBase;gl_Position=uVP*vec4(vWorld,1.);
 }`;
 const rf=`
 precision mediump float;
 varying vec3 vWorld,vNormal,vRest,vRestNorm,vBase;uniform vec3 uEye,uForward,uStation;uniform float uLamp,uTextureReady,uDaylight;uniform mediump float uVariant,uRefined;uniform sampler2D uPortrait;
 float grainHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float grain(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(grainHash(i),grainHash(i+vec3(1,0,0)),f.x),mix(grainHash(i+vec3(0,1,0)),grainHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(grainHash(i+vec3(0,0,1)),grainHash(i+vec3(1,0,1)),f.x),mix(grainHash(i+vec3(0,1,1)),grainHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){
 vec3 n=normalize(vNormal),rn=normalize(vRestNorm),delta=vWorld-uEye;float d=max(length(delta),.15);vec3 ray=delta/d;
 vec2 uv=vec2((506.+vRest.x*785.)/1024.,1.-(1510.-vRest.y*785.)/1536.);
 
 float fx=abs(vRest.x-.005), fy=vRest.y, fz=vRest.z;
 float fm=smoothstep(1.633,1.66,fy)*(1.-smoothstep(1.772,1.790,fy))*smoothstep(.045,.105,fz)*(1.-smoothstep(.057,.082,fx));
 if(uRefined>.5 && uVariant>.5){
   float x=.005+(vRest.x-.005)/(1.+.13*fm);
   float y=vRest.y+.004*fm*exp(-((vRest.y-1.73)/.032)*((vRest.y-1.73)/.032));
   uv=vec2(((506.+x*785.)*.75-230.)/290.,1.-((1510.-y*785.)*.75-10.+2.)/230.);
 }
 vec3 photo=texture2D(uPortrait,uv).rgb;
 
 float front=smoothstep(-.12,.66,rn.z)*uTextureReady;if(uRefined>.5){front=(uVariant>.5?fm*.97:max(front,fm*.99))*uTextureReady;}float detail=.70+.24*grain(vRest*19.)+.24*grain(vRest*83.)+.10*grain(vRest*191.);
 vec3 base=mix(vBase*detail,photo,front);
 // Local hair-fringe retouch: suppress pale background projected onto the curls behind the right ear.
 float fringe=1.-smoothstep(.68,1.12,length((vRest-vec3(-.079,1.689,.016))/vec3(.028,.036,.032)));
 vec3 hair=vec3(.155,.112,.079)*detail;
 base=mix(base,hair,fringe*(1.-uVariant));
 float fac=max(0.,dot(n,-ray));float cone=smoothstep(.62,.965,dot(ray,uForward));float beam=uLamp*cone*(.28+.72*fac)*1.75/(1.+d*.14+d*d*.05);
 float station=.32/(1.+dot(vWorld-uStation,vWorld-uStation)*.25);
 vec3 col=base*(.20+beam*vec3(1.05,.97,.85)+station*vec3(1.18,.87,.61));
 col=mix(col,vec3(.009,.013,.014),1.-exp(-d*.037));
 if(uDaylight>.5){col=base*(.71+.27*max(0.,dot(n,normalize(vec3(.3,.9,.3)))));if(uDaylight>1.5&&vRest.y<1.52)col*=vec3(.79,.87,1.02);}
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
 }`;
 const legacyRF=`
 precision mediump float;
 varying vec3 vWorld,vNormal,vRest,vRestNorm,vBase;uniform vec3 uEye,uForward,uStation;uniform float uLamp,uTextureReady,uDaylight;uniform mediump float uVariant;uniform sampler2D uPortrait;
 float grainHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float grain(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(grainHash(i),grainHash(i+vec3(1,0,0)),f.x),mix(grainHash(i+vec3(0,1,0)),grainHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(grainHash(i+vec3(0,0,1)),grainHash(i+vec3(1,0,1)),f.x),mix(grainHash(i+vec3(0,1,1)),grainHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){
 vec3 n=normalize(vNormal),rn=normalize(vRestNorm),delta=vWorld-uEye;float d=max(length(delta),.15);vec3 ray=delta/d;
 vec2 uv=vec2((506.+vRest.x*785.)/1024.,1.-(1510.-vRest.y*785.)/1536.);
 vec3 photo=texture2D(uPortrait,uv).rgb;
 float front=smoothstep(-.12,.66,rn.z)*uTextureReady;float detail=.70+.24*grain(vRest*19.)+.24*grain(vRest*83.)+.10*grain(vRest*191.);
 vec3 base=mix(vBase*detail,photo,front);
 // Local hair-fringe retouch: suppress pale background projected onto the curls behind the right ear.
 float fringe=1.-smoothstep(.68,1.12,length((vRest-vec3(-.079,1.689,.016))/vec3(.028,.036,.032)));
 vec3 hair=vec3(.155,.112,.079)*detail;
 base=mix(base,hair,fringe*(1.-uVariant));
 float fac=max(0.,dot(n,-ray));float cone=smoothstep(.62,.965,dot(ray,uForward));float beam=uLamp*cone*(.28+.72*fac)*1.75/(1.+d*.14+d*d*.05);
 float station=.32/(1.+dot(vWorld-uStation,vWorld-uStation)*.25);
 vec3 col=base*(.20+beam*vec3(1.05,.97,.85)+station*vec3(1.18,.87,.61));
 col=mix(col,vec3(.009,.013,.014),1.-exp(-d*.037));
 if(uDaylight>.5){col=base*(.71+.27*max(0.,dot(n,normalize(vec3(.3,.9,.3)))));if(uDaylight>1.5&&vRest.y<1.52)col*=vec3(.79,.87,1.02);}
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
 }`;
 let p, refined=true;
 function linkMiner(fragment){const program=gl.createProgram();let v,f;try{v=shader(gl.VERTEX_SHADER,rv);f=shader(gl.FRAGMENT_SHADER,fragment);gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));return program;}catch(e){gl.deleteProgram(program);throw e;}finally{if(v)gl.deleteShader(v);if(f)gl.deleteShader(f);}}
 try{p=linkMiner(rf);}catch(e){console.warn('Face shader unavailable; retaining original miner shading',e);refined=false;p=linkMiner(legacyRF);}
 let r={program:p,a:{},u:{},buffers:{},bind:minerTyped(asset.bind,Float32Array),textureReady:false,refined:refined&&(!variant||!!asset.faceTexture)};
 for(const k of ['aPosition','aShape','aNorm','aBase','aJoint','aWeight'])r.a[k]=gl.getAttribLocation(p,k);
 for(const k of ['uBones','uVP','uFacing','uOrigin','uScale','uVariant','uRefined','uEye','uForward','uStation','uLamp','uTextureReady','uDaylight','uPortrait'])r.u[k]=gl.getUniformLocation(p,k==='uBones'?'uBones[0]':k);
 for(const [k,data] of Object.entries({aPosition:minerTyped(asset.pos,Float32Array),aShape:minerTyped(asset.shape,Float32Array),aNorm:minerTyped(asset.normal,Int16Array),aBase:minerBytes(asset.colour),aJoint:minerBytes(asset.joints),aWeight:minerBytes(asset.weights)})){
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);r.buffers[k]=b;
 }
 r.indices=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,r.indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,minerTyped(asset.indices,Uint16Array),gl.STATIC_DRAW);
 r.texture=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,r.texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([88,76,65]));
 for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0);
 if(!variant||(r.refined&&asset.faceTexture)){const portrait=new Image();portrait.onload=()=>{gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,r.texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,portrait);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.activeTexture(gl.TEXTURE0);r.textureReady=true};portrait.onerror=()=>{r.textureReady=false;console.warn("Miner portrait unavailable; retaining base colours")};portrait.src=variant?asset.faceTexture:asset.texture;}
 r.asset=asset;r.variant=variant;if(variant)r.frames=minerTyped(asset.frames,Float32Array);return r
}
try{rigMiner=rigMinerSetup()}catch(e){console.warn('3D miner unavailable; original renderer retained',e)}

try{rigMiner2=rigMinerSetup(rigAsset2,true)}catch(e){console.warn('Miner 2 unavailable',e)}
function miner2Pose(man){const n=rigAsset2.frameCount-1,at=((man.phase%6+6)%6)/6*n,k=Math.floor(at),f=at-k,w=28*16,r=new Float32Array(w);for(let i=0;i<w;i++)r[i]=mix(rigMiner2.frames[k*w+i],rigMiner2.frames[(k+1)*w+i],f);return {matrices:r}}
function drawRigMiner(man,vp,eye,dir,station){
 if(!man)return;
 const r=man.variant===2?rigMiner2:rigMiner;if(!r)return;const u=r.u,a=r.a;const pose=man.variant===2?miner2Pose(man):minerPose(man);gl.useProgram(r.program);gl.uniform1f(u.uVariant,r.variant?1:0);if(u.uRefined!==null)gl.uniform1f(u.uRefined,r.refined?1:0);
 gl.uniformMatrix4fv(u.uVP,false,vp);gl.uniformMatrix4fv(u.uBones,false,pose.matrices);gl.uniform2fv(u.uFacing,man.f);
 gl.uniform3fv(u.uOrigin,[man.x,floorY(man.x,man.z)-r.asset.minimum+.012,man.z]);gl.uniform1f(u.uScale,(man.height||1.72)/r.asset.height);
 gl.uniform3fv(u.uEye,eye);gl.uniform3fv(u.uForward,dir);gl.uniform3fv(u.uStation,station);gl.uniform1f(u.uLamp,lamp?1:0);gl.uniform1f(u.uTextureReady,r.textureReady?1:0);gl.uniform1f(u.uDaylight,man.seated?(man.yardColour||1):0);
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,r.texture);gl.uniform1i(u.uPortrait,3);
 for(const [k,c,type,normalized] of [['aPosition',3,gl.FLOAT,false],['aShape',3,gl.FLOAT,false],['aNorm',3,gl.SHORT,true],['aBase',3,gl.UNSIGNED_BYTE,true],['aJoint',4,gl.UNSIGNED_BYTE,false],['aWeight',4,gl.UNSIGNED_BYTE,true]]){
  gl.bindBuffer(gl.ARRAY_BUFFER,r.buffers[k]);gl.enableVertexAttribArray(a[k]);gl.vertexAttribPointer(a[k],c,type,normalized,0,0)
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,r.indices);gl.drawElements(gl.TRIANGLES,r.asset.count,gl.UNSIGNED_SHORT,0);
 for(const k of Object.keys(a))gl.disableVertexAttribArray(a[k]);gl.activeTexture(gl.TEXTURE0);gl.useProgram(program);
}

function drawYardMiners(vp,eye,dir,station,t){
 if(!showMiners||!rigMiner||g!==geometry[portalLevel]||Math.hypot(eye[0]-portalEntry[0],eye[2]-portalEntry[1])>17)return;
 for(const [x,z,phase,turn] of [[1.92,6.72,0,.16],[3.12,6.74,2.3,-.18]]){
  const f=norm([-portalOut[0]+portalRight[0]*turn,-portalOut[1]+portalRight[1]*turn]);
  drawRigMiner({x:portalEntry[0]+portalRight[0]*x+portalOut[0]*z,z:portalEntry[1]+portalRight[1]*x+portalOut[1]*z,f,phase:t*.55+phase,headYaw:turn,variant:1,height:1.74,seated:true,yardColour:phase?2:1},vp,eye,dir,station);
 }
}
function initMiners(level,g){
 let path=getPatrol(level,g);if(!path||path.length<5)return [];
 let lo=1.75,hi=Math.min(path.length-1.25,55);if(hi-lo<2)return [];
 const portrait=rigMiner&&level.level===4?0:-1;
 if(portrait>=0){
  // Select a safe standing spot beside this traced route on each new visit.
  const candidates=[];
  for(const s of [6,8,10.5,14,18,23,28].map(s=>Math.min(hi,s))){
   const pt=samplePatrol(path,s),t=sampleTangent(path,s),side=[-t[1],t[0]];
   for(const lane of [.72,-.72,.57,-.57]){
    const x=pt[0]+side[0]*lane,z=pt[1]+side[1]*lane;
    if(Math.hypot(x-g.landing[0],z-g.landing[1])<4.5||!inside(g,x,z,.50))continue;
    const cam=[x-t[0]*2.2,z-t[1]*2.2];
    if(!inside(g,...cam,PLAYER))continue;
    if([.2,.4,.6,.8].some(f=>!inside(g,mix(x,cam[0],f),mix(z,cam[1],f),0)))continue;
    candidates.push({path,lo,hi,s,portrait,stationary:true,height:1.72,x,z,lane,light:[0,0,0],f:[-t[0],-t[1]],walk:false,phase:Math.random()*6,stepMark:0,wait:0,dir:-1,headYaw:0});
   }
  }
  if(candidates.length){
    let first=candidates[Math.floor(Math.random()*candidates.length)];first.variant=1;
    let other=candidates.filter(c=>Math.hypot(c.x-first.x,c.z-first.z)>3.2);
    if(rigMiner2&&other.length){other.sort((a,b)=>Math.abs(a.s-first.s)-Math.abs(b.s-first.s));let second={...other[0],variant:2,height:1.67,phase:(first.phase+2.7)%6};return [first,second]}
    return [first];
   }
 }
 // A single miner rather than a stream of repeated characters.
 return [{path,lo,hi,s:Math.max(lo,Math.min(hi-.15,8.8+(level.level-8)*1.2)),dir:-1,phase:0,lane:-.68,light:[0,0,0],x:0,z:0,wait:0,walk:true,stepMark:0,f:[0,-1]}];
}
function advanceMiners(dt){
 for(let man of miners){
  if(man.stationary){
   man.walk=false;const dx=player.x-man.x,dz=player.z-man.z,d=Math.hypot(dx,dz);
   if(!paused&&started){man.phase+=dt;if(man.variant===2)continue;
    let turn=0;if(d<7&&d>.48){const want=[dx/d,dz/d],front=man.f[0]*want[0]+man.f[1]*want[1],right=man.f[1]*want[0]-man.f[0]*want[1];
     const a=Math.atan2(right,front);turn=clamp(a,-.78,.78);
     if(Math.abs(a)>.79){const step=Math.sign(a)*Math.min(Math.abs(a)-.79,dt*.65),c=Math.cos(step),s=Math.sin(step);man.f=[man.f[0]*c+man.f[1]*s,man.f[1]*c-man.f[0]*s]}
    }
    man.headYaw=mix(man.headYaw||0,turn,clamp(dt*2.2,0,1));
   }continue
  }
  let path=man.path,old=man.s;man.walk=man.wait<=0;
  if(!paused&&started){
   if(man.wait>0){man.wait-=dt}
   else{man.s+=man.dir*.83*dt;
    if(man.s<=man.lo){man.s=man.lo;man.dir=1;man.wait=4.5}
    else if(man.s>=man.hi){man.s=man.hi;man.dir=-1;man.wait=24+(levels[current].level%4)*4}
    man.phase+=Math.abs(man.s-old);
   }
  }
  let pt=samplePatrol(path,man.s),t=sampleTangent(path,man.s),side=[-t[1],t[0]],want=man.dir*.70;
  let to=[player.x-pt[0],player.z-pt[1]],long=to[0]*t[0]+to[1]*t[1],lat=to[0]*side[0]+to[1]*side[1];
  if(Math.abs(long)<1.8&&Math.abs(lat-want)<.66&&lat*want>0)want=-Math.sign(want)*.70;
  man.lane=mix(man.lane,want,clamp(dt*3.2,0,1));let x=pt[0]+side[0]*man.lane,z=pt[1]+side[1]*man.lane;
  if(!inside(g,x,z,.34)){x=pt[0]+side[0]*man.lane*.58;z=pt[1]+side[1]*man.lane*.58}
  man.x=x;man.z=z;man.f=[t[0]*man.dir,t[1]*man.dir];
  let step=Math.floor(man.phase/.53);
  if(step!==man.stepMark){
   man.stepMark=step;
   if(showMiners&&actorsReady&&started&&!paused&&!ride&&sound&&ac){
    let sideFoot=step%2?1:-1;
    playFootstep(x-man.f[1]*sideFoot*.12,z+man.f[0]*sideFoot*.12,'miner',sideFoot,false);
   }
  }
 }
}
const PHOTO_CELLS=[{"uv":[0.048828125,0.5113636363636364,0.201171875,0.9886363636363636],"aspect":0.4642857142857143,"lamp":[0.085998445998446,0.3177526581346499]},{"uv":[0.271484375,0.5113636363636364,0.4775390625,0.9886363636363636],"aspect":0.6279761904761905,"lamp":[0.24011655011655017,0.3311773697792535]},{"uv":[0.548828125,0.5113636363636364,0.7001953125,0.9886363636363636],"aspect":0.46130952380952384,"lamp":[0.9067499024580569,0.3191036429700268]},{"uv":[0.7734375,0.5113636363636364,0.9755859375,0.9886363636363636],"aspect":0.6160714285714286,"lamp":[0.4417231134878196,0.317789410405132]},{"uv":[0.0478515625,0.011363636363636354,0.2021484375,0.48863636363636365],"aspect":0.47023809523809523,"lamp":[0.08463636363636363,0.3266067537396442]},{"uv":[0.267578125,0.011363636363636354,0.482421875,0.48863636363636365],"aspect":0.6547619047619048,"lamp":[0.25768292682926824,0.32184199132430913]},{"uv":[0.5498046875,0.011363636363636354,0.69921875,0.48863636363636365],"aspect":0.45535714285714285,"lamp":[0.9033293978748528,0.32302142367982567]},{"uv":[0.767578125,0.011363636363636354,0.982421875,0.48863636363636365],"aspect":0.6547619047619048,"lamp":[0.482313038643314,0.3087211257439846]}];
function makeMiners(){
 let m=new Mesh(),visible=[];
 if(!showMiners)return {m,visible,rig:[]};
 let rig=[];
 for(let man of miners){
  const dx=player.x-man.x,dz=player.z-man.z,d=Math.hypot(dx,dz);
  if(d>35||d<.48)continue;
  // Suppress local actor lighting behind corners or solid rock.
  let occluded=false;
  for(let i=1;i<9;i++){let t=i/9;if(!inside(g,mix(man.x,player.x,t),mix(man.z,player.z,t),0)){occluded=true;break}}
  if(occluded)continue;
  if(man.stationary&&(man.variant===2?rigMiner2:rigMiner)){rig.push(man);continue;}
  if(!actorsReady)continue;
  let vx=dx/d,vz=dz/d,face=man.f[0]*vx+man.f[1]*vz,side=man.f[0]*vz-man.f[1]*vx;
  // From forward-facing photograph to profile and back, as the viewer passes.
  let col=face>.70?0:face<-.70?2:side>0?3:1;
  let row= Math.floor(man.phase/.53)%2;
  let cell=PHOTO_CELLS[row*4+col];

  // Billboard faces the visitor but direction selects the matching photographic view.
  const facing=man.stationary?man.f:[vx,vz],bx=facing[1],bz=-facing[0],H=man.height||1.72,w=H*cell.aspect,base=floorY(man.x,man.z)+.016,
    bob=man.stationary?.003*Math.sin(man.phase*1.7):man.walk?.013*Math.sin(man.phase*11.9):0;
  const x=man.x,z=man.z,px=bx*w/2,pz=bz*w/2;
  const a=[x-px,base,z-pz],b=[x+px,base,z+pz],c=[x+px,base+H+bob,z+pz],e=[x-px,base+H+bob,z-pz];
  const [u0,v0,u1,v1]=cell.uv,opacity=clamp((d-.48)/.45,0,1);
  m.quadN(a,b,c,e,23+opacity,[u0,v0,1],[u1,v0,1],[u1,v1,1],[u0,v1,1]);
  // Lamp coordinates track the moving figure's photographic silhouette.
  let lx=(cell.lamp[0]-.5)*w,ly=cell.lamp[1]*H;
  man.light=[x+bx*lx,base+ly,z+bz*lx];
  visible.push(man);
 }
 return {m,visible,rig}
}

// One illustrative pneumatic drill station at a selected trace end, not a documented working face.
function selectDrills(level,g){
 if(level.level===15)return [];
 const candidates=[],segs=[];
 level.lines.forEach((line,i)=>{let p=line.points.map(xz);for(let j=1;j<p.length;j++)segs.push({i,j:j-1,a:p[j-1],b:p[j]})});
 level.lines.forEach((line,i)=>{if(line.tentative_adit)return;let p=line.points.map(xz);if(p.length<2)return;for(let rev of [false,true]){let a=rev?p.at(-1):p[0],b=rev?p.at(-2):p[1],idx=rev?p.length-2:0,dist=Math.hypot(a[0]-g.landing[0],a[1]-g.landing[1]);
 // An entrance or exploration start is not a mining face. Keep drills clear of it.
 if(dist<(level.level===4?12:8)||(level.entry&&Math.hypot(...sub(a,xz(level.entry)))<8)){if(level.level===4)continue;return;}let next=Math.min(...segs.filter(s=>!(s.i===i&&s.j===idx)).map(s=>Math.sqrt(distance2(a[0],a[1],s.a,s.b))));if(next<1.35){if(level.level===4)continue;return;}
 const v=norm(sub(a,b)),x=a[0]-v[0]*1.19,z=a[1]-v[1]*1.19;candidates.push({x,z,end:a,v,dist,phase:level.level*1.32,label:line.label})}});
 candidates.sort((a,b)=>a.dist-b.dist);return candidates.slice(0,1)
}
function metalLink(m,a,b,r1,r2,mat,sides=12){let axis=norm(sub(b,a)),ref=Math.abs(axis[1])>.90?[1,0,0]:[0,1,0],u=norm(cross(axis,ref)),v=cross(axis,u);function ring(p,r,k){let t=k*TAU/sides,d=u.map((x,i)=>x*Math.cos(t)+v[i]*Math.sin(t));return p.map((x,i)=>x+d[i]*r)}
 for(let k=0;k<sides;k++){let a1=ring(a,r1,k),a2=ring(a,r1,k+1),b1=ring(b,r2,k),b2=ring(b,r2,k+1);m.quad(a1,a2,b2,b1,mat);m.tri(a,a2,a1,mat);m.tri(b,b1,b2,mat)}
}
// A representative pneumatic drilling scene at a selected mapped endpoint.
// Equipment, drill positions, operators and the working cycle are illustrative.
function drillFrame(site,t){
 const cycle=((t+site.phase)%19.5+19.5)%19.5;
 return {active:started&&!paused&&!ride&&cycle<12.6,cycle};
}
function drillPt(d,forward,side,y){
 return [d.x+d.v[0]*forward-d.v[1]*side,y,d.z+d.v[1]*forward+d.v[0]*side];
}
function setupWorkface(d,g){
 // A visual rod crosses the inferred tunnel radius; geometry clips it at the rock.
 d.x=d.end[0]-.40*d.v[0];d.z=d.end[1]-.40*d.v[1];
 d.tip=1.85;
 for(let f=.35;f<3.2;f+=.025){let q=drillPt(d,f,0,1.10);if(!inside(g,q[0],q[2],0)){d.tip=f;break}}
 d.height=1.10;
 // Operator stands behind the rear of the drill; portable lamp to one side.
 d.worker=drillPt(d,-.93,.04,0);d.lamp=drillPt(d,-.05,-.98,1.49);
 // Find a valid viewing spot well inside the existing trace, favouring an oblique view.
 let candidates=[];
 for(let f of [-2.25,-2.50,-2.0,-1.8,-2.75,-3.1,-3.65,-4.2])for(let side of [1.0,-1.0,.88,-.88,.68,-.68,.42,-.42,0]){
  let p=drillPt(d,f,side,1.65);
  if(!inside(g,p[0],p[2],PLAYER+.08))continue;
  let clear=true;
  for(let i=1;i<12;i++){let t=i/12,q=drillPt(d,mix(f,-.15,t),mix(side,0,t),1.0);if(!inside(g,q[0],q[2],0)){clear=false;break}}
  if(clear)candidates.push({p,score:Math.abs(f+2.75)*.48+Math.abs(side-1.0)*.65})
 }
 candidates.sort((a,b)=>a.score-b.score);
 d.view=candidates[0]?.p||drillPt(d,-1.45,0,1.65);
}
// Static wedge-mounted support, fixture, ore rubble, working lamp and air hose.
function addDrillEquipment(m,g){
 for(let d of g.drills){
  setupWorkface(d,g);
  const level=levels[geometry.indexOf(g)]?.level;
  if(level&&[4,8,10,12,14,15].includes(level))faceHandTool(m,g,d,level%3===0?'pick':'shovel');
  const p=(f,s,y)=>drillPt(d,f,s,y),h=d.height,rot=Math.atan2(d.v[1],d.v[0]);
  // A bar and clamp support the drill on the working side of the drive.
  metalLink(m,p(.03,-.25,.035),p(.03,-.25,2.66),.044,.044,22.5);
  for(let y of [.05,2.64]){const q=p(.03,-.25,y);m.box(q[0],q[1],q[2],.22,.07,.22,3,rot)}
  metalLink(m,p(.03,-.25,h),p(.03,0,h),.085,.075,22.5);
  metalLink(m,p(-.43,0,h-.17),p(.51,0,h-.17),.070,.070,22.5);
  metalLink(m,p(-.43,0,h-.17),p(.03,-.25,h-.36),.036,.036,3);
  for(let side of [-.45,.45])metalLink(m,p(-.35,side,.05),p(.03,-.25,.77),.032,.032,22.5);
  // Compressed-air hose, with bends lying low along the side of the drive.
  const hose=[p(-.32,-.10,h-.06),p(-.47,-.24,.76),p(-.63,-.43,.38),p(-.89,-.67,.10),p(-1.28,-.77,.07),p(-1.91,-.83,.06),p(-2.61,-.79,.07),p(-3.28,-.91,.075)];
  for(let i=1;i<hose.length;i++){if(inside(g,hose[i][0],hose[i][2],0))metalLink(m,hose[i-1],hose[i],.028,.028,12,9)}
  // Lamp on a rough little timber shelf on the wall side, not a documented fitting.
  const L=d.lamp;let support=p(-.05,-.98,.72);
  roughTimber(m,p(-.05,-.98,-.03),p(-.05,-.98,1.33),.16,.15);
  m.box(L[0],1.32,L[2],.43,.09,.34,20,rot);
  m.box(L[0],1.40,L[2],.14,.075,.14,14,rot);m.box(L[0],1.49,L[2],.085,.15,.085,5,rot);m.box(L[0],1.59,L[2],.14,.06,.14,14,rot);
  for(let a of [-.058,.058])for(let b of [-.057,.057]){let q=p(-.05+a,-.98+b,1.49);m.box(q[0],q[1],q[2],.014,.18,.014,3,rot)}
  // Angular debris near the face and several spare drill steels along one wall.
  for(let i=0;i<34;i++){
   let f=.53+timberSeed(d.x,i,1.9)*Math.max(.2,d.tip-.70),side=(timberSeed(d.z,i,5.6)-.5)*1.9,r=.044+timberSeed(i,d.z,7.2)*.105;
   let q=p(f,side,.035+r*.42);if(!inside(g,q[0],q[2],.08))continue;
   // Irregular tetrahedral/multi-face fragments in the procedural rock material.
   let a=[q[0]-r,q[1]-.03,q[2]-r*.60],b=[q[0]+r*.84,q[1]-.03,q[2]-r*.68],c=[q[0]+r*.52,q[1]-.03,q[2]+r*.80],e=[q[0]-r*.8,q[1]-.03,q[2]+r*.54],top=[q[0]+r*.08,q[1]+r*.70,q[2]-r*.10];
   m.tri(a,b,top,0);m.tri(b,c,top,0);m.tri(c,e,top,0);m.tri(e,a,top,0);
  }
  for(let i=0;i<3;i++){let q=p(-1.8-i*.16,-1.05,.08),r=p(-.60-i*.16,-1.04,.15);if(inside(g,q[0],q[2],0)&&inside(g,r[0],r[2],0))metalLink(m,q,r,.016,.016,3,8)}
 }
}
// Depth-tested photographic driller. The perspective-matched grip is anchored to the machine.
const DRILLER_CELLS=[{"uv":[0.046875,0.5113636363636364,0.203125,0.9886363636363636],"aspect":0.47619047619047616,"grip":[0.5703508110147115,0.6170537452345388]},{"uv":[0.2646484375,0.5113636363636364,0.484375,0.9886363636363636],"aspect":0.6696428571428571,"grip":[0.06096004290694562,0.613081255331229]},{"uv":[0.5458984375,0.5113636363636364,0.703125,0.9886363636363636],"aspect":0.4791666666666667,"grip":[0.4161017583239806,0.6146243997808596]},{"uv":[0.7685546875,0.5113636363636364,0.9814453125,0.9886363636363636],"aspect":0.6488095238095238,"grip":[0.9266388657214345,0.6155092999067984]},{"uv":[0.052734375,0.011363636363636354,0.1962890625,0.48863636363636365],"aspect":0.4375,"grip":[0.5641769041769041,0.6045970330785106]},{"uv":[0.2861328125,0.011363636363636354,0.462890625,0.48863636363636365],"aspect":0.5386904761904762,"grip":[0.07176823176823166,0.6038156042901281]},{"uv":[0.552734375,0.011363636363636354,0.697265625,0.48863636363636365],"aspect":0.44047619047619047,"grip":[0.46540606060606077,0.6084583901773533]},{"uv":[0.78515625,0.011363636363636354,0.96484375,0.48863636363636365],"aspect":0.5476190476190477,"grip":[0.9241501976284583,0.6030310807342671]}];
function makeDrillScene(t,eye){
 const metal=new Mesh(),people=new Mesh(),dust=new Mesh();let light=null,working=false,visible=false;
 if(ride)return {metal,people,dust,light,working,visible};
 for(let d of g.drills){
  const dist=Math.hypot(d.x-player.x,d.z-player.z);
  if(dist>32)continue;
  const p=(f,s,y)=>drillPt(d,f,s,y),state=drillFrame(d,t),h=d.height,
  // A slight reciprocation of the moving steel and drill cylinder while air is on.
  jitter=state.active?.017*Math.sin(t*TAU*18.0)+.006*Math.sin(t*TAU*9.3):0;
  let clear=true;for(let i=1;i<12;i++){let u=i/12;if(!inside(g,mix(player.x,d.x,u),mix(player.z,d.z,u),0)){clear=false;break}}
  visible=clear;working=state.active;
  if(clear)light=d.lamp;
  // A horizontal mounted percussion drill with cast-steel cylinder, feed bar, collars, grip.
  metalLink(metal,p(-.49+jitter,0,h),p(.26+jitter,0,h),.125,.109,22.5,16);
  for(let a of [-.43,-.23,.04,.22])metalLink(metal,p(a+jitter,0,h),p(a+.046+jitter,0,h),.136,.136,22.5,14);
  // Individual flange bolts and longitudinal cast ribs catch the lamp unevenly.
  for(let u of [-.43,.22])for(let k=0;k<6;k++){let ang=k*TAU/6,sy=Math.cos(ang)*.108,yy=h+Math.sin(ang)*.108;
   metalLink(metal,p(u-.014+jitter,sy,yy),p(u+.061+jitter,sy,yy),.017,.017,3,6)}
  for(let k=0;k<4;k++){let a=k*TAU/4,sy=Math.cos(a)*.096,yy=h+Math.sin(a)*.096;
   metalLink(metal,p(-.34+jitter,sy,yy),p(.19+jitter,sy,yy),.036,.029,22.5,8)}
  metalLink(metal,p(-.31,-.14,h-.015),p(-.31,-.205,h-.055),.035,.026,14,8);
  metalLink(metal,p(-.45,.075,h-.15),p(.47,.075,h-.15),.026,.026,3,8);

  metalLink(metal,p(-.58+jitter,0,h),p(-.43+jitter,0,h),.085,.087,22.5,14);
  metalLink(metal,p(.25+jitter,0,h),p(.38+jitter,0,h),.077,.045,22.5,12);
  // Rod is drawn through the inferred end wall and clipped by depth, not left floating in air.
  metalLink(metal,p(.36+jitter,0,h),p(d.tip+.12+jitter,0,h),.018,.019,3,10);
  metalLink(metal,p(d.tip-.04+jitter,0,h),p(d.tip+.17+jitter,0,h),.027,.021,3,10);
  // Rear cross-handle and control grips.
  const hf=-.62+jitter;
  metalLink(metal,p(hf,-.22,h),p(hf,.22,h),.029,.029,3,10);
  for(let side of [-.18,.18]){metalLink(metal,p(hf,side-.052,h),p(hf,side+.052,h),.034,.034,12,10)}
  metalLink(metal,p(-.35,-.13,h+.015),p(-.35,-.24,h-.05),.027,.027,14,10);
  if(showMiners&&drillerReady&&clear){
   let [x,_,z]=d.worker,dx=eye[0]-x,dz=eye[2]-z,dd=Math.hypot(dx,dz);
   if(dd>.65){
    let vx=dx/dd,vz=dz/dd,bx=vz,bz=-vx,face=d.v[0]*vx+d.v[1]*vz,side=d.v[0]*vz-d.v[1]*vx;
    let col=face>.84?0:face<-.89?2:side>0?3:1,row=state.active?0:1,cell=DRILLER_CELLS[row*4+col];
    const base=floorY(x,z)+.018,handle=p(hf,0,h),
    plane=((x-eye[0])*vx+(z-eye[2])*vz),den=((handle[0]-eye[0])*vx+(handle[2]-eye[2])*vz),scale=Math.abs(den)>.20?clamp(plane/den,.82,1.25):1;
    const projected=[eye[0]+(handle[0]-eye[0])*scale,eye[1]+(handle[1]-eye[1])*scale,eye[2]+(handle[2]-eye[2])*scale];
    let H=clamp((projected[1]-base)/cell.grip[1],1.59,1.84),W=H*cell.aspect;
    let shift=clamp((projected[0]-x)*bx+(projected[2]-z)*bz-(cell.grip[0]-.5)*W,-.34,.34);
    let rock=state.active?.008*Math.sin(t*TAU*6.7):0;
    x+=bx*(shift+rock);z+=bz*(shift+rock);
    const px=bx*W/2,pz=bz*W/2,[u0,v0,u1,v1]=cell.uv,opacity=clamp((dd-.65)/.45,0,1);
    people.quadN([x-px,base,z-pz],[x+px,base,z+pz],[x+px,base+H,z+pz],[x-px,base+H,z-pz],25+opacity,[u0,v0,1],[u1,v0,1],[u1,v1,1],[u0,v1,1]);
   }
  }
  // Fine, restrained dust near the borehole, dispersing rather than filling the drive.
  if(clear&&state.active){
   for(let i=0;i<20;i++){
    let age=(t*.87+i/20)%1,seed=timberSeed(d.x,i,d.z),seed2=timberSeed(d.z,i,5.1);
    let q=p(d.tip-.14-age*.40,(seed-.5)*(.10+age*.48),h+(seed2-.5)*(.055+age*.26)-age*age*.36);
    let dd=Math.hypot(eye[0]-q[0],eye[2]-q[2]);if(dd<.2)continue;
    let bx=(eye[2]-q[2])/dd,bz=-(eye[0]-q[0])/dd,r=.017+age*.096,alpha=(1-age)*.105;
    dust.quadN([q[0]-bx*r,q[1]-r,q[2]-bz*r],[q[0]+bx*r,q[1]-r,q[2]+bz*r],[q[0]+bx*r,q[1]+r,q[2]+bz*r],[q[0]-bx*r,q[1]+r,q[2]-bz*r],27+alpha,[0,0,1],[1,0,1],[1,1,1],[0,1,1]);
   }
  }
 }
 return {metal,people,dust,light,working,visible};
}
function viewWorkingFace(){
 if(!started||paused||ride||!g.drills.length)return;
 const d=g.drills[0],pos=d.view;
 if(!pos||!inside(g,pos[0],pos[2],PLAYER))return;
 player.x=pos[0];player.z=pos[2];
 const target=drillPt(d,.04,0,1.12);player.yaw=Math.atan2(target[0]-player.x,-(target[2]-player.z));player.pitch=-.20;
 // Begin the working cycle afresh so the visitor sees and hears the drill on arrival.
 d.phase=1.30-last/1000;keys.clear();walking=false;resetSteps();updateHUD();drawMap();scene.focus();
}

function drillAudibility(t){let best=null;for(let d of g.drills){let distance=Math.hypot(d.x-player.x,d.z-player.z);if(!best||distance<best.distance)best={site:d,distance}}
 if(!best)return {gain:0,cutoff:650,pan:0,label:''};let {site,distance}=best;
 let blocked=false;for(let k=1;k<8;k++){let p=k/8;if(!inside(g,mix(player.x,site.x,p),mix(player.z,site.z,p),0)){blocked=true;break}}
 let active=drillFrame(site,t).active;let gain=active&&distance<58 ? .48/(1+distance*.14+distance*distance*.007):0;if(blocked)gain*=.52;
 const f=forward(),rx=-f[2],rz=f[0],pan=clamp(((site.x-player.x)*rx+(site.z-player.z)*rz)/Math.max(1,distance),-1,1);
 return {gain,cutoff:blocked?820:mix(3600,1050,clamp(distance/45,0,1)),pan,label:distance<8?(active?'Working face · drilling':'Working face · drill paused'):active&&distance<39?'Air drill audible nearby':distance<12?'Air drill between bursts':''}
}
let drillLoop=null,drillVol=null,drillFilter=null,drillPan=null;
function initDrillSound(){
 if(!ac||drillVol)return;
 const raw=atob(DRILL_PCM),buf=ac.createBuffer(1,raw.length/2,24000),a=buf.getChannelData(0);
 for(let i=0;i<a.length;i++){let v=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);a[i]=(v>32767?v-65536:v)/32768}
 drillLoop=ac.createBufferSource();drillLoop.buffer=buf;drillLoop.loop=true;drillFilter=ac.createBiquadFilter();drillFilter.type='lowpass';drillFilter.frequency.value=1200;
 drillVol=ac.createGain();drillVol.gain.value=0;drillLoop.connect(drillFilter);drillFilter.connect(drillVol);
 if(ac.createStereoPanner){drillPan=ac.createStereoPanner();drillVol.connect(drillPan);drillPan.connect(dry)}else drillVol.connect(dry);
 const send=ac.createGain();send.gain.value=.55;drillVol.connect(send);send.connect(wetBus);drillLoop.start();
}
function updateDrillAudio(t){const info=ride||paused||!started?{gain:0,cutoff:650,pan:0,label:''}:drillAudibility(t);
 $('activity').textContent=g.pump16&&pumpSdf(player.x,player.z)<0?'No. 16 pump house · survey 40-07 (1929)':info.label;
 if(!sound||!ac||!drillVol)return;drillVol.gain.setTargetAtTime(info.gain,ac.currentTime,.22);drillFilter.frequency.setTargetAtTime(info.cutoff,ac.currentTime,.25);if(drillPan)drillPan.pan.setTargetAtTime(info.pan*.75,ac.currentTime,.27)
}

for(let i=0;i<geometry.length;i++){const gg=geometry[i];gg.drills=selectDrills(levels[i],gg);
 if(gg.stope)gg.drills=gg.drills.filter(d=>!gg.stopes.some(s=>stopeDistance(s,d.x,d.z)<(s.id==="S13N"?9:3.5)))}

let stopeStudy=null;
let current=0,g=geometry[0],mesh=null,rideMesh=null,player={x:0,z:0,yaw:0,pitch:0,walked:0},started=false,paused=true,lamp=true,showMap=true,ride=null,walking=false,headBob=0;
let ventMode=false,ventDoorOpen=false,ventDoorAngle=0,ventLeaf=null,ventLeafAngle=-1,ventEffects=true,ventWindNodes=null,ventDust=null,ventDustStamp=-1;
function spawn(i,fromEntry=false){stopeStudy=null;clearPointBuffers();clearVentAudio();extraStudy=null;ventLayout=originalVentLayout;ventMode=false;ventDoorOpen=false;ventDoorAngle=0;clearVentVisuals();if(mesh)mesh.free();current=i;g=geometry[i];setPortal(i);let m=shellMesh(g);railAndTimber(m,g);stopeStulls(m,g);addManwayLandings(m,g);addPump16(m,g);if(!levels[i].noCage)addStation(m,g,levels[i].level);addDrillEquipment(m,g);if(i===portalLevel)addPortalYard(m);else if(i===activePortalLevel)addTentativePortal(m);mesh=m.upload();let p=g.landing,v=g.heading;if(fromEntry&&levels[i].entry&&levels[i].level===4){p=xz(levels[i].entry);let b=xz(levels[i].lines[0].points[1]);v=norm(sub(b,p))}player.x=p[0]+v[0]*1.15;player.z=p[1]+v[1]*1.15;player.yaw=Math.atan2(v[0],-v[1]);player.pitch=0;headBob=0;resetSteps();miners=initMiners(levels[i],g);advanceMiners(0);updateHUD();drawMap();if(started)window.magnetTrack?.('mine_level_visited',{mine_level:levels[i].level});}
function visitStope(id='S13N'){
 if(!started||ride||historyOpen)return;
 const extra=extra14.find(a=>id===a.id+'_VIEW');const apexView=!!extra||id==='S13APEX_VIEW'||id.endsWith('_WIDTH_VIEW');const sid=extra?'S14N':id==='S13APEX_VIEW'?'S13N':id.replace('_WIDTH_VIEW','');const s=stopeExperiments.find(q=>q.id===sid);if(!s)return;
 const i=levels.findIndex(l=>l.level===s.level);if(s.separate){enterSeparateStope(s,i);return}spawn(i);
 if(apexView){
  const a=extra||s.apex,c=a.center;player.x=c[0];player.z=c[1];player.yaw=a.yaw??Math.PI*.5;player.pitch=a.pitch??.15;
 }else if(s.id==='S13N'){
  const a=s.approach,b=s.mouth,prior=xz(levels[i].lines[2].points.at(-2)),v=norm(sub(a,prior));
  player.x=a[0]-v[0]*1.8;player.z=a[1]-v[1]*1.8;player.yaw=Math.atan2(b[0]-player.x,-(b[1]-player.z));player.pitch=.16;
 }else{
  const a=s.path[0],b=s.path[1],v=norm(sub(b,a));
  const q=along(a,b,Math.min(.65,1.2/Math.hypot(b[0]-a[0],b[1]-a[1])));
  player.x=q[0];player.z=q[1];player.yaw=Math.atan2(v[0],-v[1]);player.pitch=.22
 }
 paused=false;resetSteps();updateHUD();drawMap();scene.focus()
}

function enterSeparateStope(s,i){
 clearPointBuffers();clearVentAudio();clearVentVisuals();if(mesh)mesh.free();
 extraStudy=null;ventLayout=originalVentLayout;ventMode=false;ventDoorOpen=false;ventDoorAngle=0;
 current=i;stopeStudy=s;
 const route=s.path.map(p=>[p[0],-p[1],s.baseZ]);
 g=routeGeometry({lines:[{points:route}],landing:route[0]});g.stationRadius=1.42;
 g.stopes=[s];g.stope=s;g.drills=[];g.drips=dripSites(g);
 const m=shellMesh(g);railAndTimber(m,g);stopeStulls(m,g);mesh=m.upload();miners=[];
 const a=s.path[0],b=s.path[1],v=norm(sub(b,a)),q=along(a,b,Math.min(.65,1.2/Math.hypot(b[0]-a[0],b[1]-a[1])));
 player.x=q[0];player.z=q[1];player.yaw=Math.atan2(v[0],-v[1]);player.pitch=.24;paused=false;resetSteps();updateHUD();drawMap();scene.focus()
}

const ventData=JSON.parse($('ventData').textContent);
// Presentation-only offset; original drawing markers and route remain unchanged.
const originalVentLayout=[{"name":"Rise 1","survey":[-27.458,-199.857],"foot":[-27.041338861818513,-199.10479759124757],"center":[-27.91352942241877,-200.6793717006498],"side":[-0.484550311444587,-0.8747633941123473],"tangent":[0.8747633941123473,-0.484550311444587],"rot":-2.0766453524538737,"radius":1.37,"offset_from_survey_m":0.9401075835875471,"corner_clearance_m":1.0799999999999847},{"name":"Rise 2","survey":[-6.173,-229.616],"foot":[-5.679686201342619,-229.26966213417623],"center":[-7.152873738704804,-230.30393409055944],"side":[-0.8184375207567688,-0.5745955313240032],"tangent":[0.5745955313240032,-0.8184375207567688],"rot":-2.5294827874787122,"radius":1.37,"offset_from_survey_m":1.197249287641112,"corner_clearance_m":1.0695715917437525}];
const extraVent={"rise1516":{"level":15,"name":"No. 15\u201316 ventilation connection","short":"No. 15\u201316 rise","source":"1928 breakthrough; MRT 040_030 (1933)","route":[[-100.562,186.537,-170.688],[-92.212,208.297,-170.688],[-91.084,214.98,-170.688]],"layout":{"foot":[-91.51264,-212.44046],"center":[-93.33683780801269,-212.74835991432565],"side":[-0.9860528691960422,-0.1664323861219717],"tangent":[0.1664323861219717,-0.9860528691960422],"rot":-2.974382173440142,"radius":1.42},"up":false,"sectionNorth":216.8773,"sectionEndNorth":231.6686,"sectionEndZ":-194.6,"note":"1928 connection documented; 1933 section suggests an inclined rise. East alignment and mouth position estimated, lower landing unregistered in this 1933 study. The separate 1929 manway S29-02 provides approximate virtual travel.","marker":[-91.51264,212.44046,-170.688]},"south8":{"level":8,"name":"No. 8 \u2013 South Adit connection","short":"No. 8 to South Adit","source":"1924\u201325 Mines reports; MRT 587; Bass Metals 2007 p.23","route":[[-138.338,-125.116,0],[-133.848,-119.352,0],[-130.868,-113.34,0],[-123.115,-107.069,0],[-119.894,-99.304,0]],"layout":{"foot":[-136.2726,122.46456],"center":[-137.73205589282995,121.32768335898571],"side":[-0.7888950772053744,-0.6145279140617832],"tangent":[0.6145279140617832,-0.7888950772053744],"rot":-2.4798052407644513,"radius":1.42},"up":true,"note":"1925 completed rise documented. Representative upward ventilation opening near the southern drive end; location and design estimated, airflow illustrative. No climb.","marker":[-136.2726,-122.46456,0]}};
let extraStudy=null,ventLayout=originalVentLayout;
function ventFeatureMesh(m){
 if(extraStudy){extraFeatureMesh(m,extraStudy);return;}
 const p=xz(ventData.door),a=xz(ventData.branch.at(-2)),v=norm(sub(p,a)),r=[-v[1],v[0]],rot=Math.atan2(r[1],r[0]);
 const local=(u,y)=>[p[0]+r[0]*u,y,p[1]+r[1]*u];
 // Representative fixed timber doorway; moving leaf drawn separately.
 m.box(p[0],2.51,p[1],2.73,.16,.23,20,rot);
 for(const x of [-1.31,1.31]){const q=local(x,1.28);m.box(...q,.23,2.58,.3,2,rot)}
 // Guarded floor-mouth representation, offset off the tramway in a small side recess.
 for(const item of ventLayout){
  const q=item.center,r=item.side,t=item.tangent,rot=item.rot,box=(u,y,v,ww,h,d,mat)=>m.box(q[0]+r[0]*u+t[0]*v,y,q[1]+r[1]*u+t[1]*v,ww,h,d,mat,rot);
  box(0,.047,0,1.15,.12,1.4,17);
  for(const s of [-1,1]){box(s*.59,.11,0,.16,.18,1.58,20);box(0,.11,s*.74,1.32,.18,.16,20)}
  for(let k=-3;k<=3;k++)box(k*.15,.15,0,.065,.065,1.4,3);
  for(const u of [-.59,.59])for(const v of [-.73,.73])box(u,.59,v,.10,.94,.1,2);
  for(const u of [-.59,.59])box(u,1.04,0,.10,.12,1.5,20);
 }
}

function extraFeatureMesh(m,s){
 const it=s.layout,q=it.center,r=it.side,t=it.tangent,rot=it.rot,box=(u,y,v,ww,h,d,mat)=>m.box(q[0]+r[0]*u+t[0]*v,y,q[1]+r[1]*u+t[1]*v,ww,h,d,mat,rot);
 if(s.up){
 // High, dark timber-framed grille: upward connection suggested, no playable shaft.
 box(0,2.29,0,1.14,.14,1.35,17);
 for(const a of [-1,1]){box(a*.59,2.21,0,.16,.18,1.58,20);box(0,2.21,a*.74,1.32,.18,.16,20);for(const b of [-1,1])box(a*.59,1.07,b*.73,.13,2.13,.13,2);}
 for(let k=-3;k<=3;k++)box(k*.15,2.15,0,.065,.065,1.35,3);
 }else{
 box(0,.047,0,1.15,.12,1.4,17);
 for(const a of [-1,1]){box(a*.59,.11,0,.16,.18,1.58,20);box(0,.11,a*.74,1.32,.18,.16,20);}
 for(let k=-3;k<=3;k++)box(k*.15,.15,0,.065,.065,1.4,3);
 for(const u of [-.59,.59])for(const v of [-.73,.73])box(u,.59,v,.10,.94,.1,2);
 for(const u of [-.59,.59])box(u,1.04,0,.10,.12,1.5,20);
 }}
function clearVentAudio(){if(ventWindNodes){for(const n of ventWindNodes){try{n.src.stop();n.src.disconnect();n.amp.disconnect();if(n.pan)n.pan.disconnect()}catch(e){}}ventWindNodes=null}}
function clearVentVisuals(){if(ventLeaf){ventLeaf.free();ventLeaf=null}if(ventDust){ventDust.free();ventDust=null}ventLeafAngle=-1;ventDustStamp=-1}
function ventDoorLeaf(angle){
 const m=new Mesh(),p=xz(ventData.door),a=xz(ventData.branch.at(-2)),v=norm(sub(p,a)),r=[-v[1],v[0]],h=[p[0]-r[0]*1.20,p[1]-r[1]*1.20];
 const u=[r[0]*Math.cos(angle)-v[0]*Math.sin(angle),r[1]*Math.cos(angle)-v[1]*Math.sin(angle)],rot=Math.atan2(u[1],u[0]);
 const q=(d,y)=>[h[0]+u[0]*d,y,h[1]+u[1]*d];
 for(let k=0;k<11;k++)m.box(...q(.11+k*.218,1.25),.212,2.42,.145,2,rot);
 for(const y of [.35,1.76])m.box(...q(1.2,y),2.4,.16,.22,20,rot);
 m.box(...q(2.0,1.18),.20,.12,.26,3,rot);
 return m;
}
function ventCanToggle(){return ventMode&&!extraStudy&&started&&!paused&&!ride&&!historyOpen&&Math.hypot(player.x-ventData.door[0],player.z+ventData.door[1])<4.4 && Math.hypot(player.x-ventData.door[0],player.z+ventData.door[1])>1.6}
function toggleVentDoor(){
 if(!ventCanToggle())return;
 ventDoorOpen=!ventDoorOpen;
 if(sound&&ac){noiseHit(.7,.075,430,'bandpass');tone(180,.038,.38,'triangle',102,.10);tone(110,.025,.51,'triangle',74,.24);if(!ventDoorOpen){noiseHit(.12,.07,280,'lowpass',.50);tone(82,.045,.13,'triangle',45,.50)}}
}
function ventSources(){if(extraStudy)return [{p:extraStudy.layout.center,door:false,up:extraStudy.up,dir:norm(sub(extraStudy.layout.foot,extraStudy.layout.center))}];return [{p:xz(ventData.door),door:true,dir:norm(sub(xz(ventData.branch[0]),xz(ventData.door)))},...ventLayout.map(r=>({p:r.center,door:false,dir:norm(sub(r.foot,r.center))}))]}
function updateVentWind(t){
 if(!ac)return;
 const running=ventMode&&started&&!paused&&!ride&&ventEffects&&sound&&!document.hidden;
 if(!ventWindNodes&&running){
  ventWindNodes=ventSources().map(()=>{
   const src=ac.createBufferSource(),low=ac.createBiquadFilter(),hi=ac.createBiquadFilter(),amp=ac.createGain();src.buffer=noiseBuffer(5.2);src.loop=true;
   hi.type='highpass';hi.frequency.value=90;low.type='lowpass';low.frequency.value=620;amp.gain.value=0;src.connect(hi);hi.connect(low);low.connect(amp);
   const pan=ac.createStereoPanner?ac.createStereoPanner():null;if(pan){amp.connect(pan);pan.connect(dry)}else amp.connect(dry);src.start();return {src,amp,pan,low}
  })
 }
 if(!ventWindNodes)return;
 const right=[Math.cos(player.yaw),Math.sin(player.yaw)],sources=ventSources();
 ventWindNodes.forEach((n,i)=>{const s=sources[i],dx=s.p[0]-player.x,dz=s.p[1]-player.z,d=Math.hypot(dx,dz),fall=Math.max(0,1-d/16)/(1+d*.16),breeze=s.door?(ventDoorOpen?.13:.027):.1276;
 n.amp.gain.setTargetAtTime(running?breeze*fall*(s.door?(.88+.12*Math.sin(t*.7+i*2.4)):(.88+.15*Math.sin(t*.56+i*2.4)+.07*Math.sin(t*1.13+i*.91))):0,ac.currentTime,.18);
 n.low.frequency.setTargetAtTime(s.door?(ventDoorOpen?910:360):710,ac.currentTime,.25);
 if(n.pan)n.pan.pan.setTargetAtTime(d>.1?clamp((dx*right[0]+dz*right[1])/d,-1,1):0,ac.currentTime,.10)
 })
}
function drawVentEffects(t,dt,eye,dir){
 if(!ventMode||ride||!started)return;
 if(!extraStudy){const goal=ventDoorOpen?1.32:0;ventDoorAngle=clamp(ventDoorAngle+Math.sign(goal-ventDoorAngle)*Math.min(Math.abs(goal-ventDoorAngle),dt*2.4),0,1.32);
 if(!ventLeaf||Math.abs(ventDoorAngle-ventLeafAngle)>.038||ventDoorAngle===goal&&ventLeafAngle!==goal){if(ventLeaf)ventLeaf.free();ventLeaf=ventDoorLeaf(ventDoorAngle).upload();ventLeafAngle=ventDoorAngle}
 ventLeaf.draw();}
 if(!ventEffects||!lamp||paused)return;
 // At most 30 small translucent dust billboards, only near the three mapped features.
 const stamp=Math.floor(t*18);if(stamp!==ventDustStamp){ventDustStamp=stamp;if(ventDust)ventDust.free();ventDust=null;const m=new Mesh(),side=norm([dir[2],0,-dir[0]]);
 for(const [i,s] of ventSources().entries()){
  if(Math.hypot(s.p[0]-eye[0],s.p[1]-eye[2])>13)continue;const count=s.door&&!ventDoorOpen?3:10;
  for(let k=0;k<count;k++){const phase=(t*(s.door&&ventDoorOpen?.43:.25)+k/count+i*.17)%1,shift=(Math.sin(k*12.3+i)*.44),travel=(s.door?1-phase:phase)*3.1+.12,x=s.p[0]+s.dir[0]*travel-s.dir[1]*shift,z=s.p[1]+s.dir[1]*travel+s.dir[0]*shift;
   if(!inside(g,x,z,0)&&!(g.ventRecesses||[]).some(([a,b,r])=>distance2(x,z,a,b)<(r-.10)**2))continue;const y=s.up?2.2-phase*1.28+Math.sin(k*2.3)*.12:s.door?1.1+Math.sin(k*4.1)*.48+phase*.18:.25+phase*1.45+Math.sin(k*2.3)*.15;
   const rad=.035+.012*Math.sin(k*5.9),a=.18*Math.sin(Math.PI*phase);m.quadN([x-side[0]*rad,y-rad,z-side[2]*rad],[x+side[0]*rad,y-rad,z+side[2]*rad],[x+side[0]*rad,y+rad,z+side[2]*rad],[x-side[0]*rad,y+rad,z-side[2]*rad],27+a,[0,0,1],[1,0,1],[1,1,1],[0,1,1])
  }
 }
 if(m.v.length)ventDust=m.upload()
 }
 if(ventDust){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);ventDust.draw();gl.depthMask(true);gl.disable(gl.BLEND)}
}
function enterVentStudy(which){
 if(ride||historyOpen)return;
 stopeStudy=null;
 if(extraVent[which]){
 const s=extraVent[which];clearPointBuffers();if(mesh)mesh.free();clearVentVisuals();clearVentAudio();extraStudy=s;ventLayout=[s.layout];ventMode=true;ventDoorOpen=false;ventDoorAngle=0;current=levels.findIndex(l=>l.level===s.level);
 g=routeGeometry({lines:[{points:s.route}],landing:s.route[0]});g.stationRadius=1.42;g.ventRecesses=ventLayout.map(r=>[r.foot,r.center,r.radius]);g.stopes=[];g.drills=[];g.drips=dripSites(g);
 const m=shellMesh(g);railAndTimber(m,g);ventFeatureMesh(m);mesh=m.upload();miners=[];
 const q=s.layout,from=q.foot,target=q.center,t=q.tangent,trial=[from[0]-t[0]*1.65,from[1]-t[1]*1.65];const p=inside(g,...trial,PLAYER)?trial:from;
 player.x=p[0];player.z=p[1];player.yaw=Math.atan2(target[0]-p[0],-(target[1]-p[1]));player.pitch=s.up?.30:-.30;paused=false;resetSteps();updateHUD();drawMap();scene.focus();return;
 }
 const first=!ventMode||!!extraStudy;
 if(extraStudy){clearVentAudio();extraStudy=null;ventLayout=originalVentLayout;}
 if(first){
  clearPointBuffers();if(mesh)mesh.free();clearVentVisuals();ventDoorOpen=false;ventDoorAngle=0;current=levels.findIndex(l=>l.level===11);ventMode=true;
  g=routeGeometry({lines:[{points:ventData.route},{points:ventData.branch}],landing:ventData.route[1]});
  g.stationRadius=1.42;g.ventDoorBlocked=true;g.ventRecesses=ventLayout.map(r=>[r.foot,r.center,r.radius]);g.stopes=[];g.drills=[];g.drips=dripSites(g);
  const m=shellMesh(g);railAndTimber(m,g);ventFeatureMesh(m);mesh=m.upload();miners=[];
 }
 let target,from;
 if(which==='door'){target=xz(ventData.door);from=xz(ventData.branch[0]);}
 else {const i=which==='rise2'?1:0;target=ventLayout[i].center;from=ventLayout[i].foot;}
 const toward=norm(sub(target,from));let d=which==='door'?2.65:2.7;
 let pos=which==='door'?[target[0]-toward[0]*d,target[1]-toward[1]*d]:from;
 if(which!=='door'){const i=which==='rise2'?1:0,prev=xz(ventData.route[i===0?2:8]),u=norm(sub(prev,from));const trial=[from[0]+u[0]*1.5,from[1]+u[1]*1.5];if(inside(g,...trial,PLAYER))pos=trial}
 if(!inside(g,...pos,PLAYER))pos=from;
 player.x=pos[0];player.z=pos[1];player.yaw=Math.atan2(target[0]-pos[0],-(target[1]-pos[1]));player.pitch=which==='door'?0:-.32;
 paused=false;resetSteps();updateHUD();drawMap();scene.focus();
}

function forward(){return [Math.sin(player.yaw)*Math.cos(player.pitch),Math.sin(player.pitch),-Math.cos(player.yaw)*Math.cos(player.pitch)]}
function nearCage(){return !ventMode && !stopeStudy && !levels[current].noCage && Math.hypot(player.x-g.landing[0],player.z-g.landing[1])<3.0}
function inspectTrackJunction(){if(!started||paused||ride||ventMode||stopeStudy||historyOpen)return false;
 const j=(g.trackInteractive||[]).find(j=>Math.hypot(...sub(j.p,g.landing))>5)||(g.trackInteractive||[])[0]||g.trackTurnouts[0]||g.trackJunctions[0];if(!j)return false;
 const p=j.A||j.p,t=j.stem||j.axis;for(const sign of [1,-1])for(const distance of [1.9,2.4,1.5]){
 const q=p.map((a,i)=>a+t[i]*distance*sign);if(!inside(g,...q,PLAYER))continue;player.x=q[0];player.z=q[1];player.yaw=Math.atan2(p[0]-q[0],-(p[1]-q[1]));player.pitch=-.56;resetSteps();updateHUD();drawMap();scene.focus();return true;}return false;
}
function resetLanding(){if(ride)return;const p=g.landing,v=g.heading;player.x=p[0]+v[0]*1.15;player.z=p[1]+v[1]*1.15;player.yaw=Math.atan2(v[0],-v[1]);player.pitch=0;resetSteps();updateHUD();drawMap()}
function updateHUD(){let l=levels[current];$('levelName').textContent='No. '+l.level+' Level';$('levelInfo').textContent='Approx. '+Math.round(Math.abs(l.z_m))+' m '+(l.z_m>0?'above':l.z_m<0?'below':'relative to')+' No. 8 · RL '+l.approx_rl_ft+' ft';$('walked').textContent='Walked '+Math.floor(player.walked)+' m';$('sourcePlan').textContent=l.surveyPreview?'MRT 040_014 · 1930 · dashed map segments interpreted':l.level===1?'Nye 1923 · 77 yd extension; approximate trace':l.level===2?'Nye 1923 · No. 2 South Adit tentative':l.upper?'Nye 1923 · selected approximate traces':'MRT '+(l.source_sheet||'historic plan');$('mapTitle').textContent='No. '+l.level+(l.surveyPreview?' plan · dashed = interpreted':l.upper?' traced plan':' plan');$('return').textContent=l.noCage?'Return to start · R':'Return to cage · R';$('cageButton').classList.toggle('hidden',!!l.noCage);$('cageButton').disabled=!!ride||!nearCage();$('return').disabled=!!ride;$('workingFace').disabled=!!ride||paused||!started||!g.drills.length;$('workingFace').title=g.drills.length?'Go directly to this level’s illustrative drill station':'No reconstructed drill station on this partial level';$('prompt').classList.toggle('hidden',!started||paused||!!ride||!nearCage());$('mapbox').classList.toggle('hidden',!showMap||!!ride);$('cageinfo').classList.toggle('hidden',!ride);historyPromptUpdate();if(stopeStudy){$('levelName').textContent=stopeStudy.name;$('sourcePlan').textContent=stopeStudy.source+' · isolated interpretation';$('mapTitle').textContent='Separate stope study · illustrative';$('return').textContent='Return to study start · R';$('cageButton').classList.add('hidden');}if(ventMode){$('levelName').textContent=extraStudy?extraStudy.name:'No. 11 · 1933 ventilation study';$('sourcePlan').textContent=extraStudy?extraStudy.source:'MRT 040_029 · separate historical study';$('mapTitle').textContent=extraStudy?'Estimated opening · local study':'1933 back lode · research';$('return').textContent='Return to study start · R';$('cageButton').classList.add('hidden');}}
function drawMap(){if(!showMap||ride)return;const ctx=mapCtx,w=mapCanvas.width,h=mapCanvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#101615';ctx.fillRect(0,0,w,h);
 // A local 60m window follows explorer. North up, unlike camera.
 const sc=Math.min(w,h)/60,cx=w/2,cy=h/2;let proj=(p)=>[cx+(p[0]-player.x)*sc,cy+(p[1]-player.z)*sc];
 ctx.strokeStyle='#25302a';ctx.lineWidth=1;for(let n=-1000;n<=1000;n+=10){let a=proj([n,player.z]),b=proj([player.x,n]);if(a[0]>=0&&a[0]<=w){ctx.beginPath();ctx.moveTo(a[0],0);ctx.lineTo(a[0],h);ctx.stroke()}if(b[1]>=0&&b[1]<=h){ctx.beginPath();ctx.moveTo(0,b[1]);ctx.lineTo(w,b[1]);ctx.stroke()}}
 ctx.strokeStyle=levels[current].colour;ctx.lineWidth=3.4;ctx.lineCap='round';for(let [a,b] of g.seg){let p=proj(a),q=proj(b);ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke()}
 let l=proj(g.landing);ctx.fillStyle='#e5ba76';ctx.fillRect(l[0]-6,l[1]-6,12,12);ctx.font='21px system-ui';ctx.fillText(levels[current].noCage?'Start':'Cage',l[0]+9,l[1]-9);
 for(let d of g.drills){let p=proj([d.x,d.z]);ctx.fillStyle='#d0a66d';ctx.beginPath();ctx.arc(p[0],p[1],5,0,TAU);ctx.fill();ctx.font='15px system-ui';ctx.fillText('Drill*',p[0]+7,p[1]-5)}
 // Individual miners are not part of the historic map.
 ctx.save();ctx.translate(cx,cy);ctx.rotate(player.yaw);ctx.fillStyle='#fff6dc';ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(-8,9);ctx.lineTo(0,5);ctx.lineTo(8,9);ctx.closePath();ctx.fill();ctx.restore();
 ctx.fillStyle='#a5b1a4';ctx.font='16px system-ui';ctx.fillText('10 m',13,h-11);ctx.strokeStyle='#a5b1a4';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(13,h-32);ctx.lineTo(13+10*sc,h-32);ctx.stroke()
}
function makeRideMesh(){
 if(window.magnetCage1906)return window.magnetCage1906.add(new Mesh());
 // Illustrative steel cage, side lattice and timbered floor. A separate moving gate is below.
 let m=new Mesh();
 m.box(0,-.08,0,1.65,.16,1.65,3);m.box(0,2.44,0,1.65,.15,1.65,3);
 for(let i=0;i<7;i++)m.box(-.70+i*.233,.005,0,.215,.025,1.53,2);
 for(let x of [-.76,.76])for(let z of [-.76,.76])m.box(x,1.2,z,.08,2.4,.08,3);
 for(let z of [-.66,-.44,-.22,0,.22,.44,.66]){
  m.box(-.77,1.2,z,.034,2.22,.034,3);m.box(.77,1.2,z,.034,2.22,.034,3)
 }
 for(let x of [-.66,-.44,-.22,0,.22,.44,.66])m.box(x,1.21,.77,.035,2.22,.035,3);
 for(let y of [.28,1.09,2.19]){m.box(-.77,y,0,.065,.065,1.55,3);m.box(.77,y,0,.065,.065,1.55,3);m.box(0,y,.77,1.55,.065,.065,3)}
 m.box(0,2.54,0,.11,.24,.11,3);m.box(.61,2.24,-.61,.09,.12,.09,5);m.box(.61,2.32,-.61,.14,.045,.14,3);m.box(.61,2.16,-.61,.12,.035,.12,3);
 return m
}
function makeGate(open){
 if(window.magnetCage1906)return window.magnetCage1906.add(new Mesh(),true,open);
 let m=new Mesh(),off=clamp(open,0,1)*2.25;
 if(open>.995)return m;
 for(let x of [-.66,-.44,-.22,0,.22,.44,.66])m.box(x,1.21+off,-.77,.037,2.22,.036,3);
 for(let y of [.15,1.08,2.25])m.box(0,y+off,-.77,1.48,.078,.065,3);
 for(let x of [-.73,.73])m.box(x,1.2+off,-.77,.07,2.33,.07,3);
 m.box(.54,1.12+off,-.71,.16,.11,.09,4);
 return m
}
function buildShaft(currentZ){
 let m=new Mesh(),y0=-15,y1=15,x=1.70,z=1.65;
 // Every front opening is an illustrative representation of an actual known level height.
 let openings=levels.filter(l=>!l.noCage).map(l=>({l,y:l.z_m-currentZ})).filter(o=>o.y+2.8>y0&&o.y<y1).sort((a,b)=>a.y-b.y);
 let last=y0;
 function front(lo,hi){if(hi-lo>.002)m.quad([-x,lo,-z],[x,lo,-z],[x,hi,-z],[-x,hi,-z],0,[0,0,1])}
 for(let op of openings){let lo=clamp(op.y-.08,y0,y1),hi=clamp(op.y+2.75,y0,y1);front(last,lo);last=Math.max(last,hi);
  const y=op.y;
  // A short, darkened visual crosscut beyond the door, not a new surveyed drive.
  const far=-17.5;
  m.box(0,y-.06,(far-z)/2,3.20,.13,-far-z,1);m.box(0,y+2.72,(far-z)/2,3.20,.14,-far-z,0);
  m.quad([-1.56,y,-z],[-1.56,y,far],[-1.56,y+2.72,far],[-1.56,y+2.72,-z],0,[1,0,0]);
  m.quad([1.56,y,far],[1.56,y,-z],[1.56,y+2.72,-z],[1.56,y+2.72,far],0,[-1,0,0]);
  m.quad([-1.56,y,far],[1.56,y,far],[1.56,y+2.72,far],[-1.56,y+2.72,far],0,[0,0,1]);
  for(let side of [-1,1]){roughTimber(m,[side*1.46,y-.02,-1.72],[side*1.43,y+2.67,-1.72],.22,.23);m.box(side*.34,y+.075,(far-z)/2,.055,.06,-far-z,3)}
  for(let zz=-2.3;zz>far;zz-=.85)m.box(0,y+.015,zz,1.06,.08,.16,2);
  roughTimber(m,[-1.55,y+2.56,-1.72],[1.55,y+2.59,-1.72],.25,.24);
  for(let zz of [-5.7,-10.3,-14.8]){for(let side of [-1,1])roughTimber(m,[side*1.43,y-.02,zz],[side*1.40,y+2.56,zz],.22,.20);roughTimber(m,[-1.49,y+2.48,zz],[1.49,y+2.51,zz],.24,.22)}
  // lantern metal housing with amber glass and protective bars
  m.box(-1.16,y+2.18,-2.25,.13,.19,.13,5);m.box(-1.16,y+2.30,-2.25,.19,.055,.19,3);m.box(-1.16,y+2.06,-2.25,.17,.045,.17,3);
  for(let a of [-.072,.072])for(let b of [-.072,.072])m.box(-1.16+a,y+2.18,-2.25+b,.023,.24,.023,3);
  numberSign(m,op.l.level,1.05,y+1.76,-2.14,0,.83);
 }
 front(last,y1);
 m.quad([x,y0,z],[-x,y0,z],[-x,y1,z],[x,y1,z],0,[0,0,-1]);
 m.quad([-x,y0,z],[-x,y0,-z],[-x,y1,-z],[-x,y1,z],0,[1,0,0]);
 m.quad([x,y0,-z],[x,y0,z],[x,y1,z],[x,y1,-z],0,[-1,0,0]);
 let offset=(((-currentZ)%3.1)+3.1)%3.1;
 for(let j=-6;j<=6;j++){let y=j*3.1+offset;if(y<y0||y>y1)continue;
  if(!openings.some(o=>y>o.y-.15&&y<o.y+2.83))roughTimber(m,[-1.57,y,-1.48],[1.57,y,-1.48],.27,.23);
  roughTimber(m,[-1.57,y,1.48],[1.57,y,1.48],.27,.23);roughTimber(m,[-1.48,y,-1.57],[-1.48,y,1.57],.27,.23);roughTimber(m,[1.48,y,-1.57],[1.48,y,1.57],.27,.23)
 }
 for(let xx of [-1.13,1.13]){m.box(xx,0,-1.02,.10,30,.10,3);m.box(xx,0,1.18,.075,30,.075,3)}
 m.box(0,9.5,0,.04,13.5,.04,3);return m
}
let cageStatic=makeRideMesh().upload(),gateMesh=null,dropMesh=null;
function openCage(){if(!started||ride||paused||!nearCage())return;paused=true;keys.clear();if(document.pointerLockElement===scene)document.exitPointerLock();$('cageDialog').classList.remove('hidden');$('cageFrom').textContent='At No. '+levels[current].level+' Level. Select a destination.';$('levelButtons').replaceChildren();levels.forEach((l,i)=>{if(l.noCage)return;const b=document.createElement('button');b.innerHTML='No. '+l.level+' <span>'+Math.round(Math.abs(l.z_m))+' m '+(l.z_m>0?'above':l.z_m<0?'below':'relative to')+' 8</span>';b.disabled=i===current;b.onclick=()=>startRide(i);$('levelButtons').append(b)});updateHUD()}
function closeCage(){$('cageDialog').classList.add('hidden');paused=false;keys.clear();updateHUD();scene.focus()}
function startRide(i){
 if(!Number.isInteger(i)||i<0||i>=levels.length||i===current||ride||levels[i].noCage||levels[current].noCage)return;
 const a=levels[current],b=levels[i],diff=b.z_m-a.z_m,dir=diff<0?-1:1;
 window.magnetTrack?.('cage_used',{from_level:a.level,to_level:b.level});
 ride={from:current,to:i,elapsed:0,travel:Math.min(25,Math.max(6,Math.abs(diff)/7.8)),diff,dir,phase:'closing',lastPassed:null,brakePlayed:false};
 ride.duration=ride.travel+4.1;
 $('cageDialog').classList.add('hidden');paused=false;keys.clear();player.yaw=.04;player.pitch=-.05;
 $('travelHeading').textContent='Cage to No. '+b.level;$('ridePhase').textContent='Gate closing';$('progress').style.width='0%';updateHUD();bell(2);mechanicalClunk();scene.focus()
}
function rideState(dt){
 const r=ride;r.elapsed+=dt;
 const a=levels[r.from],b=levels[r.to];
 const close=1.55,travelEnd=close+r.travel,open=1.60,exitHold=.95;
 let t=clamp((r.elapsed-close)/r.travel,0,1),ease=t*t*(3-2*t),z=mix(a.z_m,b.z_m,ease);
 let gate=1-clamp(r.elapsed/close,0,1);
 if(r.elapsed>=travelEnd)gate=clamp((r.elapsed-travelEnd)/open,0,1);
 let phase=r.elapsed<close?'closing':r.elapsed<travelEnd?'travel':r.elapsed<travelEnd+open?'opening':'arrived';
 if(phase!==r.phase){r.phase=phase;if(phase==='travel'){mechanicalClunk();audioRide(true)}else if(phase==='opening'){audioRide(false);bell(1);mechanicalClunk()}else if(phase==='arrived'){mechanicalClunk()}}
 if(phase==='travel'&&t>.86&&!r.brakePlayed){r.brakePlayed=true;brakeSound()}
 const speed=phase==='travel'?6*t*(1-t):0;rideMotor(speed);
 let nearest=levels.reduce((best,l)=>Math.abs(l.z_m-z)<Math.abs(best.z_m-z)?l:best,levels[0]);
 let phaseText=phase==='closing'?'Winding signal · gate closing':phase==='travel'?(t>.86?'Braking for No. '+b.level:(r.dir<0?'Descending':'Ascending')):phase==='opening'?'Arrived · gate opening':'Step out onto No. '+b.level;
 if(phase==='travel'&&t<.86&&nearest.level!==a.level&&nearest.level!==b.level&&Math.abs(nearest.z_m-z)<3.1){phaseText='Passing No. '+nearest.level+' Level';if(r.lastPassed!==nearest.level){r.lastPassed=nearest.level;passingSound()}}
 $('travelHeading').textContent='Cage to No. '+b.level;
 $('ridePhase').textContent=phaseText;
 $('progress').style.width=(t*100).toFixed(1)+'%';
 $('travelText').textContent=Math.round(Math.abs(z))+' m '+(z>0?'above':z<0?'below':'relative to')+' No. 8 · '+Math.round(t*100)+'%';
 return {z,gate,nearest,done:r.elapsed>=travelEnd+open+exitHold,speed}
}
function endRide(){const i=ride.to;ride=null;audioRide(false);rideMotor(0);if(rideMesh){rideMesh.free();rideMesh=null}if(gateMesh){gateMesh.free();gateMesh=null}spawn(i);paused=false;scene.focus()}

const keys=new Set();let dragging=false,lastX=0,lastY=0,deltaSound=0;
function turn(dx,dy){player.yaw=(player.yaw+dx*.0025)%TAU;player.pitch=clamp(player.pitch-dy*.0025,g.stope?-1.42:-1.05,g.stope?1.42:1.05)}
function lock(){if(manwayAvailable()&&manwayRoutes().some(manwayNear))return;try{if(!document.pointerLockElement&&scene.requestPointerLock){let p=scene.requestPointerLock();if(p?.catch)p.catch(()=>{})}}catch(e){}}
scene.addEventListener('pointerdown',e=>{if(!started||paused)return;scene.focus();dragging=true;lastX=e.clientX;lastY=e.clientY;try{scene.setPointerCapture(e.pointerId)}catch(e){}if(e.pointerType==='mouse')lock()});
document.addEventListener('pointermove',e=>{if(!started||paused)return;if(document.pointerLockElement===scene)turn(e.movementX||0,e.movementY||0);else if(dragging){turn(e.clientX-lastX,e.clientY-lastY);lastX=e.clientX;lastY=e.clientY}});
document.addEventListener('pointerup',()=>dragging=false);document.addEventListener('pointercancel',()=>dragging=false);window.addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden)keys.clear()});
function toggleLamp(){lamp=!lamp;$('lampToggle').textContent=lamp?'Lamp L':'Lamp off L'}
function toggleMap(){showMap=!showMap;updateHUD();drawMap()}
document.addEventListener('keydown',e=>{if(historyKeys(e))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&started)e.preventDefault();if(!started)return;if(e.code==='KeyH'&&!e.repeat){openHistory();return}if(e.code==='KeyE'&&!e.repeat){if(ventCanToggle()){toggleVentDoor();return}if(throwPoints())return;if(nearCage())openCage();else if(nearHistoryFace())openHistory('level','face');return}if(e.code==='KeyR'&&!e.repeat&&!paused){resetLanding();return}if(e.code==='KeyM'&&!e.repeat){toggleMap();return}if(e.code==='KeyL'&&!e.repeat){toggleLamp();return}if(e.code==='Escape'&&!$('cageDialog').classList.contains('hidden')){closeCage();return}keys.add(e.code)});
document.addEventListener('keyup',e=>keys.delete(e.code));
for(let b of document.querySelectorAll('[data-move]')){const k=b.dataset.move;b.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(k);try{b.setPointerCapture(e.pointerId)}catch(e){}});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(k))}
$('enter').onclick=()=>{if(!started){enableSound();window.magnetTrack?.('walkthrough_started',{mine_level:levels[current].level});window.magnetTrack?.('mine_level_visited',{mine_level:levels[current].level});}started=true;paused=false;$('start').classList.add('hidden');scene.focus();updateHUD()};$('help').onclick=()=>{if(ride)return;paused=true;keys.clear();if(document.pointerLockElement===scene)document.exitPointerLock();$('enter').textContent='Continue exploring';$('start').classList.remove('hidden');updateHUD()};
$('cageButton').onclick=openCage;$('cancelCage').onclick=closeCage;$('return').onclick=resetLanding;$('workingFace').onclick=viewWorkingFace;$('lampToggle').onclick=toggleLamp;$('mapToggle').onclick=toggleMap;$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){$('full').textContent='Unavailable'}};
// Recorded modern bootfalls; the other mine sounds and acoustic response are synthesized.
let sound=false,ac=null,master=null,dry=null,wetBus=null,ambientGain=null,rideGain=null,rideOsc=null,rideNoiseGain=null,dripTimer=3.2,rattleTimer=0,detailSoundTimer=21;
function noiseBuffer(seconds){let b=ac.createBuffer(1,Math.max(1,Math.floor(ac.sampleRate*seconds)),ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;return b}
function lowNoise(freq,gain,loop=true){let src=ac.createBufferSource(),filter=ac.createBiquadFilter(),vol=ac.createGain();src.buffer=noiseBuffer(3.5);src.loop=loop;filter.type='lowpass';filter.frequency.value=freq;vol.gain.value=gain;src.connect(filter);filter.connect(vol);vol.connect(dry);src.start();return vol}
function soundInit(){try{
 const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
 ac=new Audio();master=ac.createGain();master.gain.value=.66;master.connect(ac.destination);
 dry=ac.createGain();dry.gain.value=.83;dry.connect(master);
 const reverb=ac.createConvolver(),imp=makeMineImpulse();
 reverb.buffer=imp;wetBus=ac.createGain();wetBus.gain.value=.36;wetBus.connect(reverb);reverb.connect(master);
 initFootsteps();
 ambientGain=lowNoise(420,.060);rideNoiseGain=lowNoise(155,0);
 rideOsc=ac.createOscillator();rideOsc.type='triangle';rideOsc.frequency.value=31;rideGain=ac.createGain();rideGain.gain.value=0;rideOsc.connect(rideGain);rideGain.connect(dry);rideOsc.start();initDrillSound();
 return true
 }catch(e){return false}}
function enableSound(){if(!ac&&!soundInit()){$('soundToggle').textContent='No audio';sound=false;return}sound=true;$('soundToggle').textContent='Sound on';try{const p=ac.resume();if(p?.catch)p.catch(()=>{})}catch(e){}audioRide(!!ride)}
$('soundToggle').onclick=()=>{if(!sound){enableSound()}else{sound=false;$('soundToggle').textContent='Sound off';if(ac)ac.suspend()}};
function envelope(node,gain,duration,delay=0,reverb=.38){const t=ac.currentTime+delay,vol=ac.createGain();vol.gain.setValueAtTime(gain,t);vol.gain.exponentialRampToValueAtTime(.0001,t+duration);node.connect(vol);vol.connect(dry);if(wetBus&&reverb>0){let send=ac.createGain();send.gain.value=reverb;vol.connect(send);send.connect(wetBus)}return {t,vol}}
function tone(freq,amp,duration,type='sine',endFreq=freq,delay=0){if(!sound||!ac)return;let o=ac.createOscillator();o.type=type;const e=envelope(o,amp,duration,delay,.55);o.frequency.setValueAtTime(freq,e.t);o.frequency.exponentialRampToValueAtTime(Math.max(15,endFreq),e.t+duration);o.start(e.t);o.stop(e.t+duration+.01)}
function noiseHit(duration,gain,frequency,type='lowpass',delay=0){if(!sound||!ac)return;let src=ac.createBufferSource(),filter=ac.createBiquadFilter();src.buffer=noiseBuffer(duration+.02);filter.type=type;filter.frequency.value=frequency;filter.Q.value=.65;src.connect(filter);let e=envelope(filter,gain,duration,delay,.45);src.start(e.t);src.stop(e.t+duration+.02)}
function bell(n){if(!sound||!ac)return;for(let j=0;j<n;j++){let t=j*.42;tone(680,.14,.52,'sine',659,t);tone(1130,.075,.39,'sine',1109,t);tone(1734,.035,.27,'sine',1680,t)}}
function mechanicalClunk(){noiseHit(.15,.14,360);tone(108,.09,.16,'triangle',48);noiseHit(.10,.065,2400,'bandpass',.08)}
function passingSound(){noiseHit(.16,.075,650,'bandpass');tone(290,.045,.15,'triangle',190)}
function brakeSound(){noiseHit(.72,.11,700,'bandpass');tone(310,.052,.47,'triangle',72)}
// A bank of independent, trimmed 24-kHz PCM footfalls cut from CC0 field recordings.

const STEP_RATE=24000;let bootBank=null,bootLast={},stepSide=-1,stepTarget=.23,stepIdle=1;
function initFootsteps(){
 bootBank={};
 for(let [kind,clips] of Object.entries(STEP_PCM)){
  bootBank[kind]=clips.map(b64=>{
   let bin=atob(b64),count=bin.length/2,buf=ac.createBuffer(1,count,STEP_RATE),arr=buf.getChannelData(0);
   for(let i=0;i<count;i++){let val=bin.charCodeAt(i*2)|(bin.charCodeAt(i*2+1)<<8);arr[i]=(val>32767?val-65536:val)/32768}
   return buf;
  })
 }
}
function makeMineImpulse(){
 const rate=ac.sampleRate,imp=ac.createBuffer(2,Math.floor(rate*1.65),rate);
 for(let c=0;c<2;c++){
  const a=imp.getChannelData(c);let lp=0,lpSlow=0;
  for(let i=0;i<a.length;i++){
   let t=i/rate,white=Math.random()*2-1;lp=.63*lp+.37*white;lpSlow=.925*lpSlow+.075*white;
   a[i]=(.42*lp+.24*lpSlow)*Math.exp(-t*5.8)*Math.min(1,t/.025)*.23;
  }
  for(let [t,gain] of [[.021,.39],[.043,.26],[.076,.22],[.122,.13],[.182,.08],[.268,.045]]){
   let j=Math.floor((t+(c?.0035:0))*rate);
   for(let k=0;k<Math.min(48,a.length-j);k++){a[j+k]+=gain*Math.exp(-k/9)*Math.cos(k*.48)}
  }
 }
 return imp;
}
// Match the floor shader's procedural puddle field at the contact location.
const frac=v=>v-Math.floor(v);
function floorHash(x,y,z){
 let a=frac(x*.1031),b=frac(y*.1031),c=frac(z*.1031),d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);
 a+=d;b+=d;c+=d;return frac((a+b)*c);
}
function floorNoise(x,y,z){
 let X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),a=frac(x),b=frac(y),c=frac(z);
 a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
 return mix(mix(mix(floorHash(X,Y,Z),floorHash(X+1,Y,Z),a),mix(floorHash(X,Y+1,Z),floorHash(X+1,Y+1,Z),a),b),mix(mix(floorHash(X,Y,Z+1),floorHash(X+1,Y,Z+1),a),mix(floorHash(X,Y+1,Z+1),floorHash(X+1,Y+1,Z+1),a),b),c);
}
function smooth(a,b,x){let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function surfaceAt(x,z){
 for(let sl of g.sleepers||[]){let dx=x-sl.x,dz=z-sl.z;if(Math.abs(dx)>.65||Math.abs(dz)>.65)continue;let c=Math.cos(sl.rot),si=Math.sin(sl.rot);
  if(Math.abs(dx*c+dz*si)<sl.width/2+.055&&Math.abs(-dx*si+dz*c)<.55)return 'wood';
 }
 const y=floorY(x,z),wet=smooth(.55,.67,floorNoise(x*1.2,7.1,z*1.5))*smooth(.25,.48,floorNoise(x*.7+3,y*.7+3,z*.7+3));
 if(wet>.75)return 'water';
 // Patchy loose ballast and exposed bedrock: an illustrative surface variation.
 return floorNoise(x*.85,14.7,z*.85)>.47?'gravel':'stone';
}
function stepAcoustics(x,z,who,side){
 if(who==='visitor')return {gain:.25,cutoff:8500,pan:side*.13,send:.26,behind:false};
 const dx=x-player.x,dz=z-player.z,d=Math.hypot(dx,dz);
 if(d>26)return {gain:0,cutoff:500,pan:0,send:.6,behind:false};
 let behind=false;
 for(let i=1;i<11;i++){let t=i/11;if(!inside(g,mix(player.x,x,t),mix(player.z,z,t),0)){behind=true;break}}
 let pan=clamp((dx*Math.cos(player.yaw)+dz*Math.sin(player.yaw))/Math.max(1.4,d),-1,1)*.87;
 return {gain:.265/(1+d*.16+d*d*.022)*(behind?.43:1),cutoff:behind?800:mix(5800,1100,clamp(d/22,0,1)),pan:behind?pan*.46:pan,send:clamp(.30+d*.02+(behind?.18:0),.30,.75),behind};
}
function playFootstep(x,z,who,side,fast=false){
 if(!sound||!ac||!bootBank||paused||ride)return;
 let acoustics=stepAcoustics(x,z,who,side);if(acoustics.gain<.002)return;
 let kind=surfaceAt(x,z),clips=bootBank[kind],key=who+kind;
 let j=Math.floor(Math.random()*clips.length);if(j===bootLast[key]&&clips.length>1)j=(j+1+Math.floor(Math.random()*(clips.length-1)))%clips.length;bootLast[key]=j;
 const src=ac.createBufferSource(),f=ac.createBiquadFilter(),vol=ac.createGain();src.buffer=clips[j];
 if(src.playbackRate)src.playbackRate.value=(fast?1.08:.96)+Math.random()*.12;
 f.type='lowpass';f.frequency.value=acoustics.cutoff;f.Q.value=.50;
 vol.gain.value=acoustics.gain*(kind==='water'?.80:1)*(fast?1.14:1)*(.84+Math.random()*.27);
 src.connect(f);f.connect(vol);
 if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=acoustics.pan;vol.connect(p);p.connect(dry);let send=ac.createGain();send.gain.value=acoustics.send;p.connect(send);send.connect(wetBus)}
 else{vol.connect(dry);let send=ac.createGain();send.gain.value=acoustics.send;vol.connect(send);send.connect(wetBus)}
 src.start();
}
function resetSteps(){deltaSound=0;stepTarget=.23;stepIdle=1;stepSide=-1}
function stepSound(fast){
 stepSide=-stepSide;let x=player.x+Math.cos(player.yaw)*stepSide*.14,z=player.z+Math.sin(player.yaw)*stepSide*.14;
 playFootstep(x,z,'visitor',stepSide,fast);
}

function dripSound(){let f=760+Math.random()*670;tone(f,.039,.19,'sine',f*.57);tone(f*1.81,.023,.09,'sine',f*.94,.014);noiseHit(.085,.027,2600,'bandpass',.02)}
function audioRide(v){if(ac&&rideGain){rideGain.gain.setTargetAtTime(v&&sound ? .046 : 0,ac.currentTime,.22);rideNoiseGain.gain.setTargetAtTime(v&&sound ? .064 : 0,ac.currentTime,.22)}}
function rideMotor(speed){if(!ac||!sound)return;let s=clamp(speed,0,1.5);rideOsc.frequency.setTargetAtTime(26+s*39,ac.currentTime,.18);rideGain.gain.setTargetAtTime(s*.042,ac.currentTime,.16);rideNoiseGain.gain.setTargetAtTime(s*.049,ac.currentTime,.16)}
let pumpPulse=0;function tickSound(dt,speed){if(sound&&ac&&!paused&&!ride&&g.pump16){pumpPulse-=dt;const d=Math.hypot(player.x-pump16.center[0],player.z-pump16.center[1]);if(pumpPulse<=0&&d<13){pumpPulse=.24;const a=.012/(1+d*.12+d*d*.014);tone(76,a,.24,'triangle',72);tone(148,a*.35,.18,'sine',142)}}if(!sound||!ac||paused)return;if(ride){rattleTimer-=dt;if(speed>.12&&rattleTimer<=0){rattleTimer=.20+Math.random()*.22;noiseHit(.075,.058*speed,720,'bandpass');tone(67+Math.random()*35,.018*speed,.06,'triangle',44)}return}
 dripTimer-=dt;if(dripTimer<=0){dripTimer=1.7+Math.random()*5;dripSound()}
 detailSoundTimer-=dt;if(detailSoundTimer<=0){detailSoundTimer=23+Math.random()*38;
  const close=g.engineering||(g.drills||[]).some(d=>Math.hypot(player.x-d.x,player.z-d.z)<16);
  const timber=(g.pipeTimberSites||[]).some(p=>Math.hypot(player.x-p[0],player.z-p[1])<5);
  if(close){tone(460,.010,.15,'sine',315);tone(840,.004,.10,'triangle',620,.018);noiseHit(.08,.005,1250,'bandpass')}
  else if(timber){noiseHit(.24,.008,185,'bandpass');tone(87,.004,.20,'triangle',61)}
 }}


function move(dt){if(paused||ride)return;let turn=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0);player.yaw+=turn*dt*1.8;let f=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0),s=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0);walking=!!(f||s);if(!walking){stepIdle+=dt;return}const n=Math.hypot(f,s),fast=keys.has('ShiftLeft')||keys.has('ShiftRight'),speed=(fast?3.2:1.6)*dt;f/=n;s/=n;let dx=(Math.sin(player.yaw)*f+Math.cos(player.yaw)*s)*speed,dz=(-Math.cos(player.yaw)*f+Math.sin(player.yaw)*s)*speed;let px=player.x,pz=player.z;if(inside(g,px+dx,pz+dz,PLAYER)){player.x+=dx;player.z+=dz}else{if(inside(g,px+dx,pz,PLAYER))player.x+=dx;if(inside(g,player.x,pz+dz,PLAYER))player.z+=dz}
 let moved=Math.hypot(player.x-px,player.z-pz);player.walked+=moved;headBob+=moved*8.7;
 if(moved<.0001){walking=false;stepIdle+=dt;return}
 if(stepIdle>.24){deltaSound=0;stepTarget=.23}
 stepIdle=0;deltaSound+=moved;
 if(deltaSound>=stepTarget){deltaSound-=stepTarget;stepSound(fast);stepTarget=(fast?.88:.72)+(.5-Math.random())*.10}
}
// Desktop-only graphics switch. Standard uses the original shader without extra material work.
const standardGraphicsProgram=program;
const graphicsButton=$('graphicsCompare');
let enhancedGraphicsProgram=null, enhancedGraphics=false;
function selectGraphicsProgram(next){
 program=next;
 gl.useProgram(program);
 for(const k of Object.keys(loc)){
  loc[k]=['aPos','aNormal','aMat'].includes(k)?gl.getAttribLocation(program,k):gl.getUniformLocation(program,k);
 }
 gl.uniform1i(loc.uRock,0);gl.uniform1i(loc.uMiners,1);gl.uniform1i(loc.uDriller,2);
}
function buildEnhancedGraphics(){
 const source=fs.replace(' // A warm headlamp with a soft hotspot',` // Enhanced material detail: same surveyed geometry and original textures.
 {
  if(vMat<.5){
   vec3 warped=q+vec3(broad,minerals,vein)*.19;
   float strata=sin(warped.y*13.+warped.x*3.1+warped.z*2.5+noise(q*2.8)*5.);
   float fissure=1.-smoothstep(.025,.13,abs(strata));
   fissure*=smoothstep(.40,.69,noise(q*1.9+4.));
   vec3 fineQ=q*2.45;
   vec3 fa=texture2D(uRock,fineQ.zy+.07).rgb,fb=texture2D(uRock,fineQ.xz+.29).rgb,fc=texture2D(uRock,fineQ.xy+.61).rgb;
   float fine=fa.r*blend.x+fb.r*blend.y+fc.r*blend.z;
   vec3 fg=vec3(0.,fa.b-.5,fa.g-.5)*blend.x+vec3(fb.g-.5,0.,fb.b-.5)*blend.y+vec3(fc.g-.5,fc.b-.5,0.)*blend.z;
   n=normalize(n-(fg-dot(fg,n)*n)*.64);
   base*=mix(.77,1.22,fine)*(1.-.34*fissure);
   base=mix(base,vec3(.47,.47,.40)*(.62+.38*fine),fissure*quartz*.55);
   wet=clamp(wet+.16*smoothstep(.57,.82,vein),0.,1.);
   roughness=mix(.72,.28,wet);
  }else if(vMat<1.5){
   float grit=noise(q*vec3(23.,2.,24.)),gravel=noise(q*vec3(7.,1.,9.));
   float stones=smoothstep(.53,.76,gravel);
   base*=mix(.68,1.45,grit)*(1.-puddle)+puddle;
   base=mix(base,vec3(.23,.215,.18)*(.62+.45*grit),stones*(1.-puddle)*.44);
   float edge=puddle*(1.-smoothstep(.42,.94,puddle));
   base*=1.-.30*edge;
  }else if(vMat<2.5||(vMat>19.5&&vMat<20.5)){
   bool upright=vMat<2.5;
   vec3 grainQ=upright?vec3(p.x*55.,p.y*1.6,p.z*55.):vec3(p.x*2.3,p.y*52.,p.z*2.3);
   float detail=noise(grainQ+noise(p*2.)*2.);
   float checks=1.-smoothstep(.018,.075,abs(detail-.46));
   base*=mix(.73,1.25,detail)*(1.-checks*.24);
   base=mix(base,vec3(.14,.14,.12),smoothstep(.57,.82,noise(p*1.7))*.25);
   n=normalize(n-(grad-dot(grad,n)*n)*.26);
  }else if(vMat<3.5||vMat>22.25&&vMat<23.){
   float oxide=smoothstep(.34,.72,noise(p*vec3(7.,13.,8.)));
   if(vMat<3.1||vMat>22.25){base=mix(base,vec3(.22,.105,.047)*(.5+.5*rough),oxide*.62);roughness=mix(roughness,.78,oxide);}
   else{base*=.78+.38*noise(p*31.);roughness=.18;wet=.55;}
  }
 }
 // A warm headlamp with a soft hotspot`)
  .replace(' col+=spec*vec3(1.0,.91,.77);',` col+=spec*vec3(1.0,.91,.77);
 if(vMat<1.5){
  float fresnel=pow(1.-max(0.,dot(n,toLamp)),4.);
  float glint=wet*fresnel*uLamp*(hotspot+spill)/(1.+d*.3+d*d*.035);
  col+=glint*vec3(.09,.115,.12);
 }
`);
 const p=gl.createProgram();let v=null,f=null;
 try{
  v=shader(gl.VERTEX_SHADER,vs);f=shader(gl.FRAGMENT_SHADER,source);
  gl.attachShader(p,v);gl.attachShader(p,f);
  // Match the original mesh attribute positions so switching cannot disturb buffers.
  for(const k of ['aPos','aNormal','aMat'])gl.bindAttribLocation(p,gl.getAttribLocation(standardGraphicsProgram,k),k);
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  return p;
 }catch(e){gl.deleteProgram(p);throw e;}
 finally{if(v)gl.deleteShader(v);if(f)gl.deleteShader(f);}
}
if(graphicsButton)graphicsButton.onclick=()=>{
 try{
  if(!enhancedGraphics&&!enhancedGraphicsProgram)enhancedGraphicsProgram=buildEnhancedGraphics();
  const next=!enhancedGraphics;
  selectGraphicsProgram(next?enhancedGraphicsProgram:standardGraphicsProgram);
  enhancedGraphics=next;
  graphicsButton.textContent=next?'Graphics: Enhanced':'Graphics: Standard';
  graphicsButton.setAttribute('aria-pressed',String(next));
 }catch(e){
  selectGraphicsProgram(standardGraphicsProgram);enhancedGraphics=false;
  graphicsButton.textContent='Graphics: Standard';
  graphicsButton.setAttribute('aria-pressed','false');
  graphicsButton.title='Enhanced graphics unavailable on this device. Standard remains active.';
  graphicsButton.disabled=true;
  console.warn('Enhanced graphics unavailable; Standard retained.',e);
 }
};
let quality=1;$('qualityToggle').onclick=()=>{quality=(quality+1)%3;$('qualityToggle').textContent='Quality '+['eco','high','ultra'][quality]};
function resize(){let w=scene.clientWidth,h=scene.clientHeight,cap=[580000,1150000,2000000][quality],d=Math.min(window.devicePixelRatio||1,quality===2?1.25:1,Math.sqrt(cap/Math.max(1,w*h)));if(scene.width!==Math.round(w*d)||scene.height!==Math.round(h*d)){scene.width=Math.round(w*d);scene.height=Math.round(h*d)}gl.viewport(0,0,scene.width,scene.height)}
let last=performance.now(),hudClock=0,frame=0,drillMesh=null,drillerMesh=null,dustMesh=null;
// 1925 manway network preview: seven source-based routes; interpreted landings clearly marked.
const manways=[{"id":"M02","lower":13,"upper":12,"status":"Approximate","lowerHead":[-47.569,202.3],"upperHead":[-32.671,201.516],"lowerAnchor":[-48.357,-202.509],"upperAnchor":[-31.399,-201.165],"lowerLine":"L13-03","upperLine":"L12-05","offsets":[0.82,1.32],"deltaY":28.956,"source":"1925 composite sheet 587 and MRT individual level plans; MRT 040_008 (19–20 April 1929)","note":"Green No.13 head and matching 0040_037 rung trace reach the blue No.12 drive on plan 0040_031. The 1929 sectional rung trace corroborates the projected north band; individual identity and exact east coordinates remain approximate."},{"id":"M03","lower":12,"upper":11,"status":"Records","lowerHead":[-30.58,204.652],"upperHead":[-18.557,205.436],"lowerAnchor":[-31.433,-204.618],"upperAnchor":[-14.22,-203.83],"lowerLine":"L12-05","upperLine":"L11-05","offsets":[0.85,4.63],"deltaY":22.86,"source":"1925 composite sheet 587 and MRT individual level plans","note":"No.11 plan 0040_041 explicitly labels the corresponding manway to No.12; 0040_031 shows its trace."},{"id":"M05","lower":14,"upper":13,"status":"Approximate","lowerHead":[-73.445,183.743],"upperHead":[-56.456,185.05],"lowerAnchor":[-77.672,-184.838],"upperAnchor":[-53.177,-184.945],"lowerLine":"L14-02","upperLine":"L13-03","offsets":[4.37,3.28],"deltaY":28.956,"source":"1925 composite sheet 587 and MRT individual level plans; MRT 040_008 (19–20 April 1929)","note":"No.14 plan 0040_032 ladder aligns toward the No.13 oblique/main drive. Both landings are approximate. The 1929 sectional rung trace corroborates the projected north band; individual identity and exact east coordinates remain approximate."},{"id":"M10","lower":13,"upper":12,"status":"Approximate","lowerHead":[-53.581,162.311],"upperHead":[-35.024,161.004],"lowerAnchor":[-55.511,-162.473],"upperAnchor":[-35.137,-160.988],"lowerLine":"L13-03","upperLine":"L12-05","offsets":[1.94,0.11],"deltaY":28.956,"source":"1925 composite sheet 587 and MRT individual level plans; MRT 040_008 (19–20 April 1929)","note":"No.13 plan 0040_037 rung trace reaches the No.12 main drive on 0040_031. The 1929 sectional rung trace corroborates the projected north band; individual identity and exact east coordinates remain approximate."},{"id":"M11","lower":12,"upper":11,"status":"Approximate","lowerHead":[-33.194,160.481],"upperHead":[-23.785,161.788],"lowerAnchor":[-35.033,-160.229],"upperAnchor":[-26.942,-161.12],"lowerLine":"L12-05","upperLine":"L11-03","offsets":[1.86,3.23],"deltaY":22.86,"source":"1925 composite sheet 587 and MRT individual level plans","note":"No.12 plan 0040_031 shorter rung trace aligned with the nearby No.11 branch; overlap with No.10 makes its eastern landing less certain."},{"id":"M12","lower":12,"upper":11,"status":"Approximate","lowerHead":[-33.194,154.469],"upperHead":[-24.307,153.424],"lowerAnchor":[-34.412,-154.368],"upperAnchor":[-25.333,-153.228],"lowerLine":"L12-05","upperLine":"L11-03","offsets":[1.22,1.04],"deltaY":22.86,"source":"1925 composite sheet 587 and MRT individual level plans","note":"No.12 plan 0040_031 rung sequence aligns with the No.11 western drive; No.10 also overlaps in projection."},{"id":"M14","lower":11,"upper":10,"status":"Approximate","lowerHead":[-12.807,154.992],"upperHead":[4.705,153.947],"lowerAnchor":[-12.062,-155.125],"upperAnchor":[6.518,-153.655],"lowerLine":"L11-05","upperLine":"L10-04","offsets":[0.76,1.84],"deltaY":21.336,"source":"1925 composite sheet 587 and MRT individual level plans","note":"No.11 plan 0040_041 long eastward rung trace aligns with No.10 manway/raise marks on 0040_040."},{"id":"S26-01","lower":8,"upper":7,"status":"Approximate","lowerHead":[-5.563,87],"upperHead":[-20.025,80],"lowerAnchor":[-5.563,-87],"upperAnchor":[-20.025,-80],"lowerLine":"L8-02","upperLine":"L7-04","offsets":null,"deltaY":19.812,"source":"MRT 040_015 (December 1926); 1925 composite and individual level plans","note":"1926 section clearly shows the western ladder between Nos.7 and 8; 1925 sheet records an escape to No.7 in the vicinity. The two labels are not proven to denote the same opening."},{"id":"S26-02","lower":10,"upper":9,"status":"Approximate","lowerHead":[6.003,125],"upperHead":[16.348,128],"lowerAnchor":[6.003,-125],"upperAnchor":[16.348,-128],"lowerLine":"L10-04","upperLine":"L9-03","offsets":null,"deltaY":18.288,"source":"MRT 040_015 (December 1926); 1925 composite and individual level plans","note":"1926 section shows the southern 9–10 rung trace. No.9 plan labels a rise from No.10 near this north-grid band; No.10 plan shows a rung trace nearby. Approaches selected on represented drives."},{"id":"S26-03","lower":10,"upper":9,"status":"Approximate","lowerHead":[6.419,164],"upperHead":[18.768,157],"lowerAnchor":[6.419,-164],"upperAnchor":[18.768,-157],"lowerLine":"L10-04","upperLine":"L9-05","offsets":null,"deltaY":18.288,"source":"MRT 040_015 (December 1926); 1925 composite and individual level plans","note":"1926 section shows the second, bent 9–10 ladder. No.10 plan marks a rise to No.9 beside the drive north-grid band; No.9 approach approximate."},{"id":"M04","lower":11,"upper":10,"status":"Approximate","lowerHead":[-13.792,205],"upperHead":[5.336,202],"lowerAnchor":[-13.792,-205],"upperAnchor":[5.336,-202],"lowerLine":"L11-05","upperLine":"L10-04","offsets":null,"deltaY":21.336,"source":"MRT 040_015 (December 1926); 1925 composite and individual level plans","note":"1925 M04 eastward rung trace from No.11; 1926 section shows a northern 10–11 ladder at the corresponding north-grid band. No.10 plan shows rise markings; precise landing association approximate."},{"id":"M07","lower":12,"upper":11,"status":"Approximate","lowerHead":[-38.234,185],"upperHead":[-15.276,184],"lowerAnchor":[-38.234,-185],"upperAnchor":[-15.276,-184],"lowerLine":"L12-05","upperLine":"L11-05","offsets":null,"deltaY":22.86,"source":"MRT 040_015 (December 1926); 1925 composite and individual level plans","note":"1925 M07 and No.12 plan show a rung trace toward No.11; 1926 section shows a ladder in the same north-grid band. Exact identity of openings is approximate."},{"id":"M06","lower":13,"upper":12,"status":"Approximate","lowerHead":[-53.175,185],"upperHead":[-38.255,184],"lowerAnchor":[-53.175,-185],"upperAnchor":[-38.255,-184],"lowerLine":"L13-03","upperLine":"L12-05","offsets":null,"deltaY":28.956,"source":"MRT 040_015 (December 1926); 1925 composite and individual level plans; MRT 040_008 (19–20 April 1929)","note":"1925 M06 and No.13 plan show a rung trace; 1926 section resolves a 12–13 ladder in the same band. Modelled approaches selected on main drives. The 1929 sectional rung trace corroborates the projected north band; individual identity and exact east coordinates remain approximate."},{"id":"M09","lower":14,"upper":13,"status":"Approximate","lowerHead":[-77.588,161],"upperHead":[-55.551,162],"lowerAnchor":[-77.588,-161],"upperAnchor":[-55.551,-162],"lowerLine":"L14-02","upperLine":"L13-03","offsets":null,"deltaY":28.956,"source":"MRT 040_015 (December 1926); 1925 composite and individual level plans; MRT 040_008 (19–20 April 1929)","note":"1925 M09 had an unresolved destination. 1926 shows a 13–14 ladder in this north-grid band; No.14 and No.13 plans show corresponding rung traces. Exact identity and landing are approximate. The 1929 sectional rung trace corroborates the projected north band; individual identity and exact east coordinates remain approximate."},{"id":"S29-01","lower":15,"upper":14,"status":"Approximate","lowerHead":[-89.877,182.5],"upperHead":[-78.103,177.0],"lowerAnchor":[-89.877,-182.5],"upperAnchor":[-78.103,-177.0],"lowerLine":"L15-762B-09","upperLine":"L14-02","offsets":[0.0,0.0],"deltaY":30.48,"source":"MRT 040_008 (19–20 April 1929), MRT 040_015 (1926), individual plans / 762B and 040_014; 040_030 (1933) for No.15–16","note":"1926 section shows the 14–15 incline. April 1929 section shows aligned upper and lower ladder segments separated by a short gap; illustrative connection joins these segments based on the earlier section. No.15 approach on the 762B loop is approximate."},{"id":"S29-02","lower":16,"upper":15,"status":"Approximate","lowerHead":[-98.373,232.0],"upperHead":[-91.3,218.0],"lowerAnchor":[-98.373,-232.0],"upperAnchor":[-91.3,-213.7],"lowerLine":"L16-05","upperLine":"L15-762B-04","offsets":[0.0,4.3],"deltaY":30.48,"source":"MRT 040_008 (19–20 April 1929), MRT 040_015 (1926), individual plans / 762B and 040_014; 040_030 (1933) for No.15–16","note":"April 1929 section explicitly shows a continuous inclined ladder between Nos.15 and 16, corroborating the documented 1928 breakthrough and 1933 ventilation section. No.15 approach near the northern 762B surveyed loop; No.16 on 1930 north drive. East alignment and exact landing location approximate."}];
// Side recesses are interpretive approach geometry, not survey centrelines.
// They are clipped at a vertical portal plane; the visible incline continues
// beyond that plane, but walking stops at the last plank before the ladder.
const manwayLandingLayout=[{"id":"M02","level":13,"anchor":[-48.357,-202.509],"out":[0.96658,0.25635],"distance":2.6},{"id":"M02","level":12,"anchor":[-31.399,-201.165],"out":[-0.96393,-0.26614],"distance":2.6},{"id":"M03","level":12,"anchor":[-31.433,-204.618],"out":[0.99917,-0.04074],"distance":2.6},{"id":"M03","level":11,"anchor":[-14.22,-203.83],"out":[-0.93795,-0.34676],"distance":2.6},{"id":"M05","level":14,"anchor":[-77.672,-184.838],"out":[0.96802,0.25086],"distance":2.6},{"id":"M05","level":13,"anchor":[-53.177,-184.945],"out":[-0.99949,-0.03192],"distance":2.6},{"id":"M10","level":13,"anchor":[-55.511,-162.473],"out":[0.99648,0.08386],"distance":2.6},{"id":"M10","level":12,"anchor":[-35.137,-160.988],"out":[-0.99074,0.13576],"distance":2.6},{"id":"M11","level":12,"anchor":[-35.033,-160.229],"out":[0.99074,-0.13576],"distance":2.6},{"id":"M11","level":11,"anchor":[-26.942,-161.12],"out":[-0.97837,0.20688],"distance":2.6},{"id":"M12","level":12,"anchor":[-34.412,-154.368],"out":[0.99656,-0.08285],"distance":2.6},{"id":"M12","level":11,"anchor":[-25.333,-153.228],"out":[-0.98218,0.18794],"distance":2.6},{"id":"M14","level":11,"anchor":[-12.062,-155.125],"out":[0.97504,0.22203],"distance":3.0},{"id":"M14","level":10,"anchor":[6.518,-153.655],"out":[-0.84751,-0.53078],"distance":2.6},{"id":"S26-01","level":8,"anchor":[-5.563,-87.0],"out":[-0.94215,-0.33518],"distance":3.6},{"id":"S26-01","level":7,"anchor":[-20.025,-80.0],"out":[0.92635,0.37667],"distance":2.6},{"id":"S26-02","level":10,"anchor":[6.003,-125.0],"out":[0.92918,0.36962],"distance":2.6},{"id":"S26-02","level":9,"anchor":[16.348,-128.0],"out":[-0.97747,-0.21107],"distance":2.6},{"id":"S26-03","level":10,"anchor":[6.419,-164.0],"out":[0.99827,-0.05875],"distance":2.6},{"id":"S26-03","level":9,"anchor":[18.768,-157.0],"out":[-0.95309,-0.3027],"distance":2.6},{"id":"M04","level":11,"anchor":[-13.792,-205.0],"out":[0.93795,0.34676],"distance":2.6},{"id":"M04","level":10,"anchor":[5.336,-202.0],"out":[-0.99588,-0.09069],"distance":2.6},{"id":"M07","level":12,"anchor":[-38.234,-185.0],"out":[0.99976,0.02189],"distance":2.6},{"id":"M07","level":11,"anchor":[-15.276,-184.0],"out":[-0.9836,-0.18036],"distance":2.6},{"id":"M06","level":13,"anchor":[-53.175,-185.0],"out":[0.99949,0.03192],"distance":2.6},{"id":"M06","level":12,"anchor":[-38.255,-184.0],"out":[-0.99976,-0.02189],"distance":2.6},{"id":"M09","level":14,"anchor":[-77.588,-161.0],"out":[0.99956,-0.02963],"distance":2.6},{"id":"M09","level":13,"anchor":[-55.551,-162.0],"out":[-0.99648,-0.08386],"distance":2.6},{"id":"S29-01","level":15,"anchor":[-89.877,-182.5],"out":[0.86783,0.49687],"distance":2.6},{"id":"S29-01","level":14,"anchor":[-78.103,-177.0],"out":[-0.99811,0.06148],"distance":2.6},{"id":"S29-02","level":16,"anchor":[-98.373,-232.0],"out":[0.76569,0.64322],"distance":2.6},{"id":"S29-02","level":15,"anchor":[-91.3,-213.7],"out":[-0.8434,-0.53728],"distance":2.8},{"id":"R26-1","name":"Scheen's Rise","level":1,"anchor":[11.24,0.76],"out":[-0.92577,-0.37809],"distance":2.6,"referenceOnly":true,"up":true},{"id":"R26-2","name":"No. 3 Winze","level":1,"anchor":[15.9,-10.54],"out":[-0.92281,-0.38526],"distance":2.6,"referenceOnly":true,"up":false},{"id":"R26-3","name":"No. 1 Winze","level":1,"anchor":[54.29,-69.25],"out":[0.83176,0.55514],"distance":2.6,"referenceOnly":true,"up":false},{"id":"R26-4","name":"Main Winze","level":4,"anchor":[81.98,-166.87],"out":[0.80376,0.59495],"distance":2.6,"referenceOnly":true,"up":false},{"id":"N38-N","name":"North Winze","level":4,"anchor":[88.374,-179.829],"out":[-1.0,0.00214],"distance":2.6,"referenceOnly":true,"up":false,"namedGuard":true},{"id":"N38-LA","name":"Lamb's Pass","level":2,"anchor":[116.43,-202.12],"out":[0.65051,0.7595],"distance":1.08,"referenceOnly":true,"up":false,"namedGuard":true,"signOnly":true},{"id":"N38-LE","name":"Leonard's Pass","level":2,"anchor":[108.385,-189.644],"out":[0.89669,0.44265],"distance":2.6,"referenceOnly":true,"up":false,"namedGuard":true},{"id":"N38-J2","name":"Jones' Pass","level":2,"anchor":[86.325,-151.758],"out":[-0.78245,-0.62272],"distance":2.6,"referenceOnly":true,"up":false,"namedGuard":true},{"id":"N38-J3","name":"Jones' Pass","level":3,"anchor":[83.027,-154.157],"out":[0.83456,0.55092],"distance":2.6,"referenceOnly":true,"up":true,"namedGuard":true},{"id":"N38-S","name":"Smith's Pass","level":2,"anchor":[79.629,-136.039],"out":[0.9975,-0.07069],"distance":2.6,"referenceOnly":true,"up":false,"namedGuard":true}];
const MANWAY_RAD=.88;
function manwayExtent(h,p){const dx=p[0]-h.mouth[0],dz=p[1]-h.mouth[1];return [dx*h.out[0]+dz*h.out[1],dx*h.side[0]+dz*h.side[1]]}
function manwayInCut(h,p){const [d,u]=manwayExtent(h,p);return d>1e-7&&d<1.45&&Math.abs(u)<1.16}
function manwayClip(poly,h){
 const next=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=manwayExtent(h,a)[0],db=manwayExtent(h,b)[0];
  if(da<=0)next.push(a);
  if((da<=0)!==(db<=0))next.push(a.map((v,j)=>mix(v,b[j],da/(da-db))))
 }return next
}
function manwayClipSurface(g,poly){
 for(const h of g.manwayLandings||[]){if(poly.some(p=>manwayInCut(h,p)))poly=manwayClip(poly,h);if(poly.length<3)break}return poly
}
function manwayClipWall(g,a,b){
 for(const h of g.manwayLandings||[]){if(!manwayInCut(h,a)&&!manwayInCut(h,b))continue;
  const da=manwayExtent(h,a)[0],db=manwayExtent(h,b)[0];if(da>0&&db>0)return null;
  if((da>0)!==(db>0)){const p=a.map((v,i)=>mix(v,b[i],da/(da-db)));if(da>0)a=p;else b=p}
 }return [a,b]
}
function manwayWalkable(g,x,z,margin){
 for(const h of g.manwayLandings||[]){
  if(manwayExtent(h,[x,z])[0]>-Math.max(.13,margin+.12))continue;
  if(distance2(x,z,h.anchor,h.end)<=(MANWAY_RAD-margin)**2)return true
 }return false
}
function prepareManwayLandings(){
 for(const h of manwayLandingLayout){
  h.out=norm(h.out);h.side=[-h.out[1],h.out[0]];
  h.mouth=h.anchor.map((v,i)=>v+h.distance*h.out[i]);
  h.end=h.mouth.map((v,i)=>v+.19*h.out[i]);
  const r=manways.find(r=>r.id===h.id);
  h.up=h.referenceOnly?h.up:h.level===r.lower;h.to=h.referenceOnly?null:(h.up?r.upper:r.lower);
  const horizontal=h.referenceOnly?1:Math.hypot(r.upperHead[0]-r.lowerHead[0],r.upperHead[1]-r.lowerHead[1]);
  h.slope=(h.referenceOnly?1.6:clamp(r.deltaY/horizontal,1.1,2.75))*(h.up?1:-1);
  h.view=h.anchor.map((v,i)=>v-.30*h.out[i]);
  const g=geometry[levels.findIndex(l=>l.level===h.level)];
  if(h.signOnly){(g.namedSignOnly||(g.namedSignOnly=[])).push(h);continue;}(g.manwayLandings||(g.manwayLandings=[])).push(h);
  (g.manwayCaps||(g.manwayCaps=[])).push([h.anchor,h.end,MANWAY_RAD]);
 }
}
function manwayLanding(r,lev=levels[current].level){return manwayLandingLayout.find(h=>h.id===r.id&&h.level===lev)}
function standAtManway(r,lev){
 const h=manwayLanding(r,lev),a=h?.view||manwayAnchor(r,lev);
 player.x=a[0];player.z=a[1];player.yaw=h?Math.atan2(h.out[0],-h.out[1]):manwayHeading(r,lev);
 player.pitch=h?(h.up?-.04:-.15):0;
}
function manwaySign(m,h,point){
 // Painted letters and digits on a small timber sign.
 const glyphs={T:'111010010010010',O:'111101101101111'},str='TO '+h.to,cell=.042;
 const width=(str.length*4-1)*cell,centre=point(0,2.27,-.18),rot=Math.atan2(h.side[1],h.side[0]);
 m.box(...centre,width+.12,.29,.07,2,rot);
 // h.side is camera-right when looking outward from the tunnel.
 for(let i=0;i<str.length;i++){const glyph=glyphs[str[i]]||digits[Number(str[i])];if(!glyph||str[i]===' ')continue;
  for(let k=0;k<15;k++)if(glyph[k]==='1'){
   const u=(i*4+k%3)*cell-width/2+cell/2,y=2.27+(2-Math.floor(k/3))*cell;
   const a=point(u-cell*.45,y-cell*.45,-.224),b=point(u+cell*.45,y-cell*.45,-.224),c=point(u+cell*.45,y+cell*.45,-.224),d=point(u-cell*.45,y+cell*.45,-.224);
   m.quad(a,b,c,d,7,[-h.out[0],0,-h.out[1]])
  }
 }
}
function namedGuardSign(m,h,point){
 const glyphs={"A":"010101111101101","B":"110101110101110","C":"011100100100011","D":"110101101101110","E":"111100110100111","F":"111100110100100","G":"011100101101011","H":"101101111101101","I":"111010010010111","J":"001001001101010","K":"101101110101101","L":"100100100100111","M":"101111111101101","N":"101111111111101","O":"111101101101111","P":"110101110100100","Q":"111101101111001","R":"110101110101101","S":"011100010001110","T":"111010010010010","U":"101101101101111","V":"101101101101010","W":"101101111111101","X":"101101010101101","Y":"101101010010010","Z":"111001010100111","'":"010010000000000"},words=h.name.toUpperCase().split(' '),cell=Math.min(.043,1.35/(Math.max(...words.map(w=>w.length))*4)),rot=Math.atan2(h.side[1],h.side[0]);
 const width=Math.max(...words.map(w=>w.length))*4*cell+.15,height=words.length*6*cell+.10,baseY=h.signOnly?2.12:2.43;
 m.box(...point(0,baseY,-.27),width,height,.09,20,rot);
 for(let row=0;row<words.length;row++){const str=words[row],start=-(str.length*4-1)*cell/2,cy=baseY+(words.length-1-2*row)*3*cell;
 for(let i=0;i<str.length;i++){const glyph=glyphs[str[i]];if(!glyph)continue;
 for(let k=0;k<15;k++)if(glyph[k]==='1'){const u=start+(i*4+k%3)*cell+cell/2,y=cy+(2-Math.floor(k/3))*cell;
 m.quad(point(u-cell*.44,y-cell*.44,-.321),point(u+cell*.44,y-cell*.44,-.321),point(u+cell*.44,y+cell*.44,-.321),point(u-cell*.44,y+cell*.44,-.321),7,[-h.out[0],0,-h.out[1]]);}}}
}
function addManwayLandings(m,g){
 for(const h of g.namedSignOnly||[]){const point=(u,y,d)=>[h.mouth[0]+h.side[0]*u+h.out[0]*d,y,h.mouth[1]+h.side[1]*u+h.out[1]*d];namedGuardSign(m,h,point);}
 for(const h of g.manwayLandings||[]){
  const point=(u,y,d)=>[h.mouth[0]+h.side[0]*u+h.out[0]*d,y,h.mouth[1]+h.side[1]*u+h.out[1]*d];
  const rot=Math.atan2(h.side[1],h.side[0]),box=(u,y,d,w,hi,dep,mat)=>m.box(...point(u,y,d),w,hi,dep,mat,rot);
  const y0=floorY(...h.mouth),rockTop=(u)=>{const v=point(u,0,0);return HEIGHT+.36+stopeRise(g,v[0],v[2])};
  // Framed opening into rock. The lintel and rock fascia close the shell
  // above its door-sized aperture, including raised stope ceilings.
  for(const u of [-.76,.76])roughTimber(m,point(u,y0-.08,-.09),point(u,2.41,-.09),.20,.23);
  roughTimber(m,point(-.91,2.43,-.09),point(.91,2.43,-.09),.22,.23);
  m.quad(point(-.98,2.50,.015),point(.98,2.50,.015),point(.98,rockTop(.98),.015),point(-.98,rockTop(-.98),.015),0,[-h.out[0],0,-h.out[1]]);
  // A timber landing, off the existing rails, immediately before the incline.
  for(let j=0;j<5;j++)box(0,y0+.045,-.13-j*.17,1.49,.085,.165,20);
  if(!h.referenceOnly)manwaySign(m,h,point);else if(h.namedGuard)namedGuardSign(m,h,point);
  // Actual open side shaft: visible beyond the clipped side recess,
  // with a continuous sloping floor, walls, ceiling and timber ladder.
  // Local stub is deliberately short: the separate full climb keeps
  // the original accelerated travel logic and elevation difference.
  const floorAt=d=>y0+h.slope*Math.max(0,d-.18);
  const topAt=d=>floorAt(d)+2.56;
  const widths=d=>.91+.035*Math.sin(d*2.4);
  const depth=5.4,ring=d=>{const w=widths(d),y=floorAt(d);return [point(-w,y,d),point(w,y,d),point(w,topAt(d),d),point(-w,topAt(d),d)]};
  const stations=[-.045,.18,.65,1.4,2.25,3.15,4.15,depth];
  const inward=[norm([-h.out[0]*h.slope,1,-h.out[1]*h.slope]),[-h.side[0],0,-h.side[1]],norm([h.out[0]*h.slope,-1,h.out[1]*h.slope]),[h.side[0],0,h.side[1]]];
  for(let i=0;i<stations.length-1;i++){
   const a=ring(stations[i]),b=ring(stations[i+1]);
   for(let k=0;k<4;k++){const j=(k+1)%4;m.quad(a[k],a[j],b[j],b[k],0,inward[k])}
  }
  const far=ring(depth);m.quad(...far,0,[-h.out[0],0,-h.out[1]]);
  if(h.referenceOnly){for(const y of [.72,1.22])roughTimber(m,point(-.79,y0+y,-.22),point(.79,y0+y,-.22),.16,.14);continue}
  // Timbers in the stub use the same materials and proportions as the
  // climbing mesh. Rails and rungs span the slope, not the passage floor.
  const lpoint=(u,d)=>point(u,floorAt(d)+.11,d);
  for(const u of [-.32,.32]){
   roughTimber(m,lpoint(u,-.06),lpoint(u,.18),.09,.095);
   roughTimber(m,lpoint(u,.18),lpoint(u,depth-.18),.09,.095)
  }
  const step=.32/Math.hypot(1,h.slope);
  for(let d=.16;d<depth-.15;d+=step)box(0,floorAt(d)+.105,d,.72,.052,.052,20);
  for(const d of [1.25,3.0,4.75]){
   const y=floorAt(d);for(const u of [-.77,.77])roughTimber(m,point(u,y,d),point(u,y+2.35,d),.16,.16);
   roughTimber(m,point(-.83,y+2.36,d),point(.83,y+2.36,d),.17,.17)
  }
 }
}

prepareManwayLandings();
let manwayTrip=null,manwayBuffer=null,manwayUISignature='';
function manwayRoutes(lev=levels[current].level){return manways.filter(r=>r.lower===lev||r.upper===lev)}
function manwayAnchor(r,lev=levels[current].level){return lev===r.lower?r.lowerAnchor:lev===r.upper?r.upperAnchor:null}
function manwayDirection(r,lev=levels[current].level){return lev===r.lower?r.upper:r.lower}
function manwayAvailable(){return started&&!paused&&!ride&&!manwayTrip&&!ventMode&&!stopeStudy&&!engineeringStudy&&!historyOpen&&g===geometry[current]&&manwayRoutes().length>0}
function manwayNear(r){const a=manwayAnchor(r);return !!(a&&manwayAvailable()&&Math.hypot(player.x-a[0],player.z-a[1])<=3.35)}
function manwayHeading(r,lev){const a=manwayAnchor(r,lev),b=manwayAnchor(r,manwayDirection(r,lev));return Math.atan2(b[0]-a[0],-(b[1]-a[1]))}
function manwayLocate(lev,id){
 const r=manways.find(r=>r.id===id);if(!r||!manwayAnchor(r,lev)||manwayTrip||ride||historyOpen)return;
 if(!started)$('enter').click();if(!started)return;
 const i=levels.findIndex(l=>l.level===lev);if(i<0)return;
 spawn(i);standAtManway(r,lev);paused=false;keys.clear();resetSteps();$('start').classList.add('hidden');manwayUISignature='';manwayUpdate();$('manwaySelect').value=r.id;updateHUD();drawMap();scene.focus()
}
function manwayUpdate(){
 const panel=$('manwayAccess'),select=$('manwaySelect'),use=$('manwayUse'),find=$('manwayFind'),note=$('manwayNote');
 if(!panel||!select)return;
 const available=manwayAvailable(),rs=available?manwayRoutes():[],near=rs.filter(r=>manwayNear(r));
 // Release a captured mouse on arrival; retain drag-to-look near ladders.
 if(near.length&&document.pointerLockElement===scene)releaseManwayPointer(false);
 panel.classList.toggle('hidden',!available);
 const signature=levels[current].level+':'+rs.map(r=>r.id).join(',')+':'+near.map(r=>r.id).join(',');
 if(signature!==manwayUISignature){
  const prev=select.value;select.replaceChildren();
  for(const r of rs){const opt=document.createElement('option');opt.value=r.id;opt.textContent=r.id+' · No. '+manwayDirection(r)+' · '+r.status+(near.includes(r)?' · here':'');select.append(opt)}
  select.value=near.some(r=>r.id===prev)?prev:near[0]?.id||rs.find(r=>r.id===prev)?.id||rs[0]?.id||'';manwayUISignature=signature;
 }
 const r=rs.find(r=>r.id===select.value);
 use.disabled=!r||!near.includes(r);
 use.textContent=r?(levels[current].level===r.lower?'Climb':'Descend')+' to No. '+manwayDirection(r)+(near.includes(r)?' · U':''):'Use manway';
 find.disabled=!r;note.textContent=r?(r.status==='Records'?'Recorded level connection; approximate landing.':'Approximate — based on historical mine plans.')+' '+(r.source.includes('040_008')?'1929 section and plan evidence.':r.source.includes('040_015')?'1926 section and plan evidence.':'1925 composite and individual plans.')+(near.includes(r)?' · Ready to use.':' · Select Visit landing to get within reach.'):'';
}
// A local inclined passage mesh, built once per climb (not once per frame).
function buildManway(L){
 const axis=norm([L.upperHead[0]-L.lowerHead[0],L.deltaY,-(L.upperHead[1]-L.lowerHead[1])]);
 const side=norm(cross(axis,[0,1,0])),normal=norm(cross(side,axis)); // positive normal faces the ladder
 const len=Math.hypot(L.upperHead[0]-L.lowerHead[0],L.deltaY,L.upperHead[1]-L.lowerHead[1]);
 const m=new Mesh();
 const p=(t,s,n)=>[axis[0]*t+side[0]*s+normal[0]*n,axis[1]*t+side[1]*s+normal[1]*n,axis[2]*t+side[2]*s+normal[2]*n];
 const ring=[[-.80,-.76],[.80,-.76],[.80,.84],[-.80,.84]];
 const normals=[normal,side.map(v=>-v),normal.map(v=>-v),side];
 for(let k=0;k<4;k++){const a=ring[k],b=ring[(k+1)%4];m.quad(p(-1,...a),p(-1,...b),p(len+1,...b),p(len+1,...a),0,normals[k])}
 // Dark landing faces are visual transition boundaries, never presented as surveyed dimensions.
 for(const t of [-1,len+1])m.quad(...ring.map(([s,n])=>p(t,s,n)),0,axis.map(x=>t<0?x:-x));
 // Rungs and rails of illustrative timber, not a recorded construction specification.
 const beam=(a,b,w,h)=>roughTimber(m,a,b,w,h);
 for(const s of [-.32,.32])beam(p(-.15,s,-.55),p(len+.15,s,-.55),.085,.095);
 for(let t=.12;t<len+.15;t+=.32)beam(p(t,-.35,-.53),p(t,.35,-.53),.052,.052);
 // Timber sets provide depth and a visual rhythm along the manway.
 for(let t=0;t<len+.15;t+=2.6){
  for(const s of [-.66,.66])beam(p(t,s,-.71),p(t,s,.74),.17,.17);
  for(const n of [-.70,.74])beam(p(t,-.66,n),p(t,.66,n),.17,.17);
 }
 return {mesh:m.upload(),p,axis,normal,side,len}
}

function releaseManwayPointer(clearKeys=true){
 dragging=false;
 if(clearKeys){keys.clear();walking=false}
 try{if(document.pointerLockElement===scene)document.exitPointerLock()}catch(e){}
}
function useSelectedManway(){
 const r=manways.find(r=>r.id===$('manwaySelect').value);
 if(!r||!manwayNear(r)){manwayUpdate();return false}
 releaseManwayPointer();beginManway(r.id);return true
}
function useNearbyManway(){
 if(!manwayAvailable())return false;
 const near=manwayRoutes().filter(manwayNear);
 if(!near.length)return false;
 const selected=near.find(r=>r.id===$('manwaySelect').value);
 const r=selected||near.sort((a,b)=>Math.hypot(player.x-manwayAnchor(a)[0],player.z-manwayAnchor(a)[1])-Math.hypot(player.x-manwayAnchor(b)[0],player.z-manwayAnchor(b)[1]))[0];
 $('manwaySelect').value=r.id;return useSelectedManway()
}
function beginManway(id){
 const r=manways.find(r=>r.id===id);if(!r||!manwayNear(r))return;
 const from=levels[current].level,to=manwayDirection(r);
 const built=buildManway(r);manwayBuffer=built.mesh;
 manwayTrip={route:r,from,to,elapsed:0,duration:Math.max(14,built.len/1.3),...built,original:{x:player.x,z:player.z,yaw:player.yaw,pitch:player.pitch}};
 paused=true;keys.clear();walking=false;resetSteps();
 if(document.pointerLockElement===scene)document.exitPointerLock();
 $('manwayOverlay').classList.remove('hidden');$('manwayTitle').textContent=(from===r.lower?'Climbing':'Descending')+' to No. '+to+' Level · '+r.id;
 $('manwayEvidenceLabel').textContent=(r.status==='Records'?'Records — individual survey plans':'Approximate — based on historical mine plans')+' · illustrative landing, ladder and accelerated climb';
 $('manwayProgress').value=0;$('manwayStatus').textContent='Entering the manway';$('manwayCancel').focus();manwayUpdate()
}
function finishManway(cancel=false){
 const trip=manwayTrip;if(!trip)return;const r=trip.route;
 manwayTrip=null;if(manwayBuffer){manwayBuffer.free();manwayBuffer=null}
 $('manwayOverlay').classList.add('hidden');$('manwayProgress').value=0;
 if(cancel){Object.assign(player,trip.original);}
 else{
  spawn(levels.findIndex(l=>l.level===trip.to));
  standAtManway(r,trip.to);player.walked+=trip.len;
 }
 paused=false;keys.clear();resetSteps();manwayUISignature='';manwayUpdate();$('manwaySelect').value=r.id;manwayUpdate();updateHUD();drawMap();scene.focus();
}
function manwayView(dt){
 const trip=manwayTrip,r=trip.route;trip.elapsed=Math.min(trip.duration,trip.elapsed+dt);
 const u=clamp(trip.elapsed/trip.duration,0,1),up=trip.from===r.lower,t=trip.len*(up?u:1-u);
 if(u>=1){finishManway();return null}
 const eye=trip.p(t,.03*Math.sin(u*85),.31+.012*Math.sin(u*170));
 // Look along the direction of travel, tilted gently toward the rungs.
 // On descents limit the downward pitch to 78 degrees, so world-up
 // never flips the camera around to face back up the ladder.
 const slope=Math.atan2(Math.abs(trip.axis[1]),Math.hypot(trip.axis[0],trip.axis[2]));
 const tilt=up?Math.PI/10:Math.max(0,Math.min(Math.PI/10,78*Math.PI/180-slope));
 const along=(up?1:-1)*Math.cos(tilt),toward=Math.sin(tilt);
 const direction=norm(trip.axis.map((x,i)=>x*along-trip.normal[i]*toward));
 $('manwayProgress').value=u;
 $('manwayStatus').textContent=Math.round(u*100)+'% · '+(r.deltaY*u).toFixed(1)+' m '+(up?'ascended':'descended');
 return {eye,dir:direction,station:trip.p(up?0:trip.len,0,.30),mesh:trip.mesh};
}
function installManwayPreview(){
 const welcome=$('welcomeLocationsList');
 if(welcome){
  const section=document.createElement('div');section.style.cssText='display:grid;gap:6px;margin:8px 0;padding:8px;border:1px solid #7ba895;border-radius:6px';
  const title=document.createElement('strong');title.textContent='1925–29 manways · 16 connections';section.append(title);
  const select=document.createElement('select');select.id='manwayWelcomeSelect';select.setAttribute('aria-label','Choose manway landing');select.style.cssText='min-height:44px;width:100%;font-size:14px';
  for(const r of manways)for(const lev of [r.lower,r.upper]){const opt=document.createElement('option');opt.value=r.id+':'+lev;opt.textContent=r.id+' · No. '+lev+' to '+manwayDirection(r,lev)+' · '+r.status;select.append(opt)}
  section.append(select);const go=document.createElement('button');go.type='button';go.textContent='Visit selected manway';go.id='manwayWelcomeGo';go.onclick=()=>{const [id,lev]=select.value.split(':');manwayLocate(Number(lev),id)};section.append(go);welcome.prepend(section)
 }
 const access=$('manwayAccess');
 access.addEventListener('pointerdown',()=>releaseManwayPointer());
 access.addEventListener('focusin',()=>releaseManwayPointer());
 $('manwayUse').onclick=()=>useSelectedManway();$('manwayFind').onclick=()=>manwayLocate(levels[current].level,$('manwaySelect').value);
 $('manwaySelect').onchange=manwayUpdate;$('manwayCancel').onclick=()=>finishManway(true);
 window.addEventListener('keydown',e=>{
  if(manwayTrip){if(e.code==='Escape')finishManway(true);if(e.code!=='Tab'){e.preventDefault();e.stopImmediatePropagation()}return}
  if(e.code==='KeyU'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.target.closest?.('input,textarea,select,[contenteditable]')&&useNearbyManway()){
   e.preventDefault();e.stopImmediatePropagation();
  }
 },true);manwayUpdate();
}

function render(now){
 let dt=clamp((now-last)/1000,0,.05),rideDt=clamp((now-last)/1000,0,.12);last=now;resize();
 if(started&&!paused&&!manwayTrip)move(dt);if(!ride&&!manwayTrip)advanceMiners(dt);
 let eye,dir,station,landingLight=[0,0,0],landingOn=0,activeMesh,rideMode=ride?1:0,shaftShift=0,speed=0;
 let climbing=!!manwayTrip;
 if(climbing){const v=manwayView(rideDt);if(v){eye=v.eye;dir=v.dir;station=v.station;activeMesh=v.mesh}else{climbing=false;eye=[player.x,EYE,player.z];dir=forward();station=[g.landing[0],2.1,g.landing[1]];activeMesh=mesh}}
 else if(ride){
  let rs=rideState(rideDt);shaftShift=rs.z;speed=rs.speed;
  if(rs.done){endRide();rideMode=0;eye=[player.x,EYE,player.z];dir=forward();station=[g.landing[0],2.1,g.landing[1]];activeMesh=mesh}
  else{
   if(rideMesh)rideMesh.free();rideMesh=buildShaft(rs.z).upload();activeMesh=rideMesh;
   if(gateMesh)gateMesh.free();gateMesh=makeGate(rs.gate).upload();
   let sw=rs.speed;eye=[Math.sin(now*.007)*.013*sw,EYE+Math.sin(now*.023)*.009*sw,Math.cos(now*.005)*.012*sw];dir=forward();
   station=[.56,2.14,-.60];landingLight=[-1.12,rs.nearest.z_m-rs.z+2.17,-2.20];landingOn=Math.abs(rs.nearest.z_m-rs.z)<7?1:0;
  }
 }
 else{eye=[player.x,EYE+(started&&!paused&&walking?Math.sin(headBob)*.028:0),player.z];dir=forward();station=[g.landing[0],2.1,g.landing[1]];activeMesh=mesh}
 tickSound(dt,speed);if(now-hudClock>100){updateDrillAudio(now/1000);updateVentWind(now/1000);}
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const vp=mul(perspective(1.24,Math.max(.1,scene.width/Math.max(1,scene.height)),.055,92),look(eye,dir));
 gl.useProgram(program);gl.uniform1i(loc.uYardAtlas,4);gl.uniform1f(loc.uYardReady,yardReady?1:0);gl.uniformMatrix4fv(loc.uVP,false,vp);gl.uniform3fv(loc.uEye,eye);gl.uniform3fv(loc.uForward,dir);gl.uniform3fv(loc.uStation,station);gl.uniform3fv(loc.uLanding,landingLight);
 const nearFixed=(rideMode||climbing)?[]:(g.fixedLights||[]).filter(l=>Math.hypot(l[0]-eye[0],l[2]-eye[2])<32).sort((a,b)=>Math.hypot(a[0]-eye[0],a[2]-eye[2])-Math.hypot(b[0]-eye[0],b[2]-eye[2]));
 for(let k=0;k<3;k++)gl.uniform4fv(loc['uFixed'+k],nearFixed[k]||[0,0,0,0]);
 gl.uniform4fv(loc.uPortal,[...portalEntry,...portalOut]);gl.uniform1f(loc.uPortalOn,!rideMode&&!climbing&&g===geometry[activePortalLevel]?1:0);gl.uniform1f(loc.uLamp,lamp?(rideMode ? .54 : 1):0);gl.uniform1f(loc.uStopeView,!rideMode&&!climbing&&stopeNear(g,player.x,player.z)?1:0);gl.uniform1f(loc.uRide,rideMode);gl.uniform1f(loc.uTime,now/1000);gl.uniform1f(loc.uShaftShift,shaftShift);gl.uniform1f(loc.uLandingOn,landingOn);
 let actorInfo=(rideMode||climbing)?null:makeMiners(),workface=(rideMode||climbing)?null:makeDrillScene(now/1000,eye);
 for(let item of [drillMesh,drillerMesh,dustMesh])if(item)item.free();
 drillMesh=workface?.metal.v.length?workface.metal.upload():null;
 drillerMesh=workface?.people.v.length?workface.people.upload():null;
 dustMesh=workface?.dust.v.length?workface.dust.upload():null;
 gl.uniform3fv(loc.uWorkLight,workface?.light||[0,0,0]);gl.uniform1f(loc.uWorkOn,workface?.light?1:0);
 if(minerMesh){minerMesh.free();minerMesh=null}
 if(actorInfo&&actorInfo.m.v.length){minerMesh=actorInfo.m.upload()}
 let l0=actorInfo?.visible[0]?.light,l1=actorInfo?.visible[1]?.light;
 gl.uniform3fv(loc.uMiner0,l0||[0,0,0]);gl.uniform3fv(loc.uMiner1,l1||[0,0,0]);
 gl.uniform1f(loc.uMinerOn0,l0?1:0);gl.uniform1f(loc.uMinerOn1,l1?1:0);
 if(activeMesh)activeMesh.draw();if(!rideMode&&!climbing){drawPoints(paused?0:dt);drawVentEffects(now/1000,paused?0:dt,eye,dir);}
 if(rideMode){cageStatic.draw();if(gateMesh)gateMesh.draw()}
 else if(!climbing){
  if(drillMesh)drillMesh.draw();if(actorInfo?.rig)for(const person of actorInfo.rig)drawRigMiner(person,vp,eye,dir,station);drawYardMiners(vp,eye,dir,station,now/1000);if(dropMesh)dropMesh.free();dropMesh=makeDrips(now/1000).upload();dropMesh.draw();
  if(minerMesh||drillerMesh||dustMesh){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);if(minerMesh)minerMesh.draw();if(drillerMesh)drillerMesh.draw();if(dustMesh){gl.depthMask(false);dustMesh.draw();gl.depthMask(true)}gl.disable(gl.BLEND)}
 }
 if(now-hudClock>100){updateHUD();manwayUpdate();if(!climbing)drawMap();hudClock=now}frame++;requestAnimationFrame(render)
}

// The research collection is separate from the simulation's historical geometry.
const archiveData=JSON.parse($('archiveData').textContent);
const archiveTabs=['level','news','records','photos','plan'];
let historyOpen=false,historyTab='level',historyContext='',planScale=1,planMarker=null,planFit=1,planRoute=false;
function escHTML(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function sourceLink(url,label='Open original source ↗'){return url?'<a href="'+escHTML(url)+'" target="_blank" rel="noopener noreferrer">'+escHTML(label)+'</a>':''}
function nearHistoryFace(){return !!g.drills.find(d=>Math.hypot(player.x-d.x,player.z-d.z)<5.8)}
function activeHistoryContext(){return nearCage()?'shaft':nearHistoryFace()?'face':''}
function currentPlan(){return archiveData.plans[levels[current].level]}
function sourcePixel(x,z,plan=currentPlan()){
 const n=-z/.3048-plan.intercept[0],e=x/.3048-plan.intercept[1],a=plan.affine;
 return [a[0][0]*n+a[0][1]*e,a[1][0]*n+a[1][1]*e]
}
function historyPromptUpdate(){
 const btn=$('historyPrompt'),usable=started&&!paused&&!ride,ctx=usable?activeHistoryContext():'';
 btn.classList.toggle('hidden',!ctx);btn.classList.toggle('face',ctx==='face');
 if(ctx==='shaft')btn.innerHTML='<b>H</b> Shaft history';else if(ctx==='face')btn.innerHTML='<b>E</b> Learn about the working face';
 $('historyToggle').disabled=!usable;
}
function openHistory(tab='level',context=activeHistoryContext()){
 if(!started||paused||ride||historyOpen)return;
 historyOpen=true;historyContext=context;paused=true;keys.clear();walking=false;resetSteps();if(ac&&master)master.gain.setTargetAtTime(0,ac.currentTime,.07);
 if(document.pointerLockElement===scene)document.exitPointerLock();
 $('historyTitle').textContent='No. '+levels[current].level+' Level';
 $('historySubtitle').textContent=(context==='shaft'?'Main shaft · ':context==='face'?'Working face · ':'')+(levels[current].surveyPreview?'Walkthrough paused · 1930 survey trace':levels[current].upper?'Walkthrough paused · 1923 plan / 1926 elevations':'Walkthrough paused · 1924–26 reconstruction');
 $('historyDialog').classList.remove('hidden');
 renderHistory(tab);$('closeHistory').focus();updateHUD()
}
function closeHistory(){
 if(!historyOpen)return;
 $('historyDialog').classList.add('hidden');historyOpen=false;historyContext='';paused=false;keys.clear();walking=false;resetSteps();if(ac&&master)master.gain.setTargetAtTime(.66,ac.currentTime,.12);updateHUD();scene.focus()
}
function recCard(r){
 const levelText=r.levels.length?'No. '+r.levels.join(' / ')+' Level'+(r.levels.length>1?'s':''):'Mine-wide';
 const date=r.year<1924?' · Earlier history':r.year>1926?' · Later history':' · Reconstruction period';
 return '<article class="evidence"><div class="meta">'+escHTML(r.year+' · '+levelText+date)+'</div><h4>'+escHTML(r.title)+'</h4><p>'+escHTML(r.body)+'</p>'+(r.extract?'<blockquote>'+escHTML(r.extract)+'</blockquote>':'')+'<div class="source">'+escHTML(r.source)+(r.url?'<br>'+sourceLink(r.url,r.category==='news'?'Read the full Trove article ↗':'Read the source ↗'):'')+'</div><p class="note">'+escHTML(r.note)+'</p></article>'
}
function photoCard(p){
 return '<article class="evidence photo-card"><img src="'+archiveData.images[p.image]+'" alt="'+escHTML(p.alt)+'"><div class="photo-copy"><h4>'+escHTML(p.title)+'</h4><p>'+escHTML(p.caption)+'</p><p class="source">'+escHTML(p.credit)+'<br>'+sourceLink(p.url,'View the archive source ↗')+'</p></div></article>'
}
function renderHistory(tab){
 if(!archiveTabs.includes(tab))tab='level';
 historyTab=tab;
 archiveTabs.forEach(t=>$('hist-'+t).setAttribute('aria-selected',String(t===tab)));
 const content=$('historyContent'),num=levels[current].level,records=archiveData.records,upper=!!levels[current].upper;
 $('hist-plan').textContent=(upper||num===16)?'Traced plan':'Original survey plan';
 content.scrollTop=0;
 if(tab==='plan'){renderOriginalPlan();return}
 if(tab==='photos'){
  content.innerHTML='<h3>Historic photographs</h3><p class="archive-intro">Genuine archival images of Magnet’s workers and surface buildings. These are not generated miner portraits or photographs of the reconstructed underground face. No underground photo has been confirmed for this level.</p><div class="archive-grid">'+archiveData.photos.map(photoCard).join('')+'</div><p class="archive-note">For the undated photograph of the Magnet bagging-floor workers, <a href="https://www.mrt.tas.gov.au/mrtdoc/dominfo/download/ASR2013_02/AS32013_02.pdf#page=163" target="_blank" rel="noopener">see the original archival report</a> (Nic Haygarth collection, Appendix A-16). The photograph is not reproduced here because its rights have not been confirmed. The two published Weekly Courier images predate 1955; the period drill illustration is public domain as credited.</p>';
  return
 }
 if(tab==='level'){
  const local=records.filter(r=>r.levels.includes(num));
  let contextIntro=num===15?'No. 15 now includes an extended crosscut and two interconnected passage groups from MRT 762B, tied to numbered stations on the 1925 plan 0040_026. The date of 762B is not established.':num===16?'No. 16 is traced from the February 1930 composite survey. The shaft approach lies beyond the sheet; overlapping crosscuts have been interpreted. Pump house footprint from 40-07 (20 April 1929) is registered at the shaft; machinery and ceiling are representative. Stopes and connecting rise retain their separate interpretations.':upper?'This upper level is a selected interpretation of Nye’s 1923 composite drawing. Horizontal registration, overlapping junctions and shaft approaches are approximate; no unverified continuous route to Levels 1–3 is represented.':historyContext==='face'?'The drill station is a representative reconstruction; the reports below describe real work, but do not prove the drill stood at this spot.':historyContext==='shaft'?'The shaft and its landings are based on survey geometry; the reconstructed cage equipment is illustrative.':'Sources below explicitly name this level. Dates earlier or later than 1924–26 are identified.';
  let featured=historyContext?records.filter(r=>r.context===historyContext&&(r.levels.length===0||r.levels.includes(num))):[];
  let specific=local.filter(r=>!featured.includes(r));
  const contextTitle=historyContext==='face'?'Working face':historyContext==='shaft'?'The shaft':'Records for No. '+num;
  content.innerHTML='<h3>'+contextTitle+'</h3><p class="archive-intro">'+escHTML(contextIntro)+'</p>'+
   (featured.length?'<div class="archive-grid">'+featured.map(recCard).join('')+'</div>':'')+
   (featured.length&&specific.length?'<h3 style="margin-top:25px">Other records for No. '+num+'</h3>':'')+
   stopeHeightHistory(num)+(num===4?'<p class="archive-note"><strong>Nos. 3–4 stoped ground:</strong> the <a href="https://www.mrt.tas.gov.au/mrtdoc/ct_mineplan/0040_015/040_015.pdf" target="_blank" rel="noopener">1926 longitudinal section</a> shows main-lode stoping above No. 4; the <a href="https://www.mrt.tas.gov.au/mrtdoc/ct_mineplan/0040_017/040_017.pdf" target="_blank" rel="noopener">600 North cross-section</a> shows the dipping lode. Our database records a <a href="https://trove.nla.gov.au/newspaper/article/67522858" target="_blank" rel="noopener">1926 report</a> of the last stope below No. 3. This is a simplified representative chamber over the existing northern drive, not the exact named stope or a connection to No. 3.</p>':'')+([1,2].includes(num)?'<p class="archive-note"><strong>Upper-level stope study:</strong> Nye GSB33 Plate XXII supplies the approximate route, and the <a href="https://www.mrt.tas.gov.au/mrtdoc/ct_mineplan/0040_015/040_015.pdf" target="_blank" rel="noopener">1926 section</a> indicates stoped ground. The plotted chamber is illustrative, not a surveyed empty cavity. '+(num===1?'The <a href="https://trove.nla.gov.au/newspaper/article/39668119" target="_blank" rel="noopener">May 1898 report</a> records southern stoping.':'The database cites <a href="https://trove.nla.gov.au/newspaper/article/39669673" target="_blank" rel="noopener">June 1898 northern stoping</a>. The <a href="https://trove.nla.gov.au/newspaper/article/35476769" target="_blank" rel="noopener">February 1902 report</a> records 53 ft of opened lower stope length, not height; that individual location is not established.')+'</p>':'')+([9,10].includes(num)?'<p class="archive-note"><strong>Plan and section evidence:</strong> the chamber is an illustrative reconstruction over a selected existing drive, coordinated against the 1924 level plan and the main-lode hatching on the <a href="https://www.mrt.tas.gov.au/mrtdoc/ct_mineplan/0040_015/040_015.pdf" target="_blank" rel="noopener">1926 longitudinal section (MRT 040_015)</a>. It is not an identification of an individual numbered stope or proof of an empty cavity. '+(num===9?'The <a href="https://trove.nla.gov.au/newspaper/article/51606983" target="_blank" rel="noopener">July 1929 report</a> and <a href="https://trove.nla.gov.au/newspaper/article/51628436" target="_blank" rel="noopener">October 1929 report</a> name No. 2 S.C. fourth-floor workings; the latter identifies the main lode.':'The 1915 official injury return (No. 14, 1916, printed p. 42) and the 1928 reports document No. 1 stope, wing and leading workings; their individual locations are unresolved.')+'</p>':'')+(num===8?'<p class="archive-note"><strong>No. 8 chamber study:</strong> two hatched zones appear in MRT 0040_034 (1924) and 0040_045 page 1. The southern chamber lies over an existing centreline; the northern chamber has an explicitly estimated short approach. No historical height, width, open-void condition or connection to No. 7 is established. Timber stulls are illustrative.</p>':'')+([13,14,15,16].includes(num)?'<p class="archive-note"><strong>Stope reconstruction</strong> — MRT 040_030 (31 March 1933) documents longitudinal stope envelopes. The amber minimap areas are illustrative chamber locations, widths and heights over selected drive sections; exact registration and timber locations remain unresolved. '+(num===13?'The mapped drive ends near N208.6 m; the hatch floor starts near N212 m, so the short approach is estimated. ':num===16?'The separate No. 16 back-lode alignment is unresolved; it is not entered or reconstructed here. ':'')+'<br><strong>Timbering:</strong> P. B. Nye, <em>The Silver-Lead Deposits of the Waratah District</em>, Geological Survey Bulletin 33 (1923), printed p. 21, identifies eucalypt, celery-top pine, leatherwood and sassafras for mine timber in the district. Stulls are historically representative wall-to-wall supports; their placement here is illustrative, not recorded for these stopes.</p>':'')+(specific.length?'<div class="archive-grid">'+specific.map(recCard).join('')+'</div>':!local.length?'<p class="archive-intro">No level-specific incident or operating record has yet been selected for this level. Explore the mine-wide records and the original survey plan instead.</p>':'')+
   (historyContext==='shaft'?'<article class="evidence full" style="margin-top:15px"><h4>Original 1926 longitudinal section</h4><p>Surviving drawing MRT 0040_015 showing the relative arrangement of the workings and shaft. Levels 1–7 are included in the reconstruction from the 1923 plan; No. 16 is traced from MRT 040_014 (1930); elevation and shaft approach remain approximate.</p><img class="section-image" src="'+archiveData.images.section+'" alt="Original 1926 Magnet Mine longitudinal section"><p class="note">Magnet Mine longitudinal section 0040_015 from Mineral Resources Tasmania ©State of Tasmania. Scan resized; released under CC BY Australia 3.0.</p></article>':'')+
   ((upper||num===16)?'<p class="archive-note">Select <a href="#" id="viewOriginalLink">Traced plan</a> to view your approximate position on our interpreted map. Exact incident coordinates are not claimed.</p>':'<p class="archive-note">Select <a href="#" id="viewOriginalLink">Original survey plan</a> to locate yourself on the actual historical drawing. Exact incident coordinates are not claimed.</p>');
  $('viewOriginalLink').onclick=e=>{e.preventDefault();renderHistory('plan')};
  return
 }
 let list=records.filter(r=>r.category===tab);
 // Prioritise the level in the source, then mine-wide records, then other levels.
 const rank=r=>r.levels.includes(num)?0:r.levels.length===0?1:2;
 list=list.slice().sort((a,b)=>rank(a)-rank(b)||a.year-b.year);
 content.innerHTML='<h3>'+(tab==='news'?'Trove newspaper records':'Mining reports and records')+'</h3><p class="archive-intro">'+(tab==='news'?'Short historical extracts and summaries with links to the original digitised articles.':'Official reports, company records and catalogues with their dates and sources.')+' Records specific to your present level appear first, followed by mine-wide records and other levels.</p><div class="archive-grid">'+list.map(recCard).join('')+'</div><p class="archive-note">This is a curated starter collection drawn from the Magnet History research register and original source checks. Source dates describe the historical records, not necessarily the year of the 3D scene.</p>'
}
function renderOriginalPlan(){
 const p=currentPlan(),num=levels[current].level,xy=sourcePixel(player.x,player.z,p);
 planMarker=[clamp(xy[0],0,p.width),clamp(xy[1],0,p.height)];planScale=1;planRoute=false;
 const lines=levels[current].lines.map(l=>'<polyline points="'+l.points.map(q=>sourcePixel(q[0],-q[1],p).map(n=>n.toFixed(1)).join(',')).join(' ')+'" fill="none" stroke="#016a81" stroke-width="4.5" '+(l.inferred?'stroke-dasharray="10 8" ':'')+'stroke-linejoin="round" stroke-linecap="round" opacity=".79"/>').join('');
 const outside=xy[0]<0||xy[0]>p.width||xy[1]<0||xy[1]>p.height;
 $('historyContent').innerHTML='<h3>No. '+num+' Level · original survey</h3><p class="archive-intro">MRT '+escHTML(p.ref)+' · '+escHTML(p.date)+' · original orientation preserved. The red marker uses the same local survey grid as the traced 3D passages.</p><div class="plan-tools"><button id="planFit">Fit plan</button><button id="planCentre">Centre on me</button><button id="planOut" aria-label="Zoom out">−</button><button id="planIn" aria-label="Zoom in">+</button><span id="zoomValue">100%</span><label class="toggle"><input id="planRoute" type="checkbox">Show traced passages</label></div><div id="planViewport" class="plan-viewport" tabindex="0" aria-label="Scrollable historical survey plan"><div class="plan-canvas" id="planCanvas"><img src="'+p.image+'" alt="Original Magnet Mine survey plan No. '+num+', MRT '+escHTML(p.ref)+'" draggable="false"><svg id="traceOverlay" viewBox="0 0 '+p.width+' '+p.height+'" aria-hidden="true" class="hidden">'+lines+'</svg><div id="planPin" class="plan-pin" style="left:'+(100*planMarker[0]/p.width)+'%;top:'+(100*planMarker[1]/p.height)+'%"><span>You are here</span></div></div></div><div class="plan-note"><span>'+(outside?'Position outside the scan bounds; marker clipped.':'Red dot = approximate current position; blue lines = selected digitised routes (optional).')+'</span><span>Scroll to pan · zoom for plan detail</span></div><p class="archive-note">Original scan from Mineral Resources Tasmania, supplied Magnet mine maps archive. Overlay is approximate; manually digitised centrelines, local grid calibration and level heights are not a modern survey. Not for physical navigation. Magnet Mine level plans 8–15 from Mineral Resources Tasmania ©State of Tasmania. Scans resized and position overlay added. Released under <a href="https://creativecommons.org/licenses/by/3.0/au/" target="_blank" rel="noopener">CC BY Australia 3.0</a>.</p>';
 if(p.upper){
   const hc=$('historyContent');
   hc.querySelector('h3').textContent='No. '+num+' Level · traced reconstruction';
   hc.querySelector('.archive-intro').textContent='Nye, Geological Survey Bulletin 33 (1923), Plates XXII / XXV · new diagram drawn from selected routes. Overlapping lines and shaft connections limit accuracy. The historical scan itself is not reproduced.';
   hc.querySelector('img').alt='Interpreted plan of No. '+num+' Level';
   hc.querySelector('.archive-note').textContent='Source: P. B. Nye, Geological Survey Bulletin No. 33, 1923, Plate XXII (plan of workings, PDF p. 209), Plate XXV (transverse section, PDF p. 210); level elevations from MRT 0040_015 (1926). Dashed brown lines indicate approximate shaft approaches. The red dot indicates a position in the model only. Not for physical navigation.';
 }
 if(num===15){const hc=$('historyContent');hc.querySelector('.archive-intro').textContent='0040_026 (1925): earlier shaft and crosscut plan. The extended No. 15 routes come from MRT 762B, tied at numbered stations 1501 and 1502. The blue route overlay includes passages not fully drawn on the earlier sheet. The diagram below distinguishes the two sources.';const det=document.createElement('details');det.style.marginTop='20px';const sum=document.createElement('summary');sum.textContent='No. 15 — reconstructed survey diagram';det.append(sum);const img=document.createElement('img');img.src='https://magnethistory.com.au/mine-walkthrough/assets/plan-15-762b-trace.svg';img.alt='North-up reconstruction from 0040_026 and 762B';img.style.cssText='width:100%;display:block;margin:12px auto';det.append(img);hc.append(det);}
 if(num===16){const hc=$('historyContent');hc.querySelector('h3').textContent='No. 16 Level · traced survey plan';hc.querySelector('img').alt='North-up interpreted plan of No. 16 Level';hc.querySelector('.archive-intro').textContent='MRT 040_014 · surveyed 14–15 February 1930. This independently drawn north-up trace shows selected routes; brown dashed sections are interpreted. The red dot indicates your approximate position.';hc.querySelector('.archive-note').textContent='Source: Mineral Resources Tasmania, 040_014. Original survey scan not reproduced. The shaft approach and overlapping sections are interpreted, and elevation comes from earlier sections. Pump house footprint added from 40-07 (April 1929); machinery and exact registration approximate. Not for physical navigation.';}
 if(stopeStudy){const p=$('historyContent').querySelector('.archive-intro');p.textContent+=' Separate stope study: this position is illustrative; no verified connection to the standard level.';}
 const vp=$('planViewport');
 planFit=Math.max(.05,Math.min(Math.max(50,vp.clientWidth-4)/p.width,Math.max(220,Math.min(500,window.innerHeight*.50||500))/p.height));
 function fit(){setPlanZoom(1,false)}
 $('planFit').onclick=fit;$('planCentre').onclick=()=>setPlanZoom(Math.max(2.2,planScale),true);
 $('planIn').onclick=()=>setPlanZoom(planScale*1.5,true);$('planOut').onclick=()=>setPlanZoom(planScale/1.5,true);
 $('planRoute').onchange=e=>{planRoute=e.target.checked;$('traceOverlay').classList.toggle('hidden',!planRoute)};
 fit()
}
function setPlanZoom(scale,centre){
 const p=currentPlan(),vp=$('planViewport'),canvas=$('planCanvas');
 planScale=clamp(scale,1,Math.max(4,Math.min(9,1.35/planFit)));
 const w=Math.round(p.width*planFit*planScale),h=Math.round(p.height*planFit*planScale);
 canvas.style.width=w+'px';canvas.style.height=h+'px';$('zoomValue').textContent=Math.round(planScale*100)+'%';
 if(centre){vp.scrollLeft=Math.max(0,planMarker[0]*w/p.width-vp.clientWidth/2);vp.scrollTop=Math.max(0,planMarker[1]*h/p.height-vp.clientHeight/2)}
 else{vp.scrollLeft=0;vp.scrollTop=0}
 $('planOut').disabled=planScale<=1.001
}
function historyKeys(e){
 if(!historyOpen)return false;
 if(e.code==='Escape'||e.code==='KeyH'){e.preventDefault();closeHistory();return true}
 // Tab focus stays within the archive, and arrow keys scroll rather than drive the player.
 if(e.code==='Tab'){const focus=[...$('historyDialog').querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),[tabindex="0"]')].filter(x=>x.offsetParent!==null);const first=focus[0],last=focus[focus.length-1];if(e.shiftKey&&document.activeElement===first){last?.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===last){first?.focus();e.preventDefault()}}
 return true
}
$('historyToggle').onclick=()=>openHistory();
$('historyPrompt').onclick=()=>openHistory('level',activeHistoryContext());
$('closeHistory').onclick=closeHistory;
archiveTabs.forEach(t=>$('hist-'+t).onclick=()=>renderHistory(t));

spawn(levels.findIndex(l=>l.level===4),true);requestAnimationFrame(render);





