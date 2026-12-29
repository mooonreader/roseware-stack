/* Live weather over Malé (Open-Meteo), plus rain, lightning and the real star field. */
import * as THREE from 'three';
import { SKYF } from './glsl.js?v=1798544185';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, l, dt) => a + (b - a) * (1 - Math.exp(-l * dt));
const RAD = Math.PI / 180;

/* target looks. wind in m/s */
export const LOOKS = {
  clear: { cov: .16, rain: 0, storm: 0, wind: 3.5, txt: 'Clear' },
  cloudy: { cov: .66, rain: 0, storm: 0, wind: 6, txt: 'Cloudy' },
  rain: { cov: .9, rain: .7, storm: .25, wind: 8.5, txt: 'Rain' },
  storm: { cov: 1, rain: 1, storm: 1, wind: 13, txt: 'Thunderstorm' },
};
const WMO = c => c >= 95 ? 'Thunderstorm' : c >= 80 ? 'Showers' : c >= 61 ? 'Rain' : c >= 51 ? 'Drizzle' : c >= 45 ? 'Haze' : c === 3 ? 'Overcast' : c === 2 ? 'Partly cloudy' : c === 1 ? 'Mostly clear' : 'Clear';

export const createWeather = ({ scene, uT, TIER, RM }) => {
  const W = { cov: .3, rain: 0, storm: 0, wind: 4, dir: 45, mode: 'live', live: null, temp: null, flash: 0, onThunder: null };
  let tgt = { ...LOOKS.clear, cov: .3 };
  const U = { uCov: { value: .3 }, uStorm: { value: 0 }, uDrift: { value: new THREE.Vector2() }, uBolt: { value: new THREE.Vector4(0, .3, -1, 0) }, uCl: { value: new THREE.Color(1, 1, 1) }, uCs: { value: new THREE.Color(.4, .45, .55) }, uWdir: { value: new THREE.Vector2(.7, .7) }, uWindS: { value: .6 }, uRain: { value: 0 } };

  const fromLive = d => {
    const c = d.weather_code, rain = clamp((d.precipitation || 0) / 3 + (c >= 61 && c < 70 || c >= 80 ? .3 : c >= 51 && c < 60 ? .15 : 0)), storm = c >= 95 ? 1 : 0;
    return { cov: clamp(.08 + d.cloud_cover / 100 * .8 + storm * .15), rain: storm ? Math.max(.6, rain) : rain, storm, wind: d.wind_speed_10m / 3.6, txt: WMO(c) };
  };
  const pull = async () => {
    try {
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=4.1755&longitude=73.5093&current=temperature_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m');
      if (!r.ok) throw new Error(r.status);
      const d = (await r.json()).current; W.live = fromLive(d); W.temp = Math.round(d.temperature_2m); W.dir = d.wind_direction_10m;
      if (W.mode === 'live') tgt = W.live;
    } catch (e) { console.warn('live weather unavailable', e); }
  };
  pull(); setInterval(pull, 10 * 60e3);
  W.set = m => { W.mode = m; tgt = m === 'live' ? (W.live || { ...LOOKS.clear, cov: .3 }) : LOOKS[m]; };
  W.label = () => W.mode === 'live' ? (W.live ? W.live.txt : 'Fair') : LOOKS[W.mode].txt;

  /* ---- rain: streaks in a box that travels with the camera, sized to the view ---- */
  const n = TIER > 1 ? 9000 : 3200, base = new Float32Array(n * 2 * 3), end = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const a = Math.random(), b = Math.random(), c = Math.random(); base.set([a, b, c, a, b, c], i * 6); end[i * 2 + 1] = 1; }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(base, 3)); rg.setAttribute('aE', new THREE.BufferAttribute(end, 1));
  const RU = { uT, uS: { value: 1 }, uR: { value: 0 }, uWd: { value: new THREE.Vector2() }, uC: { value: new THREE.Color(.7, .8, .9) } };
  const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ uniforms: RU, transparent: true, depthWrite: false,
    vertexShader: `attribute float aE;uniform float uT,uS,uR;uniform vec2 uWd;varying float vA;
    void main(){vec3 b=position;float sp=1.5+.5*fract(b.x*17.3+b.z*7.);vec3 q=fract(b+vec3(uWd.x*uT*.5,-uT*sp,uWd.y*uT*.5))-.5;q.x+=0.;
     vec3 vel=normalize(vec3(uWd.x*.5,-sp,uWd.y*.5));q-=vel*aE*.075;vec4 v=vec4(mat3(viewMatrix)*(q*uS),1.);
     vA=(1.-aE*.9)*step(fract(b.y*13.7+b.x*3.1),uR)*smoothstep(.5,.3,length(q))*smoothstep(.04,.12,length(q));gl_Position=projectionMatrix*v;}`,
    fragmentShader: 'uniform vec3 uC;varying float vA;void main(){gl_FragColor=vec4(uC*1.25,vA*.62);}' }));
  rain.frustumCulled = false; rain.renderOrder = 30; scene.add(rain);

  /* ---- lightning: a branching bolt far out, a flash inside the cloud, thunder a moment later ---- */
  const BN = 420, bp = new Float32Array(BN * 6), bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  const bm = new THREE.LineBasicMaterial({ color: new THREE.Color(9, 9.6, 12), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const bolts = [0, 1, 2].map(k => { const l = new THREE.LineSegments(bg, bm); l.frustumCulled = false; l.renderOrder = 5; l.userData.k = k; scene.add(l); return l; });
  let nextB = 2.5, seq = [];
  const strike = (cam, look, scale) => {
    const yaw = Math.atan2(look.x, look.z) + (Math.random() - .5) * .75, d = scale * (22 + Math.random() * 30), x = cam.x + Math.sin(yaw) * d, z = cam.z + Math.cos(yaw) * d, top = d * .34;
    let q = 0; const seg = (a, b) => { if (q < BN) { bp.set([a[0], a[1], a[2], b[0], b[1], b[2]], q * 6); q++; } };
    const walk = (p, len, sp, dep) => { const n = dep ? 14 : 46; for (let i = 0; i < n && p[1] > 0; i++) { const nx = [p[0] + (Math.random() - .5) * sp, p[1] - len / n * (.6 + Math.random() * .8), p[2] + (Math.random() - .5) * sp]; if (nx[1] < 0) nx[1] = 0; seg(p, nx); if (dep < 2 && Math.random() < .13) walk(nx.slice(), len * .32, sp * 1.35, dep + 1); p = nx; } };
    walk([x, top, z], top * 1.15, d * .016, 0); bp.fill(0, q * 6); for (let i = q * 6; i < bp.length; i += 3) bp.set([x, -9, z], i); bg.attributes.position.needsUpdate = true; bg.setDrawRange(0, q * 2);
    bolts.forEach(b => { const s = d * .0007 * (b.userData.k - 1); b.position.set(s * Math.cos(yaw), 0, -s * Math.sin(yaw)); });
    U.uBolt.value.set(x - cam.x, top * .8, z - cam.z, 0); const now = uT.value; seq = [[now, 1], [now + .09, .15], [now + .14, .9], [now + .22, .2], [now + .3, .65]].slice(0, 3 + (Math.random() * 3 | 0));
    if (W.onThunder) W.onThunder(1.1 + Math.random() * 2.2, clamp(1.2 - d / scale / 70));
  };
  W.strike = strike;

  /* ---- stars: the real brightest stars where they really are, over a dense field that thickens along the galaxy ---- */
  const BRIGHT = `6.752,-16.72,-1.46,b|6.399,-52.70,-.74,w|14.261,19.18,-.05,o|14.660,-60.83,-.27,y|18.616,38.78,.03,b|5.278,46.00,.08,y|5.242,-8.20,.13,b|7.655,5.22,.34,w|1.629,-57.24,.46,b|5.919,7.41,.5,r|14.064,-60.37,.61,b|19.846,8.87,.76,w|12.443,-63.10,.76,b|4.599,16.51,.86,o|16.490,-26.43,.96,r|13.420,-11.16,.97,b|7.755,28.03,1.14,o|22.961,-29.62,1.16,w|20.690,45.28,1.25,w|12.795,-59.69,1.25,b|10.140,11.97,1.4,b|6.977,-28.97,1.5,b|7.577,31.89,1.58,w|12.519,-57.11,1.63,r|17.560,-37.10,1.62,b|5.419,6.35,1.64,b|5.438,28.61,1.65,b|9.220,-69.72,1.68,w|5.604,-1.20,1.69,b|22.137,-46.96,1.74,b|5.679,-1.94,1.77,b|12.900,55.96,1.77,w|3.405,49.86,1.8,y|11.062,61.75,1.79,o|7.140,-26.39,1.84,y|18.403,-34.38,1.85,b|13.792,49.31,1.86,b|8.375,-59.51,1.86,o|17.622,-43.00,1.87,y|5.992,44.95,1.9,w|16.811,-69.03,1.92,o|6.629,16.40,1.93,w|20.428,-56.74,1.94,b|8.745,-54.71,1.96,w|2.530,89.26,1.98,y|6.378,-17.96,1.98,b|9.460,-8.66,1.98,o|2.120,23.46,2,o|.726,-17.99,2.02,o|18.921,-26.30,2.02,b|5.796,-9.67,2.09,b|1.162,35.62,2.05,r|0.140,29.09,2.06,b|14.111,-36.37,2.06,o|3.136,40.96,2.12,b|11.818,14.57,2.13,w|5.533,-.30,2.23,b|12.253,-58.75,2.8,b|12.694,-48.96,2.17,w|8.060,-40.00,2.25,b|0.153,59.15,2.27,w|0.675,56.54,2.23,o|0.945,60.72,2.47,b|1.430,60.24,2.68,w|1.907,63.67,3.37,b|16.005,-22.62,2.32,b|16.091,-19.81,2.62,b|15.981,-26.11,2.89,b|16.836,-34.29,2.29,o|17.202,-43.24,3.33,w|17.708,-39.03,2.41,b|11.031,56.38,2.37,w|11.897,53.69,2.44,w|12.257,57.03,3.31,w|13.399,54.93,2.27,w|18.350,-29.83,2.7,o|18.466,-25.42,2.81,o|19.043,-29.88,2.59,w|3.791,24.11,2.87,b|3.78,24.37,3.7,b|3.75,24.11,3.7,b|3.77,24.05,4.1,b|3.82,24.05,3.6,b|5.588,9.93,3.4,b|5.59,-5.91,2.77,b`.split('|').map(s => { const [a, b, c, d] = s.split(','); return [+a * 15, +b, +c, d]; });
  const SC = { b: [.74, .84, 1.15], w: [1, 1, 1.05], y: [1.1, 1, .82], o: [1.15, .86, .62], r: [1.2, .68, .48] };
  const eq = (ra, dec) => [Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(dec * RAD) * Math.sin(ra * RAD), Math.sin(dec * RAD)];
  /* equatorial (J2000) to galactic */
  const GM = [-.0548755604, -.8734370902, -.4838350155, .4941094279, -.44482963, .7469822445, -.867666149, -.1980763734, .4559837762];
  const gz = v => GM[6] * v[0] + GM[7] * v[1] + GM[8] * v[2];
  const sp = [], sc = [], sm = []; BRIGHT.forEach(s => { const v = eq(s[0], s[1]); sp.push(...v); sc.push(...SC[s[3]]); sm.push(s[2]); });
  const NS = TIER > 1 ? 7000 : 3000; let guard = 0;
  while (sm.length < NS && guard++ < 60000) { const z = Math.random() * 2 - 1, a = Math.random() * 6.2832, r = Math.sqrt(1 - z * z), v = [r * Math.cos(a), r * Math.sin(a), z], b = gz(v); if (Math.random() > .22 + .78 * Math.exp(-b * b * 16)) continue; sp.push(...v); const k = 'bbwwwyoor'[Math.random() * 9 | 0]; sc.push(...SC[k]); sm.push(6.4 - Math.pow(Math.random(), 2.6) * 3.4); }
  const stg = new THREE.BufferGeometry(); stg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); stg.setAttribute('aC', new THREE.Float32BufferAttribute(sc, 3)); stg.setAttribute('aM', new THREE.Float32BufferAttribute(sm, 1));
  const EQ = new THREE.Matrix3(), GAL = new THREE.Matrix3(), G3 = new THREE.Matrix3().set(...GM);
  const STU = { uEq: { value: EQ }, uT, uPx: { value: Math.min(devicePixelRatio || 1, 2) } };
  let stars = null;
  W.addStars = skyU => {
    stars = new THREE.Points(stg, new THREE.ShaderMaterial({ uniforms: { ...skyU, ...STU }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: SKYF + `uniform mat3 uEq;uniform float uT,uPx;attribute vec3 aC;attribute float aM;varying vec3 vC;varying float vS;
      void main(){vec3 d=uEq*position;if(d.y<-.02||uStar<.01){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 cl=cloudAt(d,uMoon,0.);
       float fx=pow(2.512,-(aM-1.2)*.62);float ex=smoothstep(-.01,.3,d.y);float tw=1.+(sin(uT*(5.+fract(aM*91.)*7.)+aM*170.)*.5)*mix(.55,.12,ex)*min(1.,fx+.4);
       vS=aM<1.6?1.:0.;gl_PointSize=clamp(1.35+fx*2.,1.4,6.4)*uPx*(vS>.5?1.9:1.);vC=aC*clamp(.3+fx*2.4,.0,5.)*tw*ex*uStar*(1.-cl.a)*(1.-uCov*.55);
       vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d*1150.,1.);gl_Position=p;}`,
      fragmentShader: `varying vec3 vC;varying float vS;void main(){vec2 q=gl_PointCoord-.5;float r=length(q);float a=smoothstep(.5,.05,r);if(vS>.5)a=exp(-r*r*60.)*1.3+exp(-abs(q.x*q.y)*900.)*smoothstep(.5,.0,r)*.28;gl_FragColor=vec4(vC*a,1.);}` }));
    stars.frustumCulled = false; stars.renderOrder = 0; scene.add(stars); };
  W.GAL = GAL;
  const LAT = 4.1755 * RAD, LON = 73.5093 * RAD;
  W.sidereal = ms => { const d = ms / 86400000 - .5 + 2440588 - 2451545, th = RAD * ((280.16 + 360.9856235 * d) % 360) + LON, c = Math.cos(th), s = Math.sin(th), sl = Math.sin(LAT), cl = Math.cos(LAT);
    /* rows: east (+x), up (+y), south (+z) */
    EQ.set(-s, c, 0, cl * c, cl * s, sl, sl * c, sl * s, -cl);
    GAL.copy(EQ).transpose().premultiply(G3); };

  /* where along the horizon the galaxy stands tallest, for the night view */
  W.milkyAz = () => { let best = 0, az = 1.6; const v = new THREE.Vector3(); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832; let s = 0; for (const el of [.25, .4, .55]) { v.set(Math.cos(el) * Math.sin(a), Math.sin(el), -Math.cos(el) * Math.cos(a)).applyMatrix3(GAL); const b = Math.asin(clamp(v.z, -1, 1)), l = Math.atan2(v.y, v.x); s += Math.exp(-b * b * 60) * (1 + 2 * Math.exp(-l * l)); } if (s > best) { best = s; az = a; } } return az; };

  const lookV = new THREE.Vector3();
  W.update = (dt, rdt, t, cam, scale, ocean, low) => {
    const k = RM ? 9 : .55; W.cov = damp(W.cov, tgt.cov, k, rdt); W.rain = damp(W.rain, tgt.rain, k * 1.2, rdt); W.storm = damp(W.storm, tgt.storm, k, rdt); W.wind = damp(W.wind, tgt.wind, k, rdt);
    const a = (W.dir + 180) * RAD, wx = Math.sin(a), wz = -Math.cos(a); U.uCov.value = W.cov; U.uStorm.value = W.storm; U.uRain.value = W.rain; U.uWdir.value.set(-wx, -wz); U.uWindS.value = clamp(.42 + W.wind * .062, .4, 1.5);
    U.uDrift.value.x -= wx * dt * (.004 + W.wind * .0011); U.uDrift.value.y -= wz * dt * (.004 + W.wind * .0011);
    rain.visible = W.rain > .02 && low > .05; if (rain.visible) { rain.position.copy(cam.position); RU.uS.value = scale * 1.1; RU.uR.value = W.rain * low; RU.uWd.value.set(wx, wz).multiplyScalar(W.wind * .07); }
    /* lightning clock */
    let f = 0; if (seq.length) { let i = 0; while (i < seq.length - 1 && t > seq[i + 1][0]) i++; const [t0, v] = seq[i]; f = v * Math.exp(-(t - t0) * 9); if (i === seq.length - 1 && f < .01) seq = []; }
    W.flash = f; U.uBolt.value.w = f * (RM ? .3 : 1); bm.opacity = f; bolts.forEach(b => b.visible = f > .02);
    if (W.storm > .5 && ocean) { nextB -= dt; if (nextB <= 0) { nextB = 3 + Math.random() * 7; cam.getWorldDirection(lookV); strike(cam.position, lookV, scale); } }
  };
  W.U = U; W.RU = RU; return W;
};
