/* Air and sea traffic: airliners flying the real 18/36 runway at Velana, seaplanes from the real water runways to resorts, dhonis and ferries. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M2U } from './glsl.js?v=1798543911';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ---------- models in metres, nose along +z ---------- */
const col = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const lathe = (rows, seg = 18) => { const p = [], ix = []; rows.forEach(r => { for (let j = 0; j <= seg; j++) { const a = j / seg * 6.28318; p.push(Math.sin(a) * r[1], (r[3] || 0) + Math.cos(a) * (r[2] || r[1]), r[0]); } }); for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
/* wing panel from root chord to tip chord: [x,y,zLead,zTrail] */
const panel = (a, b, th) => { const p = [], c = (q, t, s) => [q[0], q[1] + s * th * (t === .35 ? 1 : 0) * (q === b ? .45 : 1), lerp(q[2], q[3], t)], ts = [0, .35, 1]; const quad = (A, B, C, D) => p.push(...A, ...B, ...C, ...A, ...C, ...D); for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const A = c(a, ts[i], s), B = c(b, ts[i], s), C = c(b, ts[i + 1], s), D = c(a, ts[i + 1], s); s > 0 ? quad(A, B, C, D) : quad(A, D, C, B); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
const mx = q => [-q[0], q[1], q[2], q[3]], pair = (a, b, th, c) => [col(panel(a, b, th), c), col(panel(mx(b), mx(a), th), c)];
const box = (w, h, d, x, y, z, c) => col(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);

const airliner = (tail, wide) => { const w = [.93, .94, .95], k = wide ? 1.0 : 1, g = [col(lathe([[18.6, .05, .05, -.5], [18.2, .6, .6, -.42], [17.2, 1.25, 1.2, -.25], [15.6, 1.8, 1.8, -.06], [13.5, 1.98, 2.02], [-6, 1.98, 2.02], [-11, 1.6, 1.65, .32], [-15.5, .8, .85, .95], [-18.6, .18, .22, 1.35]]), w),
  ...pair([1.6, -.95, 5.4, -2.6], [6.2, -.55, 2.1, -2.4], .34, [.8, .82, .85]), ...pair([6.2, -.55, 2.1, -2.4], [16.6, .55, -3.6, -5.1], .2, [.8, .82, .85]), ...pair([16.6, .55, -3.6, -5.1], [17.4, 2.3, -4.9, -5.6], .05, tail),
  ...pair([.6, 1.1, -13.6, -16.8], [6.1, 1.5, -16.4, -17.9], .13, [.86, .87, .9])];
  { const p = [[0, 1.7, -10.6, -17.2], [0, 8.1, -16.2, -18.7]], q = []; const f = s => [[s * .22, p[0][1], p[0][2]], [s * .22, p[0][1], p[0][3]], [s * .08, p[1][1], p[1][3]], [s * .08, p[1][1], p[1][2]]]; for (const s of [1, -1]) { const [A, B, C, D] = f(s); s > 0 ? q.push(...A, ...B, ...C, ...A, ...C, ...D) : q.push(...A, ...C, ...B, ...A, ...D, ...C); } const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); t.computeVertexNormals(); g.push(col(t, tail)); }
  [-5.75, 5.75].forEach(x => { const e = lathe([[5.4, 1.02, 1.02], [5.1, 1.16, 1.16], [3, 1.18, 1.18], [1.2, .86, .86], [.2, .45, .45]], 16).translate(x, -1.95, 0); g.push(col(e, tail)); g.push(col(new THREE.CircleGeometry(1.0, 16).translate(x, -1.95, 5.3), [.06, .06, .07])); g.push(box(.3, .8, 3, x, -1.0, 1.6, [.8, .82, .85])); });
  for (const s of [1, -1]) { g.push(box(.03, .34, 27, s * 1.985, .42, 3.2, [.1, .12, .16])); } g.push(box(2.3, .5, .9, 0, .72, 16.35, [.07, .08, .1]));
  [[0, 13.2], [-3, -1.2], [3, -1.2]].forEach(([x, z]) => g.push(box(.3, 1.9, .3, x, -2.6, z, [.5, .5, .52]), box(.75, .95, 1, x, -3.35, z, [.07, .07, .07])));
  const m = mergeGeometries(g); if (wide) m.scale(1.5, 1.45, 1.72); return m; };

const twinOtter = () => { const w = [.95, .95, .93], r = [.86, .1, .07], g = [col(lathe([[6.6, .12, .12, -.25], [6.1, .45, .5, -.15], [5, .75, .8], [3.6, .85, .95], [-1.5, .85, .95], [-4.5, .45, .55, .25], [-8.4, .12, .2, .6]], 14), w),
  ...pair([0, 1.05, 2.1, .1], [9.9, 1.35, 1.95, .1], .16, w), ...pair([8.3, 1.3, 1.98, .08], [9.95, 1.37, 1.95, .08], .17, r), ...pair([0, .85, -6.9, -8.3], [3.2, .85, -7.1, -8.3], .08, w)];
  g.push(box(.14, 3, 1.7, 0, 2.05, -7.7, r), box(1.74, .16, 10, 0, .1, -.3, r));
  [-2.7, 2.7].forEach(x => g.push(col(lathe([[4.1, .1, .1], [3.8, .38, .42], [1.5, .42, .5], [-.4, .12, .2]], 12).translate(x, .95, 0), w)));
  [-1.55, 1.55].forEach(x => { g.push(col(lathe([[6.3, .05, .05, .15], [5.6, .4, .32], [2, .52, .45], [-1, .5, .42, .02], [-4.6, .1, .12, .3]], 12).translate(x, -2.1, 0), [.88, .89, .9])); g.push(box(.1, 1.4, .1, x * .8, -1.3, 2.6, [.6, .6, .62]), box(.1, 1.4, .1, x * .8, -1.3, -.6, [.6, .6, .62])); });
  g.push(box(1.35, .45, .5, 0, .55, 4.95, [.08, .1, .13])); for (const s of [1, -1]) for (let i = 0; i < 6; i++) g.push(box(.03, .42, .5, s * .86, .32, 3.2 - i * .95, [.08, .1, .13]));
  return mergeGeometries(g); };

const hull = (L, W, H, rise, c, deck) => { const p = [], n = 14, S = []; for (let i = 0; i <= n; i++) { const t = i / n, z = (t - .5) * L, b = W / 2 * Math.pow(Math.sin(Math.PI * clamp(.16 + t * .84)), .55), y = H + rise * Math.pow(Math.max(0, t - .45) / .55, 2.4) + rise * .25 * Math.pow(Math.max(0, .3 - t) / .3, 2); S.push([z, Math.max(.05, i === n ? .05 : b), y]); }
  for (let i = 0; i < n; i++) { const [z0, b0, y0] = S[i], [z1, b1, y1] = S[i + 1]; for (const s of [1, -1]) { const A = [s * b0, y0, z0], B = [s * b1, y1, z1], C = [s * b1 * .55, -.4, z1 * .95], D = [s * b0 * .55, -.4, z0 * .95]; s > 0 ? p.push(...A, ...C, ...B, ...A, ...D, ...C) : p.push(...A, ...B, ...C, ...A, ...C, ...D); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); const q = []; for (let i = 0; i < n; i++) { const [z0, b0, y0] = S[i], [z1, b1, y1] = S[i + 1], a = Math.min(y0, H) - .25, b = Math.min(y1, H) - .25; q.push(-b0, a, z0, -b1, b, z1, b1, b, z1, -b0, a, z0, b1, b, z1, b0, a, z0); } const d = new THREE.BufferGeometry(); d.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); d.computeVertexNormals(); return [col(g, c), col(d, deck)]; };
const dhoni = () => { const g = [...hull(17, 4.4, 1.5, 2.3, [.93, .92, .88], [.5, .36, .22])]; g.push(box(3.2, .16, 8.4, 0, 3.7, -1.2, [.95, .95, .93]), box(3.3, .3, .2, 0, 3.6, 3, [.15, .42, .62])); for (const x of [-1.45, 1.45]) for (const z of [-5, -2.4, .3, 2.8]) g.push(box(.1, 2.3, .1, x, 2.6, z, [.8, .8, .78])); g.push(box(2.5, 1.7, 2, 0, 2.1, -4, [.9, .9, .87]), box(2.54, .5, 1.5, 0, 2.6, -4, [.08, .12, .16])); { const s = lathe([[0, .14], [1, .12], [2.1, .05]], 8); s.rotateX(-1.15).translate(0, 3.2, 8); g.push(col(s, [.55, .33, .18])); } return mergeGeometries(g); };
const ferry = () => { const g = [...hull(27, 6.6, 2.2, 1.1, [.94, .95, .96], [.6, .62, .65])]; g.push(box(5.6, 2.3, 17, 0, 3.1, -2, [.95, .96, .97]), box(5.66, .85, 16.4, 0, 3.4, -2, [.07, .1, .14]), box(5, 1.9, 6, 0, 5.2, .6, [.95, .96, .97]), box(5.06, .8, 5.4, 0, 5.4, .7, [.07, .1, .14]), box(6.7, .5, 26, 0, 1.6, -.4, [.82, .1, .07])); return mergeGeometries(g); };
const speed = () => { const g = [...hull(11, 3.1, 1.1, .8, [.96, .96, .97], [.75, .74, .7])]; g.push(box(2.3, 1.1, 3.6, 0, 1.55, -.4, [.08, .11, .15]), box(2.5, .12, 4.2, 0, 2.15, -.5, [.96, .96, .97]), box(.5, 1, .6, -.6, .9, -5.4, [.1, .1, .11]), box(.5, 1, .6, .6, .9, -5.4, [.1, .1, .11])); return mergeGeometries(g); };
export const BOATS = { dhoni, ferry, speed };

export const createAir = ({ scene, uT, NIGHT, life, TIER }) => {
  const A = { ready: false, tags: [] }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .12, envMapIntensity: .9 });
  const HX = 1.55, ex = 1.5; /* aircraft drawn half over true size so they read next to the city */
  let P = null;
  /* lights on every aircraft: steady nav, white strobes, red beacon, landing lights; far away they stay visible as points */
  const LN = 96, lp = new Float32Array(LN * 3), lc = new Float32Array(LN * 4), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('aC', new THREE.BufferAttribute(lc, 4)); let li = 0;
  const lights = new THREE.Points(lg, new THREE.ShaderMaterial({ uniforms: { uPx: { value: Math.min(devicePixelRatio || 1, 2) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec4 aC;uniform float uPx;varying vec3 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aC.w*2.4/-mv.z,1.7,16.)*uPx;vC=aC.rgb;if(aC.w<=0.)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader: 'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*(exp(-d*d*42.)*1.5+smoothstep(.5,0.,d)*.35),1.);}' })); lights.frustumCulled = false; lights.renderOrder = 8; scene.add(lights);
  const light = (x, y, z, r, g, b, s) => { if (li >= LN) return; lp.set([x, y, z], li * 3); lc.set([r, g, b, s], li * 4); li++; };
  const planes = [], seas = [];
  const obj = (geo, sc = 1) => { const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); g.scale.setScalar(M2U * ex * sc); scene.add(g); g.visible = false; return g; };
  const q = V(), q2 = V();

  A.init = (reg, resorts, TOP) => {
    const toW = (x, y, h = 0) => { const p = reg.toW(x, y); return V(p[0], TOP + h * M2U * HX, p[1]); }; A.toW = toW;
    const GEAR = 3.85 * ex * M2U, RX = 4830, TX = 4622;
    const TAIL = [[.78, .1, .08], [.06, .3, .52], [.05, .42, .4], [.88, .52, .08], [.2, .2, .42]], geos = TAIL.map((c, i) => airliner(c, i === 1 || i === 3));
    /* runway in use follows the wind: 36 (heading north) or 18 */
    const N = 5, D = 90, T = N * D;
    for (let i = 0; i < N; i++) { const g = obj(geos[i]); planes.push({ g, off: i * D + 22, stand: [4556, [-1790, -2010, -2235, -2470, -2700][i]], t: i }); }
    /* parked aircraft on the real aprons */
    [[4556, -2890, 0], [4556, -1900, 2], [4505, -420, 4], [4505, -560, 0], [5085, -2060, 2], [5085, -2180, 4]].forEach(([x, y, k]) => { const g = obj(geos[k], x > 5000 || y > -700 ? .62 : 1); g.position.copy(toW(x, y)).y += GEAR * (x > 5000 || y > -700 ? .62 : 1); g.rotation.y = x > 5000 ? 0 : -Math.PI / 2; g.visible = true; g.name = 'parked'; });
    const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => toW(p[0], p[1])), false, 'centripetal');
    A.north = true;
    const plan = (p, n) => { const s = n ? 1 : -1, td = n ? -2250 : 330, ex1 = n ? -985 : -985, end = n ? -2640 : 700, y1 = p.stand[1];
      p.n = n; p.v = 78 * 1.15; p.td = td; p.s = s; p.ex = ex1; p.end = end;
      p.inP = curve([[RX, ex1 - s * 40], [RX - 40, ex1 + s * 8], [RX - 110, ex1 + s * 10], [TX + 40, ex1 + s * 4], [TX, ex1 + (y1 < ex1 ? -60 : 60)], [TX, (ex1 + y1) / 2], [TX, y1 + 45], [TX - 25, y1 + 4], [p.stand[0], y1]]);
      p.outP = curve([[p.stand[0], y1], [TX - 28, y1 - s * 4], [TX, y1 - s * 50], [TX, (y1 + end) / 2], [TX, end + s * 60], [TX + 40, end + s * 6], [RX - 60, end], [RX - 8, end + s * 14], [RX, end + s * 60]]); };
    planes.forEach(p => plan(p, true));
    const face = (g, a, b, bank = 0, pitch = null) => { q.copy(b).sub(a); g.rotation.order = 'YXZ'; g.rotation.set(pitch == null ? -Math.atan2(q.y, Math.hypot(q.x, q.z)) : pitch, Math.atan2(q.x, q.z), bank); };
    const taxi = (p, c, u) => { const e = clamp(u) * clamp(u) * (3 - 2 * clamp(u)) * .35 + clamp(u) * .65; c.getPointAt(clamp(e, 0, .999), p.g.position); c.getPointAt(clamp(e + .004, .001, 1), q2); face(p.g, p.g.position, q2, 0, 0); p.g.position.y += GEAR; };
    A.pose = (p, tau) => { const g = p.g, s = p.s, v = p.v, a = 70; let ph = '', y, h, pit = 0, bank = 0, x = RX; g.visible = true;
      if (tau < a) { ph = 'app'; const d = (a - tau) * v; y = p.td - s * d; h = d * .0524 * 1.08; const fl = ss(420, 0, d); h = Math.max(0, h - fl * 6 * (1 - fl)); pit = -lerp(.045, .1, fl); if (d > 5200) { const k = (d - 5200) / 1500; x += k * k * 260; bank = -.18 * clamp(k); } }
      else if (tau < a + 25) { ph = 'roll'; const u = tau - a, L = Math.abs(p.ex - s * 40 - p.td), v1 = 16, ac = (v - v1) / 25, raw = v * 25 - .5 * ac * 625; y = p.td + s * (v * u - .5 * ac * u * u) * (L / raw); h = 0; pit = -.1 * ss(4, 0, u); if (u < .5 && !p.puff) { p.puff = true; } }
      else if (tau < 145) { p.puff = false; taxi(p, p.inP, (tau - 95) / 50); return 'taxi'; }
      else if (tau < 215) { p.g.position.copy(A.toW(p.stand[0], p.stand[1])).y += GEAR; g.rotation.set(0, tau < 185 ? -Math.PI / 2 : -Math.PI / 2 + ss(185, 214, tau) * Math.PI * (p.s > 0 ? 1 : 1), 0); return 'gate'; }
      else if (tau < 280) { taxi(p, p.outP, (tau - 215) / 65); return 'taxi'; }
      else if (tau < 294) { taxi(p, p.outP, 1); g.rotation.set(0, s > 0 ? Math.PI : 0, 0); return 'hold'; }
      else if (tau < 440) { ph = 'dep'; const u = tau - 294, ac = 3.1, tr = v / ac, dr = .5 * ac * tr * tr, d = u < tr ? .5 * ac * u * u : dr + v * 1.1 * (u - tr); const c = Math.max(0, d - dr); y = p.end + s * (60 + d); h = c * .135 * ss(0, 500, c) * (1 + c / 9000); pit = -.24 * ss(-60, 380, d - dr) * (1 - .35 * ss(3000, 7000, c)); if (c > 2600) { const k = (c - 2600) / 1000; x += (p.t % 2 ? 1 : -1) * k * k * 230; bank = (p.t % 2 ? -1 : 1) * .35 * ss(0, 1, k); } }
      else { g.visible = false; return ''; }
      const w = A.toW(x, y, h), nx = A.toW(x + (x === RX ? 0 : (x - RX) * .02), y + s * 20, h); g.position.copy(w); g.position.y += GEAR; face(g, w, nx, bank, pit); return ph; };
    A.T = T; A.plan = plan;

    /* seaplanes: the real water runways in the lagoon between Hulhulé and Hulhumalé */
    const oto = twinOtter(), dock = [[5098, -1240], [5122, -1330], [5150, -1420], [5190, -1470], [5240, -1500], [5290, -1520], [5110, -1285], [5136, -1376]];
    const SR = resorts.slice(0, TIER > 1 ? 8 : 5), prop = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide });
    SR.forEach((r, i) => { const g = obj(oto, 1.15); [-2.7, 2.7].forEach(x => { const d = new THREE.Mesh(new THREE.CircleGeometry(1.35, 24), prop); d.position.set(x, .95, 4.2); g.add(d); }); const wr = i % 2 ? [[5194, -1180], [5200, -300]] : [[5524, -1250], [5536, -480]]; const a = toW(...dock[i]), b = toW(...wr[0]), c = toW(...wr[1]); [a, b, c].forEach(p => p.y = 0);
      const dest = r.p.clone(), far = c.clone(), dir = c.clone().sub(b).normalize(), dl = far.distanceTo(dest), alt = clamp(dl * .06, .16, .95), cv = [];
      const ap = dest.clone().sub(far).setY(0).normalize(), side = V(-ap.z, 0, ap.x).multiplyScalar(i % 2 ? 1 : -1), tdR = dest.clone().addScaledVector(side, .34).addScaledVector(ap, -.36), endR = dest.clone().addScaledVector(side, .3).addScaledVector(ap, .02);
      cv.push(c.clone(), c.clone().addScaledVector(dir, .5).setY(alt * .35), c.clone().addScaledVector(dir, 1.1).addScaledVector(ap, .5).setY(alt * .8)); const m1 = far.clone().lerp(dest, .4).setY(alt), m2 = far.clone().lerp(dest, .72).setY(alt * .95); if (dl > 4) cv.push(m1, m2); cv.push(tdR.clone().addScaledVector(ap, -1.0).setY(.13), tdR.clone().setY(0));
      const air = new THREE.CatmullRomCurve3(cv, false, 'centripetal'), back = new THREE.CatmullRomCurve3([endR.clone(), endR.clone().addScaledVector(ap, .5).setY(alt * .3), endR.clone().addScaledVector(ap, .7).addScaledVector(side, 1.0).setY(alt * .8), ...(dl > 4 ? [dest.clone().lerp(b, .35).addScaledVector(side, .7).setY(alt), dest.clone().lerp(b, .7).addScaledVector(side, .7).setY(alt)] : []), b.clone().addScaledVector(dir, -1.3).setY(.17), b.clone()], false, 'centripetal');
      const v = 62 * 2.1 * M2U; seas.push({ g, a, b, c, tdR, endR, air, back, La: air.getLength(), Lb: back.getLength(), v, off: i * 37 + 9, name: r.name, i, ls: 0 }); });
    seas.forEach(s => { s.k = [14, 18, s.La / s.v, 7, 16, 12, s.Lb / s.v, 9, 14, 18]; s.T = s.k.reduce((x, y) => x + y, 0); });
    const up = (s, A0, B0, u, y = 0) => { s.g.position.copy(A0).lerp(B0, u); s.g.position.y = y + 2.35 * M2U * ex * 1.15; face(s.g, A0, B0, 0, 0); };
    A.sea = (s, tau, t) => { let i = 0; while (i < 9 && tau > s.k[i]) tau -= s.k[i++]; const u = clamp(tau / s.k[i]), g = s.g; g.visible = true; let wet = false, fast = 0;
      if (i === 0) { up(s, s.a, s.b, u * u * (3 - 2 * u)); wet = true; fast = .15; } else if (i === 1) { up(s, s.b, s.c, u * u); wet = true; fast = u; g.rotation.x = -.09 * ss(.3, .9, u); }
      else if (i === 2 || i === 6) { const c = i === 2 ? s.air : s.back; c.getPointAt(clamp(u, 0, .999), g.position); c.getPointAt(clamp(u + .006, .001, 1), q2); face(g, g.position, q2); const y0 = g.rotation.y; c.getPointAt(clamp(u + .03, .001, 1), q2); q.copy(q2).sub(g.position); let dy = Math.atan2(q.x, q.z) - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); g.rotation.z = clamp(-dy * 1.3, -.5, .5) * ss(0, .06, u) * (1 - ss(.94, 1, u)); g.rotation.x -= .05; g.position.y += 2.35 * M2U * ex * 1.15 + Math.sin(t * .9 + s.i) * .0008; }
      else if (i === 3) { up(s, s.tdR, s.endR, 1 - (1 - u) * (1 - u)); wet = true; fast = 1 - u; } else if (i === 4) { g.position.copy(s.endR).y = 2.35 * M2U * ex * 1.15; } else if (i === 5) { const f = s.back.getPointAt(.01), d = f.sub(s.endR).setY(0).normalize(); q2.copy(s.endR).addScaledVector(d, .001); up(s, s.endR, q2, 0); wet = true; fast = u; }
      else if (i === 7) { q2.copy(s.b).addScaledVector(q.copy(s.c).sub(s.b), .35); up(s, s.b, q2, 1 - (1 - u) * (1 - u)); wet = true; fast = 1 - u; } else if (i === 8) { q2.copy(s.b).addScaledVector(q.copy(s.c).sub(s.b), .35); up(s, q2, s.a, u); wet = true; fast = .1; } else g.position.copy(s.a).y = 2.35 * M2U * ex * 1.15;
      s.wet = wet; s.fast = fast; };
    A.ready = true; P = { toW };
  };

  A.update = (dt, t, cam, wind) => { if (!A.ready) return; li = 0; const n = NIGHT.value, nl = .35 + n * .65, U = M2U * ex;
    const wantN = !(wind.dir > 100 && wind.dir < 260);
    planes.forEach(p => { const tau = (t + p.off) % A.T; if (tau < 1 && p.n !== wantN) A.plan(p, wantN); const ph = A.pose(p, tau), g = p.g; p.ph = ph; if (!g.visible) return; const o = g.position, W = (p.t === 1 || p.t === 3) ? 1.6 : 1; g.updateMatrixWorld(); const at = (x, y, z) => q.set(x, y, z).applyMatrix4(g.matrixWorld);
      let w = at(-17.4 * (W > 1 ? 1.5 : 1), 2.2, -5.2 * W); light(w.x, w.y, w.z, 2.6 * nl, .1, .08, .006); w = at(17.4 * (W > 1 ? 1.5 : 1), 2.2, -5.2 * W); light(w.x, w.y, w.z, .1, 2.2 * nl, .4, .006);
      const st = (t + p.t * .37) % 1.15; if (st < .05 || (st > .13 && st < .18)) { for (const x of [-17.4, 17.4]) { w = at(x * (W > 1 ? 1.5 : 1), 2.2, -5.6 * W); light(w.x, w.y, w.z, 4, 4.2, 4.6, .018); } } if ((t + p.t * .5) % 1.4 < .1) { w = at(0, 2.4 * W, 0); light(w.x, w.y, w.z, 4, .3, .2, .014); }
      if (ph === 'app' || ph === 'roll' || ph === 'dep' || ph === 'hold') { const s = (ph === 'dep' && o.y > .25) ? 0 : 1; if (s) for (const x of [-2.2, 2.2]) { w = at(x, -1, 7 * W); q2.copy(cam.position).sub(w).normalize(); const f = Math.max(0, q2.z * Math.cos(g.rotation.y) + q2.x * Math.sin(g.rotation.y)); const b = (1.2 + 7 * f * f) * (.5 + n * .5); light(w.x, w.y, w.z, b, b * .96, b * .86, .013 + .024 * f * f); } } });
    seas.forEach(s => { A.sea(s, (t + s.off) % s.T, t); const g = s.g, o = g.position, d = cam.position.distanceTo(o); if (s.wet && d < 7 && s.fast > .08 && t - s.ls > lerp(.32, .07, s.fast)) { s.ls = t; const h = g.rotation.y; life.stamp(o.x - Math.sin(h) * 6 * U, o.z - Math.cos(h) * 6 * U, lerp(3, 7, s.fast) * U, 1, 1.6 + s.fast * 1.6, .55 + .45 * s.fast); if (s.fast > .3) life.splash(o.x, o.z, U, 6, 2 + s.fast * 3, -Math.sin(h), -Math.cos(h)); if (n > .3) life.stamp(o.x, o.z, 7 * U, 0, 2.6, 1); }
      if (d > 9 || n > .2) { const far = d > 9; if (far && !s.wet) light(o.x, o.y, o.z, 1.6, 1.5, 1.4, .004); else light(o.x, o.y + 3 * U, o.z, 2 * n, 1.9 * n, 1.7 * n, .008); } if ((t + s.i * .4) % 1.3 < .1) light(o.x, o.y + 3 * U, o.z, 3.5, .3, .2, .01); });
    lg.setDrawRange(0, li); lg.attributes.position.needsUpdate = lg.attributes.aC.needsUpdate = true;
    A.lead = planes.find(p => p.ph === 'app' && (t + p.off) % A.T > 18) || planes.find(p => p.ph === 'roll' || p.ph === 'dep'); };
  A.planes = planes; A.seas = seas; return A;
};
