/* The living sea. Animals are modelled in metres and swim under the real water surface: every underwater vertex is
   projected on to the surface along the eye ray, so islands and boats still cover them correctly. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M2U } from './glsl.js?v=1798545048';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, R = Math.random, rr = (a, b) => a + R() * (b - a);
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/* ---------- modelling ---------- */
/* body: rows of [z, half width, height above, height below, centre y]; uv = (0..1 nose to tail, 0..1 around from the back) */
const loft = (rows, seg = 20, sub = 5) => {
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), S = [];
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < sub; k++) { const g = j => rows[clamp(j, 0, rows.length - 1)], t = k / sub; S.push(g(0).map((_, q) => { const v = cr(g(i - 1)[q], g(i)[q], g(i + 1)[q], g(i + 2)[q], t); return q > 0 && q < 4 ? Math.max(.002, v) : v; })); }
  S.push(rows[rows.length - 1]);
  const p = [], uv = [], ix = [], n = S.length;
  S.forEach((r, i) => { for (let j = 0; j <= seg; j++) { const a = j / seg * 6.28318, x = Math.sin(a), y = Math.cos(a); p.push(x * r[1], r[4] + (y > 0 ? y * r[2] : y * r[3]), r[0]); uv.push(i / (n - 1), j / seg); } });
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  return fin3(p, uv, ix, 0);
};
const fin3 = (p, uv, ix, part) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('aP', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3).fill(part), 1)); return g; };
/* fin: leading edge and trailing edge as curves (arrays of points), lens-shaped across */
const fin = (le, te, th, part = 1) => { const n = le.length, m = 6, p = [], uv = [], ix = []; const v = a => new THREE.Vector3(...a);
  const A = v(le[0]), B = v(te[0]), T = v(le[n - 1]), nrm = new THREE.Vector3().crossVectors(B.clone().sub(A), T.clone().sub(A)).normalize();
  for (let s = 0; s < 2; s++) { const base = p.length / 3; for (let i = 0; i < n; i++) for (let j = 0; j <= m; j++) { const q = v(le[i]).lerp(v(te[i]), j / m), w = Math.sin(Math.pow(j / m, .7) * Math.PI) * th * (1 - i / (n - 1) * .85) * (s ? -1 : 1); q.addScaledVector(nrm, w); p.push(q.x, q.y, q.z); uv.push(j / m, i / (n - 1)); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = base + i * (m + 1) + j, b = a + m + 1; s ? ix.push(a, a + 1, b, a + 1, b + 1, b) : ix.push(a, b, a + 1, a + 1, b, b + 1); } }
  return fin3(p, uv, ix, part); };
const mir = a => a.map(q => [-q[0], q[1], q[2]]);
const both = (le, te, th) => [fin(le, te, th), fin(mir(le), mir(te), th)];

const whaleShark = () => mergeGeometries([
  loft([[5.05, .55, .1, .14, .08], [4.98, .98, .24, .3, .06], [4.5, 1.12, .44, .46, .04], [3.4, 1.12, .68, .62, .03], [2, 1.02, .84, .72, 0], [.4, .88, .84, .66, 0], [-1.2, .66, .66, .5, .02], [-2.8, .4, .42, .32, .06], [-4, .2, .22, .18, .1], [-4.7, .1, .13, .11, .13], [-5, .04, .06, .05, .15]], 32, 5),
  ...both([[.92, -.25, 2.7], [1.5, -.36, 2.35], [2.15, -.5, 1.7], [2.62, -.62, .95]], [[.86, -.28, 1.55], [1.3, -.36, 1.45], [1.95, -.5, 1.1], [2.55, -.62, .8]], .07),
  fin([[0, .7, .3], [0, 1.15, -.15], [0, 1.55, -.6], [0, 1.78, -.98]], [[0, .66, -.95], [0, 1.0, -.95], [0, 1.4, -1.05], [0, 1.74, -1.14]], .06),
  fin([[0, .4, -2.5], [0, .62, -2.78], [0, .78, -3.05]], [[0, .36, -3.1], [0, .55, -3.12], [0, .74, -3.2]], .03),
  fin([[0, .15, -4.4], [0, .75, -4.95], [0, 1.45, -5.6], [0, 2.05, -6.15]], [[0, .12, -5.05], [0, .62, -5.3], [0, 1.3, -5.78], [0, 1.98, -6.25]], .05),
  fin([[0, .1, -4.45], [0, -.3, -4.85], [0, -.72, -5.25]], [[0, .12, -5.0], [0, -.2, -5.08], [0, -.66, -5.35]], .04),
  ...both([[.42, -.24, -2.3], [.72, -.34, -2.6], [.9, -.4, -2.85]], [[.36, -.24, -2.85], [.62, -.34, -2.9], [.86, -.4, -2.98]], .03)]);

const dolphin = () => mergeGeometries([
  loft([[1.12, .012, .012, .012, -.03], [1.06, .032, .026, .026, -.03], [.86, .042, .04, .036, -.03], [.8, .075, .085, .06, -.02], [.7, .125, .135, .1, 0], [.5, .17, .175, .16, 0], [.2, .195, .2, .195, 0], [-.15, .175, .185, .175, 0], [-.5, .11, .13, .11, .01], [-.8, .055, .085, .065, .015], [-.98, .03, .04, .03, .015], [-1.05, .012, .015, .012, .015]], 22, 4),
  fin([[0, .17, .12], [0, .28, .0], [0, .37, -.12], [0, .41, -.23]], [[0, .16, -.2], [0, .24, -.19], [0, .33, -.21], [0, .405, -.26]], .016),
  ...both([[.15, -.08, .42], [.26, -.15, .3], [.35, -.2, .16], [.4, -.23, .02]], [[.14, -.09, .22], [.23, -.15, .15], [.33, -.2, .06], [.395, -.23, -.02]], .014),
  ...both([[.0, .015, -.92], [.12, .015, -1.0], [.22, .015, -1.12], [.29, .015, -1.24]], [[.0, .015, -1.1], [.1, .015, -1.13], [.2, .015, -1.2], [.285, .015, -1.27]], .014)]);

const manta = () => { const p = [], uv = [], ix = [], nu = 40, nv = 14;
  for (let s = 0; s < 2; s++) { const base = p.length / 3; for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, a = Math.abs(u), le = .92 - .16 * a - 1.02 * Math.pow(a, 2.6) - (a < .13 ? .1 * (1 - a / .13) : 0), te = -.95 + .62 * Math.pow(a, .85) - .52 * Math.pow(a, 6), zl = le, zt = Math.min(te, le - .02);
    for (let j = 0; j <= nv; j++) { const v = j / nv, z = lerp(zl, zt, v), th = .27 * Math.pow(1 - a, 1.5) * Math.sin(Math.pow(v, .62) * Math.PI) + .012 * (1 - a) * Math.sin(v * Math.PI) + .02 * Math.sin(v * Math.PI); p.push(u * 2.3, s ? -th * .6 : th, z); uv.push(u * .5 + .5, v); } }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, b = a + nv + 1; s ? ix.push(a, a + 1, b, a + 1, b + 1, b) : ix.push(a, b, a + 1, a + 1, b, b + 1); } }
  const wing = fin3(p, uv, ix, 0), pa = wing.attributes.aP.array; for (let i = pa.length / 2; i < pa.length; i++) pa[i] = .3; /* underside */
  return mergeGeometries([wing, ...both([[.2, 0, .86], [.24, -.03, 1.05], [.2, -.1, 1.2]], [[.36, 0, .8], [.36, -.02, 1.0], [.26, -.1, 1.19]], .03), fin([[.02, .04, -.8], [.012, .03, -1.6], [.004, .02, -2.5]], [[-.02, .04, -.8], [-.012, .03, -1.6], [-.004, .02, -2.5]], .012)]); };

const turtle = () => mergeGeometries([
  loft([[.5, .1, .02, .03, 0], [.44, .27, .1, .06, 0], [.2, .4, .2, .09, 0], [-.1, .4, .21, .09, 0], [-.38, .24, .11, .05, 0], [-.52, .03, .02, .02, 0]], 22, 4),
  loft([[.82, .03, .03, .03, .02], [.76, .08, .07, .05, .02], [.64, .09, .08, .06, .01], [.48, .07, .05, .05, 0]], 12, 3).translate(0, 0, 0),
  ...both([[.28, 0, .4], [.55, 0, .42], [.82, -.01, .22], [.98, -.02, -.06]], [[.32, 0, .18], [.55, 0, .2], [.78, -.01, .04], [.95, -.02, -.12]], .02),
  ...both([[.2, 0, -.32], [.36, 0, -.42], [.46, -.01, -.58]], [[.14, 0, -.44], [.26, 0, -.56], [.42, -.01, -.64]], .015)]);

const fishGeo = () => mergeGeometries([loft([[.5, .015, .02, .02, 0], [.4, .05, .09, .09, 0], [.15, .075, .16, .15, 0], [-.15, .055, .12, .11, 0], [-.38, .015, .035, .035, 0], [-.42, .01, .02, .02, 0]], 8, 1), fin([[0, .02, -.36], [0, .12, -.52], [0, .2, -.64]], [[0, 0, -.42], [0, .06, -.53], [0, .18, -.67]], .004), fin([[0, -.02, -.36], [0, -.12, -.52], [0, -.2, -.64]], [[0, 0, -.42], [0, -.06, -.53], [0, -.18, -.67]], .004)]);

const flyer = () => mergeGeometries([fishGeo(), ...both([[.05, .03, .24], [.34, .08, .14], [.62, .1, -.08]], [[.05, .03, -.02], [.34, .08, -.06], [.6, .1, -.16]], .006), ...both([[.03, 0, -.12], [.18, .02, -.18], [.28, .02, -.27]], [[.03, 0, -.22], [.17, .02, -.26], [.27, .02, -.31]], .004)]);

/* ---------- shared shader ---------- */
const VCOMMON = (swim, inst) => `attribute float aP;uniform float uT,uSw,uPh,uWob;uniform vec3 uCam;varying vec2 vUv2;varying vec3 vN,vV;varying float vY,vPart,vK;${inst ? 'attribute vec4 aA,aB;uniform vec4 uSc;uniform vec3 uDirS;varying float vTone;' : ''}
 void main(){vec3 p=position,n=normal;vUv2=uv;vPart=aP;${swim}
 ${inst ? '' : 'vec4 mv=modelViewMatrix*vec4(p,1.);float wy=(modelMatrix*vec4(p,1.)).y;vN=normalize(mat3(modelMatrix)*n);'}
 vY=wy/${M2U.toExponential(6)};vec3 wv=(vec4(mv.xyz,0.)*viewMatrix).xyz;vV=-normalize(wv);
 vK=1.;vec4 c=projectionMatrix*mv;
 if(wy<0.){float k=uCam.y/(uCam.y-wy);vec3 s=mv.xyz*k;s.xy+=vec2(sin(uT*2.1+p.z*3.+vY*4.),cos(uT*1.7+p.x*3.))*uWob*(-s.z)*smoothstep(0.,1.2,-vY);
  vec4 c2=projectionMatrix*vec4(s,1.);c=c2;c.z-=c.w*(4e-6+9e-4*max(0.,k-.86));vK=k;}
 gl_Position=c;}`;
const FCOMMON = (pattern, inst) => `uniform float uT,uN,uAmb,uCov2,uFade,uClar;uniform vec3 uL,uLC2,uWater;varying vec2 vUv2;varying vec3 vN,vV;varying float vY,vPart,vK;${inst ? 'varying float vTone;' : ''}
 float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
 void main(){vec3 N=normalize(vN),V=normalize(vV);if(dot(N,V)<0.)N=-N;vec3 al=vec3(.3);float gl=.0;${pattern}
  float dp=max(0.,-vY),nl=max(dot(N,uL),0.);
  float ca=pow(abs(sin(vn(vUv2*vec2(26.,9.)+uT*.8)*6.283)),6.)*step(.02,dp)*smoothstep(.0,.6,N.y);
  vec3 lit=al*(uAmb*(.34+.3*N.y)+uLC2*nl*1.05*(1.-uCov2*.6)+vec3(.5,.9,.95)*ca*.3*(1.-uN)*(1.-uCov2));
  vec3 H=normalize(uL+V);float above=smoothstep(.12,-.05,dp);lit+=uLC2*pow(max(dot(N,H),0.),70.)*1.6*above*(1.-uCov2*.8);lit+=vec3(.5,.6,.7)*pow(1.-max(dot(N,V),0.),4.)*.4*uAmb*above;
  float ab=1.-exp(-dp*uClar);vec3 c=mix(lit*mix(vec3(1.),vec3(.62,.95,1.),smoothstep(0.,1.,dp)),uWater*(.4+.3*uAmb),ab*.42);
  float rim=pow(1.-max(dot(N,V),0.),1.5);c+=vec3(.02,.32,.95)*uN*(rim*.6+.05+step(.86,vn(vUv2*vec2(90.,40.)+uT*2.))*.7)*smoothstep(.0,.4,dp);
  float fr=.02+.98*pow(1.-max(V.y,0.),5.);float a=(1.-ab*.32)*mix(1.,1.-fr*.8,step(.001,dp))*uFade;a*=mix(1.,.72,uN);gl_FragColor=vec4(c,a);}`;

const PAT = {
  shark: `if(vPart<.5){float s=vUv2.x,an=abs(vUv2.y-.5)*2.;float top=smoothstep(.36,.5,an);
    vec2 g=vec2(s*34.,an*15.);float row=mod(floor(g.x),2.);vec2 c=fract(g)-.5;float r=.2+.12*h2(floor(g));float sp=smoothstep(r,r-.09,length(c*vec2(1.,.9)))*step(.5,row);
    float bar=smoothstep(.17,.08,abs(c.x+.1*(vn(vec2(an*9.,floor(g.x)))-.5)))*step(row,.5)*smoothstep(.95,.7,an)*smoothstep(.42,.52,an)*step(.24,s);
    vec2 g2=vec2(s*120.,an*46.);float hd=smoothstep(.3,.18,length(fract(g2)-.5))*smoothstep(.25,.2,s)*step(.35,h2(floor(g2)));
    float rid=smoothstep(.02,.0,abs(an-.72))+smoothstep(.02,.0,abs(an-.6))+smoothstep(.025,.0,abs(an-.985));
    vec3 back=mix(vec3(.075,.115,.155),vec3(.13,.18,.215),vn(vec2(s*14.,an*8.)));back*=1.-rid*.35;vec3 dot3=vec3(.72,.8,.78);back=mix(back,dot3,clamp(sp*(1.-step(s,.22))+bar*.55+hd*.8,0.,1.)*smoothstep(1.05,.9,s));
    float gill=step(.2,s)*step(s,.27)*smoothstep(.16,.06,abs(fract((s-.2)*70.)-.5))*smoothstep(.45,.5,an)*smoothstep(.72,.66,an);back*=1.-gill*.6;al=mix(vec3(.72,.76,.76),back,top);}
   else{vec2 g=vUv2*vec2(5.,9.);float sp=smoothstep(.26,.16,length(fract(g)-.5));al=mix(vec3(.1,.145,.185),vec3(.7,.78,.77),sp*.75);}`,
  dolphin: `if(vPart<.5){float s=vUv2.x,an=abs(vUv2.y-.5)*2.;float cape=.62+.1*sin(s*5.+.6);vec3 dk=vec3(.085,.1,.125),md=vec3(.32,.36,.4),wh=vec3(.86,.84,.8);al=mix(wh,md,smoothstep(.3,.4,an));al=mix(al,dk,smoothstep(cape-.04,cape+.05,an));
    float eye=smoothstep(.02,.012,length(vec2((s-.27)*1.,(an-.5)*.35)));al*=1.-eye*.9;al=mix(al,dk,smoothstep(.02,.0,abs(an-.47+.25*(s-.27)))*step(.27,s)*step(s,.48)*.7);}else al=vec3(.09,.105,.13);`,
  manta: `if(vPart<.5){if(vN.y<-.02)discard;float u=abs(vUv2.x-.5)*2.,v=vUv2.y;bool up=vPart<.15;vec3 bk=vec3(.028,.034,.044);float sh=smoothstep(.05,.0,abs(v-.27-u*.5)-.045*(1.-u*1.8))*smoothstep(.46,.26,u)*smoothstep(.07,.13,u);
    float tip=smoothstep(.93,1.,u);al=mix(bk,vec3(.74,.77,.78),clamp(sh*.8*(.7+.5*vn(vUv2*14.))+tip*.2,0.,1.));if(!up){float sp=smoothstep(.12,.05,abs(v-.62)+abs(u-.12)*.6)*step(.45,vn(vUv2*36.));al=mix(vec3(.85,.86,.85),bk,max(sp,smoothstep(.75,1.,v)*.7));}}else al=vec3(.03,.035,.045);`,
  turtle: `if(vPart<.5){float an=vUv2.y;vec2 g=vec2(vUv2.x*5.5,an*13.);g.x+=.5*mod(floor(g.y),2.);vec2 c=abs(fract(g)-.5);float e=smoothstep(.36,.47,max(c.x,c.y*.95));al=mix(mix(vec3(.23,.15,.07),vec3(.42,.3,.13),vn(g*3.)),vec3(.6,.5,.28),e*.7);}else{float n=smoothstep(.45,.6,vn(vUv2*vec2(9.,12.)));al=mix(vec3(.62,.54,.34),vec3(.2,.15,.08),n);}`,
  flyer: `float an=abs(vUv2.y-.5)*2.;al=vPart<.5?mix(vec3(.9,.95,1.),vec3(.06,.2,.46),smoothstep(.4,.6,an)):vec3(.62,.78,.92);al*=1.2;`,
  fish: `float an=abs(vUv2.y-.5)*2.;vec3 ca1=vTone<.5?vec3(.05,.3,.62):vTone<1.5?vec3(.86,.68,.12):vec3(.5,.62,.66);vec3 cb1=vTone<.5?vec3(.85,.78,.2):vTone<1.5?vec3(.92,.93,.9):vec3(.9,.95,.96);al=mix(cb1,ca1,smoothstep(.4,.62,an));if(vPart>.5)al=vTone<.5?vec3(.9,.8,.15):ca1;al*=1.25;`
};
const SWIM = {
  lateral: 'float zz=p.z;float am=uSw*(.02+.055*pow(clamp((2.2-zz)/8.,0.,1.),1.6)*8.);float ph=uPh+zz*.55;p.x+=sin(ph)*am;n.z-=cos(ph)*am*.55*n.x;',
  vertical: 'float zz=p.z;float am=uSw*.13*pow(clamp((.6-zz)/1.8,0.,1.),1.7);p.y+=sin(uPh+zz*1.6)*am;',
  flap: 'float u=abs(p.x)/2.3;float w=uSw*pow(u,1.45);p.y+=sin(uPh-u*1.15)*w*.95;p.x*=1.-.1*w*abs(sin(uPh-u*1.15));p.z-=w*.12*cos(uPh-u);float sl=cos(uPh-u*1.15)*w*.5;n=normalize(n+vec3(-sign(p.x)*sin(uPh-u*1.15)*w*.8,0.,0.));',
  flip: 'float u=max(0.,abs(p.x)-.3);if(aP>.5){float f=p.z>0.?1.:.45;p.y+=sin(uPh)*u*uSw*f;p.z-=cos(uPh)*u*.5*uSw*f;}'
};

export const NAMES = { school: ['Fusilier school', 'Muguraan'], dolphin: ['Spinner dolphins', 'Koamas'], manta: ['Manta ray', 'En madi'], turtle: ['Sea turtle', 'Velaa'], eagle: ['Eagle rays', 'Madi'], shark: ['Whale shark', 'Fehurihi'], flying: ['Flying fish', ''] };

export const createLife = ({ scene, uT, NIGHT, AMB, KEY, sunL, WU, RIP, TIER, RM, onSight }) => {
  const COM = { uT, uN: NIGHT, uAmb: AMB, uCov2: WU.uCov, uL: { value: KEY }, uLC2: { value: new THREE.Color(1, 1, 1) }, uWater: { value: new THREE.Color(.03, .36, .42) }, uCam: { value: new THREE.Vector3() }, uClar: { value: .24 } };
  const mat = (pat, swim, inst) => new THREE.ShaderMaterial({ uniforms: { ...COM, uSw: { value: 1 }, uPh: { value: 0 }, uFade: { value: 1 }, uWob: { value: .0014 }, uSc: { value: new THREE.Vector4() }, uDirS: { value: new THREE.Vector3(1, 0, 0) } }, vertexShader: VCOMMON(swim, inst), fragmentShader: FCOMMON(PAT[pat], inst), transparent: true, side: THREE.DoubleSide, depthWrite: true });
  const mk = (geo, pat, swim) => { const m = new THREE.Mesh(geo, mat(pat, SWIM[swim])); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.rotation.order = 'YXZ'; scene.add(m); return m; };

  /* ---------- marks on the water: redhan (bioluminescence) and white foam ---------- */
  const SN = TIER > 1 ? 420 : 200, sa = new Float32Array(SN * 4), sb = new Float32Array(SN * 4), sg = new THREE.InstancedBufferGeometry(); sb.fill(-99);
  sg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); sg.setIndex([0, 1, 2, 0, 2, 3]);
  const sA = new THREE.InstancedBufferAttribute(sa, 4), sB = new THREE.InstancedBufferAttribute(sb, 4); sA.setUsage(THREE.DynamicDrawUsage); sB.setUsage(THREE.DynamicDrawUsage); sg.setAttribute('aA', sA); sg.setAttribute('aB', sB); sg.instanceCount = SN;
  const org = new THREE.Vector2(), SU = { uT, uN: NIGHT, uAmb: AMB, uRel: { value: new THREE.Vector3() } };
  const stampM = new THREE.Mesh(sg, new THREE.ShaderMaterial({ uniforms: SU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    /* aA: x, z (from the local origin), size, birth. aB: kind (0 redhan, 1 foam), life, angle, strength */
    vertexShader: `attribute vec4 aA,aB;uniform float uT;uniform vec3 uRel;varying vec2 vQ;varying vec4 vI;varying float vG;void main(){float age=uT-aA.w,k=age/max(aB.y,.01);if(age<0.||k>1.||aB.y<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      float g=aB.x>.5?mix(.55,1.5,sqrt(k)):mix(.7,1.75,1.-pow(1.-k,2.));vec2 c=position.xy*aA.z*g;float ca=cos(aB.z),sn=sin(aB.z);vec3 rel=vec3(aA.x-uRel.x+c.x*ca-c.y*sn,-uRel.y+.00001+aA.z*.004,aA.y-uRel.z+c.x*sn+c.y*ca);
      vQ=position.xy;vI=vec4(aB.x,k,fract(aA.w*7.13)*50.,aB.w);vG=g;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*rel,1.);gl_Position.z-=gl_Position.w*3e-6;}`,
    fragmentShader: `uniform float uT,uN,uAmb;varying vec2 vQ;varying vec4 vI;varying float vG;
      float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
      void main(){float r=length(vQ);if(r>1.)discard;float k=vI.y,ed=1.-smoothstep(.1,1.,r);vec2 q=vQ*vG*2.2+vI.z;
       if(vI.x<.5){vec2 w=q+vec2(vn(q*1.4+uT*.5),vn(q*1.4-uT*.4+9.))*1.3;float f=vn(w*2.2)*.6+vn(w*5.1+uT*.3)*.4;float fil=pow(1.-abs(f*2.-1.),5.);
        float sp=0.;for(int i=0;i<2;i++){float s=i==0?9.:17.;vec2 g=q*s,c=floor(g);float h=h2(c+float(i)*31.);vec2 o=vec2(h2(c+3.),h2(c+5.))*.6+.2;float tw=pow(.5+.5*sin(uT*(4.+h*9.)+h*60.),6.);sp+=step(.66,h)*smoothstep(.22,.0,length(fract(g)-o))*(.35+tw*1.6);}
        float fa=pow(1.-k,1.7)*smoothstep(0.,.06,k)*ed;vec3 c=vec3(.01,.2,.85)*(ed*.32+f*.3)+vec3(.05,.62,1.35)*fil*1.25+vec3(.45,1.25,1.7)*sp*1.35;gl_FragColor=vec4(c*fa*uN*vI.w,0.);}
       else{float f=vn(q*3.)*.55+vn(q*8.+3.)*.45;float a=smoothstep(.28+k*.45,.75+k*.2,f+ed*.35)*ed*(1.-k)*vI.w;vec3 c=mix(vec3(.96,.98,1.)*clamp(uAmb*.72+.05,.1,1.05),vec3(.06,.5,1.25)*1.3,uN);gl_FragColor=vec4(c*a,a*mix(1.,.15,uN));}}` }));
  stampM.frustumCulled = false; stampM.renderOrder = 4; scene.add(stampM);
  let si = 0, sDirty = false;
  const stamp = (x, z, size, kind = 0, life = 2.6, str = 1) => { const i = si; si = (si + 1) % SN; sa.set([x - org.x, z - org.y, size, uT.value], i * 4); sb.set([kind, life, R() * 6.28, str], i * 4); sDirty = true; };

  /* ---------- spray ---------- */
  const PN = TIER > 1 ? 1500 : 500, pa = new Float32Array(PN * 3), pv = new Float32Array(PN * 3), pt = new Float32Array(PN * 3).fill(-99), pg = new THREE.BufferGeometry();
  const pA = new THREE.BufferAttribute(pa, 3), pV = new THREE.BufferAttribute(pv, 3), pT = new THREE.BufferAttribute(pt, 3); pg.setAttribute('position', pA); pg.setAttribute('aV', pV); pg.setAttribute('aT', pT);
  const spray = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: { ...SU, uPx: { value: Math.min(devicePixelRatio || 1, 2) }, uH: { value: innerHeight } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 aV,aT;uniform float uT,uPx,uH;uniform vec3 uRel;varying float vA;void main(){float t=uT-aT.x,k=t/aT.y;if(k<0.||k>1.){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 p=position+aV*t;p.y-=aT.z*4.9*t*t;if(p.y<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec4 v=vec4(mat3(viewMatrix)*(p-uRel),1.);vA=1.-k;gl_Position=projectionMatrix*v;gl_PointSize=clamp(aT.z*.16*uH*1.6/-v.z,1.,14.)*uPx*(.6+k);}`,
    fragmentShader: 'uniform float uN,uAmb;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,d)*vA*.75;gl_FragColor=vec4(mix(vec3(.95,.98,1.)*clamp(uAmb*.75+.06,.12,1.1),vec3(.1,.65,1.6),uN*.85),a);}' }));
  spray.frustumCulled = false; spray.renderOrder = 7; scene.add(spray); let pi = 0;
  /* a splash of n droplets; s = metres to units, pw = launch speed m/s */
  const splash = (x, z, s, n, pw, dx = 0, dz = 0) => { for (let i = 0; i < n; i++) { const q = pi; pi = (pi + 1) % PN; const a = R() * 6.283, v = pw * (.25 + R() * .75), o = R() * .35; pa.set([x - org.x + Math.cos(a) * o * s, 0, z - org.y + Math.sin(a) * o * s], q * 3); pv.set([(Math.cos(a) * v * .42 + dx * pw * .4) * s, v * s, (Math.sin(a) * v * .42 + dz * pw * .4) * s], q * 3); pt.set([uT.value, v / 4.9 * 1.05, s], q * 3); } pA.needsUpdate = pV.needsUpdate = pT.needsUpdate = true; };
  let rq = 4; const ripple = (x, z, sc) => { RIP[rq].set(x, z, uT.value, sc); rq = rq === 7 ? 4 : rq + 1; };

  /* ---------- actors ---------- */
  const gW = whaleShark(), gD = dolphin(), gM = manta(), gT = turtle(), gF = fishGeo(), gY = flyer();
  const pool = { shark: [mk(gW, 'shark', 'lateral')], dolphin: [...Array(TIER > 1 ? 9 : 6)].map(() => mk(gD, 'dolphin', 'vertical')), manta: [0, 1, 2].map(() => mk(gM, 'manta', 'flap')), turtle: [0, 1].map(() => mk(gT, 'turtle', 'flip')), flying: [...Array(TIER > 1 ? 16 : 9)].map(() => mk(gY, 'flyer', 'vertical')) };
  /* cleaner fish that ride with the whale shark, and the schools, share one instanced shader. aA: offset xyz + phase, aB: size, school, tone, speed */
  const SCH = 4, FN = TIER > 1 ? 900 : 360, fa = new Float32Array(FN * 4), fb = new Float32Array(FN * 4), fg = new THREE.InstancedBufferGeometry(); fg.index = gF.index; ['position', 'normal', 'uv', 'aP'].forEach(k => fg.setAttribute(k, gF.attributes[k]));
  for (let i = 0; i < FN; i++) { const f = i / FN, s = f < .38 ? 0 : f < .62 ? 1 : f < .96 ? 2 : 3, a = R() * 6.28, r = Math.sqrt(R()); fa.set([Math.cos(a) * r, (R() - .5), Math.sin(a) * r, R() * 6.28], i * 4); fb.set([s === 2 ? .55 + R() * .2 : s === 3 ? .7 : .9 + R() * .5, s, s === 0 ? 0 : s === 1 ? 1 : 2, .7 + R() * .6], i * 4); }
  fg.setAttribute('aA', new THREE.InstancedBufferAttribute(fa, 4)); fg.setAttribute('aB', new THREE.InstancedBufferAttribute(fb, 4)); fg.instanceCount = FN;
  const FM = mat('fish', `float sc=aB.x;p.x+=sin(uT*11.*aB.w+aA.w+p.z*4.)*.1*(.5-p.z)*sc;p*=sc;int s=int(aB.y+.5);vec4 S=uSch[s];vec4 D=uSchD[s];float t=uT*.35*aB.w+aA.w;
    vec3 o=aA.xyz*vec3(D.z,1.6,D.w);o.x+=sin(t+aA.z*3.)*D.z*.16;o.z+=cos(t*.8+aA.x*3.)*D.w*.16;o.y+=sin(t*1.3)*.25;float yw=sin(t*1.7+aA.w)*.18;float c0=cos(yw),s0=sin(yw);p=vec3(p.x*c0+p.z*s0,p.y,-p.x*s0+p.z*c0);n=vec3(n.x*c0+n.z*s0,n.y,-n.x*s0+n.z*c0);
    vec2 F=D.xy;vec3 L=p+o;vec3 W=vec3(F.y*L.x+F.x*L.z,L.y+S.y,-F.x*L.x+F.y*L.z)*S.w;vec3 rel=vec3(S.x-uCam.x+W.x,W.y-uCam.y,S.z-uCam.z+W.z);vec4 mv=vec4(mat3(viewMatrix)*rel,1.);float wy=W.y*${(1).toFixed(1)};vN=normalize(vec3(F.y*n.x+F.x*n.z,n.y,-F.x*n.x+F.y*n.z));vTone=aB.z;`, true);
  const sch = [...Array(SCH)].map(() => ({ v: new THREE.Vector4(0, -2, 0, 0), d: new THREE.Vector4(0, 1, 6, 9), a: R() * 6.28 }));
  FM.uniforms.uSch = { value: sch.map(s => s.v) }; FM.uniforms.uSchD = { value: sch.map(s => s.d) };
  FM.vertexShader = FM.vertexShader.replace('uniform vec4 uSc;', `uniform vec4 uSch[${SCH}],uSchD[${SCH}];`).replace('uniform vec3 uDirS;', '');
  const fishM = new THREE.Mesh(fg, FM); fishM.frustumCulled = false; fishM.renderOrder = 5; fishM.visible = false; scene.add(fishM);

  /* ---------- the stage: where the camera is close enough to the water for animals to be seen at true size ---------- */
  const st = { on: false, c: new THREE.Vector3(), f: new THREE.Vector2(0, -1), s: M2U, k: 'reef', w: 0, L: 60 };
  /* stage-local (metres: right, forward) to world */
  const W = (r, f, o) => { o.x = st.c.x + (-st.f.y * r + st.f.x * f) * st.s; o.z = st.c.z + (st.f.x * r + st.f.y * f) * st.s; return o; };
  const heading = (vr, vf) => { const x = -st.f.y * vr + st.f.x * vf, z = st.f.x * vr + st.f.y * vf; return Math.atan2(x, z); };
  const acts = [], tmp = { x: 0, z: 0 };

  const put = (m, r, f, y, yaw, pitch = 0, roll = 0, sc = 1) => { W(r, f, tmp); m.position.set(tmp.x, y * st.s, tmp.z); m.rotation.set(pitch, yaw, roll); m.scale.setScalar(st.s * sc); };
  const glide = (from, to, t) => [lerp(from[0], to[0], t), lerp(from[1], to[1], t)];
  /* gentle S-curves across the stage: returns right, forward, yaw */
  const path = (o, u) => { const e = 1e-3, P = v => { const g = glide(o.a, o.b, v); const nx = -(o.b[1] - o.a[1]), nz = o.b[0] - o.a[0], L = Math.hypot(nx, nz), q = Math.sin(v * o.w + o.p) * o.amp; return [g[0] + nx / L * q, g[1] + nz / L * q]; }; const p = P(u), q = P(u + e); return [p[0], p[1], heading(q[0] - p[0], q[1] - p[1])]; };
  const crossing = (d, amp, w, spread = .35) => { const s = R() < .5 ? -1 : 1, L = st.L; return { a: [-s * L * d, L * rr(-spread * .4, spread)], b: [s * L * d, L * rr(-spread * .4, spread)], amp, w, p: R() * 6.28 }; };
  const free = k => pool[k].filter(m => !m.visible);
  const NN = () => NIGHT.value;

  const SPAWN = {
    shark() { const m = free('shark')[0]; if (!m) return; const o = crossing(.95, 5, 3.4, .16), T = st.L * 1.9 / 1.9, t0 = uT.value; o.a[1] = o.b[1] = 0; o.a[1] += rr(-2, 5); o.b[1] += rr(-2, 5); m.visible = true; let la = 0; const up = rr(.4, .55);
      acts.push({ k: 'shark', m: [m], T, tick(t, dt) { const u = (t - t0) / T; if (u > 1) return false; const [r, f, yaw] = path(o, u), y = -1.55 + 1.0 * ss(.22, up, u) * (1 - ss(up + .12, .86, u)); m.material.uniforms.uPh.value = -t * 1.7; m.material.uniforms.uSw.value = 1; m.material.uniforms.uFade.value = ss(0, .07, u) * (1 - ss(.93, 1, u)); put(m, r, f, y, yaw, Math.sin(t * .4) * .03, Math.sin(t * .5) * .05, 1.5);
          this.at = m.position; const S = sch[3]; S.v.set(m.position.x, y - .6, m.position.z, st.s * m.material.uniforms.uFade.value); S.d.set(Math.sin(yaw), Math.cos(yaw), 2.4, 4.2);
          if (y > -1.0 && t - la > .55) { la = t; ripple(m.position.x, m.position.z, 5 * st.s); W(r, f, tmp); stamp(tmp.x - Math.sin(yaw) * 4 * st.s, tmp.z - Math.cos(yaw) * 4 * st.s, 2.6 * st.s, 1, 3.4, .5); } if (NN() > .3 && t - (this.g || 0) > .2) { this.g = t; stamp(m.position.x - Math.sin(yaw) * rr(-3, 6) * st.s, m.position.z - Math.cos(yaw) * rr(-3, 6) * st.s, rr(1.6, 3) * st.s, 0, 3, .8); } return true; }, end() { sch[3].v.w = 0; } }); return m; },
    manta(eagle) { const ms = free('manta').slice(0, eagle ? 3 : R() < .5 ? 2 : 1); if (!ms.length) return; const o = crossing(.9, 7, 5, .3), T = st.L * 1.8 / 2.6, t0 = uT.value, sc = eagle ? .95 : 1.55; ms.forEach((m, i) => { m.visible = true; m.userData.o = [i ? (i === 1 ? -3.6 : 3.4) : 0, i * -3.2, R() * 6]; });
      const roll = !eagle && R() < .45 ? rr(.4, .6) : 0;
      acts.push({ k: eagle ? 'eagle' : 'manta', m: ms, tick(t) { const u = (t - t0) / T; if (u > 1) return false; const [r, f, yaw] = path(o, u); ms.forEach((m, i) => { const q = m.userData.o, c = Math.cos(yaw), s = Math.sin(yaw), U = m.material.uniforms, l = roll ? ss(roll, roll + .16, u) : 0; U.uPh.value = t * (eagle ? 4.2 : 2.3) + q[2]; U.uSw.value = eagle ? .62 : .78; U.uFade.value = ss(0, .07, u) * (1 - ss(.93, 1, u)); W(r, f, tmp);
            m.position.set(tmp.x + (q[0] * c + q[1] * s) * st.s, (-1.35 - i * .2 + Math.sin(t * .5 + q[2]) * .35 - Math.sin(l * Math.PI) * .3) * st.s, tmp.z + (-q[0] * s + q[1] * c) * st.s); m.rotation.set(-l * Math.PI * 2, yaw, Math.sin(t * .6 + q[2]) * .16); m.scale.setScalar(st.s * sc * (1 - i * .08));
            if (NN() > .3 && t - (m.userData.g || 0) > .24) { m.userData.g = t; stamp(m.position.x + rr(-2, 2) * st.s, m.position.z + rr(-2, 2) * st.s, rr(1.2, 2.2) * st.s, 0, 2.6, .8); } }); this.at = ms[0].position; return true; } }); return ms[0]; },
    turtle() { const m = free('turtle')[0]; if (!m) return; const o = crossing(.5, 4, 4, .2), T = 40, t0 = uT.value; m.visible = true; acts.push({ k: 'turtle', m: [m], tick(t) { const u = (t - t0) / T; if (u > 1) return false; const [r, f, yaw] = path(o, u), U = m.material.uniforms; const br = ss(.42, .5, u) * (1 - ss(.58, .68, u)); U.uPh.value = t * 2.2; U.uSw.value = .75; U.uFade.value = ss(0, .08, u) * (1 - ss(.92, 1, u)); put(m, r, f, -1.1 + br * 1.02, yaw, -.12 * br, Math.sin(t * 1.1) * .08, 3.1); if (br > .9 && t - (this.g || 0) > 1.4) { this.g = t; ripple(m.position.x, m.position.z, 1.6 * st.s); } this.at = m.position; return true; } }); return m; },
    dolphin() { const ms = free('dolphin'); if (ms.length < 3) return; const far = st.k !== 'reef', o = crossing(far ? .8 : .85, 4, 3, far ? .5 : .28), v = far ? 9 : 5.2, len = st.L * 1.7, T = len / v, t0 = uT.value;
      const N = ms.map((m, i) => { m.visible = true; return { m, dx: rr(-4.5, 4.5), dz: -i * 1.7 + rr(-1, 1), next: t0 + rr(1.4, 5) + i * .35, j: null, ph: R() * 6.28 }; });
      const sc = far ? 3.6 : 1.7, trick = () => { const q = R(); return q < .34 ? 'arc' : q < .6 ? 'spin' : q < .76 ? 'flip' : q < .9 ? 'high' : 'pair'; };
      acts.push({ k: 'dolphin', m: ms, tick(t, dt) { const u = (t - t0) / T; if (u > 1) return false; const [r, f, yaw] = path(o, u), c = Math.cos(yaw), s = Math.sin(yaw); let best = null;
          N.forEach((n, i) => { const U = n.m.material.uniforms; let y = -.62 + Math.sin(t * 1.5 + n.ph) * .3, p = -Math.cos(t * 1.5 + n.ph) * .16, rl = 0, yw = yaw, dz = n.dz, dx = n.dx;
            if (!n.j && t > n.next && u > .06 && u < .9) { const k = trick(), vy = (k === 'high' ? 8.2 : k === 'flip' ? 7.4 : k === 'spin' ? 6.9 : 5.6) * rr(.92, 1.08); n.j = { k, t, vy, D: 2 * vy / 9.81 * 1.18, in: false, out: false, dir: R() < .5 ? -1 : 1 }; if (k === 'pair' && N[i + 1] && !N[i + 1].j) { N[i + 1].j = { ...n.j, t: t + .06 }; N[i + 1].dx = n.dx + .9; N[i + 1].dz = n.dz; } }
            if (n.j) { const J = n.j, a = (t - J.t) * 1.0, D = J.D, k = a / D; if (k > 1) { n.j = null; n.next = t + rr(2.6, 7.5); } else if (k >= 0) { const tt = a / 1.18; const h = J.vy * tt - 4.905 * tt * tt; y = h * 1.0 - .25; const vyN = J.vy - 9.81 * tt; p = -Math.atan2(vyN, v * 1.15); dz += Math.sin(k * Math.PI) * .4;
                if (J.k === 'spin') rl = J.dir * k * Math.PI * 2 * 3.5; if (J.k === 'flip') p -= J.dir > 0 ? k * Math.PI * 2 : 0, rl = J.dir > 0 ? 0 : k * Math.PI * 2; if (J.k === 'high') rl = Math.sin(k * 3.14) * .5 * J.dir;
                const X = n.m.position; if (!J.out && y > -.05) { J.out = true; splash(X.x, X.z, st.s * sc, far ? 26 : 40, 3.2, s * .5, c * .5); ripple(X.x, X.z, 2.2 * st.s * sc); stamp(X.x, X.z, 1.3 * st.s * sc, 1, 2.8, 1); if (NN() > .2) stamp(X.x, X.z, 2.2 * st.s * sc, 0, 3, 1.4); }
                if (J.out && !J.in && k > .86) { J.in = true; const pw = J.k === 'high' || J.k === 'flip' ? 5.4 : 4; splash(X.x, X.z, st.s * sc, far ? 40 : 70, pw, s * .3, c * .3); ripple(X.x, X.z, 3.4 * st.s * sc); for (let q = 0; q < 3; q++) stamp(X.x + rr(-.8, .8) * st.s, X.z + rr(-.8, .8) * st.s, rr(1.2, 2) * st.s * sc, 1, 3.6, 1); if (NN() > .2) for (let q = 0; q < 3; q++) stamp(X.x + rr(-1, 1) * st.s, X.z + rr(-1, 1) * st.s, rr(1.8, 3) * st.s * sc, 0, 3.6, 1.6); } best = best || n; } }
            U.uPh.value = -t * 9 + n.ph; U.uSw.value = n.j ? .55 : 1; U.uFade.value = ss(0, .06, u) * (1 - ss(.94, 1, u)); W(r, f, tmp); n.m.position.set(tmp.x + (dx * c + dz * s) * st.s * sc * .8, y * st.s * sc, tmp.z + (-dx * s + dz * c) * st.s * sc * .8); n.m.rotation.set(p, yw, rl); n.m.scale.setScalar(st.s * sc);
            if (NN() > .3 && !n.j && t - (n.g || 0) > .16) { n.g = t; stamp(n.m.position.x, n.m.position.z, rr(.5, .95) * st.s * sc, 0, 2, 1); } });
          this.at = (best || N[0]).m.position; return true; } }); return ms[0]; },
    /* a startled school bursts out and glides on spread fins, skipping off the surface with the tail */
    flying() { const ms = free('flying'); if (ms.length < 5) return; const o = crossing(.5, 1, 2, .3), t0 = uT.value, [r0, f0, yaw] = path(o, .42), c = Math.cos(yaw), s = Math.sin(yaw), at = new THREE.Vector3();
      const F = ms.map(m => ({ m, dx: rr(-5, 5), dz: rr(-5, 5), d: rr(0, 1.5), v: rr(8.5, 11.5), h: rr(.7, 1.5), n: 2 + (R() * 2 | 0), T: rr(1.5, 2.1), last: 0, dr: rr(-.12, .12) }));
      acts.push({ k: 'flying', m: ms, at, tick(t) { const a = t - t0; let on = false; F.forEach((q, i) => { const b = a - q.d, all = q.T * q.n, m = q.m; if (b < 0 || b > all) { m.visible = false; if (b < 0) on = true; return; } on = true; m.visible = true; const k = (b % q.T) / q.T, y = Math.pow(Math.sin(Math.PI * k), .55) * q.h * (1 - Math.floor(b / q.T) * .28), z = q.dz + b * q.v - 11, x = q.dx + b * q.v * q.dr; W(r0, f0, tmp); m.position.set(tmp.x + (x * c + z * s) * st.s, (y + .06) * st.s, tmp.z + (-x * s + z * c) * st.s); m.rotation.set(-.32 * Math.cos(Math.PI * k), yaw + q.dr, Math.sin(t * 5 + i) * .12); m.scale.setScalar(st.s * 1.9); m.material.uniforms.uSw.value = .1;
          if ((k < .1 || k > .92) && t - q.last > .09) { q.last = t; splash(m.position.x, m.position.z, st.s * 1.3, 7, 2.4, s, c); stamp(m.position.x, m.position.z, .8 * st.s, 1, 1.8, .9); if (NN() > .2) stamp(m.position.x, m.position.z, 1.1 * st.s, 0, 2.2, 1); } if (!i) at.copy(m.position); }); return on; } }); return ms[0]; }
  };

  /* ---------- how often: schools nearly always, dolphins and mantas about once a minute, the whale shark every three minutes ---------- */
  const CLOCK = { shark: { every: 180, first: 26, near: 1 }, dolphin: { every: 62, first: 7 }, manta: { every: 55, first: 15, near: 1 }, turtle: { every: 85, first: 40, near: 1 }, eagle: { every: 120, first: 75, near: 1 }, flying: { every: 70, first: 48 } };
  for (const k in CLOCK) CLOCK[k].due = CLOCK[k].first;
  let clock = 0; const seen = new Set();
  const L = { stamp, splash, ripple, seen, org, COM, acts, st,
    spawn(k) { const r = k === 'eagle' ? SPAWN.manta(true) : SPAWN[k](); if (r) { const first = !seen.has(k); seen.add(k); onSight && onSight(k, first, acts[acts.length - 1]); } return r; },
    setOrigin(x, z) { const dx = org.x - x, dz = org.y - z; org.set(x, z); for (let i = 0; i < SN; i++) { sa[i * 4] += dx; sa[i * 4 + 1] += dz; } sDirty = true; for (let i = 0; i < PN; i++) { pa[i * 3] += dx; pa[i * 3 + 2] += dz; } pA.needsUpdate = true; },
    setStage(on, k, x, z, fx, fz, len) { if (on && (!st.on || st.k !== k)) { L.clear(); st.k = k; clock = Math.max(clock, 0); if (k !== 'reef') CLOCK.dolphin.due = Math.min(CLOCK.dolphin.due, clock + 4); } st.on = on; if (on) { if (!acts.length || Math.abs(fx * st.f.x + fz * st.f.y) > .98) { st.c.set(x, 0, z); st.f.set(fx, fz); } st.L = len; } },
    clear() { acts.splice(0).forEach(a => { a.m.forEach(m => m.visible = false); a.end && a.end(); }); },
    update(dt, t, cam, visible) {
      COM.uCam.value.copy(cam.position); COM.uLC2.value.copy(sunL.color).multiplyScalar(sunL.intensity * .42); SU.uRel.value.set(cam.position.x - org.x, cam.position.y, cam.position.z - org.y); spray.material.uniforms.uH.value = innerHeight;
      if (sDirty) { sA.needsUpdate = sB.needsUpdate = true; sDirty = false; }
      st.w = clamp(st.w + (visible && st.on ? dt * 1.2 : -dt * 1.6)); const reef = st.k === 'reef'; fishM.visible = st.w > .01 && reef;
      if (fishM.visible) { for (let i = 0; i < 3; i++) { const S = sch[i], q = i === 2 ? 1 : 1.4; S.a += dt * (i === 1 ? -.075 : .06) * (1 + i * .15); const a = S.a, rA = st.L * (.2 + i * .07), f = Math.sin(a * 1.31 + i * 2) * st.L * .13 + st.L * (i === 2 ? .12 : .02), r = Math.cos(a) * rA + (i - 1) * 6, vr = -Math.sin(a) * rA * (i === 1 ? -1 : 1), vf = Math.cos(a * 1.31 + i * 2) * 1.31 * st.L * .13 * (i === 1 ? -1 : 1); W(r, f, tmp); S.v.set(tmp.x, i === 2 ? -1.3 : -1.7, tmp.z, st.s * st.w); const h = heading(vr, vf); S.d.set(Math.sin(h), Math.cos(h), i === 2 ? 4.4 : 5, i === 2 ? 6.5 : 8.5); if (NN() > .3 && R() < dt * 9 * q) stamp(tmp.x + rr(-5, 5) * st.s, tmp.z + rr(-5, 5) * st.s, rr(.6, 1.3) * st.s, 0, 2, .7); } if (!acts.some(a => a.k === 'shark')) sch[3].v.w = 0; }
      if (st.on && visible) { clock += dt; for (const k in CLOCK) { const C = CLOCK[k]; if (clock >= C.due) { if (C.near && !reef) { C.due = clock + 3; continue; } if (acts.length > 2 || (acts.some(a => a.k === 'shark') && k !== 'flying')) { C.due = clock + 5; continue; } C.due = clock + C.every * rr(.88, 1.12); L.spawn(k); } } }
      for (let i = acts.length - 1; i >= 0; i--) { const a = acts[i]; if (!a.tick(t, dt)) { a.m.forEach(m => m.visible = false); a.end && a.end(); acts.splice(i, 1); } }
    } };
  return L;
};
