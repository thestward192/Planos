// Biblioteca de piezas. Todas las medidas están en metros.
// Cada pieza tiene: medidas editables (con mínimo y máximo), huella en el piso y construir(medidas).
// El editor solo guarda { pieza, x, z, rot, m } y con eso la pieza sabe cómo verse en 2D y en 3D.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export const TELAS = { coral: '#c8402c', esmeralda: '#0d6b57', hueso: '#d8cfbf', noche: '#23282c' };
export const LUCES = { atardecer: ['#ff5638', '#16b8a6'], tropical: ['#ffb02e', '#e8347a'], hielo: ['#e9f4ff', '#3f8cff'] };

const MAT = {
  aluminio: std('#c3c8ca', .32, .95), negro: std('#111415', .55, .2), tarima: std('#2b2f30', .4, .1),
  tela: std('#0c0e0f', .95), caja: std('#17191a', .7, .1), rejilla: std('#3a4043', .5, .5),
  laton: std('#c59a55', .26, 1), sobre: std('#0f1112', .12, .3), acero: std('#b9bfc1', .28, 1),
  vidrio: std('#f3fbff', .04, .1, { transparent: true, opacity: .3, depthWrite: false }),
  botella: std('#123d25', .1, .2), foil: std('#d9b063', .3, 1), cordon: std('#8f1f1c', .8),
  figura: std('#2c3335', .8), piel: std('#8d5f45', .7), alfombra: std('#14302d', .98),
};
const malla = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const caja = (w, h, d, m, x, y, z, r = 0) => malla(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), m, x, y, z);

function tubo(a, b, r) {
  const L = a.distanceTo(b), g = new THREE.CylinderGeometry(r, r, L, 6, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}
// Estructura metálica cuadrada a lo largo del eje X
function geoTruss(L, s = .34) {
  const g = [], e = [[-s / 2, -s / 2], [-s / 2, s / 2], [s / 2, s / 2], [s / 2, -s / 2]], n = Math.max(2, Math.round(L / .5)), p = L / n;
  e.forEach(([y, z], i) => {
    g.push(tubo(V(-L / 2, y, z), V(L / 2, y, z), .026));
    const [y2, z2] = e[(i + 1) % 4];
    for (let k = 0; k < n; k++) {
      const x = -L / 2 + k * p, par = k % 2;
      g.push(tubo(V(x, par ? y2 : y, par ? z2 : z), V(x + p, par ? y : y2, par ? z : z2), .012));
    }
  });
  return mergeGeometries(g);
}

function matPantalla(c1, c2) {
  return new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, on: { value: 1 }, a: { value: new THREE.Color(c1) }, b: { value: new THREE.Color(c2) }, asp: { value: 2 }, lado: { value: 0 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float t,on,asp,lado;uniform vec3 a,b;
    void main(){
      vec2 p=(u-.5)*vec2(asp,1.); p.x+=lado;
      float r=length(p-vec2(0.,-.06)), an=atan(p.y+.06,p.x);
      float w=r+.022*sin(an*5.+t*.5)+.014*sin(an*9.-t*.7);
      float rings=smoothstep(.2,.27,abs(fract(w*5.-t*.16)-.5)+.09*sin(t*.4+r*4.));
      float sol=smoothstep(.232,.224,r);
      vec3 col=mix(b*.05,b*.8,rings*smoothstep(1.7,.25,r));
      col=mix(col,a*.95,rings*smoothstep(.72,.3,r));
      col=mix(col,mix(a*1.5,vec3(1.5,1.1,.72),smoothstep(-.2,.25,p.y)),sol);
      vec2 g=abs(fract(vec2(u.x*asp,u.y)*7.)-.5); col*=1.-.35*smoothstep(.485,.5,max(g.x,g.y));
      gl_FragColor=vec4(col*on+vec3(.006),1.);
    }`,
  });
}
function matHaz(color) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { c: { value: new THREE.Color(color) }, k: { value: 1 } },
    vertexShader: `varying float l;varying vec3 n,v;void main(){l=-position.y;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying float l;varying vec3 n,v;uniform vec3 c;uniform float k;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),1.8);gl_FragColor=vec4(c,1.)*f*pow(1.-clamp(l/15.,0.,1.),1.6)*.34*k;}`,
  });
}
const GEO_HAZ = new THREE.CylinderGeometry(.07, .95, 15, 28, 1, true).translate(0, -7.5, 0);

// Cabeza móvil. "abajo": cuelga de la estructura; si no, va sobre la tarima.
function cabezaMovil(color, haz, abajo) {
  const g = new THREE.Group(), s = abajo ? -1 : 1;
  g.add(caja(.3, .1, .3, MAT.negro, 0, s * .05, 0, .02), caja(.04, .3, .16, MAT.negro, -.16, s * .24, 0), caja(.04, .3, .16, MAT.negro, .16, s * .24, 0));
  const cab = new THREE.Group(); cab.position.y = s * .32;
  const cuerpo = malla(new THREE.CapsuleGeometry(.115, .16, 5, 16), MAT.negro);
  const lente = new THREE.Mesh(new THREE.CircleGeometry(.09, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(3) }));
  lente.position.y = -.2;
  const h = new THREE.Mesh(GEO_HAZ, haz); h.position.y = -.2; h.userData.haz = true; h.renderOrder = 5;
  cab.add(cuerpo, lente, h); g.add(cab); g.userData.cab = cab; g.userData.lente = lente;
  return g;
}

function persona() {
  const g = new THREE.Group(), f = MAT.figura, c = (r, l, m, x, y, z, rx = 0, rz = 0) => { const o = malla(new THREE.CapsuleGeometry(r, l, 6, 14), m, x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
  c(.075, .7, f, -.1, .43, 0); c(.075, .7, f, .1, .43, 0);
  const t = c(.155, .36, f, 0, 1.13, 0); t.scale.z = .68; t.scale.x = 1.12;
  c(.05, .08, MAT.piel, 0, 1.48, .01);
  const h = malla(new THREE.SphereGeometry(.105, 24, 18), MAT.piel, 0, 1.63, .02); h.scale.set(.88, 1.15, 1); g.add(h);
  const pelo = malla(new THREE.SphereGeometry(.112, 24, 14, 0, 7, 0, 1.55), MAT.negro, 0, 1.655, 0); pelo.scale.set(.9, 1.1, 1.02); g.add(pelo);
  const aud = malla(new THREE.TorusGeometry(.115, .014, 8, 24, Math.PI), MAT.acero, 0, 1.65, .01); g.add(aud);
  for (const s of [-1, 1]) { c(.047, .24, f, s * .23, 1.2, .05, -.35, s * .22); c(.04, .24, MAT.piel, s * .24, 1.03, .23, -1.25, -s * .15); g.add(malla(new THREE.CylinderGeometry(.045, .045, .04, 16).rotateZ(Math.PI / 2), MAT.negro, s * .105, 1.63, .02)); }
  return g;
}

function cabinaDJ(pant) {
  const g = new THREE.Group();
  g.add(caja(2.6, 1, .8, MAT.negro, 0, .5, 0, .05), caja(2.72, .06, .92, MAT.sobre, 0, 1.03, 0, .025));
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .78), pant); fr.position.set(0, .5, .405); g.add(fr);
  for (const s of [-1, 1]) {
    g.add(caja(.36, .1, .42, MAT.caja, s * .52, 1.11, 0, .015), malla(new THREE.CylinderGeometry(.13, .135, .025, 40), MAT.acero, s * .52, 1.172, .05), malla(new THREE.CylinderGeometry(.075, .075, .03, 32), MAT.negro, s * .52, 1.175, .05));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(.2, .1).rotateX(-1.25), new THREE.MeshBasicMaterial({ color: '#7fd8d0' })); p.position.set(s * .52, 1.19, .17); p.rotation.y = Math.PI; g.add(p);
  }
  g.add(caja(.36, .12, .42, MAT.caja, 0, 1.12, 0, .015));
  const kn = new THREE.InstancedMesh(new THREE.CylinderGeometry(.013, .015, .03, 10), MAT.acero, 20), m = new THREE.Matrix4();
  for (let i = 0; i < 20; i++) kn.setMatrixAt(i, m.makeTranslation(-.12 + (i % 4) * .08, 1.195, -.16 + Math.floor(i / 4) * .06));
  g.add(kn);
  g.add(caja(.34, .015, .24, MAT.acero, 1.02, 1.07, 0)); const l = caja(.34, .22, .012, MAT.acero, 1.02, 1.18, .13); l.rotation.x = .25; g.add(l);
  return g;
}

function arregloParlantes(n) {
  const g = new THREE.Group(); let y = 0, z = 0, a = -.02;
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group(); b.add(caja(.98, .3, .5, MAT.caja, 0, 0, 0, .02), caja(.9, .25, .02, MAT.rejilla, 0, 0, .252));
    b.position.set(0, y, z); b.rotation.x = a; g.add(b);
    a += .012 + i * .012; y -= .315 * Math.cos(a); z -= .315 * Math.sin(a);
  }
  return g;
}

function construirEscenario(m) {
  const g = new THREE.Group(), W = m.ancho, D = m.fondo, h = m.alto, top = h + m.torre, [c1, c2] = LUCES[m.luces] || LUCES.atardecer;
  const pant = [], hz = [], cab = [];
  // Tarima con paneles
  g.add(caja(W, .14, D, MAT.tarima, 0, h - .07, 0), caja(W - .08, h - .14, D - .08, MAT.tela, 0, (h - .14) / 2, 0));
  const juntas = [];
  for (let x = -W / 2 + 2; x < W / 2 - .1; x += 2) juntas.push(new THREE.BoxGeometry(.012, .004, D).translate(x, h + .001, 0));
  for (let z = -D / 2 + 1; z < D / 2 - .1; z += 1) juntas.push(new THREE.BoxGeometry(W, .004, .012).translate(0, h + .001, z));
  if (juntas.length) g.add(new THREE.Mesh(mergeGeometries(juntas), MAT.negro));
  g.add(caja(W + .02, .05, .03, MAT.aluminio, 0, h - .03, D / 2 + .01));
  const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(c1).multiplyScalar(1.8) });
  const tira = new THREE.Mesh(new THREE.BoxGeometry(W - .1, .025, .02), led); tira.position.set(0, h - .115, D / 2 + .012); g.add(tira);
  // Gradas laterales
  const pasos = Math.max(2, Math.ceil(h / .2));
  for (let i = 0; i < pasos; i++) g.add(caja(.28, .05, 1.2, MAT.aluminio, W / 2 + .14 + i * .28, h - (i + 1) * h / (pasos + 0) + .02 + (h / pasos) * .0, -D / 2 + 1.6));
  // Estructura
  const tr = [], add = (L, x, y, z, eje) => { const q = geoTruss(L); if (eje === 'y') q.rotateZ(Math.PI / 2); if (eje === 'z') q.rotateY(Math.PI / 2); tr.push(q.translate(x, y, z)); };
  const tx = W / 2 + .4, tz = D / 2 - .25;
  for (const x of [-tx, tx]) for (const z of [-tz, tz]) { add(top, x, top / 2, z, 'y'); g.add(caja(.75, .05, .75, MAT.negro, x, .025, z)); }
  add(W + 4.6, 0, top, tz, 'x'); add(W + 1.1, 0, top, -tz, 'x'); add(W + .5, 0, top, 0, 'x');
  for (const x of [-tx, tx]) add(D - .5, x, top, 0, 'z');
  g.add(malla(mergeGeometries(tr), MAT.aluminio));
  // Pantallas LED
  const ph = Math.min(m.torre - 1.5, W * .34), pw = W * .56, py = h + .55 + ph / 2, pz = -D / 2 + .7;
  const P = (w, hh, x, lado, asp) => { const mt = matPantalla(c1, c2); mt.uniforms.asp.value = asp; mt.uniforms.lado.value = lado; pant.push(mt); g.add(caja(w + .1, hh + .1, .14, MAT.negro, x, py, pz - .08)); const s = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), mt); s.position.set(x, py, pz); g.add(s); };
  P(pw, ph, 0, 0, pw / ph);
  const lw = W * .1; for (const s of [-1, 1]) P(lw, ph, s * W * .37, s * W * .37 / ph, lw / ph);
  // DJ
  const mb = matPantalla(c1, c2); mb.uniforms.asp.value = 2.4 / .78; pant.push(mb);
  const cj = cabinaDJ(mb); cj.position.set(0, h, .1); g.add(cj);
  const dj = persona(); dj.position.set(0, h, -.62); g.add(dj);
  // Sonido
  const n = Math.min(9, Math.max(5, Math.round(m.torre * 1.05)));
  for (const s of [-1, 1]) {
    const a = arregloParlantes(n); a.position.set(s * (W / 2 + 1.55), top - .75, tz + .1); a.rotation.y = -s * .12; g.add(a);
    g.add(caja(.5, .3, .3, MAT.negro, s * (W / 2 + 1.55), top - .4, tz + .05));
    for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) g.add(caja(1.05, .56, .78, MAT.caja, s * (W / 2 - .7 - i * 1.1), .29 + k * .58, D / 2 + .55, .02), caja(.97, .48, .02, MAT.rejilla, s * (W / 2 - .7 - i * 1.1), .29 + k * .58, D / 2 + .945));
    const mon = caja(.62, .34, .42, MAT.caja, s * 2.1, h + .17, D / 2 - .7, .03); mon.rotation.x = -.5; g.add(mon);
  }
  // Cabezas móviles
  const h1 = matHaz(c1), h2 = matHaz(c2); hz.push(h1, h2);
  const nf = Math.max(4, Math.round(W / 1.9));
  for (let i = 0; i < nf; i++) { const u = nf > 1 ? i / (nf - 1) * 2 - 1 : 0, q = cabezaMovil(i % 2 ? c2 : c1, i % 2 ? h2 : h1, true); q.position.set(u * (W / 2 - .6), top - .18, tz); q.userData.base = [-.62, u * .5]; cab.push(q); g.add(q); }
  for (let i = 0; i < 4; i++) { const u = i / 3 * 2 - 1, q = cabezaMovil(i % 3 ? c1 : c2, i % 3 ? h1 : h2, false); q.position.set(u * W * .44, h, -D / 2 + 1.35); q.userData.base = [Math.PI + .2, u * -.45]; cab.push(q); g.add(q); }
  g.userData.anim = (t, on) => {
    pant.forEach(p => { p.uniforms.t.value = t; p.uniforms.on.value = .25 + .75 * on; });
    hz.forEach(x => { x.uniforms.k.value = on; });
    cab.forEach((q, i) => { const [a, b] = q.userData.base, r = q.userData.cab.rotation; r.x = a + Math.sin(t * .35 + i * .5) * .16; r.z = b + Math.sin(t * .28 + i * .9) * .2; });
  };
  g.userData.haces = v => g.traverse(o => { if (o.userData.haz) o.visible = v; });
  g.userData.alturaClic = h + m.torre * .6;
  return g;
}

const torno = (pts, n = 32) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
const GEO_BOT = torno([[0, 0], [.042, 0], [.045, .02], [.045, .17], [.034, .215], [.016, .25], [.014, .31], [0, .31]]);
const GEO_FOIL = torno([[.017, .235], [.016, .3], [.018, .31], [.014, .322], [0, .322]]);
const GEO_COPA = torno([[0, 0], [.032, 0], [.03, .004], [.005, .008], [.004, .08], [.018, .1], [.027, .15], [.024, .21]], 20);
const GEO_BALDE = torno([[0, 0], [.1, 0], [.105, .01], [.13, .2], [.142, .205], [.142, .215], [.125, .213], [.12, .2], [.1, .03]]);

function geoSilla() {
  const s = new THREE.Shape(), a0 = -Math.PI / 2 - 1.75, a1 = -Math.PI / 2 + 1.75;
  s.absarc(0, 0, .295, a0, a1, false); s.absarc(0, 0, .235, a1, a0, true);
  const resp = new THREE.ExtrudeGeometry(s, { depth: .34, bevelEnabled: true, bevelSize: .016, bevelThickness: .018, bevelSegments: 3, curveSegments: 28 }).rotateX(-Math.PI / 2);
  const p = resp.attributes.position;                       // el respaldo baja hacia los brazos y se abre un poco
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), k = Math.max(0, y) / .34; p.setY(i, .42 + y * (.62 + .5 * THREE.MathUtils.smoothstep(z, -.12, .24))); p.setX(i, p.getX(i) * (1 + .06 * k)); p.setZ(i, z * (1 + .1 * k)); }
  resp.computeVertexNormals();
  const as = new THREE.CylinderGeometry(.235, .235, .1, 40).translate(0, .46, 0), as2 = new THREE.SphereGeometry(.235, 32, 12, 0, 7, 0, Math.PI / 2).scale(1, .16, 1).translate(0, .51, 0);
  const lim = q => { const o = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv'].includes(k)) o.deleteAttribute(k); return o; };
  const patas = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => tubo(V(x * .15, .42, z * .15), V(x * .23, 0, z * .23), .012));
  patas.push(new THREE.CylinderGeometry(.24, .24, .02, 32).translate(0, .41, 0));
  return { tela: mergeGeometries([resp, as, as2].map(lim)), metal: mergeGeometries(patas) };
}
const SILLA = geoSilla();

function letrero(txt) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = '#f5f3ee'; x.fillRect(0, 0, 256, 160); x.fillStyle = '#10201e'; x.textAlign = 'center';
  x.font = '600 30px sans-serif'; x.fillText('Sector A', 128, 48); x.font = '700 78px sans-serif'; x.fillText(txt, 128, 126);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export const sillasMax = d => Math.floor(2 * Math.PI * (d / 2 + .3) / .68);
const radioMesa = m => m.diametro / 2 + .85;
export function posicionSillas(m) {
  const r = m.diametro / 2 + .3, n = Math.min(m.sillas, sillasMax(m.diametro));
  return Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * Math.PI * 2; return { x: Math.sin(a) * r, z: Math.cos(a) * r, a }; });
}

function construirMesa(m, nombre = '1') {
  const g = new THREE.Group(), R = m.diametro / 2, H = m.alto, k = Math.min(1, R / .75);
  const alf = malla(new THREE.CylinderGeometry(R + .8, R + .8, .012, 72), MAT.alfombra, 0, .007, 0); alf.castShadow = false; g.add(alf);
  const filo = new THREE.Mesh(new THREE.RingGeometry(R + .72, R + .75, 72).rotateX(-Math.PI / 2), MAT.laton); filo.position.y = .015; g.add(filo);
  g.add(malla(new THREE.CylinderGeometry(R, R, .035, 80), MAT.sobre, 0, H - .018, 0), malla(new THREE.TorusGeometry(R, .019, 10, 90).rotateX(Math.PI / 2), MAT.laton, 0, H - .018, 0));
  const luz = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb070').multiplyScalar(1.5) });
  const aro = new THREE.Mesh(new THREE.TorusGeometry(R - .07, .009, 6, 80).rotateX(Math.PI / 2), luz); aro.position.y = H - .045; g.add(aro);
  g.add(malla(torno([[0, 0], [R * .52, 0], [R * .52, .02], [R * .2, .05], [.06, .16], [.05, H * .6], [.09, H - .08], [R * .4, H - .036]], 48), MAT.laton, 0, .012, 0));
  // Sillas
  const pos = posicionSillas(m), n = pos.length, M = new THREE.Matrix4(), q = new THREE.Quaternion(), u = V(1, 1, 1);
  const tela = new THREE.MeshPhysicalMaterial({ color: TELAS[m.tela] || TELAS.coral, roughness: .82, sheen: 1, sheenRoughness: .4, sheenColor: new THREE.Color(TELAS[m.tela] || TELAS.coral).lerp(new THREE.Color('#fff'), .35) });
  const s1 = new THREE.InstancedMesh(SILLA.tela, tela, n), s2 = new THREE.InstancedMesh(SILLA.metal, MAT.laton, n), co = new THREE.InstancedMesh(GEO_COPA, MAT.vidrio, n);
  pos.forEach((p, i) => { q.setFromAxisAngle(V(0, 1, 0), p.a); M.compose(V(p.x, .012, p.z), q, u); s1.setMatrixAt(i, M); s2.setMatrixAt(i, M); M.makeTranslation(Math.sin(p.a + .16) * (R - .17), H, Math.cos(p.a + .16) * (R - .17)); co.setMatrixAt(i, M); });
  s1.castShadow = s2.castShadow = s1.receiveShadow = true; g.add(s1, s2, co);
  // Centro de mesa
  const cx = -.13 * k; g.add(malla(GEO_BALDE, MAT.acero, cx, H, 0));
  [[-.035, .03, .2], [.045, -.02, -.24]].forEach(([x, z, r]) => { const b = new THREE.Group(); b.add(malla(GEO_BOT, MAT.botella), malla(GEO_FOIL, MAT.foil)); b.position.set(cx + x, H + .05, z); b.rotation.z = r; g.add(b); });
  const hielo = new THREE.InstancedMesh(new RoundedBoxGeometry(.035, .035, .035, 1, .006), MAT.vidrio, 22);
  for (let i = 0; i < 22; i++) { const a = i * 2.4, r = .1 * Math.sqrt(i / 22); q.setFromEuler(new THREE.Euler(i, i * 2, i * 3)); M.compose(V(cx + Math.cos(a) * r, H + .19 + (i % 3) * .01, Math.sin(a) * r), q, u); hielo.setMatrixAt(i, M); } g.add(hielo);
  const lx = .2 * k; g.add(malla(new THREE.CylinderGeometry(.05, .055, .015, 24), MAT.laton, lx, H + .008, .08), malla(new THREE.CylinderGeometry(.045, .045, .13, 24, 1, true), MAT.vidrio, lx, H + .075, .08));
  const llama = new THREE.Mesh(new THREE.SphereGeometry(.016, 12, 12).scale(1, 2.1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb45e').multiplyScalar(4) })); llama.position.set(lx, H + .075, .08); g.add(llama);
  const tx = letrero(nombre);
  for (const s of [0, Math.PI]) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.15, .094), new THREE.MeshStandardMaterial({ map: tx, roughness: .8 })); l.position.set(.12 * k + Math.sin(s) * .01, H + .055, -.2 * k + Math.cos(s) * .012); l.rotation.set(s ? .22 : -.22, s, 0, 'YXZ'); l.castShadow = true; g.add(l); }
  // Cordón VIP, abierto por el lado contrario al escenario
  if (m.cordon) {
    const N = 8, rr = R + 1.02, pt = Array.from({ length: N }, (_, i) => { const a = (i + .5) / N * Math.PI * 2; return V(Math.sin(a) * rr, 0, Math.cos(a) * rr); });
    const post = [], cu = [];
    pt.forEach((p, i) => { post.push(new THREE.CylinderGeometry(.15, .16, .025, 28).translate(p.x, .013, p.z), new THREE.CylinderGeometry(.02, .02, .92, 14).translate(p.x, .47, p.z), new THREE.SphereGeometry(.036, 16, 12).translate(p.x, .95, p.z)); if (i < N - 1) { const b = pt[i + 1], c = p.clone().lerp(b, .5); cu.push(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(p.x, .87, p.z), V(c.x, .5, c.z), V(b.x, .87, b.z)), 14, .017, 8)); } });
    g.add(malla(mergeGeometries(post), MAT.laton), malla(mergeGeometries(cu), MAT.cordon));
  }
  g.userData.alturaClic = 1;
  return g;
}

export const PIEZAS = {
  'escenario-dj': {
    nombre: 'Escenario', prefijo: 'ESC',
    medidas: { ancho: 12, fondo: 8, alto: 1.2, torre: 6.5, luces: 'atardecer' },
    controles: [['ancho', 'Ancho', 8, 18, .5, 'm'], ['fondo', 'Fondo', 6, 11, .5, 'm'], ['alto', 'Alto de tarima', .6, 2, .1, 'm'], ['torre', 'Alto de estructura', 5, 9, .5, 'm']],
    huella: m => ({ forma: 'rect', w: m.ancho + 4.2, d: m.fondo + 1.9, dz: .95 }),
    construir: construirEscenario,
  },
  'mesa-vip-redonda': {
    nombre: 'Mesa VIP', prefijo: 'VIP-A/M',
    medidas: { diametro: 1.5, alto: .75, sillas: 6, tela: 'coral', cordon: true },
    controles: [['diametro', 'Diámetro', .9, 2.4, .1, 'm'], ['sillas', 'Sillas', 2, 12, 1, ''], ['alto', 'Alto de mesa', .6, 1.1, .05, 'm']],
    huella: m => ({ forma: 'circulo', r: radioMesa(m) + (m.cordon ? .33 : 0), dz: 0 }),
    construir: construirMesa,
  },
};
