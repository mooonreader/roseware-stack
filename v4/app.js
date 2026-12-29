import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SKYF as SKYF4,MILKF,SEAF,M2U as U1M} from './js/glsl.js?v=1798545048';
import {createWeather} from './js/weather.js?v=1798545048';
import {createLife,NAMES} from './js/life.js?v=1798545048';
import {createAir,BOATS} from './js/air.js?v=1798545048';
import {createSound} from './js/sound.js?v=1798545048';
import {setupText,scramble} from './js/motion.js?v=1798545048';
setupText();
try{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE=matchMedia('(pointer:fine)').matches;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const damp=(a,b,l,dt)=>a+(b-a)*(1-Math.exp(-l*dt));
const LABEL=['The stack','Six layers','Power & Cooling','Servers & Storage','Virtualization','Network','Communications','Security','Data & AI','Every atoll','Malé','By the numbers','Our clients','Kuda Villingili','Plan, build, run','Kulhudhuffushi','Partners & awards','Find your site','Talk to us'],N=LABEL.length;
const C_SEC=7,C_DIG=8,C_AT=9,C_ML=10,C_AIR=11,C_CITY=12,C_KV=13,C_REEF=14,C_KH=15,C_SKY=16,C_FIND=17,C_TALK=18;

/* ---------- renderer ---------- */
const canvas=$('#gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
if(!renderer.getContext())throw new Error('no gl');
const DPR=Math.min(devicePixelRatio||1,FINE?1.75:1.5);
renderer.setPixelRatio(DPR);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const TIER=FINE&&!/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)&&Math.min(screen.width,screen.height)>700?2:1;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0a0506);scene.fog=new THREE.FogExp2(0x0a0506,.016);
const camera=new THREE.PerspectiveCamera(34,innerWidth/innerHeight,.1,500);
const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(new RoomEnvironment(renderer),.04).texture;
scene.add(new THREE.HemisphereLight(0xffeeee,0x200506,.35));
const key=new THREE.DirectionalLight(0xfff1ec,2.1);key.position.set(9,16,11);scene.add(key);
const rim=new THREE.DirectionalLight(0xff3a2c,3.2);rim.position.set(-12,5,-9);scene.add(rim);
const fl=new THREE.PointLight(0xff2a1c,0,16,1.6);scene.add(fl);

/* ---------- shared uniforms & helpers ---------- */
const uT={value:0};
const RED=new THREE.Color(0xff2f24);
const RB=(w,h,d,r=.07,s=3)=>new RoundedBoxGeometry(w,h,d,s,r);
const add=(p,g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o};
const HASH='float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}';
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const ledMat=(gx,gy,a)=>new THREE.ShaderMaterial({uniforms:{uT,uA:a,uG:{value:new THREE.Vector2(gx,gy)}},vertexShader:VS,
 fragmentShader:`uniform float uT,uA;uniform vec2 uG;varying vec2 vUv;${HASH}
 void main(){vec2 g=vUv*uG;vec2 id=floor(g);vec2 f=fract(g)-.5;float r=h(id);float on=step(.5,h(id+floor(uT*(.6+r*4.)+r*9.)));
 float led=smoothstep(.3,.12,length(f*vec2(1.,uG.y/uG.x*.35+1.)));vec3 c=mix(vec3(1.,.13,.08),vec3(1.,.92,.88),step(.82,r));
 vec3 col=vec3(.025,.016,.017)+c*led*on*(.35+uA*3.2);gl_FragColor=vec4(col,1.);}`});
const flowMat=(a,speed,rep,axis=0,col=RED)=>new THREE.ShaderMaterial({uniforms:{uT,uA:a,uS:{value:speed},uR:{value:rep},uX:{value:axis},uC:{value:col}},vertexShader:VS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 fragmentShader:`uniform float uT,uA,uS,uR,uX;uniform vec3 uC;varying vec2 vUv;
 void main(){float x=mix(vUv.x,vUv.y,uX);float p=fract(x*uR-uT*uS);float pl=smoothstep(0.,.03,p)*smoothstep(.16,.03,p);
 vec3 col=uC*(.12+uA*.25+pl*(.6+uA*5.));gl_FragColor=vec4(col,.25+pl*.75);}`});

/* ---------- procedural textures ---------- */
const pcb=seed=>{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,1024);
 let s=seed*7919+13;const r=()=>(s=(s*16807)%2147483647)/2147483647;g.lineCap=g.lineJoin='round';
 for(let k=0;k<120;k++){let x=Math.round(r()*40)*25+12,y=Math.round(r()*40)*25+12;const a=.18+r()*.7;g.strokeStyle=`rgba(255,255,255,${a})`;g.lineWidth=r()<.15?5:2.2;g.beginPath();g.moveTo(x,y);
  const n=2+(r()*4|0);for(let j=0;j<n;j++){const st=(1+(r()*5|0))*25,d=r();if(d<.35)x+=(r()<.5?-1:1)*st;else if(d<.7)y+=(r()<.5?-1:1)*st;else{const sx=r()<.5?-1:1,sy=r()<.5?-1:1;x+=sx*st;y+=sy*st}g.lineTo(x,y)}
  g.stroke();g.fillStyle=`rgba(255,255,255,${a+.2})`;g.beginPath();g.arc(x,y,5,0,7);g.fill()}
 for(let k=0;k<6;k++){const x=80+r()*780,y=80+r()*780,w=60+r()*120,hh=40+r()*90;g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2;g.strokeRect(x,y,w,hh);for(let q=0;q<w;q+=14){g.fillStyle='rgba(255,255,255,.7)';g.fillRect(x+q+4,y-8,5,8);g.fillRect(x+q+4,y+hh,5,8)}}
 g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=3;g.strokeRect(24,24,976,976);g.setLineDash([6,10]);g.strokeRect(44,44,936,936);
 const t=new THREE.CanvasTexture(c);t.anisotropy=renderer.capabilities.getMaxAnisotropy();t.colorSpace=THREE.SRGBColorSpace;return t};
const callTex=()=>{const c=document.createElement('canvas');c.width=640;c.height=400;const g=c.getContext('2d');
 const gr=g.createLinearGradient(0,0,0,400);gr.addColorStop(0,'rgba(255,60,50,.35)');gr.addColorStop(1,'rgba(255,60,50,.08)');g.fillStyle=gr;g.fillRect(0,0,640,400);
 for(let k=0;k<4;k++){const x=20+(k%2)*305,y=20+Math.floor(k/2)*165;g.strokeStyle=k===1?'rgba(255,255,255,.95)':'rgba(255,255,255,.35)';g.lineWidth=k===1?4:2;g.beginPath();g.roundRect(x,y,295,150,14);g.stroke();
  g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(x+147,y+62,26,0,7);g.fill();g.beginPath();g.ellipse(x+147,y+150,58,40,0,Math.PI,0);g.fill()}
 [270,320,370].forEach((x,i)=>{g.fillStyle=i===1?'#ff3b30':'rgba(255,255,255,.6)';g.beginPath();g.arc(x,370,16,0,7);g.fill()});
 for(let y=0;y<400;y+=4){g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,y,640,1)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
const tvTex=()=>{const c=document.createElement('canvas');c.width=768;c.height=432;const g=c.getContext('2d');
 const gr=g.createLinearGradient(0,0,768,432);gr.addColorStop(0,'rgba(255,70,55,.55)');gr.addColorStop(1,'rgba(120,10,10,.25)');g.fillStyle=gr;g.fillRect(0,0,768,432);
 g.fillStyle='rgba(255,255,255,.85)';g.font='700 46px -apple-system, Inter, sans-serif';g.fillText('Welcome',40,80);if(window.__logo)g.drawImage(window.__logo.white,488,44,240,48);g.font='500 22px -apple-system, Inter, sans-serif';g.fillStyle='rgba(255,255,255,.6)';g.fillText('Channel guide',40,116);
 for(let k=0;k<5;k++){const y=150+k*52;g.fillStyle=k===1?'rgba(255,255,255,.9)':'rgba(255,255,255,.22)';g.fillRect(40,y,90,36);for(let q=0;q<3;q++){g.fillStyle=k===1&&q===0?'rgba(255,59,48,.95)':'rgba(255,255,255,'+(.12+q*.05)+')';g.fillRect(146+q*196,y,184,36)}}
 for(let y=0;y<432;y+=4){g.fillStyle='rgba(0,0,0,.16)';g.fillRect(0,y,768,1)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};

/* ---------- materials ---------- */
const EQc=()=>new THREE.MeshPhysicalMaterial({color:0xd9d0ce,roughness:.42,metalness:.08,clearcoat:.5,clearcoatRoughness:.35,envMapIntensity:.55});
const DKc=()=>new THREE.MeshPhysicalMaterial({color:0x2a2122,roughness:.3,metalness:.7,clearcoat:.5,envMapIntensity:1.1});
const slabGeo=RB(8,.5,8,.16,4),stripGeo=RB(8.07,.045,8.07,.18,3),topGeo=new THREE.PlaneGeometry(7.5,7.5);

/* ---------- layers ---------- */
const LAY=[];
const mkLayer=i=>{const g=new THREE.Group(),a={value:.6};
 const sm=new THREE.MeshPhysicalMaterial({color:0x1e1718,roughness:.32,metalness:.65,clearcoat:1,clearcoatRoughness:.22,envMapIntensity:.4});
 const slab=add(g,slabGeo,sm);slab.userData.L=i;
 const tm=new THREE.MeshStandardMaterial({color:0x100a0b,roughness:.55,metalness:.4,emissive:0xff2418,emissiveMap:pcb(i+1),emissiveIntensity:.5});
 const top=add(g,topGeo,tm,0,.252,0);top.rotation.x=-Math.PI/2;top.userData.L=i;
 const em=new THREE.MeshBasicMaterial({color:RED.clone()});add(g,stripGeo,em,0,0,0);
 const under=add(g,new THREE.PlaneGeometry(8.4,8.4),new THREE.MeshBasicMaterial({color:0xff2a1c,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}),0,-.27,0);under.rotation.x=Math.PI/2;
 const eq=new THREE.Group();eq.position.y=.25;g.add(eq);
 const EQ=EQc(),DK=DKc();
 scene.add(g);const L={g,a,sm,tm,em,eq,EQ,DK,slab,top,under,act:.6,tick:null,y:0,drop:0};LAY.push(L);return L};

/* Power */
{const L=mkLayer(0),{eq,EQ,DK,a}=L,fans=[];
 for(let j=0;j<4;j++){const x=-2.75+j*1.12;add(eq,RB(1,1.8,.9),j===3?DK:EQ,x,.9,-2.3);const bar=ledMat(1,14,a);add(eq,new THREE.PlaneGeometry(.14,1.3),bar,x+.3,.95,-2.3+.452);
  add(eq,new THREE.PlaneGeometry(.42,.22),ledMat(3,1,a),x-.2,1.55,-2.3+.452)}
 [[2.25,-1.95],[2.25,.35]].forEach(([x,z])=>{add(eq,RB(1.7,1.2,1.7),EQ,x,.6,z);const grill=add(eq,new THREE.CircleGeometry(.62,40),DK,x,1.205,z);grill.rotation.x=-Math.PI/2;
  const ring=add(eq,new THREE.TorusGeometry(.64,.045,10,48),new THREE.MeshBasicMaterial({color:RED.clone().multiplyScalar(2)}),x,1.22,z);ring.rotation.x=Math.PI/2;
  const bl=new THREE.Group();bl.position.set(x,1.26,z);for(let q=0;q<5;q++){const b=add(bl,new THREE.BoxGeometry(1.08,.025,.16),EQ);b.rotation.y=q/5*Math.PI;b.rotation.x=.25}eq.add(bl);fans.push(bl)});
 add(eq,RB(3.6,.55,1.05),DK,-1.15,.28,1.25);for(let q=0;q<8;q++)add(eq,new THREE.BoxGeometry(.06,.3,1.07),new THREE.MeshBasicMaterial({color:RED.clone().multiplyScalar(1.2)}),-2.7+q*.44,.33,1.25);
 const fm=flowMat(a,.55,3);[[[-2.4,.05,-1.8],[-2.4,.05,-.2],[-1.6,.05,.6]],[[.6,.05,-1.8],[1.2,.05,-.9],[1.4,.05,-1.9]],[[-1.2,.05,1.85],[0,.05,2.7],[2.25,.05,2.7],[2.25,.05,1.25]],[[1.4,.05,.35],[.4,.05,.3],[-.2,.05,.7]]].forEach(p=>add(eq,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>V(...q))),64,.05,8),fm));
 L.tick=(dt,act)=>fans.forEach((f,k)=>f.rotation.y+=dt*(2+act*14)*(k?1:-1))}
/* Servers */
{const L=mkLayer(1),{eq,EQ,DK,a}=L,led=ledMat(4,26,a),led2=ledMat(10,3,a);
 for(let j=0;j<6;j++){const x=-2.6+j*.92;add(eq,RB(.86,2.3,1.15,.05),DK,x,1.15,-.9);add(eq,new THREE.PlaneGeometry(.68,2.05),led,x,1.17,-.9+.578);add(eq,new THREE.BoxGeometry(.78,.03,1.0),new THREE.MeshBasicMaterial({color:RED.clone().multiplyScalar(1.4)}),x,2.32,-.9)}
 for(let j=0;j<4;j++){const x=-2.6+j*.92;add(eq,RB(.86,2.0,1.15,.05),DK,x,1,1.75);add(eq,new THREE.PlaneGeometry(.68,1.78),led,x,1.02,1.75+.578)}
 add(eq,RB(1.75,.95,1.15),EQ,2.05,.48,1.75);add(eq,new THREE.PlaneGeometry(1.5,.55),led2,2.05,.5,1.75+.578);
 const fm=flowMat(a,.8,4);[[[-2.6,2.33,-.9],[-1.5,3.1,.4],[-.75,2.05,1.75]],[[1.9,2.33,-.9],[2.3,2.8,.5],[2.05,1.0,1.75]],[[-.75,2.33,-.9],[0,3.4,.4],[.9,2.05,1.75]]].forEach(p=>add(eq,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>V(...q))),64,.035,8),fm))}
/* Virtualization */
{const L=mkLayer(2),{eq,EQ,DK,a}=L,H=[[-2.2,-1.5],[2.15,-1.35],[0,1.9]],rings=[];
 H.forEach(([x,z])=>{add(eq,RB(1.75,.62,1.75),EQ,x,.31,z);add(eq,new THREE.PlaneGeometry(1.4,.16),ledMat(12,1,a),x,.34,z+.877);
  const r=add(eq,new THREE.TorusGeometry(1.08,.025,8,64),new THREE.MeshBasicMaterial({color:RED.clone().multiplyScalar(2.2),transparent:true}),x,.75,z);r.rotation.x=Math.PI/2;rings.push(r)});
 const n=45,vm=new THREE.InstancedMesh(RB(.3,.3,.3,.05,2),new THREE.MeshPhysicalMaterial({color:0xffffff,emissive:0xff3226,emissiveIntensity:.35,roughness:.25,metalness:.1,clearcoat:1}),n);eq.add(vm);
 const P=[...Array(n)].map((_,j)=>({h:j%3,q:Math.floor(j/3),a:j*2.399,r:1.2+(j*.37%1)*.7,y:.9+(j*.53%1)*1.6,s:.6+(j*.71%1)*.8}));
 const fm=flowMat(a,.5,2);[[0,1],[1,2],[2,0]].forEach(([p,q])=>{const A=V(H[p][0],.6,H[p][1]),B=V(H[q][0],.6,H[q][1]),M=A.clone().add(B).multiplyScalar(.5);M.y=1.6;add(eq,new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A,M,B),48,.03,8),fm)});
 const o=new THREE.Object3D();
 L.tick=(dt,act,t)=>{const k=clamp((act-.3)/.7);P.forEach((p,j)=>{const [hx,hz]=H[p.h],ang=p.a+t*.35*p.s;
  const ox=hx+Math.cos(ang)*p.r,oz=hz+Math.sin(ang)*p.r,oy=p.y+Math.sin(t*p.s+j)*.15;
  const c=p.q%3,rw=Math.floor(p.q/3),gx=hx+(c-1)*.4,gz=hz,gy=.95+rw*.4;
  o.position.set(lerp(ox,gx,k),lerp(oy,gy,k),lerp(oz,gz,k));o.rotation.set(t*.5*(1-k)+j,t*.4*(1-k),0);o.scale.setScalar(.8+k*.25);o.updateMatrix();vm.setMatrixAt(j,o.matrix)});vm.instanceMatrix.needsUpdate=true;
  rings.forEach((r,j)=>{const s=1+((t*.5+j/3)%1)*.35;r.scale.set(s,s,s);r.material.opacity=.4+act*.6})}}
/* Network */
{const L=mkLayer(3),{eq,EQ,DK,a}=L,waves=[];
 add(eq,RB(3.8,.34,1.05),DK,0,.17,-2.35);add(eq,new THREE.PlaneGeometry(3.4,.16),ledMat(28,1,a),0,.18,-2.35+.527);
 [[-2.2,1.9],[2.2,1.9]].forEach(([x,z])=>{add(eq,RB(2,.3,.85),EQ,x,.15,z);add(eq,new THREE.PlaneGeometry(1.7,.13),ledMat(16,1,a),x,.16,z+.427)});
 add(eq,new THREE.CylinderGeometry(.045,.045,1.3,12),DK,0,.65,.55);add(eq,new THREE.CylinderGeometry(.38,.42,.12,40),EQ,0,1.36,.55);
 for(let k=0;k<4;k++){const w=add(eq,new THREE.TorusGeometry(.45,.018,8,64),new THREE.MeshBasicMaterial({color:RED.clone().multiplyScalar(2.5),transparent:true,depthWrite:false}),0,1.38,.55);w.rotation.x=Math.PI/2;waves.push(w)}
 const fm=flowMat(a,1.1,3),fw=flowMat(a,1.4,4,0,new THREE.Color(1,.85,.82));
 [[[-1.2,.34,-2.35],[-2.2,1.6,-.4],[-2.2,.3,1.55]],[[1.2,.34,-2.35],[2.2,1.6,-.4],[2.2,.3,1.55]],[[0,.34,-2.25],[0,1.1,-.9],[0,1.3,.4]]].forEach(p=>add(eq,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>V(...q))),64,.04,8),fm));
 [[[1.9,.17,-2.55],[3.3,.1,-3],[4.15,0,-3.3],[4.4,-2.5,-3.4]],[[-1.9,.17,-2.55],[-3.3,.1,-3],[-4.15,0,-3.3],[-4.4,-2.5,-3.4]],[[-2.9,.15,2.3],[-3.6,.1,3],[-4.15,0,3.4],[-4.35,-2.5,3.5]]].forEach(p=>add(eq,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>V(...q))),64,.035,8),fw));
 L.tick=(dt,act,t)=>waves.forEach((w,k)=>{const p=((t*.55+k/4)%1);w.scale.setScalar(1+p*5);w.material.opacity=(1-p)*(.25+act*.85)})}
/* Unified communications */
{const L=mkLayer(4),{eq,EQ,DK,a}=L,holo=[];
 add(eq,RB(3.1,1.85,.1,.04),DK,-.6,1.45,-2.65);const tvM=new THREE.MeshBasicMaterial({map:tvTex(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:new THREE.Color(1.5,1.5,1.5)});
 add(eq,new THREE.PlaneGeometry(2.9,1.63),tvM,-.6,1.45,-2.59);add(eq,new THREE.CylinderGeometry(.05,.05,.55,10),DK,-.6,.28,-2.65);
 const ct=callTex();[[2.25,1.75,-.5,-.55],[-2.45,1.55,1.15,.65]].forEach(([x,y,z,r])=>{const m=new THREE.MeshBasicMaterial({map:ct,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,color:new THREE.Color(1.4,1.4,1.4)});
  const p=add(eq,new THREE.PlaneGeometry(1.75,1.1),m,x,y,z);p.rotation.y=r;holo.push(p);
  add(eq,new THREE.CylinderGeometry(.22,.26,.08,32),EQ,x,.04,z);const cone=add(eq,new THREE.CylinderGeometry(.85,.2,y-.5,32,1,true),new THREE.MeshBasicMaterial({color:0xff3b30,transparent:true,opacity:.07,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),x,(y-.5)/2+.08,z);cone.rotation.y=r;holo.push(cone)});
 [[.9,1.7],[1.85,2.35],[-.5,2.5]].forEach(([x,z])=>{add(eq,RB(.62,.12,.46,.03),EQ,x,.06,z);add(eq,new THREE.PlaneGeometry(.3,.16),ledMat(1,1,a),x,.125,z-.05).rotation.x=-Math.PI/2.4});
 const NP=120,wp=new Float32Array(NP*3),wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.BufferAttribute(wp,3));
 const wl=new THREE.Line(wg,new THREE.LineBasicMaterial({color:RED.clone().multiplyScalar(3)}));wl.position.set(.3,.95,.6);eq.add(wl);
 const voice=[];for(let k=0;k<3;k++){const r=add(eq,new THREE.RingGeometry(.3,.33,64),new THREE.MeshBasicMaterial({color:RED.clone().multiplyScalar(2),transparent:true,side:THREE.DoubleSide,depthWrite:false}),.3,.03,.6);r.rotation.x=-Math.PI/2;voice.push(r)}
 L.tick=(dt,act,t)=>{for(let k=0;k<NP;k++){const x=(k/(NP-1)-.5)*3.2,e=Math.sin(k/(NP-1)*Math.PI);wp[k*3]=x;wp[k*3+1]=e*(.08+act*.3)*(Math.sin(k*.35+t*7)*.6+Math.sin(k*.11-t*3.3)*.4)*(.6+.4*Math.sin(t*1.7));wp[k*3+2]=0}wg.attributes.position.needsUpdate=true;
  holo.forEach((p,k)=>{p.material.opacity=(k%2?.07:.75+act*.25)*(RM?1:(.92+Math.random()*.08))});voice.forEach((r,k)=>{const p=((t*.6+k/3)%1);r.scale.setScalar(1+p*6);r.material.opacity=(1-p)*(.2+act*.8)})}}

/* ---------- data, applications and AI: a layer of light above the stack ---------- */
const DIG=new THREE.Group();scene.add(DIG);let digA=0;const digS=[];
const digPanel=(title,draw,ang)=>{const c=document.createElement('canvas');c.width=640;c.height=420;const g=c.getContext('2d'),tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
 const m=new THREE.MeshBasicMaterial({map:tx,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,color:new THREE.Color(1.5,1.45,1.45)}),q=new THREE.Mesh(new THREE.PlaneGeometry(2.5,1.64,12,1),m);
 {const p=q.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-p.getX(i)*p.getX(i)*.13)}DIG.add(q);
 digS.push({q,m,ang,paint:t=>{g.clearRect(0,0,640,420);g.fillStyle='rgba(255,60,45,.10)';g.beginPath();g.roundRect(4,4,632,412,26);g.fill();g.strokeStyle='rgba(255,130,115,.75)';g.lineWidth=3;g.stroke();g.fillStyle='#fff';g.font='700 34px -apple-system,Inter,sans-serif';g.fillText(title,32,58);g.fillStyle='rgba(255,120,105,.9)';g.fillRect(32,76,54,4);draw(g,t);tx.needsUpdate=true}})};
digPanel('Cloud ERP',(g,t)=>{['Finance','Supply','People','Projects'].forEach((n,i)=>{const y=128+i*66,v=.35+.5*(.5+.5*Math.sin(t*.6+i*1.7));g.fillStyle='rgba(255,235,232,.85)';g.font='500 24px -apple-system,Inter,sans-serif';g.fillText(n,32,y);g.fillStyle='rgba(255,255,255,.14)';g.fillRect(170,y-17,430,18);g.fillStyle='#ff5a48';g.fillRect(170,y-17,430*v,18)})},-.95);
digPanel('AI & Analytics',(g,t)=>{g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=2;for(let i=0;i<5;i++){g.beginPath();g.moveTo(32,120+i*62);g.lineTo(608,120+i*62);g.stroke()}[['#ff6a55',1,5],['rgba(255,225,220,.85)',1.7,3]].forEach(([c,f,w],k)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(let x=0;x<=576;x+=8){const y=260-Math.sin(x*.012*f+t*.8+k)*52-Math.sin(x*.031+t*1.3)*20-x*.1;x?g.lineTo(32+x,y):g.moveTo(32,y)}g.stroke()})},-.3);
digPanel('Digital Government',(g,t)=>{for(let i=0;i<4;i++){const y=112+i*74,k=(t*.35+i*.25)%1;g.fillStyle='rgba(255,255,255,.08)';g.beginPath();g.roundRect(32,y,576,58,14);g.fill();g.fillStyle=k>.55?'#5fe08a':'#ffb35a';g.beginPath();g.arc(66,y+29,9,0,7);g.fill();g.fillStyle='rgba(255,240,238,.9)';g.font='500 23px -apple-system,Inter,sans-serif';g.fillText(['Licence renewal','Tax filing','Customs entry','Citizen ID check'][i],96,y+37);g.textAlign='right';g.fillStyle='rgba(255,220,215,.65)';g.fillText(k>.55?'Approved':'In review',586,y+37);g.textAlign='left'}},.35);
digPanel('Smart Buildings',(g,t)=>{for(let y=0;y<5;y++)for(let x=0;x<9;x++){const on=Math.sin(x*2.3+y*4.1+Math.floor(t*.7)*1.3)>-.1;g.fillStyle=on?'rgba(255,170,110,.9)':'rgba(255,255,255,.1)';g.fillRect(36+x*64,112+y*56,46,38)}},1);
const digPts=(()=>{const n=760,p=new Float32Array(n*3),r=new Float32Array(n);for(let i=0;i<n;i++){const y=1-i/(n-1)*2,q=Math.sqrt(1-y*y),a=i*2.39996;p.set([Math.cos(a)*q,y,Math.sin(a)*q],i*3);r[i]=Math.random()}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aR',new THREE.BufferAttribute(r,1));
 const m=new THREE.ShaderMaterial({uniforms:{uT,uA:{value:0},uPx:{value:DPR}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute float aR;uniform float uT,uA,uPx;varying float vB;void main(){vec3 d=normalize(position);float w=sin(d.x*5.+uT*1.3)*sin(d.y*4.-uT*.9)*sin(d.z*6.+uT*.7);vec3 p=position*(1.25+w*.16)+position*(1.-uA)*(2.5+aR*6.);vec4 mv=modelViewMatrix*vec4(p,1.);vB=(.35+.9*smoothstep(-.2,.7,w)+step(.94,aR)*2.)*uA;gl_PointSize=(1.6+aR*2.2+step(.94,aR)*2.)*uPx*(16./-mv.z);gl_Position=projectionMatrix*mv;}',fragmentShader:'varying float vB;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.,.16,.1),vec3(1.,.72,.6),clamp(vB*.45,0.,1.))*vB*smoothstep(.5,.1,d)*1.5,1.);}'});const o=new THREE.Points(g,m);DIG.add(o);return o})();
const digCore=new THREE.Mesh(new THREE.IcosahedronGeometry(.46,3),new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,.7,.5),transparent:true}));DIG.add(digCore);
const digRings=[1.75,2.05].map((r,k)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(r,.012,6,160),new THREE.MeshBasicMaterial({color:new THREE.Color(2.4,.5,.4),transparent:true}));m.rotation.x=1.2+k*.5;DIG.add(m);return m});
const digFM=flowMat({value:0},.9,3,0,new THREE.Color(1,.35,.25));const digStr=[...Array(14)].map((_,i)=>{const a=i/14*6.283,r=2.2+(i%3)*.65,x=Math.cos(a)*r,z=Math.sin(a)*r,m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x,-4.1,z),V(x*.98,-2.4,z*.98),V(x*.5,-.9,z*.5),V(0,-.2,0)]),40,.02,5),digFM);DIG.add(m);return m});
let digP=0;const digUpdate=(dt,rdt,t,w,topY)=>{digA=damp(digA,w,4.5,rdt);DIG.visible=digA>.01;if(!DIG.visible)return;const e=digA*digA*(3-2*digA);DIG.position.y=topY+4.35;digPts.material.uniforms.uA.value=e;digPts.rotation.y=t*.12;digCore.scale.setScalar(e*(1+Math.sin(t*2.2)*.05));digRings.forEach((r,k)=>{r.scale.setScalar(.6+e*.4);r.material.opacity=e;r.rotation.z=t*(.3-k*.55)});digFM.uniforms.uA.value=e*1.2;
 digS.forEach((s,k)=>{const q=clamp(digA*1.7-k*.17),z=q*q*(3-2*q),a=s.ang-.72+Math.sin(t*.14)*.12;s.q.position.set(Math.sin(a)*3.75,.15+Math.sin(t*.7+k)*.09+(1-z)*-1.4,Math.cos(a)*3.75);s.q.rotation.set(0,a,0);s.q.scale.setScalar(.6+z*.4);s.m.opacity=z*.92});if((digP-=dt)<0){digP=.09;digS.forEach(s=>s.paint(t))}};

/* risers, shield, scan */
const risers=[[-4.25,-4.25],[4.25,-4.25],[-4.25,4.25],[4.25,4.25]].map(([x,z])=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,1,6,1,true),flowMat({value:.6},.35,3,1));m.position.set(x,0,z);scene.add(m);return m});
const shieldU={uT,uA:{value:0},uScan:{value:0},uHit:{value:new THREE.Vector3(0,-99,0)},uHA:{value:0}};
const shield=new THREE.Mesh(new THREE.BoxGeometry(10.4,1,10.4),new THREE.ShaderMaterial({uniforms:shieldU,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
 vertexShader:'varying vec3 vW;varying vec3 vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform float uT,uA,uScan,uHA;uniform vec3 uHit;varying vec3 vW;varying vec3 vN;${HASH}
 float hd(vec2 p){p=abs(p);return max(dot(p,normalize(vec2(1.,1.73))),p.x);}
 vec4 hc(vec2 uv){vec2 r=vec2(1.,1.73),hh=r*.5;vec2 a=mod(uv,r)-hh,b=mod(uv-hh,r)-hh;vec2 gv=dot(a,a)<dot(b,b)?a:b;return vec4(gv,uv-gv);}
 void main(){vec3 n=abs(vN);vec2 q=n.y>.5?vW.xz:(n.x>.5?vW.zy:vW.xy);q*=1.5;vec4 c=hc(q);float d=.5-hd(c.xy);
  float edge=smoothstep(.05,.0,d);float fill=step(.93,h(c.zw+floor(uT*2.+h(c.zw)*7.)));
  float band=exp(-pow((vW.y-uScan)*1.6,2.));float fr=pow(1.-abs(dot(normalize(cameraPosition-vW),normalize(vN))),2.5);
  vec3 col=vec3(1.,.16,.1)*(edge*(.35+band*2.6)+fill*.18+band*.22+fr*.5);
  float hd=length(vW-uHit),hg=exp(-hd*hd*.8)*uHA,hr=exp(-pow(hd-fract(uT*.65)*2.8,2.)*9.)*exp(-hd*.5)*uHA;col+=vec3(1.,.24,.15)*(edge*(hg*2.+hr*1.3)+hg*.1+hr*.05);gl_FragColor=vec4(col*uA,1.);}`}));
scene.add(shield);
const scan=new THREE.Mesh(new THREE.PlaneGeometry(10.4,10.4),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,.2,.12),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));scan.rotation.x=-Math.PI/2;scene.add(scan);
const nodes=[];for(let k=0;k<8;k++){const m=new THREE.Mesh(new THREE.SphereGeometry(.1,16,16),new THREE.MeshBasicMaterial({color:new THREE.Color(3,.5,.4),transparent:true}));scene.add(m);nodes.push(m)}

/* floor */
const floorU={uT,uG:{value:1}};
const floor=new THREE.Mesh(new THREE.PlaneGeometry(400,400),new THREE.ShaderMaterial({uniforms:floorU,
 vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`uniform float uT,uG;varying vec3 vW;
 float grid(vec2 p,float s){vec2 g=abs(fract(p/s-.5)-.5)/fwidth(p/s);return 1.-min(min(g.x,g.y),1.);}
 void main(){vec2 p=vW.xz;float d=length(p);float fade=exp(-d*.03);
  vec3 col=vec3(.039,.02,.023);col+=vec3(.55,.09,.07)*grid(p,1.)*.07*fade*fade+vec3(1.,.16,.1)*grid(p,5.)*.13*fade;
  col+=vec3(1.,.14,.08)*uG*exp(-d*.22)*.22;
  float rr=mod(uT*5.,70.);col+=vec3(1.,.2,.15)*exp(-pow(d-rr,2.)*.4)*fade*.25;
  gl_FragColor=vec4(col,1.);}`}));
floor.rotation.x=-Math.PI/2;floor.position.y=-1.4;scene.add(floor);
{key.castShadow=true;const ms=TIER>1?2048:1024;key.shadow.mapSize.set(ms,ms);const c=key.shadow.camera;c.left=-9;c.right=9;c.top=10;c.bottom=-8;c.near=2;c.far=50;key.shadow.bias=-.0004;key.shadow.normalBias=.03;key.shadow.radius=3;
 const shp=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:.55,depthWrite:false}));shp.rotation.x=-Math.PI/2;shp.position.y=-1.39;shp.receiveShadow=true;shp.renderOrder=1;scene.add(shp)}

/* dust */
{const n=FINE?1600:900,p=new Float32Array(n*3),s=new Float32Array(n);for(let i=0;i<n;i++){p[i*3]=(Math.random()-.5)*70;p[i*3+1]=Math.random()*30-2;p[i*3+2]=(Math.random()-.5)*70;s[i]=.5+Math.random()*1.6}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aS',new THREE.BufferAttribute(s,1));
 scene.add(new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{uT,uPx:{value:DPR}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  vertexShader:'attribute float aS;uniform float uT,uPx;varying float vA;void main(){vec3 p=position;p.y+=mod(uT*.25*aS,30.);if(p.y>28.)p.y-=30.;p.x+=sin(uT*.2+position.z)*.6;vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=aS*uPx*(26./-mv.z);vA=smoothstep(70.,6.,-mv.z)*smoothstep(1.,4.,-mv.z);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);gl_FragColor=vec4(vec3(1.,.5,.45)*1.4,a*a*vA*.55);}'})))}

/* ---------- brand marks ---------- */
const LG=window.__logo;let logoT=null;
if(LG){const tex=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t};
 const tR=tex(LG.red),tW=tex(LG.white),asp=LG.h/LG.w;logoT={tR,tW,asp};
 const decal=(t,w,col,op)=>new THREE.Mesh(new THREE.PlaneGeometry(w,w*asp),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:op,color:col,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:true}));
 const f1=decal(tR,12.5,new THREE.Color(1.5,1.5,1.5),.6);f1.rotation.x=-Math.PI/2;f1.position.set(0,-1.385,7.4);scene.add(f1);
 const f2=decal(tR,12.5,new THREE.Color(1.5,1.5,1.5),.42);f2.rotation.x=-Math.PI/2;f2.rotation.z=Math.PI;f2.position.set(0,-1.385,-7.4);scene.add(f2);
 const glow=new THREE.Color(2.4,2.4,2.4);
 {const d=decal(tR,2,glow,.95);d.position.set(0,0,4.004);LAY[0].g.add(d)}
 {const d=decal(tR,2,glow,.95);d.position.set(0,0,4.004);LAY[3].g.add(d)}
 {const d=decal(tR,2,glow,.95);d.position.set(4.004,0,0);d.rotation.y=Math.PI/2;LAY[2].g.add(d)}
 {const eq=LAY[1].eq,wc=new THREE.Color(1.5,1.5,1.5);for(let j=0;j<6;j++){const d=decal(tW,.55,wc,.9);d.position.set(-2.6+j*.92,2.248,-.9+.582);eq.add(d)}
  const sd=decal(tW,1.5,wc,.85);sd.position.set(-2.6-.436,1.15,-.9);sd.rotation.set(0,-Math.PI/2,Math.PI/2);eq.add(sd);
  const ar=decal(tW,.7,wc,.9);ar.position.set(2.05,.865,1.75+.582);eq.add(ar)}
 {const d=decal(tW,.58,new THREE.Color(1.4,1.4,1.4),.9);d.position.set(.51,1.25,-2.3+.456);LAY[0].eq.add(d)}}
/* ---------- post ---------- */
const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:TIER>1?4:0}));composer.setPixelRatio(DPR);
const rp=new RenderPass(scene,camera);composer.addPass(rp);
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.62,.42,.92);
/* no invalid pixel may reach the glow pass, where it would spread */
composer.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:VS,fragmentShader:'uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);bool bad=!(c.r>=0.&&c.r<1e4)||!(c.g>=0.&&c.g<1e4)||!(c.b>=0.&&c.b<1e4);gl_FragColor=bad?vec4(0.,0.,0.,1.):vec4(min(c.rgb,vec3(60.)),1.);}'}));composer.addPass(bloom);
composer.addPass(new OutputPass());
const fin=new ShaderPass({uniforms:{tDiffuse:{value:null},uT,uF:{value:0},uK:{value:0},uAb:{value:.007},uGr:{value:.05},uR:{value:new THREE.Vector2(1,1)}},vertexShader:VS,
 fragmentShader:`uniform sampler2D tDiffuse;uniform float uT,uF,uAb,uK,uGr;uniform vec2 uR;varying vec2 vUv;${HASH}
 void main(){vec2 d=vUv-.5;float r2=dot(d,d);vec2 o=d*r2*uAb*4.;vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
  c*=1.-r2*(uGr<.03?.6:1.25);c+=(h(vUv*uR+fract(uT*7.)*91.)-.5)*uGr;c+=vec3(1.,.3,.25)*uF*.35*(1.-r2*2.);if(uGr<.03){float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.2);c=mix(c,c*c*(3.-2.*c),.3);}c*=1.-uK;gl_FragColor=vec4(c,1.);}`});
composer.addPass(fin);

/* ---------- keyframes ---------- */
const G=[.92,2.75,2.9,2.9,2.9,2.9,2.9,1.02,1.02];
let KF=[],posC,tgtC,mobile=false;
const build=()=>{mobile=innerWidth/innerHeight<.85||innerWidth<760;KF=[];
 const k=(p,t,sx,sy,act,sh)=>KF.push({p:V(...p),t:V(...t),sx,sy,act,sh});
 k([15.5,9.6,19],[0,2.1,0],.15,0,[.5,.5,.5,.5,.5],0);
 k([-16,15,19.5],[0,5.7,0],-.19,0,[.55,.55,.55,.55,.55],0);
 for(let i=0;i<5;i++){const cy=i*2.9+.5,s=i%2?-1:1,act=[.06,.06,.06,.06,.06];act[i]=1;k([s*12.6,cy+6,13.6],[0,cy+.5,0],s*.215,0,act,0)}
 k([13.5,7.2,-14],[0,2.5,0],.2,0,[.42,.42,.42,.42,.42],1);
 k([-12.6,9.4,15.6],[0,6.1,0],-.2,0,[.34,.34,.34,.34,.5],0);
 if(mobile)KF.forEach((f,i)=>{f.p.sub(f.t).multiplyScalar(i>=2&&i<=6?1.85:1.45).add(f.t);f.sx=0;f.sy=i>=2&&i<=6?.27:.2});
 posC=new THREE.CatmullRomCurve3(KF.map(f=>f.p),false,'centripetal');tgtC=new THREE.CatmullRomCurve3(KF.map(f=>f.t),false,'centripetal')};

/* ---------- DOM: rail, scroller ---------- */
const PER=1.35;
const scroller=$('#scroller');
const dotsEl=$('#dots');dotsEl.innerHTML=LABEL.map((l,i)=>`<button data-go="${i}" aria-label="${l}"><i></i></button>`).join('');
const dotBtns=$$('#dots button'),navBtns=$$('.gnav nav button'),chaps=$$('.chap');
scroller.innerHTML=LABEL.map((l,c)=>`<i class="snap" style="top:${c*PER*100}vh"></i>`).join('');
const maxScroll=()=>Math.max(1,document.documentElement.scrollHeight-innerHeight);
let ANCH=[];const measure=()=>{const mx=maxScroll();ANCH=$$('#scroller .snap').map(e=>Math.min(e.offsetTop,mx))};
const progU=()=>{const y=scrollY;if(ANCH.length<N)measure();if(y<=ANCH[0])return 0;for(let c=0;c<N-1;c++){if(y<ANCH[c+1]){const s=ANCH[c+1]-ANCH[c];return c+(s>0?clamp((y-ANCH[c])/s):0)}}return N-1};
let curC=0,navT=0,stableC=0,pAnim=0,pLock=0,wAcc=0,wLast=0,settleT=0,gId=0,gTrig=-1,lastDy=0,decN=0,lastTrigT=0,wTrigP=-1e9,jumpOn=false,jumpK=0;
const tween=y1=>{cancelAnimationFrame(pAnim);pAnim=0;const y0=scrollY,d=y1-y0;const now=performance.now();if(Math.abs(d)<1){pLock=now+200;jumpOn=false;return}
 if(RM){window.scrollTo(0,y1);pLock=now+250;jumpOn=false;return}const ch=Math.abs(d)/Math.max(1,innerHeight*PER),T=Math.min(2400,1350+Math.max(0,ch-1)*240+Math.min(1,ch)*250);pLock=now+T+120;
 const st=n=>{const k=Math.min(1,(n-now)/T),e=.28*k*k*(3-2*k)+.72*(1-Math.pow(1-k,4));window.scrollTo(0,y0+d*e);pAnim=k<1?requestAnimationFrame(st):0;if(k>=1)jumpOn=false};pAnim=requestAnimationFrame(st)};
const curNav=()=>pAnim?navT:Math.round(progU());
const go=c=>{c=clamp(Math.round(c),0,N-1);jumpOn=Math.abs(c-progU())>1.2;navT=c;measure();tween(ANCH[c]||0)};
/* paging: one gesture, one chapter */
addEventListener('wheel',e=>{if(e.ctrlKey)return;const t=e.target;if(t&&t.closest&&t.closest('select,textarea,input'))return;e.preventDefault();
 const now=e.timeStamp||performance.now(),dy=e.deltaMode===1?e.deltaY*16:e.deltaMode===2?e.deltaY*innerHeight:e.deltaY;if(Math.abs(dy)<Math.abs(e.deltaX))return;
 /* one gesture = one chapter; a fresh gesture is accepted at once, even mid-glide, while trackpad inertia tails are ignored */
 const gap=now-wLast,ady=Math.abs(dy);
 if(gap>650||(gap>180&&ady>=lastDy&&ady>=4)||(decN>=3&&ady>lastDy*1.8&&ady>8)){gId++;wAcc=0;decN=0}else if(ady<lastDy)decN++;else if(ady>lastDy)decN=0;
 lastDy=ady;wLast=now;if(gTrig===gId)return;
 wAcc+=dy;if(Math.abs(wAcc)>=12&&now-lastTrigT>220){const d=wAcc>0?1:-1;wAcc=0;gTrig=gId;lastTrigT=now;wTrigP=performance.now();go(curNav()+d)}},{passive:false});
let tch=null;
addEventListener('touchstart',e=>{if(e.touches.length!==1){tch=null;return}const t=e.touches[0];tch={x:t.clientX,y:t.clientY,done:false,el:e.target}},{passive:true});
addEventListener('touchmove',e=>{if(!tch||e.touches.length!==1)return;const t=e.touches[0],dx=t.clientX-tch.x,dy=t.clientY-tch.y;if(tch.el&&tch.el.closest&&tch.el.closest('select'))return;
 if(Math.abs(dy)>Math.abs(dx)*1.1){if(e.cancelable)e.preventDefault();if(!tch.done&&Math.abs(dy)>26&&performance.now()-wTrigP>300){tch.done=true;wTrigP=performance.now();go(curNav()+(dy<0?1:-1))}}},{passive:false});
addEventListener('touchend',()=>{tch=null},{passive:true});addEventListener('touchcancel',()=>{tch=null},{passive:true});
addEventListener('scroll',()=>{if(pAnim)return;clearTimeout(settleT);settleT=setTimeout(()=>{if(pAnim||tch)return;const u=progU(),r=Math.round(u);if(Math.abs(u-r)>.003)go(r);else stableC=r},220)},{passive:true});
document.addEventListener('click',e=>{const a=e.target.closest('[data-go]');if(a){e.preventDefault();go(+a.dataset.go)}});
$('#prevB').addEventListener('click',()=>go(curNav()-1));$('#nextB').addEventListener('click',()=>go(curNav()+1));
addEventListener('keydown',e=>{const tg=e.target&&e.target.tagName;if(tg==='SELECT'||tg==='INPUT'||tg==='TEXTAREA'||e.metaKey||e.ctrlKey||e.altKey)return;
 if(['ArrowDown','PageDown','ArrowRight'].includes(e.key)||(e.key===' '&&!e.shiftKey)){e.preventDefault();go(curNav()+1)}
 else if(['ArrowUp','PageUp','ArrowLeft'].includes(e.key)||(e.key===' '&&e.shiftKey)){e.preventDefault();go(curNav()-1)}
 else if(e.key==='Home'){e.preventDefault();go(0)}else if(e.key==='End'){e.preventDefault();go(N-1)}});

/* ---------- pointer ---------- */
const ptr={x:innerWidth/2,y:innerHeight/2,nx:0,ny:0,moved:false};let drag=null,yawOff=0,pitchOff=0,hoverL=-1;
addEventListener('pointermove',e=>{ptr.x=e.clientX;ptr.y=e.clientY;ptr.nx=e.clientX/innerWidth*2-1;ptr.ny=-(e.clientY/innerHeight)*2+1;ptr.moved=true;ptr.rip=true;
 if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.m=Math.max(drag.m,Math.abs(dx)+Math.abs(dy));yawOff=drag.yo-dx*.006;pitchOff=clamp(drag.po+dy*.003,-.35,.35)}},{passive:true});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;ptr.tap={x:e.clientX/innerWidth*2-1,y:-(e.clientY/innerHeight)*2+1};drag={x:e.clientX,y:e.clientY,m:0,yo:yawOff,po:pitchOff}});
let mode=0,exTap=null,curU=0;
const tapAt=(x,y)=>{nd.set(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(nd,camera);if(mode===0){const h=ray.intersectObjects(hitObjs,false);if(h.length)go(h[0].object.userData.L+2)}else if(exTap)exTap()};
addEventListener('pointerup',e=>{if(drag&&drag.m<8&&e.target===canvas)tapAt(e.clientX,e.clientY);drag=null});
addEventListener('pointercancel',()=>{drag=null});addEventListener('blur',()=>{drag=null});
if(FINE)$$('.mag').forEach(el=>{el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();el.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.25}px,${(e.clientY-r.top-r.height/2)*.3}px)`});el.addEventListener('pointerleave',()=>{el.style.transition='transform .6s cubic-bezier(.16,1,.3,1)';el.style.transform='';setTimeout(()=>el.style.transition='',600)})});
const ray=new THREE.Raycaster(),nd=new THREE.Vector2();const hitObjs=LAY.flatMap(L=>[L.slab,L.top]);

/* ---------- resize ---------- */
let pr=DPR;
const resize=()=>{const w=innerWidth,h=innerHeight;renderer.setPixelRatio(pr);composer.setPixelRatio(pr);renderer.setSize(w,h,false);composer.setSize(w,h);camera.aspect=w/h;fin.uniforms.uR.value.set(w*pr,h*pr);
 bloom.strength=mobile?.55:.62;scroller.style.height=((N-1)*PER*100+100)+'vh';build();requestAnimationFrame(()=>{measure();if(!pAnim&&ANCH.length===N)window.scrollTo(0,ANCH[stableC])})};
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,250));resize();measure();
const perf={acc:0,n:0,cool:3};
const perfTick=rdt=>{if(rdt>.2||document.hidden)return;perf.acc+=rdt;perf.n++;perf.cool-=rdt;if(perf.n<45||perf.cool>0)return;const avg=perf.acc/perf.n;perf.acc=0;perf.n=0;
 if(avg>1/38&&pr>1){pr=Math.max(1,pr-.25);perf.cool=2.5;resize()}else if(avg<1/57&&pr<DPR){pr=Math.min(DPR,pr+.25);perf.cool=8;resize()}};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('#lost').classList.add('show')});

/* ---------- intro ---------- */
let introT=RM?1:0,started=RM,landed=[0,0,0,0,0],flash=0,shake=0;
window.__start=()=>{started=true};
const bounce=x=>{const n=7.5625,d=2.75;if(x<1/d)return n*x*x;if(x<2/d)return n*(x-=1.5/d)*x+.75;if(x<2.5/d)return n*(x-=2.25/d)*x+.9375;return n*(x-=2.625/d)*x+.984375};
const dw=f=>{const x=clamp((f-.14)/.72);return x*x*x*(x*(x*6-15)+10)};

/* ================= OCEAN WORLD ================= */
const GEO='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';
const AT=[["haa-alif","Haa Alif",165.6,37.3,22.3,19.4,50,17],["haa-dhaalu","Haa Dhaalu",154.1,71.1,29.9,27.5,37,20],["shaviyani","Shaviyani",173.7,97,19.3,20.4,42,17],["noonu","Noonu",188.2,122.6,19.2,19.7,82,16],["raa","Raa",158,137.4,15.3,26.4,98,26],["lhaviyani","Lhaviyani",203,167.7,17.9,28.9,60,20],["baa","Baa",164.6,180,20.1,26.9,98,42],["male","Malé",204.1,251.7,7.7,7.9,13,0],["kaafu","Kaafu",205.9,240.1,20,41,194,69],["alif-alif","Alif Alif",153.4,251,17.1,25.6,39,33],["alif-dhaalu","Alif Dhaalu",151.8,288.2,16.2,23.6,62,52],["vaavu","Vaavu",205.3,300.1,24.5,31.1,49,36],["faafu","Faafu",158.5,328.6,14.3,15.8,17,17],["meemu","Meemu",204.3,346.4,16.2,21.9,55,21],["dhaalu","Dhaalu",158.6,356.2,13,18.5,56,16],["thaa","Thaa",174.4,393.1,24,20.7,71,18],["laamu","Laamu",196.5,424.8,18.6,18.9,78,8],["gaafu-alif","Gaafu Alif",186.2,524.6,27.7,24,85,24],["gaafu-dhaalu","Gaafu Dhaalu",186.5,550.1,28.2,17.6,155,10],["fuvahmulah","Fuvahmulah",197.8,601,6.6,7.2,1,1],["addu","Addu",176.7,627.4,11.6,10.1,25,4]];
const OX=190,OZ=330,wp=(x,y,h=0)=>V(x-OX,h,y-OZ);
const latOf=y=>4.18-(y-251.7)/78.2,lonOf=x=>73.51+(x-204.1)/77;
const hav=(a,b,c,d)=>{const r=Math.PI/180,x=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742*Math.asin(Math.sqrt(x))};
const ISL=[],REEF=[];
{const bin=atob(GEO),B=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)B[i]=bin.charCodeAt(i);let p=0;
 const s8=()=>{const v=B[p++];return v>127?v-256:v};
 const pt=pr=>{if(!pr||B[p]===128){p++;const x=(B[p]<<8|B[p+1])/50,y=(B[p+2]<<8|B[p+3])/50;p+=4;return[x,y]}const dx=s8()/10,dy=s8()/10;return[pr[0]+dx,pr[1]+dy]};
 let pr=null;AT.forEach((h,k)=>{for(let i=0;i<h[6];i++){pr=pt(pr);ISL.push({k,x:pr[0],y:pr[1],a:B[p]/40,b:B[p+1]/40,r:B[p+2]/255*Math.PI});p+=3}});
 AT.forEach((h,k)=>{for(let r=0;r<h[7];r++){const n=B[p++];let q=null;const P=[];for(let i=0;i<n;i++){q=pt(q);P.push(q)}REEF.push({k,P})}})}
const I_MALE=467,I_HULHU=474,I_VILI=470,I_KV=487,I_KH=77;
Object.assign(ISL[I_KV],{a:.26,b:.11});
const POP=new Set([I_MALE,I_HULHU,I_VILI,I_KH]);
const AIX=Object.fromEntries(AT.map((h,k)=>[h[0],k]));
const PROJ=[
 {n:'Fenaka Corporation Limited',y:2025,at:'male',w:'Design, Supply, Installation, Configuration, and Migration',t:['Network Infrastructure','Threat Protection','Server, Storage and Business Continuity']},
 {n:'Maldives Inland Revenue Authority',y:2021,at:'male',w:'Design, Supply, Installation, Configuration, and Migration',t:['Cybersecurity Advisory','Threat Protection']},
 {n:'Kudavillingili Resorts Maldives',y:2021,at:'kaafu',w:'Design, Supply, Installation & Configuration',t:['Network Infrastructure','Unified Communications','Threat Protection','Server, Storage and Business Continuity','Desktop and Server Virtualization']},
 {n:'Kulhudhuffushi Regional Hospital',y:2025,at:'haa-dhaalu',w:'Design, Supply, Installation, Configuration, and Migration',t:['Network Infrastructure','Threat Protection','Server, Storage and Business Continuity','Desktop and Server Virtualization']}];
const PINS=[{i:I_MALE,label:'Malé · head office · 2 projects',hq:1},{i:I_KV,label:'Kuda Villingili · 1 project'},{i:I_KH,label:'Kulhudhuffushi · 1 project'}];
const isP=i=>wp(ISL[i].x,ISL[i].y);

const oScene=new THREE.Scene();
/* ---------- live sky over Malé: real sun and moon (after SunCalc / Meeus, low precision) ---------- */
const SUN=V(-.8,.075,-.33).normalize(),SUNT=SUN.clone(),MOON=V(0,1,0),KEY=SUN.clone();
const RAD=Math.PI/180,MLAT=4.1755,MLON=73.5093;
const jd=ms=>ms/86400000-.5+2440588-2451545;
const raDec=(l,b)=>{const e=RAD*23.4397;return[Math.atan2(Math.sin(l)*Math.cos(e)-Math.tan(b)*Math.sin(e),Math.cos(l)),Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(l))]};
const sunEq=d=>{const M=RAD*(357.5291+.98560028*d),C=RAD*(1.9148*Math.sin(M)+.02*Math.sin(2*M)+.0003*Math.sin(3*M)),L=M+C+RAD*102.9372+Math.PI;const [ra,dec]=raDec(L,0);return{ra,dec,dist:149598000}};
const moonEq=d=>{const L=RAD*(218.316+13.176396*d),M=RAD*(134.963+13.064993*d),F=RAD*(93.272+13.22935*d),l=L+RAD*6.289*Math.sin(M),b=RAD*5.128*Math.sin(F);const [ra,dec]=raDec(l,b);return{ra,dec,dist:385001-20905*Math.cos(M)}};
const horiz=(d,c)=>{const phi=RAD*MLAT,H=RAD*(280.16+360.9856235*d)+RAD*MLON-c.ra;const alt=Math.asin(Math.sin(phi)*Math.sin(c.dec)+Math.cos(phi)*Math.cos(c.dec)*Math.cos(H)),az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(phi)-Math.tan(c.dec)*Math.cos(phi))+Math.PI;return{alt,az}};
/* world axes: +x east, -z north, +y up */
const dirW=(o,v)=>v.set(Math.cos(o.alt)*Math.sin(o.az),Math.sin(o.alt),-Math.cos(o.alt)*Math.cos(o.az));
const QS=new URLSearchParams(location.search);
const T0=(()=>{const q=QS.get('t');if(!q)return Date.now();let m=q.match(/^(\d{1,2})(?::(\d{2}))?$/);if(m){const n=new Date(Date.now()+5*3600e3);n.setUTCHours(+m[1],+(m[2]||0),0,0);return n.getTime()-5*3600e3}const p=Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(q)?q:q+'+05:00');return isFinite(p)?p:Date.now()})();
const TSPD=clamp(+(QS.get('speed')||1),0,5000),TSTART=performance.now();
let tOff=0,tGoal=0;const skyNow=()=>T0+tOff+(performance.now()-TSTART)*TSPD;
/* jump the clock with a short time-lapse: the sun really crosses the sky */
const mvtTo=(h,m=0)=>{const n=skyNow()-tOff,d=new Date(n+5*3600e3);d.setUTCHours(h,m,0,0);return d.getTime()-5*3600e3-n};
const setClock=k=>{tGoal=k==='day'?mvtTo(10,40):k==='sunset'?mvtTo(17,50):k==='night'?mvtTo(20,50):0};
const astro=ms=>{const d=jd(ms),s=sunEq(d),m=moonEq(d),sh=horiz(d,s),mh=horiz(d,m);mh.alt+=RAD*.017/Math.tan(Math.max(mh.alt,-.02)+RAD*10.26/(Math.max(mh.alt,-.02)+RAD*5.1));
 const phi=Math.acos(Math.sin(s.dec)*Math.sin(m.dec)+Math.cos(s.dec)*Math.cos(m.dec)*Math.cos(s.ra-m.ra)),inc=Math.atan2(s.dist*Math.sin(phi),m.dist-s.dist*Math.cos(phi)),ang=Math.atan2(Math.cos(s.dec)*Math.sin(s.ra-m.ra),Math.sin(s.dec)*Math.cos(m.dec)-Math.cos(s.dec)*Math.sin(m.dec)*Math.cos(s.ra-m.ra));
 return{sun:sh,moon:mh,frac:(1+Math.cos(inc))/2,phase:.5+.5*inc*(ang<0?-1:1)/Math.PI}};
const phaseName=p=>['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'][Math.round(p*8)%8];
/* palette keyed on solar elevation (degrees) */
const C3=(r,g,b)=>new THREE.Color(r,g,b);
const PAL=[
 {e:-90,bl:1,bt:0.9,zen:C3(.0016,.003,.011),mid:C3(.004,.007,.02),hor:C3(.012,.02,.042),glow:C3(0,0,0),fog:C3(.012,.018,.034),key:C3(.55,.66,.95),hs:C3(.09,.12,.22),hg:C3(.006,.018,.026),hi:.6,amb:.1,star:1,night:1,exp:1.02,cl:C3(.05,.06,.1),tint:C3(.02,.04,.1),aw:.2},
 {e:-14,bl:1,bt:0.9,zen:C3(.0016,.003,.011),mid:C3(.004,.007,.02),hor:C3(.012,.02,.042),glow:C3(0,0,0),fog:C3(.012,.018,.034),key:C3(.55,.66,.95),hs:C3(.09,.12,.22),hg:C3(.006,.018,.026),hi:.6,amb:.1,star:1,night:1,exp:1.02,cl:C3(.05,.06,.1),tint:C3(.02,.04,.1),aw:.2},
 {e:-7,bl:1,bt:0.9,zen:C3(.004,.007,.026),mid:C3(.02,.024,.07),hor:C3(.13,.07,.13),glow:C3(.25,.08,.06),fog:C3(.05,.035,.07),key:C3(.6,.62,.9),hs:C3(.12,.11,.24),hg:C3(.008,.025,.035),hi:.55,amb:.17,star:.6,night:.95,exp:1.04,cl:C3(.18,.12,.2),tint:C3(.1,.05,.1),aw:.5},
 {e:-2,bl:1,bt:0.9,zen:C3(.012,.016,.05),mid:C3(.12,.05,.14),hor:C3(.75,.24,.14),glow:C3(.8,.32,.15),fog:C3(.2,.09,.14),key:C3(1,.6,.42),hs:C3(.38,.26,.45),hg:C3(.02,.12,.14),hi:.62,amb:.5,star:.12,night:.75,exp:1.06,cl:C3(.75,.42,.42),tint:C3(.3,.08,.04),aw:.75},
 {e:3.5,bl:1,bt:0.9,zen:C3(.028,.022,.07),mid:C3(.2,.05,.14),hor:C3(1,.3,.14),glow:C3(1,.42,.18),fog:C3(.29,.13,.21),key:C3(1,.84,.72),hs:C3(.6,.42,.62),hg:C3(.02,.2,.24),hi:.65,amb:1,star:0,night:.4,exp:1.05,cl:C3(1,.62,.55),tint:C3(.3,.08,.04),aw:.75},
 {e:9,bl:0.8,bt:0.95,zen:C3(.05,.12,.3),mid:C3(.32,.32,.42),hor:C3(.95,.55,.32),glow:C3(1,.6,.32),fog:C3(.45,.38,.38),key:C3(1,.88,.72),hs:C3(.55,.6,.75),hg:C3(.05,.25,.28),hi:.7,amb:1.2,star:0,night:.1,exp:1,cl:C3(1,.86,.76),tint:C3(.22,.12,.05),aw:.45},
 {e:20,bl:0.55,bt:1.05,zen:C3(.05,.18,.5),mid:C3(.24,.42,.72),hor:C3(.55,.66,.8),glow:C3(.9,.85,.75),fog:C3(.5,.6,.72),key:C3(1,.96,.9),hs:C3(.55,.7,.95),hg:C3(.08,.3,.32),hi:.75,amb:1.3,star:0,night:0,exp:.92,cl:C3(1,1,1),tint:C3(.05,.12,.16),aw:.15},
 {e:90,bl:0.5,bt:1.08,zen:C3(.035,.15,.48),mid:C3(.2,.4,.74),hor:C3(.5,.64,.8),glow:C3(.9,.88,.82),fog:C3(.48,.6,.74),key:C3(1,.98,.94),hs:C3(.55,.72,.98),hg:C3(.08,.32,.34),hi:.78,amb:1.35,star:0,night:0,exp:.9,cl:C3(1,1,1),tint:C3(.05,.12,.16),aw:.1}];
const P0={};for(const k in PAL[0])P0[k]=PAL[0][k] instanceof THREE.Color?PAL[0][k].clone():PAL[0][k];
const palAt=e=>{let i=0;while(i<PAL.length-2&&e>PAL[i+1].e)i++;const a=PAL[i],b=PAL[i+1],f=clamp((e-a.e)/(b.e-a.e)),k=f*f*(3-2*f);for(const n in a){if(n==='e')continue;if(a[n] instanceof THREE.Color)P0[n].copy(a[n]).lerp(b[n],k);else P0[n]=a[n]+(b[n]-a[n])*k}return P0};
const WX=createWeather({scene:oScene,uT,TIER,RM});
const skyU={...WX.U,uSun:{value:SUN},uZen:{value:C3(0,0,0)},uMid:{value:C3(0,0,0)},uHor:{value:C3(0,0,0)},uGlow:{value:C3(0,0,0)},uDisc:{value:0},uStar:{value:0},uAw:{value:.75},uMoon:{value:MOON},uMoonV:{value:0},uMoonF:{value:1},uSunT:{value:SUNT}};
const SKYF=SKYF4;
const MWU={uGal:{value:WX.GAL},uMw:{value:0}};
const skyMat=new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,
 vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:SKYF+MILKF+'uniform vec3 uKeyL;varying vec3 vD;void main(){vec3 d=normalize(vD);if(d.y>-.14)d.y=max(d.y,.004);vec3 c=sky(d);if(uMw>.002&&d.y>0.)c+=milky(d);vec4 k=cloudAt(d,uKeyL,1.);c=mix(c,k.rgb,k.a);gl_FragColor=vec4(c,1.);}'});
Object.assign(skyMat.uniforms,MWU,{uKeyL:{value:KEY}});WX.addStars(skyU);
const skyM=new THREE.Mesh(new THREE.SphereGeometry(1200,48,24),skyMat);skyM.frustumCulled=false;skyM.renderOrder=-1;oScene.add(skyM);
const envS=new THREE.Scene();envS.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),skyMat));
oScene.fog=new THREE.FogExp2(0x4a2236,.0011);
const sunL=new THREE.DirectionalLight(0xffd6b8,2.6);sunL.position.copy(SUN).multiplyScalar(100);oScene.add(sunL);oScene.add(sunL.target);
sunL.castShadow=true;{const ms=TIER>1?4096:1024;sunL.shadow.mapSize.set(ms,ms);sunL.shadow.bias=-.0002;sunL.shadow.radius=2.5;const c=sunL.shadow.camera;c.near=.5;c.far=80}
const shC=V(0,0,0),shR=V(0,0,0),shU=V(0,0,0);let shOn=true;
/* the shadow box follows what the camera looks at, snapped to whole texels so edges don't shimmer */
const shadowFollow=(tgt,dist)=>{const sh=sunL.shadow,on=dist<(TIER>1?30:18)&&sunL.intensity>.1;
 if(!on){if(shOn){shOn=false;sunL.position.set(0,-500,0);sunL.target.position.set(0,-600,0);sh.camera.left=sh.camera.bottom=-.01;sh.camera.right=sh.camera.top=.01;sh.camera.updateProjectionMatrix();sh.needsUpdate=true;sh.autoUpdate=false}return}
 if(!shOn){shOn=true;sh.autoUpdate=true}
 let half=clamp(dist*.55,.45,9);half=Math.pow(1.25,Math.round(Math.log(half)/Math.log(1.25)));const ts=2*half/sh.mapSize.x;
 shR.crossVectors(KEY,UP).normalize();if(shR.lengthSq()<.5)shR.set(1,0,0);shU.crossVectors(shR,KEY).normalize();
 shC.copy(tgt);shC.y=0;const r=shC.dot(shR),u=shC.dot(shU);shC.addScaledVector(shR,Math.round(r/ts)*ts-r).addScaledVector(shU,Math.round(u/ts)*ts-u);
 sunL.target.position.copy(shC);sunL.position.copy(shC).addScaledVector(KEY,30);
 const c=sh.camera;if(c.right!==half){c.left=c.bottom=-half;c.right=c.top=half;c.updateProjectionMatrix()}sh.normalBias=ts*1.1};
const hemiL=new THREE.HemisphereLight(0x9a6a9e,0x06343c,.65);oScene.add(hemiL);
const NIGHT={value:0},LKEY={value:C3(1,.58,.32)},AMB={value:1},TINT={value:C3(.3,.08,.04)},SKY={exp:1.05,bl:1,bt:.9,e:3.5,frac:1,phase:0,mAlt:0,clock:'',ph:''};
let lowK=0,envC=0,envAt=-1e9,envE=1e9,envRT=null;
const skyUpdate=(force)=>{const ms=skyNow(),A=astro(ms),e=A.sun.alt/RAD;const P=palAt(e);
 dirW(A.sun,SUNT);dirW(A.moon,MOON);
 /* the glow/disc direction stays the true sun; below the horizon it is clamped just under it so the afterglow sits where the sun set */
 SUN.copy(SUNT);if(SUN.y<-.02){SUN.y=-.02;SUN.normalize()}
 WX.sidereal(ms);MWU.uMw.value=P.star*(1-WX.cov*.9)*(1-.45*A.frac*clamp(A.moon.alt/RAD/8))*1.25;
 const cov=WX.cov,sto=WX.storm;{const gy=c=>{const l=(c.r*.3+c.g*.5+c.b*.2),k=cov*cov*.8,d=1-cov*.25-sto*.38;c.r=lerp(c.r,l*.95,k)*d;c.g=lerp(c.g,l,k)*d;c.b=lerp(c.b,l*1.08,k)*d};['zen','mid','hor','fog','hs'].forEach(q=>gy(P[q]));P.glow.multiplyScalar(1-cov*.8);P.amb*=1-cov*.3-sto*.2;P.hi*=1+cov*.25-sto*.25;P.exp*=1+cov*.06}
 const day=clamp((e+4)/6),mUp=clamp(A.moon.alt/RAD/3+.3);
 skyU.uZen.value.copy(P.zen);skyU.uMid.value.copy(P.mid);skyU.uHor.value.copy(P.hor);skyU.uGlow.value.copy(P.glow);skyU.uDisc.value=clamp((e+1.2)/1.5);skyU.uStar.value=P.star;skyU.uAw.value=P.aw;
 skyU.uMoonV.value=mUp*lerp(.32,1,P.night);skyU.uMoonF.value=A.frac;
 /* key light: the sun by day, the moon by night */
 const mI=A.frac*mUp;if(day>.02){KEY.copy(SUNT);if(KEY.y<.05){KEY.y=.05;KEY.normalize()}sunL.color.copy(P.key);sunL.intensity=lerp(.25,2.6,day)*(e>25?1.08:1)}
 else{KEY.copy(MOON.y>.05?MOON:V(.3,.6,.2).normalize());sunL.color.copy(PAL[0].key);sunL.intensity=.08+.5*mI}
 
 sunL.intensity*=1-cov*.78-sto*.12;sunL.intensity=Math.max(.03,sunL.intensity);{const dl=clamp((e+7)/12);WX.U.uCl.value.copy(P.cl).multiplyScalar(lerp(.32+A.frac*mUp*.9,1.12,dl)*(1-sto*.5-cov*.12));WX.U.uCs.value.copy(P.mid).lerp(P.zen,.4).multiplyScalar(1.05).lerp(C3(.36,.42,.5).multiplyScalar(dl),.55*dl).multiplyScalar(1-sto*.55);WX.RU.uC.value.copy(P.hs).multiplyScalar(1.1+dl*.5)}
 hemiL.color.copy(P.hs).lerp(C3(1,.95,.88),.5*lowK*day);hemiL.groundColor.copy(P.hg);hemiL.intensity=P.hi*lerp(1,.62,lowK*day);sunL.intensity*=lerp(1,1.3,lowK);
 oScene.fog.color.copy(P.fog);oScene.fog.density=lerp(.0011,.0008,clamp(e/20));
 NIGHT.value=P.night;AMB.value=P.amb;TINT.value.copy(P.tint);
 if(day>.02)LKEY.value.copy(P.glow).lerp(C3(1,.92,.8),clamp(e/25)).multiplyScalar(lerp(.35,1,day));else LKEY.value.setRGB(.55,.6,.75).multiplyScalar(.5*mI);LKEY.value.multiplyScalar(1-cov*.93);
 clouds.forEach(c=>{c.material.color.copy(c.userData.c).multiply(P.cl)});
 SKY.exp=P.exp;SKY.bl=P.bl;SKY.bt=P.bt;SKY.e=e;SKY.frac=A.frac;SKY.phase=A.phase;SKY.mAlt=A.moon.alt/RAD;
 const lt=new Date(ms+5*3600e3);SKY.clock=String(lt.getUTCHours()).padStart(2,'0')+':'+String(lt.getUTCMinutes()).padStart(2,'0');SKY.ph=phaseName(A.phase);
 /* reflections: rebuild the environment map when the light has visibly changed */
 const now=performance.now();if(force||((Math.abs(e-envE)>(Math.abs(e)<12?1.2:4)||Math.abs(WX.cov-envC)>.18)&&now-envAt>(Math.abs(tGoal-tOff)>6e4?700:4000))){envAt=now;envE=e;envC=WX.cov;const rt=pmrem.fromScene(envS,.02);oScene.environment=rt.texture;if(envRT)envRT.dispose();envRT=rt}};
/* depth / foam map */
const DS=mobile?3:5,CW=200*DS,CH=660*DS,cv=document.createElement('canvas');cv.width=CW;cv.height=CH;
let SKIP=new Set(),EXTRA=[];
const drawDepth=()=>{const g=cv.getContext('2d');g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,CW,CH);g.globalCompositeOperation='lighter';const tx=x=>(x-100)*DS,ty=y=>(y+10)*DS;
 AT.forEach(h=>{if(h[4]<8)return;g.save();g.translate(tx(h[2]),ty(h[3]));g.scale(h[4]*DS*.93,h[5]*DS*.93);const gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,'rgba(255,0,0,.4)');gr.addColorStop(.78,'rgba(255,0,0,.34)');gr.addColorStop(1,'rgba(255,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()});
 const poly=P=>{g.beginPath();P.forEach((q,i)=>i?g.lineTo(tx(q[0]),ty(q[1])):g.moveTo(tx(q[0]),ty(q[1])));g.closePath()};
 g.lineJoin='round';
 REEF.forEach(({P})=>{poly(P);g.fillStyle='rgba(255,0,0,.55)';g.fill();g.strokeStyle='rgba(255,0,0,.14)';g.lineWidth=1.3*DS;g.stroke();g.strokeStyle='rgba(255,0,0,.08)';g.lineWidth=2.6*DS;g.stroke()});
 REEF.forEach(({P})=>{poly(P);g.strokeStyle='rgba(0,255,0,.18)';g.lineWidth=.8*DS;g.stroke();g.strokeStyle='rgba(0,255,0,.5)';g.lineWidth=.22*DS;g.stroke()});
 EXTRA.forEach(P=>{g.beginPath();P.forEach((q,i)=>i?g.lineTo(tx(q[0]+OX),ty(q[1]+OZ)):g.moveTo(tx(q[0]+OX),ty(q[1]+OZ)));g.closePath();g.fillStyle='rgba(255,0,0,.62)';g.fill();g.strokeStyle='rgba(255,0,0,.3)';g.lineWidth=.45*DS;g.stroke();g.strokeStyle='rgba(0,255,0,.6)';g.lineWidth=.1*DS;g.stroke()});
 ISL.forEach((s,j)=>{if(SKIP.has(j))return;g.save();g.translate(tx(s.x),ty(s.y));g.rotate(s.r);g.scale(s.a*DS,s.b*DS);g.beginPath();g.arc(0,0,1.75,0,7);g.fillStyle='rgba(255,0,0,.5)';g.fill();g.restore();
  g.save();g.translate(tx(s.x),ty(s.y));g.rotate(s.r);g.beginPath();g.ellipse(0,0,s.a*DS*1.22,s.b*DS*1.22+.6,0,0,7);g.restore();g.strokeStyle='rgba(0,255,0,.55)';g.lineWidth=.12*DS;g.stroke()})};
drawDepth();
const dTex=new THREE.CanvasTexture(cv);dTex.flipY=false;dTex.anisotropy=8;dTex.colorSpace=THREE.NoColorSpace;
const RIP=[0,1,2,3,4,5,6,7].map(()=>new THREE.Vector4(0,0,-99,0));
/* Sentinel-2 lagoon colour patches (loaded once the real islands are placed) */
const blankT=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);blankT.needsUpdate=true;
const SATU={uS0:{value:blankT},uS1:{value:blankT},uS2:{value:blankT},uS3:{value:blankT},uSB:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,1,1))},uSC:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,1,1))},uSW:{value:[0,0,0,0]}};
const SATF=`uniform sampler2D uS0,uS1,uS2,uS3;uniform vec4 uSB[4],uSC[4];uniform float uSW[4];
vec4 sat1(sampler2D t,vec4 b,vec4 c,float w,vec2 p){if(w<=0.)return vec4(0.);vec2 uv=vec2((p.x-b.x)/(b.z-b.x),(b.w-p.y)/(b.w-b.y));
 float f=smoothstep(0.,.35,min(min(p.x-c.x,c.z-p.x),min(p.y-c.y,c.w-p.y)))*step(0.,uv.x)*step(0.,uv.y)*step(uv.x,1.)*step(uv.y,1.);if(f<=0.)return vec4(0.);
 return vec4(pow(texture2D(t,uv).rgb,vec3(2.2)),f*w);}
vec4 satAt(vec2 p){vec4 r=vec4(0.),a;a=sat1(uS0,uSB[0],uSC[0],uSW[0],p);r=mix(r,vec4(a.rgb,1.),a.a);a=sat1(uS1,uSB[1],uSC[1],uSW[1],p);r=mix(r,vec4(a.rgb,1.),a.a);
 a=sat1(uS2,uSB[2],uSC[2],uSW[2],p);r=mix(r,vec4(a.rgb,1.),a.a);a=sat1(uS3,uSB[3],uSC[3],uSW[3],p);r=mix(r,vec4(a.rgb,1.),a.a);return r;}`;
const waterU={...skyU,uN:NIGHT,uCamO:{value:new THREE.Vector2()},uSt:{value:new THREE.Vector3(1e5,1e5,1)},...SATU,uT,uD:{value:dTex},uL:{value:KEY},uLC:LKEY,uAmb:AMB,uTint:TINT,uRp:{value:RIP},uB:{value:new THREE.Vector4(100-OX,-10-OZ,200,660)}};
/* rings that grow outward from the eye: small triangles close by keep depth exact, so animals just under the surface always sort correctly */
const seaGeo=(()=>{const SG=64,RN=72,p=[0,0,0],ix=[];for(let r=0;r<RN;r++){const R=.0015*Math.pow(1800/.0015,r/(RN-1));for(let q=0;q<SG;q++){const a=q/SG*Math.PI*2;p.push(Math.cos(a)*R,Math.sin(a)*R,0)}}
 for(let q=0;q<SG;q++)ix.push(0,1+q,1+(q+1)%SG);for(let r=0;r<RN-1;r++)for(let q=0;q<SG;q++){const a=1+r*SG+q,b=1+r*SG+(q+1)%SG,c=a+SG,d=b+SG;ix.push(a,c,d,a,d,b)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g})();
const water=new THREE.Mesh(seaGeo,new THREE.ShaderMaterial({uniforms:waterU,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:.5,polygonOffsetUnits:12,
 /* the plane rides with the camera and positions are rebuilt relative to the eye, so ripples a hand wide stay exact */
 vertexShader:'varying vec3 vR;void main(){vR=vec3(position.x,-cameraPosition.y,-position.y);gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*vR,1.);}',
 fragmentShader:SKYF+SATF+SEAF(TIER>1?13:10)+`uniform float uT,uAmb,uN,uRain;uniform sampler2D uD;uniform vec4 uB,uRp[8];uniform vec3 uL,uLC,uTint,uSt;varying vec3 vR;
 float vnW(vec2 p){return vn2(p);}
 float caus(vec2 p,float t){vec2 q=p+vec2(vn2(p*.7+t*.5),vn2(p*.7-t*.45+5.))*1.4;float a=abs(sin(vn2(q*1.7+t*.3)*6.283)),b=abs(sin(vn2(q*2.3-t*.35+9.)*6.283));return pow(1.-min(a,b),3.2)*.62+pow(1.-max(a,b),2.)*.25;}
 vec3 bed(vec2 m,out float reef){float dune=vn2(m*.045)*.6+vn2(m*.13+4.)*.4,rip=.5+.5*sin(m.x*1.9+m.y*.8+vn2(m*.35)*7.);vec3 sand=mix(vec3(.78,.7,.52),vec3(.95,.89,.74),dune)*(.93+.07*rip);
  float r=fbm3(m*.05+20.)*.72+vn2(m*.21+7.)*.28+(vn2(m*.8+31.)-.5)*.13+(vn2(m*2.4)-.5)*.07;reef=smoothstep(.585,.64,r);float d=vn2(m*.9),e=vn2(m*2.3+3.);vec3 co=mix(vec3(.1,.13,.08),vec3(.36,.25,.17),d);co=mix(co,vec3(.42,.2,.26),smoothstep(.72,.86,e)*.7);co=mix(co,vec3(.5,.46,.22),smoothstep(.78,.9,vn2(m*1.4+13.))*.8);
  float gr=smoothstep(.6,.72,vn2(m*.08+40.))*.35;return mix(mix(sand,sand*vec3(.62,.74,.5),gr),co,reef*.92);}
 void main(){float dist=length(vR);vec3 V=-vR/dist;vec2 rel=-V.xz*(cameraPosition.y/max(V.y,1e-5));if(V.y<1e-4)rel=vR.xz;dist=min(dist,length(vec3(rel,cameraPosition.y)));vec2 p=cameraPosition.xz+rel,lp=uCamO+rel;
  float px=max(length(dFdx(rel)),length(dFdy(rel)));
  vec2 uv=(p-uB.xy)/uB.zw;vec4 D=vec4(0.);if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)D=textureLod(uD,uv,0.);float sh=D.r,fo=D.g;
  float sr=length(p-uSt.xy)/uSt.z,stg=smoothstep(1.,.35,sr+(vn2(lp*38.)-.5)*.35);sh=max(sh,stg*.86);
  {float fr2=smoothstep(12.,60.,dist)*smoothstep(.03,.2,sh)*smoothstep(1.02,.7,sh);if(fr2>0.){float n1=fbm3(p*.42+3.),n2=vn2(p*1.7);sh=clamp(sh*(1.+fr2*((n1-.5)*1.5+(n2-.5)*.35))-fr2*.05,0.,1.);}}
  float nr=smoothstep(90.,3.,dist),md=smoothstep(600.,20.,dist);
  vec3 sl=seaSlope(lp,px,uT);vec2 g=sl.xy*(1.-sh*.35);
  float rg=0.;for(int i=0;i<8;i++){vec4 r=uRp[i];float age=uT-r.z;if(age<0.||age>2.6)continue;vec2 dp=p-r.xy;float rr=length(dp),sc=r.w,R0=age*sc*1.1,x=(rr-R0)/sc;
   float env=exp(-x*x*9.)*exp(-age*1.7)*smoothstep(0.,.15,age);g+=dp/(rr+1e-4)*sin(x*26.)*env*.09;rg+=env*(.5+.5*sin(x*26.));}
  /* rain rings */
  if(uRain>.02){float fd=smoothstep(.0011,.00025,px)*uRain;if(fd>0.)for(int k=0;k<2;k++){vec2 q=lp*(k==0?620.:930.)+float(k)*17.,c=floor(q);float hh=h21(c+float(k)*9.),ph=fract(uT*(.9+hh*.6)+hh*7.);vec2 o=vec2(h21(c+floor(uT*(.9+hh*.6)+hh*7.)*.37),h21(c+3.))*.5+.25,dv=fract(q)-o;float r=length(dv),w=sin((r-ph*.42)*55.)*smoothstep(.1,.0,abs(r-ph*.42))*(1.-ph);g+=dv/(r+.05)*w*.26*fd*step(hh,.25+uRain*.75);}}
  vec3 N=normalize(vec3(-g.x,1.,-g.y));
  float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);fr*=1.-.25*smoothstep(0.,.02,sl.z);vec3 R=reflect(-V,N);R.y=abs(R.y)+.01;vec3 refl=sky(R);if(uCov>.05){vec4 ck=cloudAt(normalize(R),uL,0.);refl=mix(refl,mix(refl,ck.rgb,.5+.5*uCov),ck.a*(.35+.55*uCov));}
  float shad=1.-smoothstep(mix(.74,.3,uCov),mix(1.,.62,uCov),fbm3(p*.55+uDrift*14.))*.42*smoothstep(260.,20.,dist)*step(.0,uSun.y)*(1.-uCov*.6);
  vec3 deep=vec3(.004,.022,.042),lag=vec3(.02,.27,.33),reefC=mix(vec3(.22,.72,.68),vec3(.15,.55,.52),clamp(uAmb-1.,0.,1.));
  vec3 wc=mix(deep,lag,smoothstep(.08,.5,sh));wc=mix(wc,reefC,smoothstep(.56,.98,sh));
  vec4 sat=satAt(p);{float l=dot(sat.rgb,vec3(.33)),sx=max(sat.r,max(sat.g,sat.b))-min(sat.r,min(sat.g,sat.b)),gy=1.-smoothstep(.02,.2,sx+max(0.,sat.b-sat.r)*.6);vec3 tq=mix(vec3(.02,.3,.4),vec3(.3,.86,.86),smoothstep(.02,.5,l))*(.35+l*1.1);sat.rgb=mix(sat.rgb,tq,clamp(gy*.9+smoothstep(.0,.12,sat.r-sat.b)*.6,0.,.92));}float shc=sh;sat.a*=smoothstep(.007,.06,sat.g+sat.b*.25)*(1.-stg);if(sat.a>0.){float shS=smoothstep(.015,.3,sat.g);wc=mix(wc,sat.rgb*vec3(.95,1.05,1.08)*mix(1.25,.95,clamp(uAmb-1.,0.,1.)),sat.a);shc=mix(sh,shS,sat.a);}
  float li=(.5+.5*max(dot(N,uL),0.)+.25)*uAmb*shad;wc*=li;
  /* close to shallow water you see through it: refracted sea bed, coral, sand ripples, caustics */
  float see=smoothstep(1.5,.3,dist)*smoothstep(.34,.6,shc);
  if(see>.001){float dm=mix(17.,4.4,smoothstep(.4,.95,shc))+(vn2(lp*26.)-.5)*3.2;vec3 T=refract(-V,normalize(vec3(-g.x*1.1,1.,-g.y*1.1)),.7502);vec2 m=(lp+T.xz/max(-T.y,.25)*dm/1428.)*1428.;float rf;vec3 b=bed(m,rf);float dd=max(1.2,dm-rf*1.9);
   float pathL=dd*(1.+1./max(-T.y,.3));vec3 ab=exp(-pathL*vec3(.21,.042,.03));float cau=caus(m*.32,uT*1.1);vec3 up=vec3(.0,.31,.5);
   vec3 c=b*b*1.12*ab*(li*.92+cau*uLC*1.25*shad*exp(-dd*.07)*step(.05,uL.y))+up*(1.-ab.g)*li*1.25;c=mix(c,vec3(.12,.3,.8)*dot(c,vec3(.2,.5,.3))*1.15+vec3(.0,.003,.012),uN*.85);wc=mix(wc,c,see);}
  else {float cs=pow(abs(sin(vn2(p*16.+uT*.35)*6.283)),7.)*smoothstep(.4,.9,shc)*nr;wc+=vec3(.5,.85,.8)*cs*.35*clamp(uAmb*.55,.04,1.);}
  wc+=uTint*.06*(1.-uCov);
  /* light through the backs of small waves */
  wc+=vec3(.0,.16,.15)*max(0.,dot(g,-V.xz))*uAmb*1.4*(1.-uCov*.6);
  vec3 col=mix(wc,refl,fr*(1.-shc*.35*(1.-see)));
  vec3 H=normalize(uL+V);float nh=max(dot(N,H),0.);float ro=1./(1.+sl.z*900.);col+=uLC*(pow(nh,mix(260.,1400.,ro))*mix(7.,42.,ro)+pow(nh,90.)*.7)*(1.-sh*.35)*shad;col+=mix(uHor,vec3(1.),.4)*rg*.035*nr;
  float fn=vn2(p*26.+vec2(uT*.9,uT*.3))*.6+vn2(lp*190.+uT*.5)*.4;float foam=smoothstep(.22,.8,fo*(.65+.7*fn))*(.75+.25*sin(uT*2.2+p.x*4.+p.y*3.));foam*=(1.-stg)*smoothstep(.75,1.7,dist);
  float wcap=smoothstep(.34,.6,length(sl.xy)*(.55+.9*vn2(lp*210.-uT*.7)))*smoothstep(.75,1.4,uWindS)*smoothstep(3.,.2,dist);foam=max(foam,wcap*.8);
  col=mix(col,vec3(1.,.95,.92)*.95*clamp(uAmb*.6+.05,.1,1.)*mix(1.,shad,.6),clamp(foam*.9*md,0.,1.));
  /* redhan: plankton lighting up in the surf at night */
  float rd=foam*uN*md;float tw=smoothstep(.55,.9,vn2(lp*mix(70.,900.,smoothstep(2.,.1,dist))+uT*1.4));col+=vec3(.015,.34,.95)*rd*(.55+1.7*tw);
  col+=vec3(.02,.3,.8)*uN*smoothstep(.16,.34,length(sl.xy))*tw*.1*smoothstep(1.2,.1,dist);
  float bz=max(dot(normalize(vec3(R.x,max(R.y,.05),R.z)),normalize(uBolt.xyz+1e-5)),0.);col+=vec3(.7,.78,1.)*uBolt.w*(pow(bz,14.)*.9+.03)*fr*2.;
  float fg=(1.-exp(-dist*(.0007+uRain*.05*smoothstep(6.,0.,cameraPosition.y))))*(1.-smoothstep(.04,.45,V.y));vec3 hz=sky(normalize(vec3(-V.x,.012,-V.z)));col=mix(col,mix(hz*.8,uCs,uCov*.4),fg*.9);col=mix(col,sky(normalize(vec3(-V.x,max(-V.y,.0)+.004,-V.z))),smoothstep(700.,1700.,dist));
  gl_FragColor=vec4(col,1.);}`}));
water.frustumCulled=false;
water.rotation.x=-Math.PI/2;oScene.add(water);

/* islands */
const o3=new THREE.Object3D(),col3=new THREE.Color();
const rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(12345);
const sandI=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1.16,.05,28,1),new THREE.MeshStandardMaterial({color:0xefdcb4,roughness:.95,envMapIntensity:.4}),ISL.length);
const vegI=new THREE.InstancedMesh(new THREE.SphereGeometry(1,20,8,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,envMapIntensity:.3}),ISL.length);
let nv=0;ISL.forEach((s,j)=>{const P=wp(s.x,s.y);o3.position.copy(P);o3.rotation.set(0,-s.r,0);o3.scale.set(s.a,1,s.b);o3.updateMatrix();sandI.setMatrixAt(j,o3.matrix);
 if(s.a<.14)return;const pop=POP.has(j);s.vh=pop?.0015:.016+Math.min(s.a,1.3)*.022;s.vi=nv;
 o3.position.y=pop?.025:.0235;o3.scale.set(s.a*(pop?.93:.8),s.vh,s.b*(pop?.9:.72));o3.updateMatrix();vegI.setMatrixAt(nv,o3.matrix);
 vegI.setColorAt(nv,pop?col3.setRGB(.62,.6,.56):col3.setHSL(.29+rnd()*.07,.68+rnd()*.15,.24+rnd()*.08));nv++});
vegI.count=nv;vegI.material.color.set(0xcfc6b4);oScene.add(sandI,vegI);
/* palms */
const merge=gs=>{const m=mergeGeometries(gs.map(g=>g.index?g.toNonIndexed():g));return m};
const tint=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c[0];a[i*3+1]=c[1];a[i*3+2]=c[2]}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
const palmGeo=(()=>{const tr=new THREE.CylinderGeometry(.0032,.0058,.075,5,4,true);tr.translate(0,.0375,0);const p=tr.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)+y*y*2.4)}tint(tr,[.33,.22,.13]);
 const tx=.075*.075*2.4,parts=[tr];for(let k=0;k<7;k++){const f=new THREE.PlaneGeometry(.052,.013,5,1);f.translate(.026,0,0);f.rotateX(-Math.PI/2);const fp=f.attributes.position;for(let i=0;i<fp.count;i++){const x=fp.getX(i);fp.setY(i,-x*x*10+x*.25)}
  f.rotateY(k/7*Math.PI*2+(k%2)*.3);f.translate(tx,.075,0);tint(f,k%3?[.13,.36,.12]:[.2,.42,.14]);parts.push(f)}
 const m=merge(parts);m.computeVertexNormals();return m})();
const PALMS={value:1};
const palmM=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.8,envMapIntensity:.4});
palmM.onBeforeCompile=s=>{s.uniforms.uT=uT;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ph=float(gl_InstanceID)*1.37;float hy=position.y*position.y;transformed.x+=sin(uT*1.7+ph)*hy*3.2;transformed.z+=cos(uT*1.3+ph)*hy*2.2;transformed*=uPS;');s.uniforms.uPS=PALMS;s.vertexShader='uniform float uPS;\n'+s.vertexShader};
const PMAX=mobile?2600:7500,palmPts=[];
ISL.forEach((s,j)=>{if(s.a<.2)return;const pop=POP.has(j);let n=pop?Math.round(s.a*30):Math.min(90,Math.round(s.a*s.b*60)+3);for(let q=0;q<n;q++){const rr=pop?.86+rnd()*.1:Math.sqrt(rnd())*.82,th=rnd()*Math.PI*2;
 const lx=Math.cos(th)*s.a*rr,lz=Math.sin(th)*s.b*rr,c=Math.cos(-s.r),sn=Math.sin(-s.r);palmPts.push([s.x-OX+lx*c+lz*sn,s.y-OZ-lx*sn+lz*c,pop?.025:.0235+s.vh*(1-rr*rr)*.8])}});
const palmI=new THREE.InstancedMesh(palmGeo,palmM,Math.min(PMAX,palmPts.length));palmI.castShadow=true;sandI.receiveShadow=vegI.receiveShadow=true;vegI.castShadow=true;
{const keep=Math.min(1,PMAX/palmPts.length);let n=0;palmPts.forEach(q=>{if(n>=palmI.count||rnd()>keep)return;o3.position.set(q[0],q[2],q[1]);o3.rotation.set(0,rnd()*6.28,0);o3.scale.setScalar(.8+rnd()*.6);o3.updateMatrix();palmI.setMatrixAt(n++,o3.matrix)});palmI.count=n}
oScene.add(palmI);
/* buildings */
const bM=new THREE.MeshStandardMaterial({color:0xe6ded4,roughness:.7,envMapIntensity:.6});
bM.onBeforeCompile=s=>{s.uniforms.uN=NIGHT;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec3 vWn;varying float vSd;').replace('#include <begin_vertex>','#include <begin_vertex>\n\n#ifdef USE_INSTANCING\nmat4 rwIM=instanceMatrix;\n#else\nmat4 rwIM=mat4(1.);\n#endif\nvWp=(modelMatrix*rwIM*vec4(position,1.)).xyz;vWn=normalize(mat3(modelMatrix*rwIM)*normal);vSd=float(gl_InstanceID);');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWp;varying vec3 vWn;varying float vSd;uniform float uN;float hb(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float sx=(vWp.x+vWp.z)*230.,sy=vWp.y*260.;float win=step(.3,fract(sx))*step(.35,fract(sy));float lit=step(.52,hb(floor(vec2(sx,sy))+vSd*.13));float aa=clamp(1.-max(fwidth(sx),fwidth(sy))*1.6,0.,1.);totalEmissiveRadiance+=vec3(1.,.6,.28)*mix(.2,win*lit,aa)*step(abs(vWn.y),.5)*step(.008,vWp.y)*2.2*(.03+uN);}')};
const BL=[];const fillB=(j,step,hf,skip,cond)=>{const s=ISL[j],c=Math.cos(-s.r),sn=Math.sin(-s.r);for(let lx=-s.a;lx<=s.a;lx+=step)for(let lz=-s.b;lz<=s.b;lz+=step){const rr=Math.hypot(lx/s.a,lz/s.b);if(rr>.86||rnd()<skip||(cond&&!cond(lx/s.a,lz/s.b)))continue;
 BL.push([s.x-OX+lx*c+lz*sn,s.y-OZ-lx*sn+lz*c,step*(.55+rnd()*.3),hf(rr),step*(.55+rnd()*.3),-s.r])}};
fillB(I_MALE,.04,rr=>.025+Math.pow(rnd(),1.6)*.2*(1.15-rr*.6),.06);
fillB(I_HULHU,.055,()=>.02+Math.pow(rnd(),1.5)*.13,.2,(x,z)=>x>.18);
fillB(I_VILI,.04,()=>.01+rnd()*.03,.2);
fillB(I_KH,.07,()=>.008+rnd()*.014,.55,(x,z)=>Math.hypot(x,z*.8)>.22);
const bI=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),bM,BL.length);
BL.forEach((b,n)=>{o3.position.set(b[0],.018,b[1]);o3.rotation.set(0,b[5],0);o3.scale.set(b[2],b[3],b[4]);o3.updateMatrix();bI.setMatrixAt(n,o3.matrix)});oScene.add(bI);
{const s=ISL[I_HULHU],P=wp(s.x,s.y),g=new THREE.Group();g.name='oldRwy';g.position.copy(P);g.rotation.y=-s.r;
 add(g,new THREE.BoxGeometry(s.a*1.05,.004,.05),new THREE.MeshStandardMaterial({color:0x2a2a2e,roughness:.85}),-s.a*.38,.024,-.02);
 for(let q=0;q<14;q++)add(g,new THREE.BoxGeometry(.02,.005,.004),new THREE.MeshBasicMaterial({color:new THREE.Color(2,2,2)}),-s.a*.88+q*s.a*.077,.026,-.02);
 add(g,new THREE.BoxGeometry(s.a*1.05,.003,.003),new THREE.MeshBasicMaterial({color:new THREE.Color(3,1.4,.6)}),-s.a*.38,.026,.006);oScene.add(g)}
{const s=ISL[I_KH],g=new THREE.Group();g.name='oldHosp';g.position.copy(wp(s.x,s.y));g.rotation.y=-s.r;const wm=new THREE.MeshStandardMaterial({color:0xf4f1ee,roughness:.5});
 add(g,new THREE.BoxGeometry(.2,.05,.08).translate(0,.025,0),bM,0,.02,0);add(g,new THREE.BoxGeometry(.08,.035,.16).translate(0,.0175,0),bM,.09,.02,.02);
 const cr=new THREE.MeshBasicMaterial({color:new THREE.Color(4,.5,.4)});add(g,new THREE.BoxGeometry(.05,.004,.014),cr,0,.072,0);add(g,new THREE.BoxGeometry(.014,.004,.05),cr,0,.072,0);
 const hp=add(g,new THREE.CylinderGeometry(.03,.03,.003,24),wm,-.15,.021,-.02);oScene.add(g)}
{const s=ISL[I_KV],P=wp(s.x,s.y),kc=wp(AT[AIX.kaafu][2],AT[AIX.kaafu][3]),dir=kc.clone().sub(P).setY(0).normalize(),g=new THREE.Group();g.position.copy(P);
 const roofM=new THREE.MeshStandardMaterial({color:0x9c6a36,roughness:.9}),deckM=new THREE.MeshStandardMaterial({color:0x6b4a32,roughness:.8}),lightM=new THREE.MeshBasicMaterial({color:new THREE.Color(3,1.6,.7)});
 const base=Math.atan2(dir.z,dir.x),pts=[];for(let q=0;q<22;q++){const a=base+(q/21-.5)*2.1,R=.36+.05*Math.sin(q*1.3);pts.push(V(Math.cos(a)*R,0,Math.sin(a)*R))}
 pts.forEach((p,q)=>{add(g,new THREE.BoxGeometry(.03,.006,.024),deckM,p.x,.012,p.z);const rf=add(g,new THREE.ConeGeometry(.022,.018,4),roofM,p.x,.024,p.z);rf.rotation.y=Math.PI/4;add(g,new THREE.BoxGeometry(.012,.005,.003),lightM,p.x,.016,p.z+.012);
  if(q){const a=pts[q-1],m=a.clone().add(p).multiplyScalar(.5),L=a.distanceTo(p);const j=add(g,new THREE.BoxGeometry(L,.003,.006),deckM,m.x,.01,m.z);j.rotation.y=-Math.atan2(p.z-a.z,p.x-a.x)}});
 const jm=pts[11].clone().multiplyScalar(.55),jt=add(g,new THREE.BoxGeometry(.36,.003,.007),deckM,jm.x,.01,jm.z);jt.rotation.y=-Math.atan2(jm.z,jm.x);oScene.add(g)}
/* boats: dhonis, ferries and speedboats at their real shapes, a little over true size */
const boats=[];{const hullM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.06,side:THREE.DoubleSide,envMapIntensity:.8});
 const GEO=[BOATS.dhoni(),BOATS.ferry(),BOATS.speed()],M=isP(I_MALE);
 for(let q=0;q<(TIER>1?26:12);q++){const k=q%5<2?0:q%5===2?1:2,g=new THREE.Group(),h=new THREE.Mesh(GEO[k],hullM);h.castShadow=true;g.add(h);g.scale.setScalar(U1M*[1.7,1.55,1.8][k]);
  const lm=new THREE.Mesh(new THREE.SphereGeometry(.45,8,6),new THREE.MeshBasicMaterial({color:new THREE.Color(5,4.6,3.8)}));lm.position.set(0,[5,7.4,3.2][k],-1);lm.name='nav';g.add(lm);
  oScene.add(g);boats.push({g,nav:lm,k,c:M.clone().add(V((rnd()-.5)*2,0,(rnd()-.5)*2)),R:.9+rnd()*2.6,a:rnd()*6.28,s:([.007,.012,.024][k]*(.8+rnd()*.5))*(rnd()<.5?1:-1)})}}
/* clouds */
const clouds=[];{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');for(let q=0;q<22;q++){const x=60+rnd()*136,y=80+rnd()*96,r=26+rnd()*44,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;for(let q=0;q<(mobile?34:60);q++){const m=new THREE.SpriteMaterial({map:tex,color:new THREE.Color().setHSL(.03+rnd()*.05,.18,.78+rnd()*.12),transparent:true,opacity:.2+rnd()*.22,depthWrite:false,fog:true});
  const s=new THREE.Sprite(m);const z=(rnd()-.5)*680,x=(rnd()-.5)*150;s.position.set(x,26+rnd()*24,z);const sc=30+rnd()*46;s.scale.set(sc,sc*.5,1);s.userData.o=m.opacity;s.userData.c=m.color.clone();oScene.add(s);clouds.push(s)}}
skyUpdate(true);
/* routes, beams, outlines, hits */
const MP=isP(I_MALE),routes=[];
AT.forEach((h,k)=>{if(h[0]==='male')return;const B=wp(h[2],h[3]),d=MP.distanceTo(B),mid=MP.clone().add(B).multiplyScalar(.5);mid.y=d*.13+1.5;
 const m=new THREE.ShaderMaterial({uniforms:{uT,uRv:{value:0},uA:{value:.5},uSel:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:VS,
  fragmentShader:'uniform float uT,uRv,uA,uSel;varying vec2 vUv;void main(){if(vUv.x>uRv)discard;float p=fract(vUv.x*3.-uT*.35);float pl=smoothstep(0.,.02,p)*smoothstep(.1,.02,p);float head=smoothstep(.04,0.,uRv-vUv.x)*step(uRv,.999);vec3 c=vec3(1.,.2,.14)*(.18+uSel*.9+pl*(1.2+uSel*3.)+head*4.)*uA;gl_FragColor=vec4(c,1.);}'});
 const curve=new THREE.QuadraticBezierCurve3(MP.clone().setY(.05),mid,B.clone().setY(.05)),tube=new THREE.Mesh(new THREE.TubeGeometry(curve,96,Math.min(.32,.07+d*.0011),6),m);oScene.add(tube);routes.push({k,m,curve,d})});
const beamM=new THREE.ShaderMaterial({uniforms:{uT,uA:{value:1}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:VS,fragmentShader:'uniform float uT,uA;varying vec2 vUv;void main(){float a=pow(1.-vUv.y,2.2)*(.75+.25*sin(uT*3.+vUv.y*20.));gl_FragColor=vec4(vec3(1.,.22,.15)*a*2.4*uA,a);}'});
const pinObjs=PINS.map(pn=>{const P=isP(pn.i),g=new THREE.Group();g.position.copy(P);const bm=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,26,10,1,true),beamM);bm.position.y=13;g.add(bm);
 const rings=[0,1,2].map(q=>{const r=new THREE.Mesh(new THREE.RingGeometry(.3,.34,48),new THREE.MeshBasicMaterial({color:new THREE.Color(2.5,.4,.3),transparent:true,depthWrite:false,side:THREE.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.y=.03;g.add(r);return r});oScene.add(g);return{...pn,P,g,rings}});
const outl=AT.map((h,k)=>{if(h[0]==='male')return null;const pts=[];for(let q=0;q<96;q++){const a=q/96*Math.PI*2;pts.push(wp(h[2]+Math.cos(a)*h[4],h[3]+Math.sin(a)*h[5],.08))}const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:new THREE.Color(2,.35,.25),transparent:true,opacity:0,depthWrite:false}));oScene.add(l);return l});
const hits=AT.map((h,k)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(1,32),new THREE.MeshBasicMaterial({visible:false}));m.rotation.x=-Math.PI/2;m.scale.set(Math.max(h[4],4),Math.max(h[5],4),1);m.position.copy(wp(h[2],h[3],.1));m.userData.k=k;oScene.add(m);return m});
/* seaplane */
const plane=new THREE.Group();{const w=new THREE.MeshStandardMaterial({color:0xf5f3f0,roughness:.35,metalness:.2}),r=new THREE.MeshStandardMaterial({color:0xe2231a,roughness:.4});
 const f=add(plane,new THREE.CapsuleGeometry(.05,.34,6,12),w);f.rotation.z=Math.PI/2;add(plane,new THREE.BoxGeometry(.06,.012,.62),w,.03,.05,0);add(plane,new THREE.BoxGeometry(.1,.08,.01),r,-.21,.06,0);add(plane,new THREE.BoxGeometry(.06,.008,.18),w,-.21,.03,0);
 [-.1,.1].forEach(z=>{const fl=add(plane,new THREE.CapsuleGeometry(.018,.26,4,8),w,.02,-.09,z);fl.rotation.z=Math.PI/2;add(plane,new THREE.BoxGeometry(.008,.07,.008),w,.06,-.05,z)});
 add(plane,new THREE.CylinderGeometry(.07,.07,.004,20),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.25}),.23,0,0).rotation.z=Math.PI/2;
 if(logoT){[[.052,0],[-.052,Math.PI]].forEach(([z,ry])=>{const d=new THREE.Mesh(new THREE.PlaneGeometry(.2,.2*logoT.asp),new THREE.MeshBasicMaterial({map:logoT.tR,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));d.position.set(-.02,.012,z);d.rotation.y=ry;plane.add(d)})}
 const nav=add(plane,new THREE.SphereGeometry(.012,8,8),new THREE.MeshBasicMaterial({color:new THREE.Color(4,.4,.3)}),.03,.05,.31);plane.userData.nav=nav;plane.scale.setScalar(1.1)}
oScene.add(plane);
const TRN=80,trP=new Float32Array(TRN*3),trC=new Float32Array(TRN*3),trG=new THREE.BufferGeometry();trG.setAttribute('position',new THREE.BufferAttribute(trP,3));trG.setAttribute('color',new THREE.BufferAttribute(trC,3));
const trail=new THREE.Line(trG,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));trail.frustumCulled=false;oScene.add(trail);let trInit=false;
const flyPlane=(pos,next)=>{plane.position.copy(pos);plane.lookAt(next);plane.rotateY(-Math.PI/2);
 if(!trInit){for(let q=0;q<TRN;q++)trP.set([pos.x,pos.y,pos.z],q*3);trInit=true}trP.copyWithin(3,0,(TRN-1)*3);trP.set([pos.x,pos.y,pos.z],0);for(let q=0;q<TRN;q++){const a=(1-q/TRN)*.9;trC.set([a,a*.9,a*.85],q*3)}trG.attributes.position.needsUpdate=true;trG.attributes.color.needsUpdate=true};
/* ocean keyframes */
const KVp=isP(I_KV),KHp=isP(I_KH);
let OKF=[],oPos,oTgt;
/* stages: spots where the camera drops to the water. Filled with real coordinates once the map has loaded */
const STG={reef:{c:KVp.clone().add(V(-.52,0,.36)),f:null},sky:{c:MP.clone().add(V(-6.5,0,4.6))},air:null,city:null};
const segA=V(0,0,0),segB=V(0,0,0);
const buildO=()=>{OKF=[];const k=(p,t,sx,sy)=>OKF.push({p:p.clone(),t:t.clone(),sx,sy});
 k(V(175,150,340),V(-10,0,-70),.2,0);
 k(MP.clone().add(V(3.1,1.85,3.3)),MP.clone().add(V(.45,.04,-.32)),-.21,0);
 {const A=STG.air;k(A?A.p:MP.clone().add(V(3.4,.42,-.2)),A?A.t:MP.clone().add(V(1.6,.03,-1.6)),0,.17)}
 {const A=STG.city;k(A?A.p:MP.clone().add(V(1.5,.5,-1.5)),A?A.t:MP.clone().add(V(0,.05,0)),-.2,.02)}
 k(KVp.clone().add(V(-3.1,1.5,2.9)),KVp.clone().add(V(0,.05,0)),.21,0);
 {const c=STG.reef.c,d=KVp.clone().sub(c).setY(0).normalize();STG.reef.f=d;k(c.clone().addScaledVector(d,-.042).setY(.0265),c.clone().addScaledVector(d,.007).setY(.0),-.19,-.03)}
 k(KHp.clone().add(V(3.8,2.3,4.1)),KHp.clone().add(V(0,.04,0)),.21,0);
 {const c=STG.sky.c;k(c.clone().add(V(0,.0135,.115)),c.clone().add(V(0,.0305,0)),-.19,0)}
 k(V(225,310,40),V(-8,0,-8),.2,0);
 k(V(34,340,175),V(-6,0,-32),0,.24);
 if(mobile)OKF.forEach((f,i)=>{const lo=i===2||i===3||i===5||i===7;f.p.sub(f.t).multiplyScalar(i===0||i>=8?1.5:i===5?1.25:i===7?1:lo?1.45:1.7).add(f.t);f.sx=0;f.sy=i===9?.26:i===7?.16:.22})};
/* fly between two shots: zoom out in proportion to the distance, swing round, then drop in (after van Wijk's smooth zoom) */
const segCam=(A,B,e)=>{const la=segA.copy(A.p).sub(A.t).length(),lb=segB.copy(B.p).sub(B.t).length(),D=A.t.distanceTo(B.t);
 const peak=Math.max(0,Math.min(D*.95,150)-Math.max(la,lb)*.6),z=Math.sin(Math.PI*e),ez=z*z;
 const L=Math.exp(lerp(Math.log(la),Math.log(lb),e))+peak*ez;segA.divideScalar(la);segB.divideScalar(lb);
 const ya=Math.atan2(segA.x,segA.z);let dy=Math.atan2(segB.x,segB.z)-ya;dy=Math.atan2(Math.sin(dy),Math.cos(dy));const pa=Math.asin(clamp(segA.y,-1,1)),pb=Math.asin(clamp(segB.y,-1,1)),lift=clamp(peak/40)*.42*ez,pt=Math.max(lerp(pa,pb,e),lerp(pa,pb,e)*(1-ez)+Math.max(pa,pb,.55)*ez*(peak>0?1:0)+lift*0),y=ya+dy*e;
 /* move the target mostly while high, so nothing rushes past at sea level */
 const w=peak>0?(()=>{const q=clamp((e-.16)/.68);return q*q*q*(q*(q*6-15)+10)})():e;
 camT.lerpVectors(A.t,B.t,w);camP.set(Math.sin(y)*Math.cos(pt),Math.sin(pt),Math.cos(y)*Math.cos(pt)).multiplyScalar(L).add(camT)};
buildO();addEventListener('resize',buildO);
/* explore state + DOM */
let exSel=-1,exHover=-1,planeT=1,planeK=-1;
const tagsEl=$('#tags'),tagPool=[];const hideTags=()=>tagPool.forEach(e=>e.style.display='none');
const atSel=$('#atollSel'),ainfo=$('#ainfo');
atSel.innerHTML='<option value="-1">Choose your atoll</option>'+AT.map((h,k)=>`<option value="${k}">${h[0]==='male'?'Malé (head office)':h[1]}</option>`).join('');
const pickAtoll=k=>{exSel=k;atSel.value=String(k);if(k<0){ainfo.innerHTML='<p>Pick an atoll on the map or from the list to see how our engineers reach it.</p>';return}
 const h=AT[k],km=Math.round(hav(latOf(251.7),lonOf(204.1),latOf(h[3]),lonOf(h[2]))),pr=PROJ.filter(p=>p.at===h[0]);
 ainfo.innerHTML=`<h3>${h[0]==='male'?'Malé':h[1]}</h3>${h[0]==='male'?'<div class="km">HQ<small> head office</small></div><p>Our engineers are based here and on call.</p>':`<div class="km">≈${km}<small> km from Malé</small></div><p>All 11 solutions available, with on-site installation and long-term support.</p>`}${pr.length?`<p class="pp"><b>Delivered here:</b> ${pr.map(p=>p.n+' ('+p.y+')').join(', ')}</p>`:''}<a class="btn r mag" href="mailto:sales@rosewarecorp.com?subject=${encodeURIComponent('Site visit request: '+(h[0]==='male'?'Malé':h[1]))}">Request a site visit <span class="ar">→</span></a>`;
 if(h[0]!=='male'){planeK=k;planeT=0;trInit=false}};
atSel.addEventListener('change',()=>pickAtoll(+atSel.value));$('#exReset').addEventListener('click',()=>pickAtoll(-1));pickAtoll(-1);
/* ---------- real islands, bridges, buildings, streets and night lights. Map data © OpenStreetMap contributors (ODbL) ---------- */
const REG={male:{ati:['male','kaafu'],main:I_MALE,urban:1},kulhu:{ati:['haa-dhaalu'],main:I_KH},fuva:{ati:['fuvahmulah'],main:-1},addu:{ati:['addu'],main:-1}};
const HX=1.9,TOP=.0046,REGION=[],BRTAG=[];
const pip=(P,x,z)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,zi]=P[i],[xj,zj]=P[j];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))c=!c}return c};
const cenA=P=>{let A=0,cx=0,cz=0;for(let i=0;i<P.length;i++){const [x0,z0]=P[i],[x1,z1]=P[(i+1)%P.length],c=x0*z1-x1*z0;A+=c;cx+=(x0+x1)*c;cz+=(z0+z1)*c}A/=2;return Math.abs(A)<1e-12?[P[0][0],P[0][1],0]:[cx/(6*A),cz/(6*A),Math.abs(A)]};
const LL=(lat,lon)=>[204.1+(lon-73.51)*77-OX,251.7+(4.18-lat)*78.2-OZ];
/* facade windows: darker glass by day, a random mix of warm and cool lights by night */
const WINF=`uniform float uN;varying vec3 vWp;varying vec3 vWn;varying float vSeed,vOcc;float hb(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;
const mkBMat=(kx,ky)=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.04,envMapIntensity:.6});
 m.onBeforeCompile=s=>{s.uniforms.uN=NIGHT;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aSeed,aOcc;varying vec3 vWp;varying vec3 vWn;varying float vSeed,vOcc;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;vWn=normalize(mat3(modelMatrix)*normal);vSeed=aSeed;vOcc=aOcc;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+WINF)
   .replace('#include <color_fragment>',`#include <color_fragment>
   vec2 wt=normalize(vec2(-vWn.z,vWn.x)+1e-5);float wsx=dot(vWp.xz,wt)*${kx.toFixed(1)},wsy=(vWp.y-${TOP.toFixed(4)})*${ky.toFixed(1)};
   float waa=clamp(1.-max(fwidth(wsx),fwidth(wsy))*1.5,0.,1.),wside=step(abs(vWn.y),.5)*step(.85,wsy),wwin=step(.3,fract(wsx))*step(.36,fract(wsy));vec2 wcell=floor(vec2(wsx,wsy))+vSeed;
   diffuseColor.rgb*=(1.-mix(.25,wwin,waa)*wside*.32)*mix(.72,1.,smoothstep(0.,3.,wsy))*(1.-vOcc*.42*(1.-smoothstep(0.,6.,wsy))*step(abs(vWn.y),.5));`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   {float lit=step(.47,hb(wcell));vec3 wc=mix(vec3(1.,.6,.28),vec3(.86,.9,1.),step(.62,hb(wcell*1.31+3.)));totalEmissiveRadiance+=wc*mix(.11,wwin*lit,waa)*wside*1.7*uN;}`)};
 return m};
/* night lights as soft points */
const lightMat=(base,far,mn)=>new THREE.ShaderMaterial({uniforms:{uN:NIGHT,uPx:{value:Math.min(devicePixelRatio,2)},uB:{value:base},uFar:{value:far},uMin:{value:mn}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:'attribute vec3 aC;uniform float uPx,uB,uFar,uMin,uN;varying vec3 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float d=-mv.z;gl_PointSize=clamp(uB*12./d,uMin,3.8)*uPx;vC=aC*uN*smoothstep(uFar,uFar*.25,d)*(.75+.25*fract(sin(float(gl_VertexID)*7.3)*91.));gl_Position=projectionMatrix*mv;}',
 fragmentShader:'varying vec3 vC;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);if(d>.5)discard;gl_FragColor=vec4(vC*smoothstep(.5,.0,d)*1.6,1.);}'});
const RES={value:new THREE.Vector2(innerWidth,innerHeight)};
const reflMat=(base,far)=>new THREE.ShaderMaterial({uniforms:{uN:NIGHT,uT,uRes:RES,uB:{value:base},uFar:{value:far}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:`attribute vec3 aP,aC;uniform float uN,uT,uB,uFar;uniform vec2 uRes;varying vec3 vC;varying vec2 vQ;
 void main(){vQ=position.xy;vec3 C=cameraPosition,M=vec3(aP.x,-aP.y,aP.z),d=M-C;if(d.y>-1e-5||uN<.02){gl_Position=vec4(2.,2.,2.,1.);return;}
  float k=-C.y/d.y;vec3 S=C+d*k;S.y=.0015;vec4 cp=projectionMatrix*viewMatrix*vec4(S,1.);float dist=length(S-C);
  float sz=clamp(uB*12./dist,1.,4.2);float sh=sin(uT*2.6+aP.x*517.+aP.z*331.+position.y*1.7)*.6;
  vec2 off=vec2(position.x*sz*1.1+sh*sz*.7,position.y*sz*(2.8+1.8*fract(aP.x*91.)))/uRes*2.*cp.w;gl_Position=cp+vec4(off,0.,0.);
  vC=aC*uN*.36*smoothstep(uFar,uFar*.25,dist);}`,
 fragmentShader:'varying vec3 vC;varying vec2 vQ;void main(){float a=exp(-vQ.x*vQ.x*3.5)*(1.-abs(vQ.y))*(.65+.35*sin(vQ.y*9.));gl_FragColor=vec4(vC*a,1.);}'});
const mkRefl=(pos,col,base,far)=>{const q=new THREE.InstancedBufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));q.setIndex([0,1,2,0,2,3]);
 q.setAttribute('aP',new THREE.InstancedBufferAttribute(new Float32Array(pos),3));q.setAttribute('aC',new THREE.InstancedBufferAttribute(new Float32Array(col),3));q.instanceCount=pos.length/3;
 const m=new THREE.Mesh(q,reflMat(base,far));m.frustumCulled=false;m.renderOrder=2;return m};
const mkPoints=(pos,col,base,far,mn=1.1)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aC',new THREE.Float32BufferAttribute(col,3));const p=new THREE.Points(g,lightMat(base,far,mn));p.frustumCulled=false;p.renderOrder=3;
 if(pos.length)p.add(mkRefl(pos,col,base,Math.min(far,TIER>1?90:45)));return p};
const NIGHTOBJ=[],TROADS=[];
const buildOSM=D=>{
 const replaced=new Set(),extra=[],newPalms=[];
 for(const [name,R] of Object.entries(D.regions||{})){const cfg=REG[name];if(!cfg||!R.isl||!R.isl.length)continue;
  const [lon0,lat0]=R.o,kx=111320*Math.cos(lat0*Math.PI/180),ky=110574;let off=[0,0];
  const toW=(x,y)=>{const p=LL(lat0+y/ky,lon0+x/kx);return [p[0]+off[0],p[1]+off[1]]};
  const ring=a=>{const P=[];for(let i=0;i+1<a.length;i+=2)P.push(toW(a[i],a[i+1]));return P};
  let polys=R.isl.map(ring);const atIdx=new Set(cfg.ati.map(a=>AIX[a])),regIsl=[];ISL.forEach((s,j)=>{if(atIdx.has(s.k))regIsl.push(j)});
  {const cs=polys.map(cenA);let tgt,src;
   if(cfg.main>=0){const s=ISL[cfg.main],t=[s.x-OX,s.y-OZ];let bi=0,bd=1e9;polys.forEach((P,i)=>{const d=pip(P,t[0],t[1])?-cs[i][2]:Math.hypot(cs[i][0]-t[0],cs[i][1]-t[1]);if(d<bd){bd=d;bi=i}});tgt=t;src=cs[bi]}
   else{let W=0,x=0,z=0;regIsl.forEach(j=>{const s=ISL[j],w=s.a*s.b;W+=w;x+=(s.x-OX)*w;z+=(s.y-OZ)*w});tgt=[x/W,z/W];let A=0;x=0;z=0;cs.forEach(c=>{A+=c[2];x+=c[0]*c[2];z+=c[1]*c[2]});src=[x/A,z/A]}
   off=[tgt[0]-src[0],tgt[1]-src[1]];if(!isFinite(off[0])||Math.hypot(off[0],off[1])>3)off=[0,0]}
  polys=R.isl.map(ring);const cents=polys.map(cenA);(window.__off=window.__off||{})[name]=off.slice();
  let rx0=1e9,rx1=-1e9,rz0=1e9,rz1=-1e9;polys.forEach(P=>P.forEach(q=>{rx0=Math.min(rx0,q[0]);rx1=Math.max(rx1,q[0]);rz0=Math.min(rz0,q[1]);rz1=Math.max(rz1,q[1])}));
  regIsl.forEach(j=>{const s=ISL[j],x=s.x-OX,z=s.y-OZ;if(x<rx0-1||x>rx1+1||z<rz0-1||z>rz1+1)return;if(polys.some(P=>pip(P,x,z)||P.some(q=>Math.hypot(q[0]-x,q[1]-z)<.07+s.a*.65)))replaced.add(j)});
  if(name==='male')ISL.forEach((s,j)=>{if(s.k===AIX.male)replaced.add(j)});
  if(name==='kulhu')replaced.add(I_KH);
  const solid=new THREE.Group(),detail=new THREE.Group();solid.name='osm-'+name;
  const M2U=1/((kx/77+ky/78.2)/2),HU=M2U*HX;
  const findPoly=(lat,lon)=>{const [x,z]=LL(lat,lon);const t=[x+off[0],z+off[1]];let bi=-1,bd=1e9;polys.forEach((P,i)=>{const d=pip(P,t[0],t[1])?-1:Math.hypot(cents[i][0]-t[0],cents[i][1]-t[1]);if(d<bd){bd=d;bi=i}});return [bi,t]};
  /* zones, so unknown building heights follow how each island is really built */
  const Z={};if(name==='male'){[['male',4.1755,73.5093],['hulhule',4.1918,73.5290],['hulhu',4.2190,73.5400],['villi',4.1735,73.4860],['gulhi',4.1795,73.4470],['thila',4.1825,73.4360]].forEach(([k,la,lo])=>{const [i]=findPoly(la,lo);if(i>=0&&Z[i]==null)Z[i]=k})}
  const hulP2z=LL(4.2262,73.54)[1]+off[1];
  const zoneOf=(x,z)=>{for(const i in Z)if(pip(polys[i],x,z)){const k=Z[i];return k==='hulhu'?(z<hulP2z?'hulhu2':'hulhu1'):k}return name==='male'?'other':'town'};
  /* island solids */
  const capM=new THREE.MeshStandardMaterial({color:cfg.urban?0xbdb4a6:0x47753a,roughness:.92,envMapIntensity:.35});
  capM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,SATU);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSw;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSw=(modelMatrix*vec4(position,1.)).xyz;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSw;'+SATF).replace('#include <color_fragment>','#include <color_fragment>\n{vec4 s=satAt(vSw.xz);'+(cfg.urban?'float gn=fract(sin(dot(floor(vSw.xz*900.),vec2(12.9,78.2)))*43758.5);vec3 gc=mix(vec3(dot(s.rgb,vec3(.33))),s.rgb,1.25)*1.75;diffuseColor.rgb=mix(diffuseColor.rgb,clamp(gc,.09,.72),s.a*.72)*(.95+.1*gn);':'diffuseColor.rgb=mix(diffuseColor.rgb,s.rgb*1.35,s.a*.9);')+'}')};
  const sideM=new THREE.MeshStandardMaterial({color:0xefdcb4,roughness:.95,envMapIntensity:.35});
  polys.forEach((P,i)=>{const c=cents[i];if(c[2]<2e-6)return;const sh=new THREE.Shape(P.map(q=>new THREE.Vector2(q[0],-q[1])));
   const g=new THREE.ExtrudeGeometry(sh,{depth:.022,bevelEnabled:true,bevelThickness:.004,bevelSize:cfg.urban?.0035:Math.min(.012,.004+Math.sqrt(c[2])*.02),bevelSegments:2,curveSegments:1});
   g.rotateX(-Math.PI/2);g.translate(0,TOP-.026,0);solid.add(new THREE.Mesh(g,[capM,sideM]));extra.push(P)});
  const AIRX=(()=>{const a=toW(4380,1100),b=toW(5050,-3300);return[a[0],b[0],a[1],b[1]]})();
  /* parks and fields */
  if(R.green&&R.green.length){const gm=new THREE.MeshStandardMaterial({color:0x5b7440,roughness:.97,envMapIntensity:.25,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),gs=[];
   R.green.forEach(a=>{const P=ring(a);if(P.length<3)return;const g=new THREE.ShapeGeometry(new THREE.Shape(P.map(q=>new THREE.Vector2(q[0],-q[1]))));g.rotateX(-Math.PI/2);g.translate(0,TOP+.0005,0);gs.push(g.index?g.toNonIndexed():g);
    if(cfg.urban&&!(cenA(P)[0]>AIRX[0]&&cenA(P)[0]<AIRX[1]&&cenA(P)[1]>AIRX[2]&&cenA(P)[1]<AIRX[3])){const c=cenA(P),n=Math.min(60,Math.round(c[2]*9000));for(let q=0;q<n;q++){const x=c[0]+(rnd()-.5)*Math.sqrt(c[2])*1.4,z=c[1]+(rnd()-.5)*Math.sqrt(c[2])*1.4;if(pip(P,x,z))newPalms.push([x,z,.42+rnd()*.18])}}});
   if(gs.length){const mg=mergeGeometries(gs);if(mg)detail.add(new THREE.Mesh(mg,gm))}}
  /* buildings */
  const occ=new Set(),cell=.012,key=(x,z)=>Math.floor(x/cell)+','+Math.floor(z/cell);
  const BD=R.bd||(R.bld||[]).map(b=>[b[0],0,0,...b.slice(1)]);
  const withHalo=TIER>1||!cfg.urban;
  if(BD.length){const cap=mobile?(cfg.urban?7000:1800):(cfg.urban?45000:9000),keep=Math.min(1,cap/BD.length);
   const PAS=[[.96,.95,.91],[.97,.88,.7],[.98,.9,.58],[.7,.88,.74],[.64,.8,.93],[.96,.74,.72],[.97,.78,.6],[.82,.76,.94],[.86,.86,.84],[.55,.8,.78],[.99,.98,.96],[.94,.93,.89],[.9,.62,.5],[.6,.72,.86]];
   const GLS=[[.52,.62,.7],[.68,.73,.77],[.9,.9,.88],[.6,.66,.66]],PUBC=[[.97,.96,.93],[.94,.91,.85]],INDC=[[.64,.68,.72],[.74,.72,.68],[.58,.63,.68]];
   /* building parts replace their outline building */
   const partCells=new Set();BD.forEach(b=>{if(b[1]>=10){const P=ring(b.slice(3));const c=cenA(P);partCells.add(key(c[0],c[1]))}});
   const pos=[],col=[],seed=[],occA=[],v2=[],halo=[],hcol=[],RF=[];
   /* crowding: how many neighbours stand close by */
   const cg=new Map(),cgs=30*M2U,cent=[];BD.forEach(b=>{const a=b.slice(3);let x=0,z=0,n=a.length/2;for(let i=0;i<a.length;i+=2){const p=toW(a[i],a[i+1]);x+=p[0];z+=p[1]}x/=n;z/=n;cent.push([x,z]);const k=Math.floor(x/cgs)+','+Math.floor(z/cgs);cg.set(k,(cg.get(k)||0)+1)});
   const crowd=(x,z)=>{let n=0;const i=Math.floor(x/cgs),j=Math.floor(z/cgs);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)n+=cg.get((i+a)+','+(j+b))||0;return clamp((n-6)/40)};
   const lv=(a,b)=>a+Math.floor(rnd()*(b-a+1));
   BD.forEach(b=>{if(keep<1&&rnd()>keep)return;const kind=b[1]%10,isPart=b[1]>=10;const P=ring(b.slice(3));if(P.length<3)return;let A=0;for(let i=0;i<P.length;i++){const [x0,z0]=P[i],[x1,z1]=P[(i+1)%P.length];A+=x0*z1-x1*z0}if(A>0)P.reverse();
    const am=Math.abs(A/2)/(M2U*M2U),c0=cenA(P);if(!isPart&&partCells.size&&partCells.has(key(c0[0],c0[1])))return;
    const zone=zoneOf(c0[0],c0[1]);let h=b[0];
    if(!h){let L;
     if(zone==='male')L=am<45?lv(3,5):am<150?lv(4,9):am<420?lv(6,11):lv(7,13);
     else if(zone==='hulhu2')L=am>700?lv(23,26):am>260?lv(10,16):lv(4,8);
     else if(zone==='hulhu1')L=am>480?lv(8,12):am>140?lv(5,9):lv(3,6);
     else if(zone==='hulhule')L=lv(2,3);
     else if(zone==='villi')L=lv(2,5);
     else if(zone==='gulhi'||zone==='thila')L=lv(1,3);
     else if(zone==='other')L=lv(1,3);
     else L=am>400?lv(2,4):lv(1,2);
     if(kind===4)L=Math.min(L,lv(1,3));if(kind===3&&zone==='male')L=Math.max(3,Math.min(L,lv(4,8)));
     if(zone==='male'&&am>200&&rnd()<.035)L=lv(14,22);
     h=L*3.1+(zone==='town'||zone==='other'?.6:0)}
    const mh=isPart?(b[2]||0):0,H=Math.max(.0025,h*HU),y0=TOP+mh*HU,y1=TOP+Math.max(H,mh*HU+.0015);
    const big=zone==='hulhu2'&&h>50;let c;
    if(kind===5)c=[.66,.66,.68];else if(kind===2)c=GLS[(rnd()*GLS.length)|0];else if(kind===3)c=PUBC[(rnd()*2)|0];else if(kind===4||zone==='gulhi'||zone==='thila')c=INDC[(rnd()*3)|0];else if(big)c=rnd()<.7?[.95,.94,.9]:[.88,.9,.92];else c=PAS[(rnd()*PAS.length)|0];
    const r=kind===4&&rnd()<.5?[.32,.46,.62]:c.map((v,k)=>v*.68+[.18,.18,.17][k]*.3),sd=rnd()*97,oc=crowd(c0[0],c0[1]);let cx=0,cz=0;
    if(withHalo){const d=(4+Math.min(h,60)*.09)*M2U,al=.3+oc*.25,yh=TOP+.0007,n=P.length;const en=[];for(let i=0;i<n;i++){const a=P[i],b2=P[(i+1)%n];let nx=b2[1]-a[1],nz=a[0]-b2[0];const L=Math.hypot(nx,nz)||1;nx/=L;nz/=L;if(nx*((a[0]+b2[0])/2-c0[0])+nz*((a[1]+b2[1])/2-c0[1])<0){nx=-nx;nz=-nz}en.push([nx,nz])}
     const vo=P.map((q,i)=>{const e1=en[(i+n-1)%n],e2=en[i];let vx=e1[0]+e2[0],vz=e1[1]+e2[1];const L=Math.hypot(vx,vz)||1;vx/=L;vz/=L;const k=Math.max(.35,vx*e2[0]+vz*e2[1]);return[q[0]+vx*d/k,q[1]+vz*d/k]});
     for(let i=0;i<n;i++){const a=P[i],b2=P[(i+1)%n],ao=vo[i],bo=vo[(i+1)%n];halo.push(a[0],yh,a[1],ao[0],yh,ao[1],bo[0],yh,bo[1],a[0],yh,a[1],bo[0],yh,bo[1],b2[0],yh,b2[1]);hcol.push(0,0,0,al,0,0,0,0,0,0,0,0,0,0,0,al,0,0,0,0,0,0,0,al)}}
    for(let i=0;i<P.length;i++){const a=P[i],d=P[(i+1)%P.length];cx+=a[0];cz+=a[1];pos.push(a[0],y0,a[1],d[0],y0,d[1],d[0],y1,d[1],a[0],y0,a[1],d[0],y1,d[1],a[0],y1,a[1]);for(let q=0;q<6;q++){col.push(c[0],c[1],c[2]);seed.push(sd);occA.push(oc)}}
    occ.add(key(cx/P.length,cz/P.length));
    if(name==='male'&&TIER>1&&am>55&&RF.length<15000&&kind!==4&&(zone==='male'||zone[0]==='h')){const e0=P[0],e1=P[1],ry=Math.atan2(e1[1]-e0[1],e1[0]-e0[0]),rad=Math.sqrt(am)*.27*M2U,put=(w,hh,d,cc,cyl)=>{const x=c0[0]+(rnd()-.5)*2*rad,z=c0[1]+(rnd()-.5)*2*rad;if(pip(P,x,z))RF.push([x,y1,z,w*M2U,hh*HU,d*M2U,ry,cc,cyl])};
     put(3.4,2.7,4.2,[.8,.79,.76],0);const q=1+(rnd()*Math.min(4,am/110)|0);for(let k=0;k<q;k++)put(1.7,1.6,1.7,rnd()<.6?[.05,.05,.06]:[.12,.26,.5],1);if(am>180)for(let k=0;k<3;k++)put(1.5,1.1,1,[.82,.83,.84],0);if(am>300&&rnd()<.3)put(9,.35,6,[.07,.1,.2],0)}
    v2.length=0;P.forEach(q=>v2.push(new THREE.Vector2(q[0],q[1])));let tri;try{tri=THREE.ShapeUtils.triangulateShape(v2,[])}catch(e){tri=[]}tri.forEach(t=>{t.forEach(k=>{pos.push(P[k][0],y1,P[k][1]);col.push(r[0],r[1],r[2]);seed.push(sd);occA.push(0)})})});
   if(pos.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('aSeed',new THREE.Float32BufferAttribute(seed,1));g.setAttribute('aOcc',new THREE.Float32BufferAttribute(occA,1));g.computeVertexNormals();
    detail.add(new THREE.Mesh(g,mkBMat(1/(3.6*M2U),1/(3.1*HU))))}
   [0,1].forEach(k=>{const A=RF.filter(r=>r[8]===k);if(!A.length)return;const im=new THREE.InstancedMesh(k?new THREE.CylinderGeometry(.5,.5,1,10).translate(0,.5,0):new THREE.BoxGeometry(1,1,1).translate(0,.5,0),new THREE.MeshStandardMaterial({roughness:.7,envMapIntensity:.5}),A.length);A.forEach((r,i)=>{o3.position.set(r[0],r[1],r[2]);o3.rotation.set(0,-r[6],0);o3.scale.set(r[3],r[4],r[5]);o3.updateMatrix();im.setMatrixAt(i,o3.matrix);im.setColorAt(i,col3.setRGB(...r[7]))});im.computeBoundingSphere();im.castShadow=im.receiveShadow=true;im.name='roofs';detail.add(im)});
   if(halo.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(halo,3));g.setAttribute('color',new THREE.Float32BufferAttribute(hcol,4));const hm=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));hm.renderOrder=1;detail.add(hm)}}
  /* streets as asphalt, with lamps along them */
  const lampP=[],lampC=[],LED=new Set(['hulhu1','hulhu2','hulhule']);
  const addLamps=(P,step,y)=>{let acc=step*rnd();for(let i=0;i+1<P.length;i++){const [x0,z0]=P[i],[x1,z1]=P[i+1],L=Math.hypot(x1-x0,z1-z0);let s=acc;while(s<L){const f=s/L,x=x0+(x1-x0)*f,z=z0+(z1-z0)*f;lampP.push(x,y,z);const led=LED.has(zoneOf(x,z));if(led)lampC.push(.82,.88,1);else lampC.push(1,.62,.3);s+=step}acc=s-L}};
  if(R.rd&&R.rd.length){const am=new THREE.MeshStandardMaterial({color:0x4b4b50,roughness:.9,envMapIntensity:.25,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),pos=[],y=TOP+.0004,W=[11,7,4.5];
   R.rd.forEach(a=>{const typed=R.bd!=null,cls=typed?a[0]:1,P=ring(typed?a.slice(1):a);if(P.length<2)return;const w=W[cls]*M2U/2;
    for(let i=0;i+1<P.length;i++){const [x0,z0]=P[i],[x1,z1]=P[i+1],L=Math.hypot(x1-x0,z1-z0)||1,nx=-(z1-z0)/L*w,nz=(x1-x0)/L*w,ex=(x1-x0)/L*w*.6,ez=(z1-z0)/L*w*.6;
     pos.push(x0+nx-ex,y,z0+nz-ez,x1+nx+ex,y,z1+nz+ez,x1-nx+ex,y,z1-nz+ez,x0+nx-ex,y,z0+nz-ez,x1-nx+ex,y,z1-nz+ez,x0-nx-ex,y,z0-nz-ez)}
    if(name==='male'&&cls<2){const z0=zoneOf(P[0][0],P[0][1]);if(z0==='male'||z0==='hulhu1'||z0==='hulhu2'||z0==='hulhule')TROADS.push(P)}
    if(cls<2||cfg.urban)addLamps(P,(cls===2?42:cls===1?30:26)*M2U,TOP+7*HU)});
   if(pos.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();detail.add(new THREE.Mesh(g,am))}}
  /* runways */
  const rwLights=[];
  if(R.rw&&R.rw.length){const am=new THREE.MeshStandardMaterial({color:0x55565b,roughness:.92,envMapIntensity:.3,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),dl=[],ps=[];
   R.rw.forEach(a=>{if(a[0]==='runway'&&a[1]===60)return;const t=a[0],w=a[1]*M2U*(t==='runway'?1.15:1.6),P=ring(a.slice(2));if(P.length<2)return;
    if(t==='apron'&&P.length>3){const g=new THREE.ShapeGeometry(new THREE.Shape(P.map(q=>new THREE.Vector2(q[0],-q[1]))));g.rotateX(-Math.PI/2);g.translate(0,TOP+.0005,0);ps.push(g.index?g.toNonIndexed():g);return}
    const pos=[];for(let i=0;i+1<P.length;i++){const [x0,z0]=P[i],[x1,z1]=P[i+1],L=Math.hypot(x1-x0,z1-z0)||1,nx=-(z1-z0)/L*w/2,nz=(x1-x0)/L*w/2,y=TOP+.0006;pos.push(x0+nx,y,z0+nz,x1+nx,y,z1+nz,x1-nx,y,z1-nz,x0+nx,y,z0+nz,x1-nx,y,z1-nz,x0-nx,y,z0-nz);
     if(t==='runway'){const n=Math.max(2,Math.floor(L/.012));for(let q=0;q<n;q+=2)dl.push(x0+(x1-x0)*q/n,y+.0003,z0+(z1-z0)*q/n,x0+(x1-x0)*(q+1)/n,y+.0003,z0+(z1-z0)*(q+1)/n);
      const m=Math.max(2,Math.floor(L/.01));for(let q=0;q<=m;q++){const f=q/m;rwLights.push(x0+(x1-x0)*f+nx*1.1,y+.001,z0+(z1-z0)*f+nz*1.1,x0+(x1-x0)*f-nx*1.1,y+.001,z0+(z1-z0)*f-nz*1.1)}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ps.push(g)});
   if(ps.length){const mg=mergeGeometries(ps.map(g=>{g.deleteAttribute('uv');g.deleteAttribute('normal');return g}));if(mg){mg.computeVertexNormals();detail.add(new THREE.Mesh(mg,am))}}
   if(dl.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(dl,3));detail.add(new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:new THREE.Color(2,2,2)})))}
   if(rwLights.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(rwLights,3));detail.add(new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{uT,uN:NIGHT},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'uniform float uT,uN;varying float vB;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float ph=fract(uT*.6-float(gl_VertexID)*.004);vB=(.5+.5*smoothstep(.9,1.,ph))*(.35+.65*uN);gl_PointSize=clamp(2.2/-mv.z*60.,1.5,4.)*vB;gl_Position=projectionMatrix*mv;}',
    fragmentShader:'varying float vB;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.85,.6)*2.2*vB,smoothstep(.5,.1,d));}'})))}}
  /* bridges from the real bridge ways: one Sinamalé Bridge, and the Thilamalé link (Malé, Villimalé, Gulhifalhu, Thilafushi) */
  if(R.br&&R.br.length){const conc=new THREE.MeshStandardMaterial({color:0xd6d2ca,roughness:.6,envMapIntensity:.5,side:THREE.DoubleSide}),pierM=new THREE.MeshStandardMaterial({color:0xc9c3b9,roughness:.7,side:THREE.DoubleSide}),road=new THREE.MeshStandardMaterial({color:0x34343a,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
   const dpos=[],rpos=[],ppos=[],bl=[],blc=[];
   const quad=(arr,a,b,c,d)=>arr.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2],a[0],a[1],a[2],c[0],c[1],c[2],d[0],d[1],d[2]);
   const box=(arr,x,y,z,sx,sy,sz,ry=0)=>{const c=Math.cos(ry),s=Math.sin(ry),pt=(u,v,w)=>[x+u*c-w*s,y+v,z+u*s+w*c],X=sx/2,Z=sz/2;const p=[pt(-X,0,-Z),pt(X,0,-Z),pt(X,0,Z),pt(-X,0,Z),pt(-X,sy,-Z),pt(X,sy,-Z),pt(X,sy,Z),pt(-X,sy,Z)];
    quad(arr,p[4],p[7],p[6],p[5]);quad(arr,p[0],p[1],p[5],p[4]);quad(arr,p[1],p[2],p[6],p[5]);quad(arr,p[2],p[3],p[7],p[6]);quad(arr,p[3],p[0],p[4],p[7])};
   const leg=(arr,A,B,t)=>{const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],hl=Math.hypot(d[2],d[0])||1,h=[-d[2]/hl*t,0,d[0]/hl*t],u=[d[1]*h[2]-d[2]*h[1],d[2]*h[0]-d[0]*h[2],d[0]*h[1]-d[1]*h[0]],ul=Math.hypot(u[0],u[1],u[2])||1,v=u.map(x=>x/ul*t);
    const O=(p,o,k)=>[p[0]+o[0]*k,p[1]+o[1]*k,p[2]+o[2]*k];quad(arr,O(A,h,1),O(A,h,-1),O(B,h,-1),O(B,h,1));quad(arr,O(A,v,1),O(A,v,-1),O(B,v,-1),O(B,v,1))};
   /* dual carriageways are mapped as two parallel ways: merge each pair into one deck */
   const plen=P=>{let L=0;for(let i=1;i<P.length;i++)L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return L};
   const resamp=(P,n)=>{const L=plen(P),o=[];let i=1,acc=0;for(let q=0;q<=n;q++){const s=L*q/n;while(i<P.length-1&&acc+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])<s){acc+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);i++}const sl=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])||1,f=clamp((s-acc)/sl);o.push([P[i-1][0]+(P[i][0]-P[i-1][0])*f,P[i-1][1]+(P[i][1]-P[i-1][1])*f])}return o};
   const BR=R.br.map(b=>({...b,P:ring(b.p)})).filter(b=>b.P.length>=2);BR.forEach(b=>b.L=plen(b.P));const tol=45*M2U,dd=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
   const BRM=[];BR.forEach((b,i)=>{if(b.used)return;for(let j=i+1;j<BR.length;j++){const o=BR[j];if(o.used||Math.abs(o.L-b.L)>.12*b.L)continue;const A=b.P[0],B=b.P[b.P.length-1],C=o.P[0],E=o.P[o.P.length-1];let Q=null;
     if(dd(A,C)<tol&&dd(B,E)<tol)Q=o.P;else if(dd(A,E)<tol&&dd(B,C)<tol)Q=o.P.slice().reverse();
     if(Q){const n=Math.max(8,Math.ceil(b.L/(15*M2U))),p1=resamp(b.P,n),p2=resamp(Q,n);o.used=true;b.P=p1.map((q,k)=>[(q[0]+p2[k][0])/2,(q[1]+p2[k][1])/2]);b.w=Math.max(b.w||9,o.w||9)*1.3;b.n=b.n||o.n;break}}
    BRM.push(b)});
   BRM.forEach(br=>{const P=br.P;if(P.length<2)return;let Lw=0;const S=[0];for(let i=1;i<P.length;i++){Lw+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);S.push(Lw)}const Lm=Lw/M2U;
    const nm=(br.n||'').toLowerCase(),sina=/sinam|friendship|ސިނަ/.test(nm),thila=/thila|ތިލަ|gmcp|connectivity/.test(nm)||br.c===1;
    if(Lm<140){const w=(br.w||8)*M2U/2,y=TOP+.0004;for(let i=0;i+1<P.length;i++){const [x0,z0]=P[i],[x1,z1]=P[i+1],L=Math.hypot(x1-x0,z1-z0)||1,nx=-(z1-z0)/L*w,nz=(x1-x0)/L*w;quad(rpos,[x0+nx,y,z0+nz],[x1+nx,y,z1+nz],[x1-nx,y,z1-nz],[x0-nx,y,z0-nz])}return}
    const at=s=>{let i=1;while(i<S.length-1&&S[i]<s)i++;const f=(s-S[i-1])/((S[i]-S[i-1])||1);return[P[i-1][0]+(P[i][0]-P[i-1][0])*f,P[i-1][1]+(P[i][1]-P[i-1][1])*f,Math.atan2(P[i][1]-P[i-1][1],P[i][0]-P[i-1][0])]};
    const ramp=Math.min(160,Lm/4)*M2U,Hb=(sina?13:9)*HU,Hp=(sina?9:2.5)*HU;
    const yAt=s=>{const e=Math.min(s,Lw-s)/ramp;const k=e>=1?1:e*e*(3-2*e);return TOP+.002+Hb*k+Hp*Math.pow(Math.sin(Math.PI*s/Lw),2)};
    const W=Math.max(br.w||9,sina?20.3:12)*M2U/2,dep=(sina?3.2:2.4)*HU,n=Math.max(8,Math.ceil(Lw/(18*M2U)));
    let prev=null;for(let q=0;q<=n;q++){const s=Lw*q/n,[x,z,a]=at(s),y=yAt(s),nx=-Math.sin(a)*W,nz=Math.cos(a)*W,cur={L:[x+nx,y,z+nz],Rr:[x-nx,y,z-nz],Lb:[x+nx,y-dep,z+nz],Rb:[x-nx,y-dep,z-nz]};
     if(prev){quad(dpos,prev.L,cur.L,cur.Rr,prev.Rr);quad(dpos,prev.Lb,cur.Lb,cur.L,prev.L);quad(dpos,cur.Rb,prev.Rb,prev.Rr,cur.Rr);quad(dpos,prev.Rb,cur.Rb,cur.Lb,prev.Lb);
      const ri=.72,y2=y+.0005;quad(rpos,[prev.L[0]-(prev.L[0]-prev.Rr[0])*(1-ri)/2,y2,prev.L[2]-(prev.L[2]-prev.Rr[2])*(1-ri)/2],[cur.L[0]-(cur.L[0]-cur.Rr[0])*(1-ri)/2,y2,cur.L[2]-(cur.L[2]-cur.Rr[2])*(1-ri)/2],[cur.Rr[0]+(cur.L[0]-cur.Rr[0])*(1-ri)/2,y2,cur.Rr[2]+(cur.L[2]-cur.Rr[2])*(1-ri)/2],[prev.Rr[0]+(prev.L[0]-prev.Rr[0])*(1-ri)/2,y2,prev.Rr[2]+(prev.L[2]-prev.Rr[2])*(1-ri)/2])}
     prev=cur}
    /* piers: Sinamalé carries its main spans on V-shaped piers, the approaches and the Thilamalé viaduct on plain columns */
    const pw=(sina?2.6:2)*HU,mainA=Lw/2-380*M2U,mainB=Lw/2+380*M2U;
    if(sina&&Lm>900){for(let k=-2;k<=2;k++){const s=Lw/2+k*(760/6)*M2U,[x,z,a]=at(s),yd=yAt(s)-dep,arm=24*M2U;[-1,1].forEach(sg=>{const [x2,z2]=at(s+sg*arm),y2=yAt(s+sg*arm)-dep;[-.55,.55].forEach(off2=>{const ox=-Math.sin(a)*W*off2,oz=Math.cos(a)*W*off2;leg(ppos,[x+ox,-.004,z+oz],[x2+ox,y2,z2+oz],pw*1.05)})})}}
    const span=(sina?55:45)*M2U;for(let s=ramp*.6;s<Lw-ramp*.4;s+=span){if(sina&&Lm>900&&s>mainA-20*M2U&&s<mainB+20*M2U)continue;const [x,z,a]=at(s),yd=yAt(s)-dep;if(yd<TOP+.003)continue;
     [-.45,.45].forEach(o=>{const ox=-Math.sin(a)*W*o,oz=Math.cos(a)*W*o;box(ppos,x+ox,-.004,z+oz,pw,yd+.004,pw,a)});box(ppos,x,yd-.0025,z,pw*1.4,.0025,W*2*.98,a)}
    /* deck lamps */
    for(let s=0;s<=Lw;s+=34*M2U){const [x,z,a]=at(s),y=yAt(s)+6*HU;[-1,1].forEach(sg=>{bl.push(x-Math.sin(a)*W*.92*sg,y,z+Math.cos(a)*W*.92*sg);if(thila&&br.c===1)blc.push(1,.55,.25);else blc.push(.85,.9,1)})}
    const mid=at(Lw/2);if(sina&&!BRTAG.some(t=>t.k==='s'))BRTAG.push({k:'s',P:V(mid[0],yAt(Lw/2)+.05,mid[1]),txt:'Sinamalé Bridge',L:Lm});
    if(thila&&Lm>500){const ex=BRTAG.find(t=>t.k==='t');if(!ex||ex.L<Lm){if(ex)BRTAG.splice(BRTAG.indexOf(ex),1);BRTAG.push({k:'t',P:V(mid[0],yAt(Lw/2)+.05,mid[1]),txt:'Thilamalé Bridge · opening 2027',L:Lm})}}});
   const mk=(arr,m)=>{if(!arr.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.computeVertexNormals();const me=new THREE.Mesh(g,m);detail.add(me)};
   mk(dpos,conc);mk(rpos,road);mk(ppos,pierM);
   if(bl.length){const p=mkPoints(bl,blc,2.6,80);detail.add(p)}}
  /* Grand Friday Mosque dome */
  if(name==='male'){const [,t]=findPoly(4.17645,73.51040),gold=new THREE.MeshStandardMaterial({color:0xd8a33a,metalness:1,roughness:.22,emissive:0x5a3200,emissiveIntensity:.6}),wm=new THREE.MeshStandardMaterial({color:0xf2efe9,roughness:.5});
   const mq=new THREE.Group();mq.position.set(t[0],TOP,t[1]);add(mq,new THREE.BoxGeometry(.05,.016,.05),wm,0,.008,0);add(mq,new THREE.CylinderGeometry(.016,.018,.008,24),wm,0,.02,0);add(mq,new THREE.SphereGeometry(.017,24,12,0,Math.PI*2,0,Math.PI/2),gold,0,.024,0);
   add(mq,new THREE.CylinderGeometry(.0035,.0045,.07,10),wm,.03,.035,-.02);add(mq,new THREE.ConeGeometry(.005,.012,10),gold,.03,.076,-.02);detail.add(mq);NIGHTOBJ.push({m:gold,d:.6,n:2.4})}
  /* hospital marker */
  if(name==='kulhu'){let best=null;(R.hosp||[]).forEach(a=>{const P=ring(a),c=cenA(P);if(!best||c[2]>best[2])best=c});const [ik]=findPoly(6.6220,73.0665);
   if(!best&&ik>=0)best=cents[ik];
   if(best){const cr=new THREE.MeshBasicMaterial({color:new THREE.Color(4,.5,.4)}),wm=new THREE.MeshStandardMaterial({color:0xf4f1ee,roughness:.5}),hg=new THREE.Group();hg.position.set(best[0],TOP,best[1]);
    add(hg,new THREE.BoxGeometry(.06,.02,.035).translate(0,.01,0),wm);add(hg,new THREE.BoxGeometry(.03,.014,.06).translate(0,.007,0),wm,.035,0,.01);add(hg,new THREE.BoxGeometry(.03,.002,.008),cr,0,.022,0);add(hg,new THREE.BoxGeometry(.008,.002,.03),cr,0,.022,0);detail.add(hg);
    const pn=pinObjs.find(p=>p.i===I_KH);if(pn){pn.P.set(best[0],0,best[1]);pn.g.position.set(best[0],0,best[1])}}}
  /* palms across natural islands */
  if(!cfg.urban){polys.forEach((P,i)=>{const c=cents[i];const n=Math.min(mobile?500:2200,Math.round(c[2]*(mobile?380:1000)));let xs=Infinity,xe=-Infinity,zs=Infinity,ze=-Infinity;P.forEach(q=>{xs=Math.min(xs,q[0]);xe=Math.max(xe,q[0]);zs=Math.min(zs,q[1]);ze=Math.max(ze,q[1])});
   let got=0,tries=0;while(got<n&&tries<n*6){tries++;const x=xs+rnd()*(xe-xs),z=zs+rnd()*(ze-zs);if(!pip(P,x,z)||occ.has(key(x,z)))continue;newPalms.push([x,z,.38+rnd()*.22]);got++}})}
  if(lampP.length)detail.add(mkPoints(lampP,lampC,2.2,60));
  [solid,detail].forEach(g=>g.traverse(o=>{if(o.isMesh&&o.material&&!Array.isArray(o.material)&&o.material.isMeshStandardMaterial){o.receiveShadow=true;o.castShadow=!o.material.polygonOffset}else if(o.isMesh&&Array.isArray(o.material)){o.receiveShadow=true;o.castShadow=true}}));
  oScene.add(solid,detail);REGION.push({toW,off:off.slice(),LLo:(la,lo)=>{const q=LL(la,lo);return[q[0]+off[0],q[1]+off[1]]},name,c:V((rx0+rx1)/2,0,(rz0+rz1)/2),r:Math.hypot(rx1-rx0,rz1-rz0)/2,detail,polys,box:[rx0,rx1,rz0,rz1]});
 }
 /* lights on every other inhabited island and resort, from OpenStreetMap places */
 {const lp=[],lc=[],inReg=(x,z)=>REGION.some(r=>x>r.box[0]-.3&&x<r.box[1]+.3&&z>r.box[2]-.3&&z<r.box[3]+.3);
  const near=(x,z)=>{let bi=-1,bd=1.4;ISL.forEach((s,j)=>{const d=Math.hypot(s.x-OX-x,s.y-OZ-z)-s.a*.5;if(d<bd){bd=d;bi=j}});return bi};
  const scatter=(x,z,s,n,warm,resort)=>{const pp=s&&POP.has(ISL.indexOf(s));for(let q=0;q<n;q++){const rr=Math.sqrt(rnd())*.8,th=rnd()*6.283;let lx,lz,y;if(s){const ex=Math.cos(th)*s.a*rr,ez=Math.sin(th)*s.b*rr,c=Math.cos(-s.r),sn=Math.sin(-s.r);lx=s.x-OX+ex*c+ez*sn;lz=s.y-OZ-ex*sn+ez*c;y=(pp?.03:.0285+(s.vh||0)*(1-rr*rr)*.8)}else{lx=x+Math.cos(th)*.12*rr;lz=z+Math.sin(th)*.12*rr;y=.03}
    lp.push(lx,y,lz);const w=rnd();if(warm)lc.push(1,.6+w*.12,.3+w*.1);else lc.push(1,.82,.58)}
   if(resort&&s){const base=rnd()*6.283;for(let q=0;q<14;q++){const a=base+(q/13-.5)*1.6,Rr=1.32;const ex=Math.cos(a)*s.a*Rr,ez=Math.sin(a)*s.b*Rr,c=Math.cos(-s.r),sn=Math.sin(-s.r);lp.push(s.x-OX+ex*c+ez*sn,.018,s.y-OZ-ex*sn+ez*c);lc.push(1,.78,.5)}}};
  const PL=D.places||[];
  const litJ=new Set();PL.forEach(([lon,lat,kind,pop])=>{const [x,z]=LL(lat,lon);if(inReg(x,z))return;const j=near(x,z),s=j>=0?ISL[j]:null;if(j>=0)litJ.add(j);const resort=kind==='resort';const n=resort?22:kind==='city'?60:kind==='town'?36:Math.round(clamp(10+pop/90,10,44));scatter(x,z,s,n,!resort,resort)});
  ISL.forEach((s,j)=>{if(!litJ.has(j)&&s.a>.24&&(POP.has(j)||rnd()<(PL.length?.3:.4))&&!inReg(s.x-OX,s.y-OZ))scatter(0,0,s,Math.round(8+s.a*18),rnd()<.6,false)});
  if(lp.length){const p=mkPoints(lp,lc,3.2,900,1.5);p.name='placeLights';oScene.add(p)}}
 if(!replaced.size)return;
 /* retire the simplified islands they replace */
 replaced.forEach(j=>{const s=ISL[j];o3.position.set(0,-50,0);o3.scale.set(1e-4,1e-4,1e-4);o3.rotation.set(0,0,0);o3.updateMatrix();sandI.setMatrixAt(j,o3.matrix);if(s.vi!=null)vegI.setMatrixAt(s.vi,o3.matrix)});
 sandI.instanceMatrix.needsUpdate=true;vegI.instanceMatrix.needsUpdate=true;
 {const m=new THREE.Matrix4(),p=V(0,0,0),Rs=[...replaced].map(j=>ISL[j]);for(let i=0;i<palmI.count;i++){palmI.getMatrixAt(i,m);p.setFromMatrixPosition(m);if(Rs.some(s=>Math.hypot(p.x-(s.x-OX),p.z-(s.y-OZ))<s.a*1.08+.03)){o3.position.set(0,-50,0);o3.scale.set(1e-4,1e-4,1e-4);o3.updateMatrix();palmI.setMatrixAt(i,o3.matrix)}}palmI.instanceMatrix.needsUpdate=true}
 ['oldRwy','oldHosp'].forEach(n=>{const o=oScene.getObjectByName(n);if(o)o.visible=false});bI.visible=false;
 if(newPalms.length){const pm=new THREE.InstancedMesh(palmGeo,palmM,newPalms.length);newPalms.forEach((q,i)=>{o3.position.set(q[0],TOP,q[1]);o3.rotation.set(0,rnd()*6.28,0);o3.scale.setScalar(q[2]);o3.updateMatrix();pm.setMatrixAt(i,o3.matrix)});pm.computeBoundingSphere();pm.castShadow=true;oScene.add(pm)}
 /* keep the boats in open water */
 {const mr=REGION.find(r=>r.name==='male');if(mr){const wet=(x,z)=>!mr.polys.some(P=>pip(P,x,z)||P.some(q=>Math.hypot(q[0]-x,q[1]-z)<.08));
  boats.forEach(b=>{for(let k=0;k<60;k++){const c=MP.clone().add(V((rnd()-.4)*4.8,0,(rnd()-.5)*4)),R=.3+rnd()*1.2;let ok=true;for(let q=0;q<28&&ok;q++){const a=q/28*Math.PI*2;ok=wet(c.x+Math.cos(a)*R,c.z+Math.sin(a)*R)}if(ok){b.c=c;b.R=R;break}if(k===59)b.g.visible=false}})}}
 SKIP=replaced;EXTRA=extra;drawDepth();dTex.needsUpdate=true;renderer.compile(oScene,camera);loadSat();initLife();initReal(D)};
const loadSat=()=>fetch('../data/sat/index.json').then(r=>r.ok?r.json():Promise.reject(r.status)).then(J=>{let slot=0;const tl=new THREE.TextureLoader();
 for(const r of REGION){const p=J.patches&&J.patches[r.name];if(!p||slot>3)continue;const i=slot++;const [w,s,e,n]=p.bbox,a=r.LLo(n,w),b=r.LLo(s,e);
  SATU.uSB.value[i].set(a[0],a[1],b[0],b[1]);const m=.45;SATU.uSC.value[i].set(Math.max(a[0],r.box[0]-m),Math.max(a[1],r.box[2]-m),Math.min(b[0],r.box[1]+m),Math.min(b[1],r.box[3]+m));
  tl.load(`../data/sat/${r.name}${TIER>1?'':'_lo'}.jpg`,t=>{t.colorSpace=THREE.NoColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;SATU['uS'+i].value=t;
   const t0=performance.now(),fadeIn=()=>{const k=Math.min(1,(performance.now()-t0)/1200);SATU.uSW.value[i]=k*k*(3-2*k);if(k<1)requestAnimationFrame(fadeIn)};fadeIn()})}}).catch(e=>console.warn('satellite imagery unavailable',e));
/* ---------- life: traffic lights at night, birds, fish shoals and manta rays, boat wakes ---------- */
const LIFE={traffic:null,birds:null,fish:null};
const initLife=()=>{
 /* traffic: headlights and tail-lights moving along the real streets (left-hand traffic) */
 if(TROADS.length){const RD=TROADS.map(P=>{const S=[0];for(let i=1;i<P.length;i++)S.push(S[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return{P,S,L:S[S.length-1]}}).filter(r=>r.L>.004);
  const tot=RD.reduce((a,r)=>a+r.L,0),pick=()=>{let x=rnd()*tot;for(const r of RD){x-=r.L;if(x<=0)return r}return RD[0]};
  const n=TIER>1?900:300,cars=[],pos=new Float32Array(n*3),col=new Float32Array(n*3),M2U=1/1430;
  for(let i=0;i<n;i++){const r=pick(),d=rnd()<.5?1:-1,head=rnd()<.55;cars.push({r,s:rnd()*r.L,d,v:(7+rnd()*7)*M2U*2.2,head});if(head)col.set([1,.93,.8],i*3);else col.set([1,.12,.08],i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aC',new THREE.BufferAttribute(col,3));const pts=new THREE.Points(g,lightMat(1.5,26,1));pts.frustumCulled=false;pts.renderOrder=3;oScene.add(pts);
  /* the same traffic by day, as painted cars, vans and motorbikes */
  const dm=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),new THREE.MeshStandardMaterial({roughness:.35,metalness:.2}),n);cars.forEach((c,i)=>{const k=rnd();c.dim=k<.55?[2,1.5,.8]:k<.9?[4.4,1.6,1.9]:[7,2.8,2.4];dm.setColorAt(i,col3.setRGB(...[[.8,.8,.8],[.05,.05,.06],[.6,.05,.04],[.1,.2,.45],[.9,.9,.88],[.75,.6,.1]][rnd()*6|0]))});dm.frustumCulled=false;oScene.add(dm);
  LIFE.traffic={cars,pos,g,pts,M2U,dm}}
 /* birds: frigatebird flocks wheeling over the project islands */
 {const n=54,geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,-.35, -1,0,.05, 0,0,.25, 0,0,-.35, 0,0,.25, 1,0,.05, 0,0,-.35,0,0,.6,0,.02,.2],3));geo.computeVertexNormals();
  const m=new THREE.MeshBasicMaterial({color:0x111015,side:THREE.DoubleSide});m.onBeforeCompile=sh=>{sh.uniforms.uT=uT;sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\nfloat fl=sin(uT*(7.+mod(float(gl_InstanceID),5.))+float(gl_InstanceID)*1.7);transformed.y+=abs(transformed.x)*fl*.55;transformed.x*=1.-.18*abs(fl);')};
  const im=new THREE.InstancedMesh(geo,m,n);im.frustumCulled=false;oScene.add(im);
  const anchors=[MP.clone(),isP(I_KV),isP(I_KH)],B=[];for(let i=0;i<n;i++){const f=i%3;B.push({c:anchors[f],R:.25+rnd()*.55,h:.18+rnd()*.3,a:rnd()*6.28,w:(.25+rnd()*.25)*(f===1?-1:1),ph:rnd()*6.28,sz:.012+rnd()*.006})}
  LIFE.birds={im,B}}
 /* fish shoals and manta rays in the shallow water next to the islands */
 {const spots=[];const ring=(P,c)=>{for(let k=0;k<3;k++){const i=(rnd()*P.length)|0,a=P[i],b=P[(i+1)%P.length],f=rnd(),x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;let dx=x-c[0],dz=z-c[1];const L=Math.hypot(dx,dz)||1;const o=(45+rnd()*70)/1430;spots.push([x+dx/L*o,z+dz/L*o])}};
  REGION.forEach(r=>r.polys.forEach(P=>{const c=cenA(P);if(c[2]>2e-6&&c[2]<.6&&rnd()<.6)ring(P,c)}));
  [I_KV,I_KH].forEach(j=>{const s=ISL[j];if(!s)return;for(let k=0;k<5;k++){const t=rnd()*6.28,rr=1.22+rnd()*.25,ex=Math.cos(t)*s.a*rr,ez=Math.sin(t)*s.b*rr,c=Math.cos(-s.r),sn=Math.sin(-s.r);spots.push([s.x-OX+ex*c+ez*sn,s.y-OZ-ex*sn+ez*c])}});
  const per=TIER>1?26:12,N=spots.length*per+Math.min(10,spots.length);if(spots.length){const ia=new Float32Array(N*4),ib=new Float32Array(N*4);let q=0;
   spots.forEach(sp=>{const R=.012+rnd()*.02,sp0=rnd()*6.28,sv=(rnd()<.5?-1:1)*(.18+rnd()*.15);for(let k=0;k<per;k++){ia.set([sp[0],sp[1],R,sp0],q*4);ib.set([sv,(rnd()-.5)*.012,rnd()*6.28,0],q*4);q++}});
   for(let k=0;q<N;k++,q++){const sp=spots[(rnd()*spots.length)|0];ia.set([sp[0],sp[1],.03+rnd()*.03,rnd()*6.28],q*4);ib.set([(rnd()<.5?-1:1)*.06,0,rnd()*6.28,1],q*4)}
   const geo=new THREE.InstancedBufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,-1,1,0,-1,1,0,1,-1,0,1],3));geo.setIndex([0,2,1,0,3,2]);geo.setAttribute('aA',new THREE.InstancedBufferAttribute(ia,4));geo.setAttribute('aB',new THREE.InstancedBufferAttribute(ib,4));geo.instanceCount=N;
   const mat=new THREE.ShaderMaterial({uniforms:{uT,uN:NIGHT},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`attribute vec4 aA,aB;uniform float uT;varying vec2 vQ;varying float vK;void main(){vK=aB.w;float t=uT*aB.x+aA.w+aB.z*.04;float r=aA.z+aB.y+sin(uT*.7+aB.z)*.002;
     vec2 c=aA.xy+vec2(cos(t),sin(t)*.6)*r;vec2 dir=normalize(vec2(-sin(t),cos(t)*.6)*sign(aB.x));float L=vK>.5?.006:.0016,W=vK>.5?.0062:.0006;
     vec2 sd=vec2(-dir.y,dir.x);float wig=vK>.5?0.:sin(uT*14.+aB.z*5.)*.25*position.z;vec2 p=c+dir*position.z*L+sd*(position.x*W+wig*W);vQ=vec2(position.x,position.z);gl_Position=projectionMatrix*viewMatrix*vec4(p.x,.0011,p.y,1.);}`,
    fragmentShader:`uniform float uN;varying vec2 vQ;varying float vK;void main(){float a;if(vK>.5){float b=abs(vQ.x)+max(vQ.y,0.)*1.1+max(-vQ.y,0.)*.45;a=smoothstep(1.,.75,b)*.42;}else{float b=length(vec2(vQ.x*1.,vQ.y*.9));a=smoothstep(1.,.5,b)*.34;}
     gl_FragColor=vec4(.02,.06,.08,a*(1.-uN*.85));}`});
   const fm=new THREE.Mesh(geo,mat);fm.frustumCulled=false;fm.renderOrder=1;oScene.add(fm);LIFE.fish=fm}}
 /* boat wakes: a spreading foam trail along each boat's path */
 {const segs=28;boats.forEach(b=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array((segs+1)*2*3),3));const uv=[];for(let k=0;k<=segs;k++)uv.push(0,k/segs,1,k/segs);g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const idx=[];for(let k=0;k<segs;k++){const a=k*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{uT,uA:AMB},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:VS,
   fragmentShader:'uniform float uT,uA;varying vec2 vUv;void main(){float e=abs(vUv.x-.5)*2.;float a=(1.-vUv.y)*(smoothstep(1.,.75,e)*.8+smoothstep(.55,.95,e)*.6)*(.55+.45*sin(vUv.y*60.-uT*4.+e*7.));gl_FragColor=vec4(vec3(.85,.95,1.)*a*.3*clamp(uA,.1,1.),1.);}'}));
  m.frustumCulled=false;m.renderOrder=1;oScene.add(m);b.wake={g,segs}})}};
const lifeUpdate=(dt,t)=>{
 const T=LIFE.traffic;const dayC=T&&NIGHT.value<.5&&camera.position.y<.8;if(T&&T.dm)T.dm.visible=dayC;if(T&&(NIGHT.value>.03||dayC)){T.pts.visible=NIGHT.value>.03;const {cars,pos,M2U}=T;for(let i=0;i<cars.length;i++){const c=cars[i];c.s+=c.v*c.d*dt;if(c.s<0||c.s>c.r.L){c.r=TROADS_R(T);c.s=c.d>0?0:c.r.L}
   const r=c.r,S=r.S;let k=1;while(k<S.length-1&&S[k]<c.s)k++;const a=r.P[k-1],b=r.P[k],L=(S[k]-S[k-1])||1,f=(c.s-S[k-1])/L,dx=(b[0]-a[0])/L*c.d,dz=(b[1]-a[1])/L*c.d,o=2.2*M2U;
   pos[i*3]=a[0]+(b[0]-a[0])*f-dz*o;pos[i*3+1]=TOP+.0012;pos[i*3+2]=a[1]+(b[1]-a[1])*f+dx*o;if(dayC){o3.position.set(pos[i*3],TOP+.0004,pos[i*3+2]);o3.rotation.set(0,-Math.atan2(dz,dx),0);o3.scale.set(c.dim[0]*1.35*M2U,c.dim[1]*1.6*M2U,c.dim[2]*1.35*M2U);o3.updateMatrix();T.dm.setMatrixAt(i,o3.matrix)}}if(dayC)T.dm.instanceMatrix.needsUpdate=true;T.g.attributes.position.needsUpdate=true}else if(T)T.pts.visible=false;
 const Bd=LIFE.birds;if(Bd){Bd.im.visible=NIGHT.value<.75&&WX.rain<.4;const bs=lerp(.22,1,clamp((camera.position.distanceTo(camT)-1)/4));if(Bd.im.visible){Bd.B.forEach((b,i)=>{b.a+=b.w*dt;const x=b.c.x+Math.cos(b.a)*b.R+Math.sin(t*.3+b.ph)*.06,z=b.c.z+Math.sin(b.a)*b.R*.8+Math.cos(t*.27+b.ph)*.06,y=b.h+Math.sin(t*.8+b.ph)*.03;
   o3.position.set(x,y,z);o3.rotation.set(0,b.w>0?Math.PI-b.a:-b.a,Math.sin(t*.6+b.ph)*.35*Math.sign(b.w));o3.scale.setScalar(b.sz*bs);o3.updateMatrix();Bd.im.setMatrixAt(i,o3.matrix)});Bd.im.instanceMatrix.needsUpdate=true}}
 boats.forEach(b=>{if(!b.wake||!b.g.visible)return;const p=b.wake.g.attributes.position.array,n=b.wake.segs;for(let k=0;k<=n;k++){const f=k/n,a=b.a-Math.sign(b.s)*f*(b.k===2?.34:.2)/Math.max(b.R,.3),x=b.c.x+Math.cos(a)*b.R,z=b.c.z+Math.sin(a)*b.R,tx=-Math.sin(a),tz=Math.cos(a),w=.0022+f*.028;
   p[k*6]=x+Math.cos(a)*w;p[k*6+1]=.0016;p[k*6+2]=z+Math.sin(a)*w;p[k*6+3]=x-Math.cos(a)*w;p[k*6+4]=.0016;p[k*6+5]=z-Math.sin(a)*w}b.wake.g.attributes.position.needsUpdate=true})};
const TROADS_R=T=>T.cars[(rnd()*T.cars.length)|0].r;
const osmUpdate=()=>{REGION.forEach(r=>{const d=camera.position.distanceTo(r.c)-r.r;r.detail.visible=d<70});const pl=oScene.getObjectByName('placeLights');if(pl){pl.visible=NIGHT.value>.04;if(!pl.userData.u)pl.userData.u=pl.material.uniforms.uN={value:0};pl.userData.u.value=NIGHT.value*lerp(1,.3,lowK)*(1-WX.rain*.6)}
 NIGHTOBJ.forEach(o=>{o.m.emissiveIntensity=lerp(o.d,o.n,NIGHT.value)})};
const loadOSM=u=>fetch(u).then(r=>r.ok?r.json():Promise.reject(r.status));
loadOSM('../data/osm2.json').catch(()=>loadOSM('../data/osm.json')).then(D=>{try{buildOSM(D)}catch(e){console.error('osm',e);try{initLife()}catch(_){}}}).catch(e=>{console.warn('osm data unavailable',e);try{initLife()}catch(_){}});

renderer.compile(oScene,camera);
/* ---------- v4: living sea, air traffic, live sky controls ---------- */
const SND=createSound();
const toastE=$('#sight');let toastT=0;
const LIFE4=createLife({scene:oScene,uT,NIGHT,AMB,KEY,sunL,WU:WX.U,RIP,TIER,RM,onSight:(k,first)=>{const n=NAMES[k];toastE.innerHTML=`<i></i><b>${n[0]}</b>${n[1]?`<span>${n[1]}</span>`:''}${first?'<em>First sighting</em>':''}`;toastE.dataset.k=k;toastE.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toastE.classList.remove('on'),6500);sightLog()}});
const AIR=createAir({scene:oScene,uT,NIGHT,life:LIFE4,TIER});
WX.onThunder=(d,v)=>SND.thunder(d,v);
let HQM=null;
const initReal=D=>{const r=REGION.find(q=>q.name==='male');if(!r)return;
 const rs=(D.places||[]).filter(p=>p[2]==='resort').map(p=>{const q=LL(p[1],p[0]);let bj=-1,bd=1.6;ISL.forEach((s,j)=>{const d=Math.hypot(s.x-OX-q[0],s.y-OZ-q[1]);if(d<bd){bd=d;bj=j}});return bj>=0?{name:p[4],p:wp(ISL[bj].x,ISL[bj].y).setY(0)}:null}).filter(Boolean).map(o=>({...o,d:o.p.distanceTo(MP)})).filter(o=>o.d>3&&o.d<75).sort((a,b)=>a.d-b.d);
 AIR.init(r,[{name:'Kuda Villingili',p:KVp.clone().add(V(-.16,0,.2)).setY(0)},...rs],TOP);
 STG.air={p:AIR.toW(5930,-720).setY(.15),t:AIR.toW(4860,-1650).setY(.012)};
 /* Velana: runway markings, rubber, taxiway lines */
 {const W=[],Y=[],K=[],yy=TOP+.00115,qd=(A,x0,y0,x1,y1)=>{const a=AIR.toW(x0,y0),b=AIR.toW(x1,y0),c=AIR.toW(x1,y1),d=AIR.toW(x0,y1);A.push(a.x,0,a.z,c.x,0,c.z,b.x,0,b.z,a.x,0,a.z,d.x,0,d.z,c.x,0,c.z)},X=4830;
  for(const [e,s] of [[-2620,1],[690,-1]]){for(let k=0;k<6;k++)for(const g of [-1,1])qd(W,X+g*(3+k*3.4),e+s*6,X+g*(4.9+k*3.4),e+s*42);for(const g of [-1,1]){qd(W,X+g*7,e+s*400,X+g*14,e+s*452);for(const [o,n] of [[150,3],[300,2],[600,2],[750,1]])for(let k=0;k<n;k++)qd(W,X+g*(8+k*3.4),e+s*o,X+g*(10+k*3.4),e+s*(o+24))}
   for(let k=0;k<26;k++){const o=230+Math.random()*560,x=X+(Math.random()<.5?-1:1)*(2.6+Math.random()*2.4);qd(K,x-.5,e+s*o,x+.5,e+s*(o+90+Math.random()*190))}}
  for(const g of [-1,1])qd(W,X+g*21.4,-2620,X+g*22.6,690);
  (D.regions.male.rw||[]).forEach(a=>{if(a[0]!=='taxiway')return;for(let i=2;i+3<a.length;i+=2){const x0=a[i],y0=a[i+1],x1=a[i+2],y1=a[i+3],L=Math.hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/L*.9,ny=(x1-x0)/L*.9,p=[[x0+nx,y0+ny],[x1+nx,y1+ny],[x1-nx,y1-ny],[x0-nx,y0-ny]].map(q=>AIR.toW(...q));for(const j of [0,1,2,0,2,3])Y.push(p[j].x,0,p[j].z)}});
  const mk=(A,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A,3));{const n=new Float32Array(A.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('normal',new THREE.BufferAttribute(n,3))}const o=new THREE.Mesh(g,m);o.position.y=yy;o.renderOrder=2;oScene.add(o)},P=(c,o)=>new THREE.MeshLambertMaterial({color:c,transparent:true,opacity:o,side:THREE.DoubleSide,depthWrite:false,emissive:c,emissiveIntensity:.06,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});
  mk(K,P(0x050506,.35));mk(W,P(0xf4f4f2,.92));mk(Y,P(0xe0a818,.85));
  ['36','18'].forEach((t,i)=>{const c=document.createElement('canvas');c.width=128;c.height=96;const g=c.getContext('2d');g.fillStyle='#fff';g.font='700 92px Inter,Arial,sans-serif';g.textAlign='center';g.fillText(t,64,80);const m=P(0xffffff,.92);m.map=new THREE.CanvasTexture(c);const q=new THREE.Mesh(new THREE.PlaneGeometry(26*U1M,26*U1M),m);q.rotation.x=-Math.PI/2;q.rotation.z=i?Math.PI:0;q.position.copy(AIR.toW(4830,i?620:-2550)).setY(yy);q.renderOrder=2;oScene.add(q)})}
 const h=r.LLo(4.17203,73.51014),H=V(h[0],TOP,h[1]);
 STG.city={p:H.clone().add(V(1.02,.47,-1.12)),t:H.clone().add(V(-.02,.055,.02))};
 {const s=openWater();STG.sky.c.copy(s)}buildO();
 /* the RoseWare office at its real address: a red marker light over Ma. Nooru Villa */
 const g=new THREE.Group();g.position.copy(H);const bm=new THREE.Mesh(new THREE.CylinderGeometry(.0065,.0065,.62,16,1,true).translate(0,.31,0),new THREE.ShaderMaterial({uniforms:{uT,uA:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:VS,fragmentShader:'uniform float uT,uA;varying vec2 vUv;void main(){float a=pow(1.-vUv.y,1.7)*(.7+.3*sin(vUv.y*34.-uT*5.));gl_FragColor=vec4(vec3(1.,.16,.1)*a*3.*uA,1.);}'}));g.add(bm);
 const rg=[0,1,2].map(()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.92,1,64),new THREE.MeshBasicMaterial({color:new THREE.Color(3,.4,.28),transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.position.y=.052;g.add(m);return m});oScene.add(g);
 HQM={g,P:H,w:0,tick(t){const w=this.w;g.visible=w>.01;bm.material.uniforms.uA.value=w;rg.forEach((m,k)=>{const q=(t*.3+k/3)%1;m.scale.setScalar(.012+q*.2);m.material.opacity=(1-q)*w*.7})}}};
/* the emptiest patch of sea near Malé, for the horizon chapter */
const openWater=()=>{let b=STG.sky.c.clone(),bd=0;for(let x=-16;x<=16;x+=1)for(let z=-16;z<=16;z+=1){const X=MP.x+x,Z=MP.z+z;if(Math.hypot(x,z)<4)continue;let d=1e9;ISL.forEach(s=>{d=Math.min(d,Math.hypot(s.x-OX-X,s.y-OZ-Z)-s.a)});REEF.forEach(r=>{for(const q of r.P)d=Math.min(d,Math.hypot(q[0]-OX-X,q[1]-OZ-Z)+.6)});if(d>bd&&d<3.2){bd=d;b.set(X,0,Z)}}return b};
/* horizon chapter: face the sun by day and at dusk, the Milky Way at night */
let skH=null;const skyHeading=rdt=>{let az;if(SKY.e>-7)az=Math.atan2(SUNT.x,-SUNT.z)+.2;else az=(SKY.mAlt>4&&SKY.mAlt<45&&SKY.frac>.3)?Math.atan2(MOON.x,-MOON.z)+.22:WX.milkyAz();const tg=-az;if(skH===null)skH=tg;skH+=Math.atan2(Math.sin(tg-skH),Math.cos(tg-skH))*(1-Math.exp(-1.1*rdt));return skH};
/* sea detail is computed from a nearby origin so it never loses precision */
const wO={x:0,z:0,set:false};
const waterFrame=()=>{const c=camera.position;water.position.set(c.x,0,c.z);if(!wO.set||Math.hypot(c.x-wO.x,c.z-wO.z)>7){wO.x=c.x;wO.z=c.z;wO.set=true;LIFE4.setOrigin(wO.x,wO.z)}waterU.uCamO.value.set(c.x-wO.x,c.z-wO.z)};
const sF=V(0,0,0);const stageFor=(uu,t)=>{const c=Math.round(uu);if(c===C_REEF){const S=STG.reef;waterU.uSt.value.set(S.c.x,S.c.z,.42);sF.copy(camT).sub(camera.position).setY(0).normalize();LIFE4.setStage(true,'reef',S.c.x+S.f.x*.008,S.c.z+S.f.z*.008,S.f.x,S.f.z,34)}
 else if(c===C_SKY){waterU.uSt.value.set(1e5,1e5,1);sF.copy(camT).sub(camera.position).setY(0).normalize();LIFE4.setStage(true,'sky',camT.x+sF.x*.07,camT.z+sF.z*.07,sF.x,sF.z,120)}
 else{if(Math.abs(uu-C_REEF)>.9)waterU.uSt.value.set(1e5,1e5,1);LIFE4.setStage(false);if(LIFE4.acts.length)LIFE4.clear()}
 lowK=1-clamp((camera.position.distanceTo(camT)-2.2)/2.5);{const y=-.0192*lowK;sandI.position.y=vegI.position.y=palmI.position.y=y;const pl=oScene.getObjectByName('placeLights');if(pl)pl.position.y=y}PALMS.value=lerp(.3,1,clamp((camera.position.distanceTo(camT)-1.6)/3.5));
 boats.forEach(b=>{b.nav.visible=NIGHT.value>.3;b.nav.scale.setScalar(clamp(camera.position.distanceTo(b.g.position)*.6,.6,3))})};
/* redhan follows the cursor over dark water */
const gT={x:1e9,z:0,t:0};const glowTrail=(x,z,dist,t,tap)=>{if(NIGHT.value<.25)return;const s=dist*.024;const d=Math.hypot(x-gT.x,z-gT.z);if(tap){for(let q=0;q<7;q++){const a=q*.9;LIFE4.stamp(x+Math.cos(a)*s*q*.32,z+Math.sin(a)*s*q*.32,s*(1.1+q*.1),0,3.4,1.3)}gT.x=x;gT.z=z;gT.t=t;return}
 if(d>s*24||t-gT.t>.6){gT.x=x;gT.z=z;gT.t=t;LIFE4.stamp(x,z,s,0,2.8,.9);return}const st=s*.42;if(d<st)return;const n=Math.min(9,Math.floor(d/st));for(let q=1;q<=n;q++){const f=q/n;LIFE4.stamp(gT.x+(x-gT.x)*f+(Math.random()-.5)*s*.35,gT.z+(z-gT.z)*f+(Math.random()-.5)*s*.35,s*(.7+Math.random()*.6),0,2.4+Math.random()*1.6,.5)}gT.x=x;gT.z=z;gT.t=t};
/* live labels: the flight on approach, the office, animals */
const lbT=V(0,0,0);const liveTags=(list,uu,t)=>{const near=c=>Math.abs(uu-c)<.4;
 if(near(C_AIR)&&AIR.ready){const p=AIR.lead;if(p&&p.g.visible)list.push(tagFor(p.g.position.clone().setY(p.g.position.y+.02),{app:'On approach · runway '+(p.n?'36':'18'),roll:'Touchdown',dep:'Departing'}[p.ph]||'','br'));const s=AIR.seas.find(q=>q.g.position.distanceTo(camera.position)<2.2&&q.fast>.2&&q.wet);if(s)list.push(tagFor(s.g.position.clone().setY(s.g.position.y+.012),'Seaplane · '+s.name,'br'))}
 if(near(C_CITY)&&HQM)list.push(tagFor(HQM.P.clone().setY(HQM.P.y+.17),'RoseWare · Buruzu Magu','hq'));
 if((near(C_REEF)||near(C_SKY))&&toastE.classList.contains('on')){const a=LIFE4.acts[LIFE4.acts.length-1];if(a&&a.at&&NAMES[a.k])list.push(tagFor(lbT.copy(a.at).setY(Math.max(0,a.at.y)+.0016).clone(),NAMES[a.k][0],'br'))}};
/* sky and weather controls */
const tdE=$('#tod');tdE.querySelector('.tl').addEventListener('click',()=>{const o=tdE.classList.toggle('open');tdE.querySelector('.tl').setAttribute('aria-expanded',o)});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#tod')){tdE.classList.remove('open');tdE.querySelector('.tl').setAttribute('aria-expanded',false)}});
const pick=(sel,b)=>$$(sel).forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});
$$('#tod [data-tm]').forEach(b=>b.addEventListener('click',()=>{pick('#tod [data-tm]',b);setClock(b.dataset.tm)}));$$('#tod [data-wx]').forEach(b=>b.addEventListener('click',()=>{pick('#tod [data-wx]',b);WX.set(b.dataset.wx)}));
const sightLog=()=>{const n=['school','dolphin','manta','turtle','eagle','flying','shark'];$('#slog').innerHTML=n.map(k=>`<span class="${k==='school'||LIFE4.seen.has(k)?'on':''}">${NAMES[k][0]}</span>`).join('')};sightLog();
$('#snd').addEventListener('click',()=>{const o=SND.toggle();$('#snd').classList.toggle('on',o);$('#snd').setAttribute('aria-pressed',o)});
if(QS.get('wx'))WX.set(QS.get('wx'));if(QS.get('see'))setTimeout(()=>{const iv=setInterval(()=>{if(LIFE4.st.on){clearInterval(iv);LIFE4.spawn(QS.get('see'))}},400)},500);

const tagFor=(P,txt,cls)=>({P,txt,cls});
const oState={rv:0};
const oUpdate=(dt,rdt,t,uu,W,H)=>{
 skyM.position.copy(camera.position);osmUpdate();
 boats.forEach(b=>{b.a+=b.s*dt;const x=Math.cos(b.a)*b.R,z=Math.sin(b.a)*b.R;b.g.position.set(b.c.x+x,0,b.c.z+z);b.g.rotation.y=-b.a+(b.s>0?0:Math.PI);b.g.position.y=Math.sin(t*1.3+b.a*9)*.0004;b.g.rotation.z=Math.sin(t*1.1+b.a*20)*.03});
 pinObjs.forEach(p=>p.rings.forEach((r,q)=>{const k=((t*.5+q/3)%1);r.scale.setScalar(.35+k*2.2);r.material.opacity=(1-k)*.55}));
 oState.rv=uu<C_AT?0:damp(oState.rv,1,1.1,rdt);
 const exW=clamp(1-Math.abs(uu-C_FIND)/.6),closeW=clamp(1-Math.max(0,C_ML-uu)/.7)*clamp(1-Math.max(0,uu-C_SKY)/.7),lowW=Math.max(...[C_AIR,C_CITY,C_REEF,C_SKY].map(q=>clamp(1-Math.abs(uu-q)/.8)));
 routes.forEach(r=>{r.m.uniforms.uRv.value=clamp(oState.rv*1.4-r.d/600);const sel=(exSel===r.k||exHover===r.k)?1:0;r.m.uniforms.uSel.value=damp(r.m.uniforms.uSel.value,sel,6,rdt);r.m.uniforms.uA.value=lerp(1,.6,NIGHT.value)*lerp(1,.35,closeW)*(1-lowW)*(exSel>=0?lerp(1,sel?1:.05,exW):1)});
 beamM.uniforms.uA.value=lerp(1,.55,closeW)*lerp(1,.55,NIGHT.value)*(1-lowW);pinObjs.forEach(p=>p.rings.forEach(r=>r.visible=lowW<.6));if(HQM)HQM.w=clamp(1-Math.abs(uu-C_CITY)/.7);
 outl.forEach((l,k)=>{if(!l)return;const tg=exW*(k===exSel?1:k===exHover?.8:.18);l.material.opacity=damp(l.material.opacity,tg,6,rdt)});
 const cf=lerp(1,.06,clamp((camera.position.y-52)/70));clouds.forEach((c,q)=>{c.position.x+=dt*.6;if(c.position.x>90)c.position.x=-90;const dc=c.position.distanceTo(camera.position);c.material.opacity=c.userData.o*cf*clamp((dc-12)/45)*lerp(.55,2.1,WX.cov)*clamp((camera.position.y-4)/14,0,1)});
 /* plane */
 let ppos=null,pnext=null;
 if(uu>C_REEF+.3&&uu<C_KH){const e=clamp((uu-C_REEF-.3)/.66),A=KVp.clone().setY(.3),B=KHp.clone().setY(.3),M=A.clone().add(B).multiplyScalar(.5);M.y=26;const cq=new THREE.QuadraticBezierCurve3(A,M,B);ppos=cq.getPoint(e);pnext=cq.getPoint(Math.min(1,e+.01));if(e>.995)pnext=ppos.clone().add(V(-1,0,0))}
 else if(exW>.5&&planeK>=0){planeT=Math.min(1,planeT+rdt/5.5);const r=routes.find(r=>r.k===planeK);if(r){if(planeT<1){const e=planeT<.5?2*planeT*planeT:1-Math.pow(-2*planeT+2,2)/2;ppos=r.curve.getPoint(e).add(V(0,.6,0));pnext=r.curve.getPoint(Math.min(1,e+.01)).add(V(0,.6,0))}else{const h=AT[planeK],C=wp(h[2],h[3],2.2),a=t*.25,R=Math.max(h[4],h[5])*.55;ppos=C.clone().add(V(Math.cos(a)*R,0,Math.sin(a)*R));pnext=C.clone().add(V(Math.cos(a+.02)*R,0,Math.sin(a+.02)*R))}}}
 else if(uu>=C_KH-.05&&uu<C_KH+.6){const C=KHp.clone().add(V(-1.2,2.4,-2.2)),a=t*.3;ppos=C.clone().add(V(Math.cos(a)*2.6,0,Math.sin(a)*2.6));pnext=C.clone().add(V(Math.cos(a+.02)*2.6,0,Math.sin(a+.02)*2.6))}
 plane.visible=trail.visible=!!ppos;if(ppos)flyPlane(ppos,pnext);
 /* tags */
 const list=[];pinObjs.forEach(p=>{if(p.i===I_KV&&(uu<C_AT+.6||uu>C_KH+.6))return;if(lowW>.4)return;list.push(tagFor(p.P.clone().setY(.4),p.label,p.hq?'hq':'pj'))});
 if(uu>C_ML-.45&&uu<C_ML+.6)BRTAG.forEach(b=>list.push(tagFor(b.P,b.txt,'br')));
 if(uu>C_FIND-.4){list.push(tagFor(wp(165.6,37.3,.5),'Haa Alif','end'));list.push(tagFor(wp(176.7,627.4,.5),'Addu','end'))}
 if(exW>.3){[exHover,exSel].forEach((k,q)=>{if(k>=0&&AT[k][0]!=='male')list.push(tagFor(wp(AT[k][2],AT[k][3],.5),AT[k][1],q?'sel':'hov'))})}
 liveTags(list,uu,t);
 const v=V(0,0,0);let n=0;list.forEach(g=>{v.copy(g.P).project(camera);if(v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1)return;let el=tagPool[n];if(!el){el=document.createElement('span');tagsEl.appendChild(el);tagPool.push(el)}const cn='t3 '+g.cls;if(el.className!==cn)el.className=cn;if(el.textContent!==g.txt)el.textContent=g.txt;let tx=(v.x+1)/2*W;if(g.cls==='br'){const hw=(el.offsetWidth||160)/2+10;tx=clamp(tx,hw,W-hw)}el.style.transform=`translate(${tx.toFixed(1)}px,${((1-v.y)/2*H).toFixed(1)}px) translate(-50%,-130%)`;el.style.display='';n++});for(let q=n;q<tagPool.length;q++)tagPool[q].style.display='none';
 return exW};

/* ---------- loop ---------- */
let lastOn=0,sp=progU()/(N-1),last=performance.now(),lastC=-1,skyT=0,ripI=0,shHov=0,shPulse=0;const ripL={x:1e9,y:1e9,t:-9};
const camP=V(0,0,0),camT=V(0,0,0),tmp=V(0,0,0),UP=V(0,1,0),exP=V(0,0,0),exT=V(0,0,0),exCP=V(0,0,0),exCT=V(0,0,0);let exOn=false;
const ss=x=>x*x*(3-2*x);
exTap=()=>{if(Math.abs(curU-C_FIND)>.5)return;const h=ray.intersectObjects(hits,false);if(h.length)pickAtoll(h[0].object.userData.k)};
const loop=now=>{requestAnimationFrame(loop);const rdt=Math.min((now-last)/1000,.25),dt=Math.min(rdt,.05);last=now;const t=uT.value+=dt;
 if(started&&introT<1)introT=Math.min(1,introT+rdt/2.8);
 const p=(window.__v4.peek??progU())/(N-1);sp=Math.abs(p-sp)<1e-5?p:damp(sp,p,RM?30:6.5,rdt);perfTick(rdt);
 jumpK=damp(jumpK,jumpOn?1:0,9,rdt);const u=sp*(N-1),i=Math.min(Math.floor(u),N-2),e=dw(u-i),uu=lerp(i+e,u,jumpK),W=innerWidth,H=innerHeight;
 let sx=0,sy=0,fade=0;const ocean=uu>=C_DIG+.5;
 if(ocean!==(mode===1)){mode=ocean?1:0;document.body.classList.toggle('ocean',ocean);fin.uniforms.uGr.value=ocean?.016:.045;fin.uniforms.uAb.value=ocean?.0012:.007;rp.scene=ocean?oScene:scene;camera.far=ocean?2600:500;bloom.threshold=ocean?.9:.92;bloom.strength=mobile?.55:.62;renderer.toneMappingExposure=1.05;hoverL=-1;exHover=-1;canvas.style.cursor='';if(!ocean)hideTags()}
 if(!ocean){
  const us=Math.min(uu,C_DIG),si=Math.min(Math.floor(us),C_DIG-1),se=us-si,A=KF[si],B=KF[si+1];
  posC.getPoint(us/C_DIG,camP);tgtC.getPoint(us/C_DIG,camT);
  const gap=lerp(G[si],G[si+1],se),sh=lerp(A.sh,B.sh,se);sx=lerp(A.sx,B.sx,se);sy=lerp(A.sy,B.sy,se);
  let fk=0;LAY.forEach((L,k)=>{if(L.act>LAY[fk].act)fk=k});const fs=clamp((LAY[fk].act-.55)/.45)*(gap>2?1:0);
  let topY=0;LAY.forEach((L,k)=>{
   const lt=clamp((introT*2.8-k*.32)/.85),b=RM?1:bounce(lt);if(!landed[k]&&lt>.37&&started){landed[k]=1;flash=Math.min(1.2,flash+.55);shake+=.35}
   const tgtA=lerp(A.act[k],B.act[k],se)+(hoverL===k?.25:0);L.act=damp(L.act,tgtA,5,rdt);const act=L.act;L.a.value=act;
   const y=k*gap+(k>fk?3.4*fs:k<fk?-.8*fs:.3*fs)+(1-b)*16+(RM?0:Math.sin(t*.9+k*1.3)*.05);L.g.position.y=y;if(k===4)topY=y;
   L.g.rotation.y=(1-b)*.6*(k%2?1:-1);
   L.tm.emissiveIntensity=.08+act*act*1.4+flash*.5;L.em.color.copy(RED).multiplyScalar(.2+act*act*2.6+flash*2);L.sm.color.setScalar(.09+act*.05).multiply(new THREE.Color(1.15,.85,.88));
   {const q=.22+act*.6;L.EQ.color.setRGB(.85*q,.8*q,.79*q)}L.under.material.opacity=act>.9?(act-.9)*1.2:0;
   L.tick&&L.tick(dt,act,t)});
  fl.position.set(0,LAY[fk].g.position.y+1.6,0);fl.intensity=damp(fl.intensity,LAY[fk].act>.9?16:4,4,dt);
  const bot=-.6,top=topY+2.6,hgt=top-bot;
  risers.forEach(r=>{r.scale.y=Math.max(.01,topY+.25-(-.25));r.position.y=(topY+.25-.25)/2});
  shieldU.uA.value=damp(shieldU.uA.value,sh,4,rdt);shield.scale.y=hgt;shield.position.y=(top+bot)/2;shield.visible=shieldU.uA.value>.01;
  const sc=bot+((t*.22)%1)*hgt;shieldU.uScan.value=sc;scan.position.y=sc;scan.material.opacity=shieldU.uA.value*.12*(Math.sin(((t*.22)%1)*Math.PI));scan.visible=shield.visible;
  nodes.forEach((n,k)=>{n.position.set(k&1?5.2:-5.2,k&4?top:bot,k&2?5.2:-5.2);n.material.opacity=shieldU.uA.value;n.visible=shield.visible});
  floorU.uG.value=.35+flash*1.2+LAY[fk].act*.35;
  const iE=RM?1:1-Math.pow(1-clamp(introT*1.1),3),dive=clamp((uu-C_DIG)/.5);digUpdate(dt,rdt,t,clamp(1-Math.abs(uu-C_DIG)/.62),topY);
  tmp.copy(camP).sub(camT).multiplyScalar(lerp(1.9,1,iE)*(1-ss(dive)*.82));
  if(!drag){yawOff=damp(yawOff,0,.6,dt);pitchOff=damp(pitchOff,0,.8,dt)}
  const yaw=yawOff+(RM?0:ptr.nx*.06+Math.sin(t*.08)*.06)+(1-iE)*.9+dive*.8;
  tmp.applyAxisAngle(UP,yaw);tmp.y+=pitchOff*tmp.length()*.5+(RM?0:ptr.ny*.4);
  camera.position.copy(camT).add(tmp);
  if(shake>0){camera.position.x+=(Math.random()-.5)*shake*.35;camera.position.y+=(Math.random()-.5)*shake*.35;shake=Math.max(0,shake-dt*2.2)}
  camera.lookAt(camT);camera.near=.1;
  fade=ss(clamp((dive-.5)/.5));flash=Math.max(flash,dive*.6);
  if(FINE&&ptr.moved&&!drag){nd.set(ptr.nx,ptr.ny);ray.setFromCamera(nd,camera);const h=ray.intersectObjects(hitObjs,false);hoverL=h.length?h[0].object.userData.L:-1;ptr.moved=false;
   canvas.style.cursor=hoverL>=0?'pointer':'';shHov=0;if(shield.visible){const hs=ray.intersectObject(shield,false);if(hs.length){shieldU.uHit.value.copy(hs[0].point);shHov=1}}}
  if(ptr.tap&&shield.visible){nd.set(ptr.tap.x,ptr.tap.y);ray.setFromCamera(nd,camera);const hs=ray.intersectObject(shield,false);if(hs.length){shieldU.uHit.value.copy(hs[0].point);shPulse=1}}ptr.tap=null;
  shPulse=Math.max(0,shPulse-rdt*.9);shieldU.uHA.value=damp(shieldU.uHA.value,Math.max(shHov*.55,shPulse*.8),5,rdt);
 }else{
  const uo=Math.max(uu,C_AT)-C_AT,oi=Math.min(Math.floor(uo),OKF.length-2),oe=uo-oi,A=OKF[oi],B=OKF[oi+1];
  segCam(A,B,oe);sx=lerp(A.sx,B.sx,oe);sy=lerp(A.sy,B.sy,oe);
  
  if(uu<C_AT){const k=(uu-C_AT+.5)/.5,q=(1-k)*(1-k);camP.y+=q*240;camP.z+=q*90;camT.y+=q*30;fade=1-ss(clamp(k/.55))}
  const exW=clamp(1-Math.abs(uu-C_FIND)/.6);
  if(exSel>=0){const h=AT[exSel];exT.copy(wp(h[2],h[3]));const d=(h[0]==='male'?9:Math.max(h[4],h[5])*2.7+16)*(mobile?1.6:1);exP.set(.38,.84,.62).normalize().multiplyScalar(d).add(exT);
   if(!exOn){exCP.copy(camP);exCT.copy(camT);exOn=true}const k=1-Math.exp(-1.8*rdt);exCP.lerp(exP,k);exCT.lerp(exT,k)}
  else if(exOn){const k=1-Math.exp(-1.8*rdt);exCP.lerp(camP,k);exCT.lerp(camT,k);if(exCP.distanceTo(camP)<.5)exOn=false}
  if(exOn){camP.lerp(exCP,exW);camT.lerp(exCT,exW)}
  tmp.copy(camP).sub(camT);
  if(!drag){yawOff=damp(yawOff,0,exW>.5?.15:.6,dt);pitchOff=damp(pitchOff,0,.8,dt)}
  const skW=clamp(1-Math.abs(uu-C_SKY)/.85);let hdg=0;tmp.y-=ss(skW)*NIGHT.value*.012;if(skW>0){hdg=skyHeading(rdt)*ss(skW)}
  const yaw=yawOff+hdg+(RM?0:ptr.nx*.035+Math.sin(t*.05)*.035);tmp.applyAxisAngle(UP,yaw);tmp.y+=pitchOff*tmp.length()*.5;
  camera.position.copy(camT).add(tmp);camera.position.y=Math.max(camera.position.y,.0085);camera.lookAt(camT);const vL=tmp.length();camera.near=clamp(vL*.02,.0018,8);
  waterFrame(t);stageFor(uu,t);
  if(DBGC){camera.position.set(MP.x+DBGC[0],DBGC[1],MP.z+DBGC[2]);camera.lookAt(MP.x+DBGC[3],DBGC[4],MP.z+DBGC[5]);camera.near=.01;camT.set(MP.x+DBGC[3],DBGC[4],MP.z+DBGC[5])}
  shadowFollow(camT,camera.position.distanceTo(camT));
  if(Math.abs(tGoal-tOff)>1e3){const k=1-Math.exp(-(RM?20:1.5)*rdt);tOff+=(tGoal-tOff)*k;if(Math.abs(tGoal-tOff)<2e4)tOff=tGoal;skyT=0}WX.update(dt,rdt,t,camera,Math.max(.05,vL),true,clamp(1-(camera.position.y-6)/26));skyT-=rdt;if(skyT<=0){skyT=TSPD>1||Math.abs(tGoal-tOff)>1e3||WX.flash>.02?0:.35;skyUpdate();if(WX.flash>.02){hemiL.intensity+=WX.flash*2.2;AMB.value+=WX.flash*.9}}renderer.toneMappingExposure=damp(renderer.toneMappingExposure,SKY.exp,3,rdt);bloom.strength=(mobile?.55:.62)*SKY.bl*lerp(1,.62,lowK);bloom.threshold=SKY.bt;
  AIR.update(dt,t,camera,WX);LIFE4.update(dt,t,camera,Math.abs(uu-Math.round(uu))<.42);if(HQM)HQM.tick(t);SND.update(true,clamp(1-camera.position.y/3),WX);oUpdate(dt,rdt,t,uu,W,H);lifeUpdate(dt,t);RES.value.set(W,H);
  {const tp=ptr.tap;if((FINE&&ptr.rip&&!drag)||tp){const q=tp||{x:ptr.nx,y:ptr.ny};nd.set(q.x,q.y);ray.setFromCamera(nd,camera);const o=ray.ray.origin,dd=ray.ray.direction;
    if(dd.y<-.01){const k=-o.y/dd.y,hx=o.x+dd.x*k,hz=o.z+dd.z*k,dist=k*1;const sc=clamp(dist*.03,.0016,6);glowTrail(hx,hz,dist,t,!!tp);
     if(tp||(t-ripL.t>.16&&(Math.hypot(hx-ripL.x,hz-ripL.y)>sc*1.2||t-ripL.t>.9))){ripI=(ripI+1)%4;RIP[ripI].set(hx,hz,t,sc*(tp?1.6:1));ripL.x=hx;ripL.y=hz;ripL.t=t}}}
   ptr.rip=false;ptr.tap=null}
  if(FINE&&exW>.5&&ptr.moved&&!drag){nd.set(ptr.nx,ptr.ny);ray.setFromCamera(nd,camera);const h=ray.intersectObjects(hits,false);exHover=h.length?h[0].object.userData.k:-1;ptr.moved=false;
   canvas.style.cursor=exHover>=0?'pointer':''}
  else if(exW<=.5&&exHover>=0){exHover=-1;canvas.style.cursor=''}
 }
 camera.setViewOffset(W,H,-sx*W,sy*H,W,H);camera.updateProjectionMatrix();
 flash=Math.max(0,flash-dt*1.6);fin.uniforms.uF.value=ocean?0:flash;fin.uniforms.uK.value=fade;
 const cR=Math.round(uu),near=Math.abs(uu-cR)<.3&&introT>.72&&(!jumpOn||cR===navT),c=jumpOn?navT:cR;curC=Math.round(p*(N-1));curU=uu;
 chaps.forEach(ch=>{const on=near&&+ch.dataset.c===cR;if(ch.classList.contains('on')!==on){ch.dataset.dir=on?(cR>=lastOn?'d':'u'):(cR>+ch.dataset.c||uu>+ch.dataset.c?'d':'u');ch.classList.toggle('on',on);if(on){lastOn=cR;scramble(ch.querySelector('.k'))}}});
 if(c!==lastC){lastC=c;dotBtns.forEach((b,k)=>{b.classList.toggle('on',k===c);if(k===c)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
  const nk=(c>=1&&c<=6)||c===C_DIG?0:c===C_SEC?1:c===C_AT?2:[C_ML,C_CITY,C_KV,C_KH].includes(c)?3:c===C_FIND?4:-1;navBtns.forEach((b,k)=>b.classList.toggle('on',k===nk));
  $('#dlabel').textContent=LABEL[c];$('#prevB').disabled=c<=0;$('#nextB').disabled=c>=N-1;
  const ch=chaps.find(x=>+x.dataset.c===c);if(ch&&!RM)ch.querySelectorAll('[data-count]').forEach(el=>{const to=+el.dataset.count,t0=performance.now(),dur=1100;const st=n=>{const k=Math.min(1,(n-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=Math.round(to*e);if(k<1)requestAnimationFrame(st)};el.textContent='0';setTimeout(()=>requestAnimationFrame(st),350)})}
 $('#cue').style.opacity=sp<.02&&introT>.9?1:0;
 if(ocean&&todEl){const kk=SKY.clock+SKY.ph+WX.label()+WX.temp;if(todEl.dataset.k!==kk){todEl.dataset.k=kk;todEl.querySelector('.tl').innerHTML=`${moonSVG(SKY.phase)}<span>Malé · ${SKY.clock} · ${WX.label()}${WX.mode==='live'&&WX.temp!=null?' '+WX.temp+'°':''}</span>`;$('#phN').textContent=SKY.ph}}
 composer.render()};

scene.traverse(o=>{if(o.isMesh&&o.material&&o.material.isMeshStandardMaterial&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}});
/* debug camera */
const DBGC=(QS.get('cam')||'').split(',').map(Number).filter(isFinite).length===6?QS.get('cam').split(',').map(Number):null;
const todEl=$('#tod');window.__v4={bench:(n=20)=>{const gl=renderer.getContext(),b=new Uint8Array(4),t0=performance.now();for(let i=0;i<n;i++){composer.render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b)}return +((performance.now()-t0)/n).toFixed(1)},ff:(sec,r=.05)=>{for(let q=0;q<sec;q+=r){uT.value+=r;AIR.update(r,uT.value,camera,WX);LIFE4.update(r,uT.value,camera,true);boats.forEach(b=>b.a+=b.s*r)}},wx:m=>{WX.set(m);WX.update(9,9,uT.value,camera,1,true,1)},WX,LIFE4,AIR,go,setClock,MP,REGION,camera,renderer,scene:oScene,U:()=>curU,jump:c=>{started=true;introT=1;stableC=c;measure();window.scrollTo(0,ANCH[c]);sp=c/(N-1)}};window.__sky={SKY,skyU,NIGHT,AMB,KEY,sunL,hemiL,shieldU,RIP,U:()=>curU};
const moonSVG=p=>{const r=6,a=2*Math.PI*p,rx=(Math.abs(Math.cos(a))*r).toFixed(2),s1=p<.5?1:0,gib=Math.cos(a)<0;return `<svg class="mi" viewBox="-7 -7 14 14" aria-hidden="true"><circle r="6" fill="#2a2630"/><path d="M0 -6A6 6 0 0 ${s1} 0 6A${rx} 6 0 0 ${gib?s1:1-s1} 0 -6Z" fill="#f2ead8"/></svg>`};
requestAnimationFrame(loop);
window.__ok=true;
}catch(err){console.error(err);window.__err=String(err&&err.stack||err);document.body.classList.add('nogl');document.querySelectorAll('.chap').forEach(c=>c.classList.add('on'));window.__ok=true}
