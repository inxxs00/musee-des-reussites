/* Modèles 3D des œuvres, dessinés en code avec three.js (aucun fichier externe).
   Modeles.creer(id) renvoie un groupe posé sur y = 0, de taille 1 ; userData.anim(t) l'anime.
   Modeles.env(renderer) fournit l'éclairage d'ambiance (reflets du métal et du verre).
   Modeles.visionneuse(boite, id) : scène pour examiner un modèle (glisser, molette, flèches). */
{
const T = window.THREE;
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), V2 = (x, y) => new T.Vector2(x, y);
const TAU = Math.PI * 2;

/* ---------- Matières ---------- */
const std = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .5, metalness: 0 }, o));
const metal = (c, r = .3) => std(c, { metalness: 1, roughness: r });
const verre = (c = 0xffffff, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color: c, roughness: .04, metalness: 0, transparent: true, opacity: .25, clearcoat: 1, clearcoatRoughness: .04, side: T.DoubleSide, depthWrite: false }, o));
const lum = (c, i = 1.6, o = {}) => std(c, Object.assign({ emissive: c, emissiveIntensity: i, roughness: .4 }, o));
const OR = () => metal(0xd9a441, .22), ARGENT = () => metal(0xd8dbe0, .2), ACIER = () => metal(0x8c9096, .35);

/* ---------- Outils de forme ---------- */
function m(g, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) {
  const o = g.isObject3D ? g : new T.Mesh(g, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
  if (s != null) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(s[0], s[1], s[2]);
  return o;
}
const grp = (...e) => { const g = new T.Group(); e.forEach(x => x && g.add(x)); return g; };
const courbe = (pts, ferme = false) => new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V3(...p)), ferme);
const tube = (pts, r, mat, seg = 64, rad = 12, ferme = false) => new T.Mesh(new T.TubeGeometry(courbe(pts, ferme), seg, r, rad, ferme), mat);
const tour = (pts, mat, seg = 48) => new T.Mesh(new T.LatheGeometry(pts.map(p => V2(p[0], p[1])), seg), mat);
const HAUT = V3(0, 1, 0);
function baton(a, b, r, mat, rad = 10) {
  a = a.isVector3 ? a : V3(...a); b = b.isVector3 ? b : V3(...b);
  const d = b.clone().sub(a), o = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), rad), mat);
  o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(HAUT, d.normalize()); return o;
}
const boule = (r, mat, x = 0, y = 0, z = 0, s) => m(new T.SphereGeometry(r, 32, 20), mat, x, y, z, 0, 0, 0, s);
const boite = (w, h, d, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => m(new T.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
const cyl = (rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 32, rx = 0, ry = 0, rz = 0) => m(new T.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, rx, ry, rz);

/* bruit pour les surfaces naturelles (comètes, astéroïdes, terres) */
function h3(x, y, z) { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); }
function vn(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = x - X, v = y - Y, w = z - Z;
  const s = t => t * t * (3 - 2 * t), a = s(u), b = s(v), c = s(w), L = (p, q, t) => p + (q - p) * t;
  return L(L(L(h3(X, Y, Z), h3(X + 1, Y, Z), a), L(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), a), b), L(L(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), a), L(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), a), b), c);
}
const bruit = (x, y, z) => (vn(x, y, z) * .55 + vn(x * 2.1, y * 2.1, z * 2.1) * .3 + vn(x * 4.7, y * 4.7, z * 4.7) * .15) * 2 - 1;
function bosseler(geo, amp, f, g = 0) {
  const p = geo.attributes.position, v = V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + amp * bruit(v.x * f + g, v.y * f + g * .7, v.z * f - g); p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
  geo.computeVertexNormals(); return geo;
}
function toile(w, h, f) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
}
let texTerre = null;
function terre() {
  if (texTerre) return texTerre;
  return texTerre = toile(512, 256, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const la = (y / h - .5) * Math.PI, lo = x / w * TAU, cx = Math.cos(la) * Math.cos(lo), cy = Math.sin(la), cz = Math.cos(la) * Math.sin(lo);
      const n = bruit(cx * 1.8 + 3, cy * 1.8 + 1, cz * 1.8 + 7), pol = Math.abs(cy) > .9, i = (y * w + x) * 4;
      let c = n > .08 ? (n > .32 ? [150, 128, 84] : [62 + n * 90, 120 + n * 40, 58]) : [18 + n * 20, 62 + n * 40, 128 + n * 60];
      if (pol) c = [236, 242, 248];
      im.data.set([c[0], c[1], c[2], 255], i);
    }
    g.putImageData(im, 0, 0);
  });
}
const globe = (r, o = {}) => boule(r, std(0xffffff, Object.assign({ map: terre(), roughness: .65 }, o)));
function normaliser(g, taille = 1) {
  g.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(g), s = b.getSize(V3()), c = b.getCenter(V3());
  const k = taille / Math.max(s.x, s.y, s.z, 1e-6), e = new T.Group();
  g.position.x -= c.x; g.position.y -= b.min.y; g.position.z -= c.z;
  e.add(g); e.scale.setScalar(k); e.userData.anim = g.userData.anim; return e;
}

/* ---------- Pièces réutilisées ---------- */
function flacon(capuchon, liquide, mot) {
  const etiq = toile(256, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#' + new T.Color(capuchon).getHexString(); g.fillRect(0, 0, w, 26); g.fillStyle = '#1d1d1f'; g.font = '700 34px system-ui,sans-serif'; g.fillText(mot, 14, 72); g.font = '400 20px system-ui,sans-serif'; g.fillText('0,5 mL · injectable', 14, 104); });
  return grp(
    tour([[0, 0], [.28, 0], [.3, .02], [.3, .62], [.27, .7], [.15, .76], [.15, .84], [0, .84]], verre(0xeef6ff, { opacity: .3 })),
    cyl(.27, .27, .48, std(liquide, { roughness: .15, transparent: true, opacity: .8 }), 0, .26, 0),
    m(new T.CylinderGeometry(.305, .305, .3, 40, 1, true), std(0xffffff, { map: etiq, roughness: .6 }), 0, .4, 0),
    cyl(.19, .19, .12, metal(0xc9ccd2, .3), 0, .85, 0),
    cyl(.17, .17, .05, std(capuchon, { roughness: .35 }), 0, .93, 0));
}
function seringue() {
  const g = grp(
    cyl(.09, .09, 1.1, verre(0xffffff, { opacity: .35 }), 0, .55, 0),
    cyl(.075, .075, .55, std(0x9be3ff, { transparent: true, opacity: .55, roughness: .1 }), 0, .32, 0),
    cyl(.082, .082, .06, std(0x222222, { roughness: .6 }), 0, .62, 0),
    cyl(.025, .025, .9, std(0xf2f2f2, { roughness: .4 }), 0, 1.07, 0),
    cyl(.12, .12, .03, std(0xf2f2f2), 0, 1.52, 0),
    boite(.42, .03, .14, std(0xf2f2f2), 0, 1.1, 0),
    cyl(.03, .05, .06, std(0xf2f2f2), 0, -.02, 0),
    cyl(.006, .006, .42, ARGENT(), 0, -.26, 0, 8));
  for (let i = 0; i < 8; i++) g.add(boite(.002, .004, .06, std(0x333333), .09, .15 + i * .1, 0, 0, 0, 0));
  return g;
}
function helice({ h = 2.2, r = .38, tours = 2.2, n = 22, coupe = -1 }) {
  const g = grp(), pa = [], pb = [], bases = [0xff5a4f, 0x2fb7ff, 0xffc93c, 0x4fd16b];
  for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * tours * TAU, y = t * h; pa.push(V3(Math.cos(a) * r, y, Math.sin(a) * r)); pb.push(V3(Math.cos(a + Math.PI * .8) * r, y, Math.sin(a + Math.PI * .8) * r)); }
  const dos = (pts, c) => { if (coupe < 0) return g.add(tube(pts, .045, c, 200, 10)); const k = Math.floor(coupe * pts.length); g.add(tube(pts.slice(0, k - 3), .045, c, 120, 10)); g.add(tube(pts.slice(k + 3), .045, c, 120, 10)); };
  dos(pa, std(0xdfe6f2, { roughness: .3, metalness: .2 })); dos(pb, std(0xdfe6f2, { roughness: .3, metalness: .2 }));
  for (let i = 1; i < n; i++) {
    const t = i / n; if (coupe >= 0 && Math.abs(t - coupe) < .06) continue;
    const k = Math.round(t * 120), a = pa[k], b = pb[k], mid = a.clone().add(b).multiplyScalar(.5), c = bases[i % 4];
    g.add(baton(a, mid, .028, std(c, { roughness: .4 }))); g.add(baton(mid, b, .028, std(bases[(i + 2) % 4], { roughness: .4 })));
  }
  return g;
}
function virus(r, corps, pointes, n = 60) {
  const g = grp(boule(r, std(corps, { roughness: .55 })));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + .5) / n * 2, rr = Math.sqrt(1 - y * y), a = i * 2.39996, d = V3(Math.cos(a) * rr, y, Math.sin(a) * rr);
    g.add(baton(d.clone().multiplyScalar(r * .95), d.clone().multiplyScalar(r * 1.28), r * .035, std(pointes, { roughness: .4 })));
    g.add(boule(r * .085, std(pointes, { roughness: .4 }), ...d.clone().multiplyScalar(r * 1.3).toArray()));
  }
  return g;
}
function eiffel(h = 2) {
  const g = grp(), fer = std(0x6b4a33, { roughness: .6, metalness: .4 });
  const pied = (sx, sz) => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10, e = .55 * Math.pow(1 - t, 2.2) + .04; pts.push(V3(sx * e, t * h * .78, sz * e)); } return tube(pts, .035 + 0, fer, 40, 6); };
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => g.add(pied(x, z)));
  [[.22, .37], [.42, .16], [.78, .06]].forEach(([y, w]) => g.add(boite(w * 2 + .1, .05, w * 2 + .1, fer, 0, y * h, 0)));
  g.add(cyl(.01, .05, h * .22, fer, 0, h * .89, 0, 8));
  const arc = []; for (let i = 0; i <= 16; i++) { const t = i / 16; arc.push(V3(-.4 + .8 * t, .12 * h + Math.sin(t * Math.PI) * .12, .42)); }
  g.add(tube(arc, .018, fer, 24, 6)); g.add(tube(arc.map(p => V3(p.x, p.y, -.42)), .018, fer, 24, 6));
  return g;
}
const anim = (g, f) => { g.userData.anim = f; return g; };

/* ---------- Les œuvres ---------- */
const M = {};

/* Santé */
M['vaccin-hpv'] = () => grp(flacon(0x7b2ff7, 0xf0e9ff, 'HPV'), m(seringue(), null, .75, .1, .1, 0, 0, Math.PI / 2.3), cyl(.9, .9, .02, std(0xffffff, { roughness: .3 }), .3, .0, 0, 48));
M['crispr'] = () => {
  const g = grp(helice({ coupe: .52 }));
  const cas9 = boule(.42, std(0x7fd0ff, { transparent: true, opacity: .45, roughness: .2, depthWrite: false }), 0, 1.15, 0, [1.2, .9, 1.1]);
  const lame = (s) => { const f = new T.Shape(); f.moveTo(0, 0); f.lineTo(.9, .05); f.lineTo(.9, .12); f.lineTo(0, .1); return m(new T.ExtrudeGeometry(f, { depth: .02, bevelEnabled: false }), ARGENT(), -.45, 1.12, s * .02, 0, 0, s * .12); };
  return anim(grp(g, cas9, lame(1), lame(-1), m(new T.TorusGeometry(.09, .025, 10, 24), std(0xff5a4f), -.52, 1.0, 0), m(new T.TorusGeometry(.09, .025, 10, 24), std(0xff5a4f), -.52, 1.28, 0)), t => { cas9.scale.set(1.2 + Math.sin(t * 2) * .04, .9, 1.1); });
};
M['vaccin-ebola'] = () => {
  const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60; pts.push(t < .65 ? V3(-.2 + t * .3, t * 2.2, Math.sin(t * 6) * .08) : V3(-.0 + Math.sin((t - .65) / .35 * Math.PI * 1.2) * .45, 1.43 + Math.sin((t - .65) / .35 * Math.PI) * .45, 0)); }
  const fil = tube(pts, .09, std(0xd8a2ff, { roughness: .5 }), 160, 14);
  const g = grp(fil); pts.forEach((p, i) => { if (i % 2) return; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + i; g.add(boule(.03, std(0xffe27a), p.x + Math.cos(a) * .11, p.y, p.z + Math.sin(a) * .11)); } });
  return grp(m(g, null, .65, 0, 0), flacon(0x1b7a3a, 0xfff6d8, 'EBOLA'));
};
M['arn-messager'] = () => {
  const lnp = grp(); const r = .75;
  lnp.add(m(new T.SphereGeometry(r, 48, 32, 0, TAU * .75), std(0xf6d7b0, { roughness: .6, side: T.DoubleSide })));
  for (let i = 0; i < 160; i++) { const y = 1 - (i + .5) / 160 * 2, rr = Math.sqrt(1 - y * y), a = i * 2.39996; if (a % TAU > TAU * .75) continue; lnp.add(boule(.06, std(0xffb36b, { roughness: .5 }), Math.cos(a) * rr * r, y * r, Math.sin(a) * rr * r)); }
  const arn = []; for (let i = 0; i <= 200; i++) { const t = i / 200; arn.push(V3(Math.cos(t * 30) * .35 * Math.sin(t * Math.PI), (t - .5) * 1.1, Math.sin(t * 30) * .35 * Math.sin(t * Math.PI))); }
  lnp.add(tube(arn, .03, lum(0xff4f7a, .6), 400, 8));
  lnp.position.y = .8;
  return anim(grp(lnp, m(flacon(0xff8c00, 0xffffff, 'ARNm'), null, 1.1, 0, .3)), t => { lnp.rotation.y = t * .3; });
};
M['vaccin-paludisme'] = () => {
  const g = grp(), corps = std(0x3b3226, { roughness: .6 }), patte = std(0x2a241c, { roughness: .6 });
  g.add(boule(.16, corps, 0, 0, 0, [1, 1, 1.1])); g.add(boule(.12, corps, 0, .02, .26));
  g.add(boule(.13, std(0x4a3d2c, { roughness: .5 }), 0, -.02, -.5, [1, 1, 3.2]));
  for (let i = 0; i < 6; i++) g.add(boite(.27, .02, .03, std(0xeeeeee, { roughness: .6 }), 0, .02, -.25 - i * .09));
  g.add(baton([0, 0, .36], [0, -.25, .72], .012, patte));
  g.add(boule(.05, std(0x111111, { roughness: .2 }), .07, .06, .33)); g.add(boule(.05, std(0x111111, { roughness: .2 }), -.07, .06, .33));
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const z = .1 - k * .1, a = [s * .1, -.05, z], b = [s * .34, .12, z + .06 - k * .06], c = [s * .5, -.42, z + .15 - k * .12];
    g.add(tube([a, b, c], .012, patte, 30, 6));
    const aile = new T.Shape(); aile.moveTo(0, 0); aile.bezierCurveTo(.25, .12, .7, .12, .95, 0); aile.bezierCurveTo(.7, -.08, .25, -.08, 0, 0);
    if (k === 0) g.add(m(new T.ShapeGeometry(aile), verre(0xd9f0ff, { opacity: .4 }), s * .05, .12, -.05, -Math.PI / 2 + .15, 0, s > 0 ? -.35 : Math.PI + .35));
  }
  const mo = normaliser(g, 1.6); mo.rotation.y = .6;
  const corps2 = grp(mo); corps2.position.y = .9;
  return anim(grp(corps2, m(flacon(0x0057b8, 0xffffff, 'RTS,S'), null, 1.2, 0, .2, 0, 0, 0, .9)), t => { corps2.position.y = .9 + Math.sin(t * 2) * .05; });
};
M['casgevy'] = () => {
  const disque = (c) => tour([[0, -.05], [.25, -.09], [.45, -.12], [.52, 0], [.45, .12], [.25, .09], [0, .05]], std(c, { roughness: .35 }), 48);
  const g = grp();
  [[0, .7, 0, .3, .2], [.9, .45, -.3, -.4, .8], [-.85, .5, .2, .9, -.3], [.3, 1.4, -.4, .2, 1.2]].forEach(([x, y, z, rx, rz]) => g.add(m(disque(0xc8102e).geometry, std(0xc8102e, { roughness: .35 }), x, y, z, rx, 0, rz)));
  const fau = new T.Shape(); fau.absarc(0, 0, .5, .3, Math.PI - .3, false); fau.absarc(0, -.2, .38, Math.PI - .5, .5, true);
  g.add(m(new T.ExtrudeGeometry(fau, { depth: .14, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, curveSegments: 24 }), std(0x7a1020, { roughness: .5 }), -.2, 1.25, .4, .3, .2, 0));
  g.add(m(helice({ h: 1.6, r: .22, tours: 1.6, n: 14 }), null, 0, 0, -.9, 0, 0, .0));
  return g;
};

/* Climat et nature */
M['kigali'] = () => {
  const g = grp(), blanc = std(0xeef0f2, { roughness: .35 });
  g.add(boite(1.6, 1.1, .6, blanc, 0, .55, 0));
  g.add(m(new T.CircleGeometry(.42, 48), std(0x2b2f36, { roughness: .8 }), -.25, .55, .301));
  for (let i = 0; i < 6; i++) g.add(m(new T.TorusGeometry(.1 + i * .06, .008, 6, 48), ACIER(), -.25, .55, .31));
  const pales = grp(); for (let k = 0; k < 4; k++) pales.add(boite(.07, .36, .01, ACIER(), 0, .16, 0, 0, .4, 0)).children[k].rotation.z = k * TAU / 4;
  pales.children.forEach((p, k) => { p.position.set(Math.cos(k * TAU / 4 + Math.PI / 2) * .16, Math.sin(k * TAU / 4 + Math.PI / 2) * .16, 0); });
  pales.position.set(-.25, .55, .29); g.add(pales);
  for (let i = 0; i < 9; i++) g.add(boite(.42, .015, .02, ACIER(), .48, .2 + i * .09, .3));
  g.add(m(new T.TorusGeometry(.12, .025, 10, 24, Math.PI), metal(0xb87333, .3), .9, .35, 0, 0, Math.PI / 2, -Math.PI / 2));
  const bouteille = grp(cyl(.22, .22, .9, std(0x18b3a8, { roughness: .3, metalness: .3 }), 0, .45, 0), boule(.22, std(0x18b3a8, { roughness: .3, metalness: .3 }), 0, .9, 0), cyl(.06, .06, .2, ACIER(), 0, 1.15, 0), boite(.22, .04, .04, ACIER(), 0, 1.24, 0));
  const flocon = grp(); for (let k = 0; k < 3; k++) flocon.add(boite(.5, .04, .04, lum(0x9fe7ff, .8), 0, 0, 0, 0, 0, k * Math.PI / 3));
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; flocon.add(boite(.12, .03, .03, lum(0x9fe7ff, .8), Math.cos(a) * .17, Math.sin(a) * .17, 0, 0, 0, a + .8)); }
  flocon.position.set(0, 1.6, 0);
  return anim(grp(g, m(bouteille, null, 1.25, 0, .1), flocon), t => { pales.rotation.z = -t * 6; flocon.rotation.y = t * .8; });
};
M['accord-paris'] = () => {
  const gl = globe(.62); gl.position.y = 1.05;
  const arc = m(new T.TorusGeometry(.72, .025, 8, 64, Math.PI * 1.1), ACIER(), 0, 1.05, 0, 0, 0, -Math.PI * .05);
  const pied = grp(cyl(.06, .06, .3, ACIER(), 0, .28, 0), cyl(.35, .42, .1, std(0x5a3a22, { roughness: .4 }), 0, .05, 0));
  const g = grp(gl, arc, pied, m(eiffel(1.7), null, 1.15, 0, .1));
  g.rotation.z = 0;
  return anim(g, t => { gl.rotation.y = t * .4; });
};
M['solaire'] = () => {
  const cellules = toile(512, 256, (g, w, h) => { g.fillStyle = '#c9ced6'; g.fillRect(0, 0, w, h); for (let y = 0; y < 6; y++) for (let x = 0; x < 12; x++) { const gr = g.createLinearGradient(0, y * 42, 0, y * 42 + 40); gr.addColorStop(0, '#1c3f8f'); gr.addColorStop(1, '#0d2357'); g.fillStyle = gr; g.fillRect(x * 42 + 4, y * 42 + 4, 38, 38); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x * 42 + 4, y * 42 + 22, 38, 1); } });
  const g = grp(), mat = std(0xffffff, { map: cellules, roughness: .18, metalness: .3 });
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    const x = (c - .5) * 1.3, z = r * 1.1 - .55;
    g.add(m(new T.BoxGeometry(1.2, .04, .7), [ACIER(), ACIER(), mat, ACIER(), ACIER(), ACIER()], x, .55 + r * .1, z, -.45, 0, 0));
    g.add(cyl(.03, .03, .55 + r * .1, ACIER(), x - .5, .27, z)); g.add(cyl(.03, .03, .55 + r * .1, ACIER(), x + .5, .27, z));
  }
  const soleil = boule(.28, lum(0xffc53d, 2.2), .9, 1.6, -.9);
  return anim(grp(g, soleil), t => { soleil.scale.setScalar(1 + Math.sin(t * 2) * .05); });
};
M['biodiversite'] = () => {
  const g = grp(), ecorce = std(0x6b4a2f, { roughness: .9 });
  g.add(tour([[0, 0], [.2, 0], [.13, .15], [.1, .9], [.08, 1.2], [0, 1.2]], ecorce, 16));
  [[0, 1.25, 0, .55], [.35, 1.05, .15, .38], [-.35, 1.1, -.1, .4], [.1, 1.55, -.15, .38], [-.15, 1.45, .25, .32]].forEach(([x, y, z, r], i) => g.add(m(bosseler(new T.IcosahedronGeometry(r, 2), .18, 3, i), std(i % 2 ? 0x3e9b4f : 0x2f7f3d, { roughness: .8, flatShading: true }), x, y, z)));
  g.add(baton([.05, .8, 0], [.4, 1.0, .1], .04, ecorce)); g.add(baton([0, .9, 0], [-.35, 1.05, -.05], .04, ecorce));
  const pap = grp(); const aile = (s) => { const f = new T.Shape(); f.moveTo(0, 0); f.bezierCurveTo(.1, .25, .3, .25, .3, .05); f.bezierCurveTo(.3, -.1, .15, -.2, 0, 0); return m(new T.ShapeGeometry(f), std(0xff8a00, { side: T.DoubleSide, roughness: .5, emissive: 0xff5a00, emissiveIntensity: .2 }), 0, 0, 0, 0, s > 0 ? 0 : Math.PI, 0); };
  const ag = aile(1), ad = aile(-1); pap.add(ag, ad, cyl(.012, .012, .2, std(0x222222), 0, 0, 0, 6, Math.PI / 2));
  pap.position.set(.7, 1.6, .4);
  for (let i = 0; i < 7; i++) { const a = i * 2.3, r = .5 + (i % 3) * .2; g.add(cyl(.008, .008, .2, std(0x2f7f3d), Math.cos(a) * r, .1, Math.sin(a) * r, 6)); g.add(boule(.05, std([0xff5a8a, 0xffd23d, 0xffffff, 0xb36bff][i % 4], { roughness: .5 }), Math.cos(a) * r, .21, Math.sin(a) * r)); }
  g.add(cyl(.9, .9, .04, std(0x5c8a3a, { roughness: 1 }), 0, 0, 0, 48));
  return anim(grp(g, pap), t => { ag.rotation.y = Math.sin(t * 9) * .9; ad.rotation.y = Math.PI - Math.sin(t * 9) * .9; pap.position.set(.6 + Math.cos(t * .7) * .25, 1.6 + Math.sin(t * 1.3) * .12, .4 + Math.sin(t * .7) * .25); pap.rotation.y = -t * .7; });
};
M['ozone'] = () => {
  const tr = globe(.7); tr.position.y = .9;
  const couche = m(new T.SphereGeometry(.86, 64, 32, 0, TAU, 0, Math.PI * .82), std(0x6fd3ff, { transparent: true, opacity: .28, roughness: .1, side: T.DoubleSide, depthWrite: false, emissive: 0x2f8fff, emissiveIntensity: .3 }), 0, .9, 0);
  const bord = m(new T.TorusGeometry(.86 * Math.sin(Math.PI * .82), .012, 8, 64), lum(0x6fd3ff, 1), 0, .9 + .86 * Math.cos(Math.PI * .82), 0, Math.PI / 2);
  const soleil = boule(.16, lum(0xffd23d, 2), 1.2, 1.6, .3);
  const rayons = grp(); for (let i = 0; i < 5; i++) rayons.add(baton([1.1, 1.55 - i * .08, .28], [.75, 1.25 - i * .12, .2], .01, lum(0xffd23d, 1.2)));
  return anim(grp(tr, couche, bord, soleil, rayons), t => { tr.rotation.y = t * .3; couche.material.opacity = .2 + (Math.sin(t * .6) * .5 + .5) * .15; bord.material.emissiveIntensity = .6 + Math.sin(t * .6) * .5; });
};
M['haute-mer'] = () => {
  const eau = new T.CircleGeometry(1.1, 64, 0, TAU); const mer = m(eau, std(0x0a5a8a, { roughness: .15, metalness: .2, transparent: true, opacity: .9 }), 0, .2, 0, -Math.PI / 2);
  const base = cyl(1.1, 1.1, .2, std(0x083a5c, { roughness: .3 }), 0, .1, 0, 64);
  const peau = std(0x3a4a5a, { roughness: .45 }), ventre = std(0xd8dde2, { roughness: .5 });
  const baleine = grp(tour([[0, 0], [.18, .1], [.26, .4], [.27, .8], [.2, 1.2], [.1, 1.45], [.04, 1.6], [0, 1.65]], peau, 32));
  baleine.add(m(new T.SphereGeometry(.24, 24, 16, 0, TAU, Math.PI * .5, Math.PI * .5), ventre, 0, .55, .05, 0, 0, 0, [1, 2.2, 1]));
  const caudale = new T.Shape(); caudale.moveTo(0, 0); caudale.bezierCurveTo(.3, .05, .55, .25, .6, .1); caudale.bezierCurveTo(.4, .0, .2, -.05, 0, -.05); caudale.bezierCurveTo(-.2, -.05, -.4, .0, -.6, .1); caudale.bezierCurveTo(-.55, .25, -.3, .05, 0, 0);
  baleine.add(m(new T.ExtrudeGeometry(caudale, { depth: .04, bevelEnabled: true, bevelSize: .02, bevelThickness: .02 }), peau, 0, 1.62, -.02, Math.PI / 2, 0, 0));
  baleine.add(m(new T.ExtrudeGeometry(caudale, { depth: .03, bevelEnabled: true, bevelSize: .015, bevelThickness: .015 }), peau, 0, .5, 0, Math.PI / 2, 0, 0, [.5, .5, .5]));
  baleine.rotation.set(-.35, 0, Math.PI); baleine.position.set(-.1, 1.9, 0);
  const gouttes = grp(); for (let i = 0; i < 14; i++) gouttes.add(boule(.035, std(0xbfe6ff, { transparent: true, opacity: .7, roughness: .1 }), Math.cos(i) * .3, .4 + (i % 5) * .12, Math.sin(i * 1.7) * .3));
  return anim(grp(base, mer, baleine, gouttes), t => { baleine.position.y = 1.9 + Math.sin(t * 1.2) * .08; gouttes.children.forEach((d, i) => { d.position.y = .3 + ((t * .5 + i * .07) % 1) * .9; }); });
};

/* Espace */
M['curiosity'] = () => {
  const g = grp(), blanc = std(0xe9e6df, { roughness: .45 }), gris = std(0x6b6e74, { roughness: .4, metalness: .6 }), roue = std(0x9aa0a6, { roughness: .35, metalness: .8 });
  g.add(boite(1.2, .3, .8, blanc, 0, .62, 0));
  g.add(boite(1.25, .04, .85, OR(), 0, .79, 0));
  [-.5, 0, .5].forEach(x => [-1, 1].forEach(s => { const r = m(new T.CylinderGeometry(.18, .18, .16, 24), roue, x, .18, s * .52, Math.PI / 2); g.add(r); for (let k = 0; k < 6; k++) g.add(boite(.36, .015, .17, gris, x, .18, s * .52, 0, 0, k * Math.PI / 6)); }));
  [-1, 1].forEach(s => { g.add(baton([-.5, .2, s * .45], [-.05, .52, s * .45], .025, gris)); g.add(baton([-.05, .52, s * .45], [.25, .3, s * .45], .025, gris)); g.add(baton([.25, .3, s * .45], [.5, .2, s * .45], .025, gris)); g.add(baton([.25, .3, s * .45], [0, .2, s * .45], .025, gris)); });
  g.add(cyl(.035, .035, .85, blanc, .4, 1.15, .25));
  const tete = grp(boite(.3, .16, .14, blanc), boule(.045, std(0x111111, { roughness: .1 }), .1, 0, .08), boule(.045, std(0x111111, { roughness: .1 }), -.02, 0, .08), boule(.025, lum(0x66ccff, .6), .1, .04, .08));
  tete.position.set(.4, 1.62, .25); g.add(tete);
  g.add(m(new T.CylinderGeometry(.14, .2, .4, 16), std(0x3a3a3a, { roughness: .5, metalness: .5 }), -.75, .75, 0, 0, 0, Math.PI / 2.4));
  for (let k = 0; k < 8; k++) g.add(boite(.4, .02, .08, std(0x2a2a2a, { metalness: .6, roughness: .4 }), -.75, .75, 0, k * Math.PI / 4, 0, Math.PI / 2.4));
  g.add(tube([[.6, .6, -.3], [.85, .7, -.35], [1.0, .5, -.3], [1.05, .3, -.25]], .03, gris, 30, 8)); g.add(boite(.12, .12, .12, gris, 1.05, .25, -.25));
  g.add(cyl(.02, .02, .4, blanc, -.35, .98, -.25)); g.add(m(new T.CircleGeometry(.14, 24), std(0xdddddd, { side: T.DoubleSide, metalness: .7, roughness: .3 }), -.35, 1.2, -.25, -Math.PI / 3));
  const sol = cyl(1.05, 1.1, .06, std(0xa0522d, { roughness: 1 }), 0, -.03, 0, 48);
  return anim(grp(g, sol), t => { tete.rotation.y = Math.sin(t * .6) * .6; });
};
M['philae'] = () => {
  const roche = std(0x4a4744, { roughness: .95, flatShading: true });
  const a = m(bosseler(new T.IcosahedronGeometry(.75, 4), .22, 1.6, 2), roche, -.3, .75, 0, 0, 0, 0, [1, .9, .85]);
  const b = m(bosseler(new T.IcosahedronGeometry(.5, 4), .25, 2, 5), roche, .55, 1.35, .1);
  const lander = grp(boite(.22, .16, .2, std(0xd9d9d9, { metalness: .6, roughness: .3 })), boite(.23, .02, .21, std(0x1c2c5a, { metalness: .4, roughness: .3 }), 0, .09, 0));
  [0, 1, 2].forEach(k => { const an = k * TAU / 3; lander.add(baton([0, -.05, 0], [Math.cos(an) * .22, -.2, Math.sin(an) * .22], .01, ARGENT())); });
  lander.add(cyl(.004, .004, .3, ARGENT(), .06, .2, 0, 6)); lander.position.set(.85, 1.82, .1); lander.rotation.z = -.5;
  const jets = grp(); for (let i = 0; i < 4; i++) jets.add(m(new T.ConeGeometry(.08, .7, 16, 1, true), std(0xffffff, { transparent: true, opacity: .18, emissive: 0xbfe0ff, emissiveIntensity: .6, depthWrite: false }), -.6 + i * .2, 1.45 + i * .05, -.4, -.4, 0, .3));
  return anim(grp(a, b, lander, jets), t => { jets.children.forEach((j, i) => j.material.opacity = .1 + .1 * (Math.sin(t * 2 + i) * .5 + .5)); });
};
M['ondes-gravitationnelles'] = () => {
  const geo = new T.PlaneGeometry(2.6, 2.6, 60, 60); geo.rotateX(-Math.PI / 2);
  const base = geo.attributes.position.array.slice();
  const grille = m(geo, std(0x6f9bff, { wireframe: true, emissive: 0x4f7bff, emissiveIntensity: 1.6, transparent: true, opacity: .9 }), 0, .3, 0);
  const trou = () => grp(boule(.16, std(0x000000, { roughness: .05, metalness: 1 })), m(new T.TorusGeometry(.22, .02, 10, 48), lum(0xffb36b, 2), 0, 0, 0, Math.PI / 2));
  const A = trou(), B = trou();
  return anim(grp(grille, A, B), t => {
    const w = t * 1.6, p = geo.attributes.position;
    A.position.set(Math.cos(w) * .38, .75, Math.sin(w) * .38); B.position.set(-Math.cos(w) * .38, .75, -Math.sin(w) * .38);
    for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2], r = Math.hypot(x, z), an = Math.atan2(z, x); p.setY(i, -.35 / (1 + r * r * 6) + .06 * Math.sin(r * 9 - t * 5 + 2 * an - 2 * w) * Math.exp(-r * .6)); }
    p.needsUpdate = true;
  });
};
M['trou-noir'] = () => {
  const disque = toile(512, 512, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, w * .16, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(.25, 'rgba(255,190,90,1)'); gr.addColorStop(.6, 'rgba(230,90,30,.75)'); gr.addColorStop(1, 'rgba(120,20,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(0,0,0,${Math.random() * .35})`; g.lineWidth = 2 + Math.random() * 4; g.beginPath(); g.arc(w / 2, h / 2, w * (.18 + Math.random() * .3), Math.random() * TAU, Math.random() * TAU); g.stroke(); } });
  const anneau = m(new T.RingGeometry(.42, 1.15, 96), new T.MeshBasicMaterial({ map: disque, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }), 0, 1.1, 0, -Math.PI / 2 + .25);
  const halo = m(new T.TorusGeometry(.43, .025, 12, 96), new T.MeshBasicMaterial({ color: 0xffe2a8 }), 0, 1.1, 0, 0, 0, 0);
  const halo2 = m(new T.RingGeometry(.4, .62, 96), new T.MeshBasicMaterial({ map: disque, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }), 0, 1.1, -.05, 0);
  const noir = boule(.38, new T.MeshBasicMaterial({ color: 0x000000 }), 0, 1.1, 0);
  const g = grp(anneau, halo2, halo, noir);
  return anim(g, t => { anneau.rotation.z = t * .5; halo2.rotation.z = -t * .3; });
};
M['james-webb'] = () => {
  const g = grp(), or = metal(0xe8b04a, .12);
  const mir = grp(); const hx = .2, cols = [[0, 0], [0, 1], [0, -1], [1, .5], [1, -.5], [-1, .5], [-1, -.5], [0, 2], [0, -2], [1, 1.5], [1, -1.5], [-1, 1.5], [-1, -1.5], [2, 0], [2, 1], [2, -1], [-2, 0], [-2, 1], [-2, -1]];
  const hexa = new T.CylinderGeometry(hx * .95, hx * .95, .04, 6); hexa.rotateX(Math.PI / 2); hexa.rotateZ(Math.PI / 6);
  cols.forEach(([c, r], i) => { if (i === 0) return; mir.add(m(hexa, or, c * hx * 1.5, r * hx * Math.sqrt(3), .03)); });
  mir.add(m(new T.BoxGeometry(.5, .5, .05), std(0x222222, { roughness: .6 }), 0, 0, -.05));
  mir.rotation.x = -.25; mir.position.set(0, 1.25, 0); g.add(mir);
  const sec = m(new T.CylinderGeometry(.08, .08, .03, 6), or, 0, 1.35, .95, Math.PI / 2 - .25); g.add(sec);
  [[0, 1.95], [.55, .9], [-.55, .9]].forEach(([x, y]) => g.add(baton([x, y, .1], [0, 1.37, .93], .012, std(0x333333, { metalness: .5 }))));
  for (let k = 0; k < 5; k++) {
    const s = new T.Shape(); s.moveTo(-1.5, 0); s.lineTo(-.6, -.75); s.lineTo(.6, -.75); s.lineTo(1.5, 0); s.lineTo(.6, .75); s.lineTo(-.6, .75); s.lineTo(-1.5, 0);
    g.add(m(new T.ShapeGeometry(s), std(k === 0 ? 0xd8c2e8 : 0xc9cdd4, { metalness: .85, roughness: .25, side: T.DoubleSide }), 0, .45 + k * .06, .1, -Math.PI / 2, 0, 0, 1 - k * .03));
  }
  g.add(boite(.4, .25, .4, std(0xd0d0d0, { metalness: .6, roughness: .3 }), 0, .25, .1));
  g.add(m(new T.CircleGeometry(.12, 24), std(0xcccccc, { metalness: .7, roughness: .3, side: T.DoubleSide }), 0, .12, .35, .4));
  return g;
};
M['dart'] = () => {
  const roche = std(0x7a6d62, { roughness: .95, flatShading: true });
  const didymos = m(bosseler(new T.IcosahedronGeometry(.7, 4), .15, 1.8, 9), roche, -.3, .8, 0, 0, 0, 0, [1, .85, 1]);
  const dimorphos = m(bosseler(new T.IcosahedronGeometry(.2, 3), .25, 3, 4), roche, .55, 1.25, .2);
  const sonde = grp(boite(.14, .14, .14, std(0xd8d8d8, { metalness: .5, roughness: .4 })), m(new T.CylinderGeometry(.06, .06, .02, 16), ARGENT(), 0, 0, .08, Math.PI / 2));
  [-1, 1].forEach(s => { sonde.add(baton([0, 0, 0], [s * .55, 0, 0], .008, ARGENT())); sonde.add(m(new T.CircleGeometry(.16, 24), std(0x1c2c5a, { metalness: .4, roughness: .3, side: T.DoubleSide }), s * .62, 0, 0, 0, Math.PI / 2, 0)); });
  const traine = m(new T.ConeGeometry(.04, .8, 12, 1, true), std(0xffffff, { transparent: true, opacity: .25, emissive: 0x9fd0ff, emissiveIntensity: .8, depthWrite: false }), 0, 0, -.45, -Math.PI / 2);
  sonde.add(traine);
  const vol = grp(sonde);
  return anim(grp(didymos, dimorphos, vol), t => { const k = (t * .25) % 1; sonde.position.set(1.6 - k * 1.05, 1.7 - k * .45, .9 - k * .7); sonde.lookAt(.55, 1.25, .2); sonde.visible = k < .97; dimorphos.position.set(.55 + Math.cos(t * .4) * .05, 1.25, .2 + Math.sin(t * .4) * .05); });
};

/* Numérique */
M['alphago'] = () => {
  const plateau = toile(512, 512, (g, w, h) => { g.fillStyle = '#d9a95b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(120,70,20,${.05 + Math.random() * .08})`; g.lineWidth = 1 + Math.random() * 3; g.beginPath(); g.moveTo(0, Math.random() * h); g.bezierCurveTo(w * .3, Math.random() * h, w * .6, Math.random() * h, w, Math.random() * h); g.stroke(); } g.strokeStyle = '#2b1a0a'; g.lineWidth = 2; for (let i = 0; i < 19; i++) { const p = 20 + i * (w - 40) / 18; g.beginPath(); g.moveTo(20, p); g.lineTo(w - 20, p); g.stroke(); g.beginPath(); g.moveTo(p, 20); g.lineTo(p, h - 20); g.stroke(); } [3, 9, 15].forEach(a => [3, 9, 15].forEach(b => { g.fillStyle = '#2b1a0a'; g.beginPath(); g.arc(20 + a * (w - 40) / 18, 20 + b * (h - 40) / 18, 5, 0, TAU); g.fill(); })); });
  const bois = std(0xc68b45, { roughness: .45 });
  const g = grp(m(new T.BoxGeometry(1.9, .28, 1.9), [bois, bois, std(0xffffff, { map: plateau, roughness: .4 }), bois, bois, bois], 0, .44, 0));
  [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]].forEach(([x, z]) => g.add(cyl(.1, .08, .3, bois, x, .15, z)));
  const pas = 1.82 / 18, pierres = [[3, 3, 0], [15, 15, 1], [15, 3, 0], [3, 15, 1], [9, 9, 0], [10, 9, 1], [10, 10, 0], [9, 10, 1], [11, 8, 0], [8, 11, 1], [4, 13, 0], [5, 13, 1], [13, 5, 0], [14, 6, 1], [6, 4, 0], [12, 14, 1]];
  const noire = std(0x111111, { roughness: .25 }), blanche = std(0xf4f1ea, { roughness: .2 });
  pierres.forEach(([a, b, c]) => g.add(boule(.045, c ? blanche : noire, -.91 + a * pas, .6, -.91 + b * pas, [1, .45, 1])));
  const bol = (x, c) => { const b = grp(tour([[0, 0], [.2, 0], [.26, .1], [.25, .18], [0, .18]], std(0x6b3e1e, { roughness: .4 }))); for (let i = 0; i < 7; i++) b.add(boule(.045, c, Math.cos(i * 2) * .12, .2, Math.sin(i * 2) * .12, [1, .45, 1])); b.position.set(x, 0, 1.25); return b; };
  return grp(g, bol(-.5, noire), bol(.5, blanche));
};
M['rgpd'] = () => {
  const g = grp(), corps = std(0x1f4fb8, { roughness: .25, metalness: .6 });
  const s = new T.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(.5, .75); s.lineTo(-.5, .75); s.lineTo(-.5, 0);
  g.add(m(new T.ExtrudeGeometry(s, { depth: .3, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 4 }), corps, 0, .35, -.15));
  const anse = m(new T.TorusGeometry(.32, .07, 16, 48, Math.PI), ARGENT(), 0, 1.15, 0); g.add(anse);
  g.add(cyl(.07, .07, .12, ARGENT(), -.32, 1.12, 0)); g.add(cyl(.07, .07, .12, ARGENT(), .32, 1.12, 0));
  g.add(m(new T.CircleGeometry(.09, 24), std(0x0b1d4a), 0, .76, .22)); g.add(boite(.06, .16, .01, std(0x0b1d4a), 0, .64, .22));
  const etoile = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .035 : .08, a = i / 10 * TAU + Math.PI / 2; i ? etoile.lineTo(Math.cos(a) * r, Math.sin(a) * r) : etoile.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const cercle = grp(); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; cercle.add(m(new T.ExtrudeGeometry(etoile, { depth: .03, bevelEnabled: false }), lum(0xffd23d, .6, { metalness: .3 }), Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0)); }
  cercle.position.y = .85;
  return anim(grp(g, cercle), t => { cercle.rotation.z = t * .3; anse.position.y = 1.15 + Math.max(0, Math.sin(t * .8)) * .1; });
};
M['alphafold'] = () => {
  const g = grp(), pts = []; let p = V3(0, .1, 0);
  for (let i = 0; i < 26; i++) {
    const helix = i % 6 < 3;
    if (helix) { for (let k = 0; k < 14; k++) { const a = k / 14 * TAU * 1.5; pts.push(V3(p.x + Math.cos(a) * .12, p.y + k * .025, p.z + Math.sin(a) * .12)); } p = pts[pts.length - 1].clone(); }
    else { p = p.clone().add(V3(Math.sin(i * 1.7) * .35, .05 + Math.cos(i * 2.3) * .15, Math.cos(i * 1.3) * .35)); p.clampLength(0, 1.1); p.y = Math.max(.1, Math.min(1.9, p.y)); pts.push(p.clone()); }
  }
  const c = courbe(pts), geo = new T.TubeGeometry(c, 900, .045, 10, false), col = [], n = geo.attributes.position.count, A = new T.Color(0x0053d6), B = new T.Color(0x65cbf3), C = new T.Color(0xffdb13), D = new T.Color(0xff7d45);
  for (let i = 0; i < n; i++) { const t = Math.floor(i / 11) / 900, cc = t < .3 ? A : t < .55 ? B : t < .8 ? C : D; col.push(cc.r, cc.g, cc.b); }
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.add(new T.Mesh(geo, std(0xffffff, { vertexColors: true, roughness: .35 })));
  return anim(g, t => { g.rotation.y = t * .25; });
};
M['exascale'] = () => {
  const g = grp(), noir = std(0x15171b, { roughness: .35, metalness: .7 }), leds = [];
  for (let k = 0; k < 4; k++) {
    const x = (k - 1.5) * .48;
    g.add(boite(.42, 1.8, .7, noir, x, .9, 0));
    g.add(boite(.38, 1.7, .01, std(0x2a2e35, { roughness: .2, metalness: .9 }), x, .9, .355));
    for (let r = 0; r < 14; r++) { const l = boite(.03, .03, .01, lum(r % 3 ? 0x2fe07a : 0x3fa9ff, 1.6), x - .13 + (r % 2) * .05, .2 + r * .11, .365); leds.push(l); g.add(l); g.add(boite(.3, .012, .01, std(0x3a3f47), x + .03, .2 + r * .11 - .04, .362)); }
    g.add(boite(.42, .06, .7, lum(0x00b7ff, .5), x, 1.83, 0));
  }
  for (let i = 0; i < 5; i++) g.add(tube([[-.72 + i * .3, 1.86, .1], [-.6 + i * .25, 2.1, 0], [.72 - i * .3, 1.86, -.1]], .015, std([0xff8a00, 0x00b7ff, 0xffd23d, 0x2fe07a, 0xffffff][i]), 30, 6));
  return anim(g, t => leds.forEach((l, i) => { l.material.emissiveIntensity = (Math.sin(t * (3 + i % 5) + i * 1.7) > .2) ? 2 : .2; }));
};
M['nobel-physique-ia'] = () => {
  const g = grp(), couches = [4, 6, 6, 3], noeuds = [];
  couches.forEach((n, c) => { for (let i = 0; i < n; i++) { const p = V3((c - 1.5) * .6, .5 + (i - (n - 1) / 2) * .26 + .5, 0); noeuds.push({ p, c }); g.add(boule(.07, std(0x9ad1ff, { roughness: .2, metalness: .3, emissive: 0x3fa9ff, emissiveIntensity: .5 }), p.x, p.y, p.z)); } });
  const liens = [];
  noeuds.forEach(a => noeuds.forEach(b => { if (b.c === a.c + 1) { g.add(baton(a.p, b.p, .006, std(0x6f8db8, { transparent: true, opacity: .55 }), 5)); liens.push([a.p, b.p]); } }));
  const impulsions = []; for (let i = 0; i < 18; i++) { const s = boule(.03, lum(0xffd23d, 2.5)); impulsions.push(s); g.add(s); }
  const medaille = grp(cyl(.24, .24, .04, OR(), 0, 0, 0, 48, Math.PI / 2), m(new T.TorusGeometry(.24, .015, 8, 48), OR()));
  medaille.position.set(.95, .35, .1); g.add(medaille);
  return anim(g, t => { impulsions.forEach((s, i) => { const [a, b] = liens[(i * 7 + Math.floor(t * .8 + i * .3)) % liens.length], k = (t * .8 + i * .3) % 1; s.position.lerpVectors(a, b, k); }); medaille.rotation.y = t; });
};
M['internet-pour-tous'] = () => {
  const r = .7, tr = globe(r, { roughness: .8, color: 0x8899aa }); const g = grp(tr); g.position.y = .95;
  const villes = []; for (let i = 0; i < 16; i++) { const y = Math.sin(i * 1.7) * .7, rr = Math.sqrt(1 - y * y), a = i * 2.2; villes.push(V3(Math.cos(a) * rr, y, Math.sin(a) * rr).multiplyScalar(r)); }
  villes.forEach(v => tr.add(boule(.025, lum(0xffd23d, 2), v.x, v.y, v.z)));
  const arcs = [];
  for (let i = 0; i < 14; i++) { const a = villes[i], b = villes[(i * 5 + 3) % 16], mid = a.clone().add(b).normalize().multiplyScalar(r * 1.45); const c = new T.QuadraticBezierCurve3(a, mid, b); tr.add(new T.Mesh(new T.TubeGeometry(c, 40, .006, 6, false), lum(0x4fd3ff, 1.2, { transparent: true, opacity: .8 }))); const p = boule(.02, lum(0xffffff, 3)); tr.add(p); arcs.push([c, p, i]); }
  for (let k = 0; k < 3; k++) { const sat = grp(boite(.06, .04, .04, ARGENT()), boite(.18, .005, .05, std(0x1c2c5a, { metalness: .5 }))); sat.userData.k = k; g.add(sat); }
  return anim(grp(g), t => { tr.rotation.y = t * .25; arcs.forEach(([c, p, i]) => p.position.copy(c.getPoint((t * .4 + i * .13) % 1))); g.children.slice(1).forEach(s => { const a = t * .5 + s.userData.k * 2.1; s.position.set(Math.cos(a) * 1.05, Math.sin(a * .7 + s.userData.k) * .3, Math.sin(a) * 1.05); }); });
};

/* Société */
M['droits-handicap'] = () => {
  const g = grp(), cadre = metal(0x2c6bd9, .3), noir = std(0x1b1b1b, { roughness: .6 });
  const grande = (s) => { const r = grp(m(new T.TorusGeometry(.48, .035, 12, 48), noir), m(new T.TorusGeometry(.43, .012, 8, 48), ARGENT()), cyl(.05, .05, .08, ARGENT(), 0, 0, 0, 16, Math.PI / 2)); for (let k = 0; k < 12; k++) r.add(baton([0, 0, 0], [Math.cos(k / 12 * TAU) * .44, Math.sin(k / 12 * TAU) * .44, 0], .005, ARGENT(), 6)); r.position.set(-.1, .48, s * .32); return r; };
  const rg = grande(1), rd = grande(-1); g.add(rg, rd);
  [-1, 1].forEach(s => { g.add(m(new T.TorusGeometry(.09, .025, 8, 24), noir, .55, .09, s * .25)); g.add(baton([.55, .12, s * .25], [.5, .45, s * .25], .018, cadre)); g.add(baton([-.25, .55, s * .27], [.5, .55, s * .27], .02, cadre)); g.add(baton([-.3, .55, s * .27], [-.35, 1.15, s * .27], .02, cadre)); g.add(baton([-.35, 1.15, s * .27], [-.55, 1.2, s * .27], .022, noir)); g.add(baton([.45, .75, s * .27], [.05, .75, s * .27], .02, cadre)); });
  g.add(boite(.6, .06, .52, std(0x333a44, { roughness: .7 }), .12, .58, 0));
  g.add(boite(.06, .55, .52, std(0x333a44, { roughness: .7 }), -.3, .85, 0, 0, 0, .1));
  g.add(boite(.2, .03, .45, cadre, .62, .1, 0));
  return anim(g, t => { rg.rotation.z = rd.rotation.z = -t * .6; });
};
M['microcredit'] = () => {
  const g = grp(), or = OR();
  for (let p = 0; p < 3; p++) { const n = [9, 6, 4][p]; for (let i = 0; i < n; i++) { const piece = cyl(.22, .22, .045, or, -.55 + p * .55, .025 + i * .05, p === 1 ? .2 : 0, 40); piece.rotation.y = i; g.add(piece); } }
  const tige = tube([[-.0, .32, .2], [.02, .6, .2], [-.03, .9, .22], [.0, 1.15, .2]], .025, std(0x3f8f3a, { roughness: .6 }), 30, 8);
  const feuille = (y, s) => { const f = new T.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(.18, .14, .36, 0); f.quadraticCurveTo(.18, -.1, 0, 0); return m(new T.ShapeGeometry(f), std(0x56b84a, { side: T.DoubleSide, roughness: .5 }), 0, y, .2, 0, s > 0 ? 0 : Math.PI, .4); };
  const plante = grp(tige, feuille(.65, 1), feuille(.85, -1), feuille(1.08, 1)); g.add(plante);
  return anim(g, t => { plante.rotation.y = Math.sin(t * .8) * .25; plante.scale.setScalar(.95 + Math.sin(t * 1.5) * .05); });
};
M['malala'] = () => {
  const g = grp(), cols = [0x1d4fa0, 0xc8102e, 0xe7a823, 0x1b7a3a];
  cols.forEach((c, i) => { g.add(boite(1.1 - i * .06, .14, .78, std(c, { roughness: .6 }), (i % 2) * .05, .07 + i * .145, 0, 0, i * .12, 0)); g.add(boite(1.06 - i * .06, .11, .74, std(0xf6f1e4, { roughness: .9 }), (i % 2) * .05 + .03, .07 + i * .145, 0, 0, i * .12, 0)); });
  const page = (s) => { const geo = new T.PlaneGeometry(.55, .75, 20, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + .275; p.setZ(i, Math.sin(x / .55 * Math.PI) * .07 + x * .1); p.setX(i, s * x); } geo.computeVertexNormals(); return m(geo, std(0xfffdf6, { side: T.DoubleSide, roughness: .9 }), 0, .66, 0, -Math.PI / 2 + .25, 0, 0); };
  const livre = grp(page(1), page(-1), boite(1.14, .03, .78, std(0x7a1f2b, { roughness: .6 }), 0, .6, -.08, .25, 0, 0)); livre.position.set(0, .0, 0); g.add(livre);
  const crayon = grp(cyl(.03, .03, .75, std(0xf2c230, { roughness: .5 }), 0, 0, 0, 6), m(new T.ConeGeometry(.03, .1, 6), std(0xe9c9a0), 0, .42, 0), cyl(.032, .032, .06, std(0xe28a9b), 0, -.4, 0, 12));
  crayon.position.set(.45, .73, .3); crayon.rotation.set(Math.PI / 2, 0, .8); g.add(crayon);
  return g;
};
M['odd'] = () => {
  const cols = ['#e5243b', '#dda63a', '#4c9f38', '#c5192d', '#ff3a21', '#26bde2', '#fcc30b', '#a21942', '#fd6925', '#dd1367', '#fd9d24', '#bf8b2e', '#3f7e44', '#0a97d9', '#56c02b', '#00689d', '#19486a'];
  const roue = grp();
  cols.forEach((c, i) => { const a0 = i / 17 * TAU, s = new T.Shape(); s.absarc(0, 0, .95, a0, a0 + TAU / 17 - .015, false); s.absarc(0, 0, .55, a0 + TAU / 17 - .015, a0, true); roue.add(m(new T.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, curveSegments: 6 }), std(c, { roughness: .35 }))); });
  roue.position.y = 1.05;
  const pied = grp(cyl(.05, .05, .5, ACIER(), 0, .25, 0), cyl(.35, .4, .06, std(0x2a2a2a, { roughness: .4 }), 0, .03, 0));
  return anim(grp(roue, pied), t => { roue.rotation.z = t * .3; });
};
M['nobel-paix-2018'] = () => {
  const g = grp(), or = OR();
  const medaille = grp(cyl(.55, .55, .07, or, 0, 0, 0, 64, Math.PI / 2), m(new T.TorusGeometry(.55, .03, 10, 64), or));
  const relief = tour([[0, .04], [.16, .03], [.2, 0]], or, 32); relief.rotation.x = Math.PI / 2; relief.position.z = .04; medaille.add(relief);
  medaille.position.y = .95; g.add(medaille);
  g.add(cyl(.5, .6, .14, std(0x13284d, { roughness: .5 }), 0, .07, 0, 48));
  g.add(m(new T.BoxGeometry(.14, .3, .14), std(0x13284d, { roughness: .5 }), 0, .3, 0));
  const blanc = std(0xffffff, { roughness: .6 });
  const colombe = grp(boule(.12, blanc, 0, 0, 0, [1.6, .9, .9]), boule(.07, blanc, .2, .06, 0), m(new T.ConeGeometry(.025, .07, 8), std(0xf0a030), .29, .05, 0, 0, 0, -Math.PI / 2));
  const aile = (s) => { const f = new T.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(.1, .35, -.15, .45); f.quadraticCurveTo(-.15, .2, -.12, 0); return m(new T.ShapeGeometry(f), std(0xffffff, { side: T.DoubleSide, roughness: .6 }), 0, .02, 0, s * Math.PI / 2.4, 0, 0); };
  const a1 = aile(1), a2 = aile(-1); colombe.add(a1, a2);
  const queue = new T.Shape(); queue.moveTo(0, 0); queue.lineTo(-.2, .06); queue.lineTo(-.2, -.06); colombe.add(m(new T.ShapeGeometry(queue), std(0xffffff, { side: T.DoubleSide }), -.15, 0, 0, Math.PI / 2, 0, 0));
  const branche = tube([[.28, .03, 0], [.38, 0, .05], [.48, -.04, .04]], .006, std(0x5a7a2a), 10, 5); colombe.add(branche);
  for (let i = 0; i < 4; i++) colombe.add(boule(.02, std(0x7aa33a), .34 + i * .04, -.01 - i * .01, .06, [1.8, .6, .8]));
  g.add(colombe);
  return anim(g, t => { colombe.position.set(Math.cos(t * .6) * .8, 1.7 + Math.sin(t * 1.2) * .08, Math.sin(t * .6) * .5); colombe.rotation.y = -t * .6 - Math.PI / 2; a1.rotation.x = Math.PI / 2.4 + Math.sin(t * 8) * .5; a2.rotation.x = -Math.PI / 2.4 - Math.sin(t * 8) * .5; medaille.rotation.y = Math.sin(t * .5) * .6; });
};
M['parite-jo'] = () => {
  const g = grp(), or = OR();
  g.add(tour([[0, 0], [.07, 0], [.09, .6], [.15, 1.1], [.2, 1.3], [.19, 1.34], [0, 1.34]], std(0xd8c690, { metalness: .9, roughness: .25 }), 40));
  for (let i = 0; i < 12; i++) g.add(boite(.004, .5, .004, std(0xb8a46a, { metalness: .9 }), Math.cos(i / 12 * TAU) * .13, 1.0, Math.sin(i / 12 * TAU) * .13, 0, 0, 0));
  const flamme = grp(); [[.22, .55, 0xff5a00, 1.6], [.16, .45, 0xff9d00, 2], [.09, .33, 0xffe27a, 2.5]].forEach(([r, h, c, i]) => flamme.add(m(new T.ConeGeometry(r, h, 24), std(c, { emissive: c, emissiveIntensity: i, transparent: true, opacity: .85, depthWrite: false }), 0, h / 2, 0)));
  flamme.position.y = 1.32; g.add(flamme);
  const med = grp(cyl(.26, .26, .04, or, 0, 0, 0, 48, Math.PI / 2), m(new T.TorusGeometry(.26, .02, 8, 48), or));
  const ruban = tube([[-.15, .25, -.02], [-.12, .7, -.1], [0, .95, -.12], [.12, .7, -.1], [.15, .25, -.02]], .04, std(0x0055a4, { roughness: .6 }), 30, 4);
  const pm = grp(med, ruban); pm.position.set(.65, .35, .2); g.add(pm);
  ['#0081c8', '#000000', '#ee334e', '#fcb131', '#00a651'].forEach((c, i) => g.add(m(new T.TorusGeometry(.1, .015, 8, 32), std(c, { roughness: .3, metalness: .3 }), -.75 + (i % 3) * .22 + (i > 2 ? .11 : 0), .55 - (i > 2 ? .1 : 0), .2)));
  return anim(g, t => { flamme.children.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 9 + i) * .08, 1 + Math.sin(t * 7 + i * 2) * .15, 1 + Math.cos(t * 8 + i) * .08); f.rotation.y = t * (i + 1); }); pm.rotation.y = Math.sin(t) * .5; });
};

/* Aile du futur */
M['f-grippe'] = () => {
  const v = virus(.4, 0x8a5cf6, 0x58e0c0, 70); v.position.y = 1;
  const capsule = m(new T.CapsuleGeometry(.62, .3, 12, 32), verre(0xe8f7ff, { opacity: .18 }), 0, 1, 0);
  const anneaux = grp(); for (let k = 0; k < 3; k++) anneaux.add(m(new T.TorusGeometry(.8 + k * .08, .008, 6, 96), lum(0x58e0c0, 1.4, { transparent: true, opacity: .7 }), 0, 0, 0, Math.PI / 2 + k * .3, k * .5, 0));
  anneaux.position.y = 1;
  return anim(grp(v, capsule, anneaux, cyl(.5, .55, .1, std(0x222631, { metalness: .6, roughness: .3 }), 0, .05, 0, 48)), t => { v.rotation.y = t * .5; anneaux.rotation.y = t * .8; anneaux.rotation.x = Math.sin(t * .5) * .3; });
};
M['f-signes'] = () => {
  const g = grp(), monture = std(0x1b1b1f, { roughness: .3, metalness: .4 });
  [-1, 1].forEach(s => { g.add(m(new T.TorusGeometry(.28, .03, 12, 48), monture, s * .33, .9, 0)); g.add(m(new T.CircleGeometry(.27, 48), std(0x58e0ff, { transparent: true, opacity: .35, emissive: 0x2fa8ff, emissiveIntensity: .7, metalness: .3, roughness: .05, side: T.DoubleSide, depthWrite: false }), s * .33, .9, 0)); g.add(baton([s * .6, .95, 0], [s * .63, .95, -.9], .022, monture)); });
  g.add(tube([[-.06, .95, 0], [0, 1.0, 0], [.06, .95, 0]], .025, monture, 10, 8));
  const main = grp(), peau = lum(0x58e0ff, .9, { transparent: true, opacity: .75 });
  main.add(boite(.36, .4, .1, peau)); [-.13, -.04, .05, .14].forEach((x, i) => main.add(m(new T.CapsuleGeometry(.04, .22 + (i === 1 || i === 2 ? .06 : 0), 6, 10), peau, x, .35 + (i === 1 || i === 2 ? .03 : 0), 0)));
  main.add(m(new T.CapsuleGeometry(.045, .16, 6, 10), peau, .23, .05, 0, 0, 0, -.8));
  main.position.set(0, 1.75, .2);
  const bulles = grp(); ['Bonjour', 'Merci'].forEach((mot, i) => { const tx = toile(256, 96, (c, w, h) => { c.fillStyle = 'rgba(20,40,60,.7)'; c.fillRect(0, 0, w, h); c.fillStyle = '#9ff0ff'; c.font = '700 44px system-ui,sans-serif'; c.fillText(mot, 18, 62); }); bulles.add(m(new T.PlaneGeometry(.6, .22), new T.MeshBasicMaterial({ map: tx, transparent: true, side: T.DoubleSide }), (i ? 1 : -1) * .75, 1.5 + i * .25, .1)); });
  return anim(grp(g, main, bulles), t => { main.rotation.z = Math.sin(t * 2) * .2; main.position.y = 1.75 + Math.sin(t * 1.5) * .05; bulles.children.forEach((b, i) => b.position.y = 1.45 + i * .25 + Math.sin(t + i) * .06); });
};
M['f-plastique'] = () => {
  const bouteille = tour([[0, 0], [.22, 0], [.24, .05], [.24, .6], [.2, .75], [.08, .9], [.08, 1.0], [0, 1.0]], std(0x9fd8ff, { transparent: true, opacity: .55, roughness: .05, side: T.DoubleSide, depthWrite: false }), 32);
  bouteille.add(cyl(.09, .09, .08, std(0x1f6fd0), 0, 1.03, 0));
  const b = grp(bouteille); b.position.set(-.2, .35, 0); b.rotation.z = .5;
  const morceaux = grp(); for (let i = 0; i < 40; i++) morceaux.add(m(new T.TetrahedronGeometry(.03 + (i % 4) * .01), std(0x9fd8ff, { transparent: true, opacity: .7 }), 0, 0, 0, i, i * 2, 0));
  const bacteries = grp(); for (let i = 0; i < 9; i++) bacteries.add(m(new T.CapsuleGeometry(.04, .12, 6, 10), lum(0x5ff07a, 1.1), 0, 0, 0, i, i * .7, 0));
  const mer = cyl(1.05, 1.05, .25, std(0x0b4f7a, { roughness: .15, metalness: .2 }), 0, .12, 0, 48);
  return anim(grp(mer, b, morceaux, bacteries), t => {
    morceaux.children.forEach((p, i) => { const k = (t * .15 + i / 40) % 1; p.position.set(.2 + Math.cos(i * 2.4) * k * .8, .5 + k * 1.2, Math.sin(i * 2.4) * k * .8); p.material.opacity = .8 * (1 - k); p.rotation.x = t + i; });
    bacteries.children.forEach((c, i) => { const a = t * .7 + i * TAU / 9; c.position.set(-.1 + Math.cos(a) * .55, .6 + Math.sin(a * 2) * .15, Math.sin(a) * .55); c.rotation.z = a; });
  });
};
M['f-mars'] = () => {
  const sol = m(bosseler(new T.CylinderGeometry(1.1, 1.15, .2, 64, 4), .03, 3, 1), std(0xb5552b, { roughness: 1 }), 0, .1, 0);
  const dome = m(new T.SphereGeometry(.65, 48, 24, 0, TAU, 0, Math.PI / 2), verre(0xdff2ff, { opacity: .22 }), -.2, .2, 0);
  const cadre = grp(); for (let k = 0; k < 6; k++) cadre.add(m(new T.TorusGeometry(.65, .012, 6, 48, Math.PI), ARGENT(), -.2, .2, 0, 0, k * Math.PI / 6, 0));
  const salades = grp(); for (let i = 0; i < 9; i++) { const x = -.2 + ((i % 3) - 1) * .25, z = (Math.floor(i / 3) - 1) * .25; salades.add(m(bosseler(new T.IcosahedronGeometry(.08, 2), .3, 8, i), std(0x6cc24a, { roughness: .7, flatShading: true }), x, .3, z)); }
  salades.add(boite(.8, .06, .8, std(0x4a3a2a), -.2, .23, 0));
  const fusee = grp(tour([[0, 0], [.12, 0], [.13, .6], [.08, .85], [0, 1]], std(0xeeeeee, { metalness: .6, roughness: .3 }), 24)); [0, 1, 2].forEach(k => fusee.add(boite(.02, .18, .14, std(0xc8102e), Math.cos(k * TAU / 3) * .13, .08, Math.sin(k * TAU / 3) * .13, 0, -k * TAU / 3, 0)));
  fusee.position.set(.75, .2, -.35);
  const astro = grp(m(new T.CapsuleGeometry(.07, .12, 6, 10), std(0xffffff, { roughness: .5 }), 0, .17, 0), boule(.065, std(0xffffff, { roughness: .4 }), 0, .34, 0), boule(.045, std(0xffb000, { metalness: .9, roughness: .1 }), 0, .34, .03));
  astro.position.set(.55, .2, .4);
  return anim(grp(sol, dome, cadre, salades, fusee, astro), t => { astro.rotation.y = Math.sin(t * .7) * .8; });
};
M['f-cancer'] = () => {
  const cellule = m(bosseler(new T.SphereGeometry(.55, 64, 48), .1, 3.5, 2), std(0xc94a7a, { roughness: .55 }), 0, 1, 0);
  const noyau = boule(.2, std(0x6a1f4a, { roughness: .4 }), .05, 1.02, .05);
  const robots = grp(); for (let i = 0; i < 6; i++) { const r = grp(m(new T.CapsuleGeometry(.05, .14, 6, 12), metal(0xd8dbe0, .15)), boule(.03, lum(0x58e0ff, 2), 0, .12, 0)); for (let k = 0; k < 4; k++) r.add(baton([0, -.05, 0], [Math.cos(k * TAU / 4) * .08, -.14, Math.sin(k * TAU / 4) * .08], .006, ARGENT(), 5)); r.userData.i = i; robots.add(r); }
  return anim(grp(m(new T.SphereGeometry(.56, 48, 32), verre(0xffd6e6, { opacity: .12 }), 0, 1, 0), cellule, noyau, robots), t => { robots.children.forEach(r => { const i = r.userData.i, a = t * .5 + i * TAU / 6, e = i * .9; const d = V3(Math.cos(a) * Math.cos(e), Math.sin(e + t * .3) * .6, Math.sin(a) * Math.cos(e)).normalize(); r.position.copy(d.clone().multiplyScalar(.72 + Math.sin(t * 2 + i) * .06)).add(V3(0, 1, 0)); r.quaternion.setFromUnitVectors(HAUT, d.clone().negate()); }); cellule.rotation.y = t * .1; });
};
M['f-musee'] = () => {
  const g = grp(), blanc = std(0xf4f2ee, { roughness: .6 }), cols = [0xff6b5e, 0x3fc46c, 0x8f93ff, 0x2fc3dc, 0xffa23d, 0xff5fc8];
  g.add(cyl(.5, .5, .28, blanc, 0, .14, 0, 6)); g.add(cyl(.38, .38, .02, std(0xdff2ff, { metalness: .3, roughness: .1, emissive: 0xbfe6ff, emissiveIntensity: .5 }), 0, .29, 0, 6));
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, x = Math.cos(a), z = Math.sin(a); const aile = boite(.42, .22, .9, blanc, x * .85, .11, z * .85, 0, -a + Math.PI / 2, 0); g.add(aile); g.add(boite(.43, .03, .91, std(cols[i], { roughness: .4, emissive: cols[i], emissiveIntensity: .25 }), x * .85, .235, z * .85, 0, -a + Math.PI / 2, 0)); }
  g.add(cyl(1.5, 1.5, .03, std(0x9bc48a, { roughness: 1 }), 0, -.015, 0, 64));
  const gens = grp(); for (let i = 0; i < 10; i++) gens.add(m(new T.CapsuleGeometry(.025, .06, 4, 8), std(cols[i % 6], { roughness: .5 }), 0, .06, 0)); g.add(gens);
  return anim(g, t => gens.children.forEach((p, i) => { const a = t * .25 + i * TAU / 10, r = 1.2 + (i % 2) * .12; p.position.set(Math.cos(a) * r, .06, Math.sin(a) * r); }));
};

/* Collection insolite */
M['graphene'] = () => {
  const g = grp(), noir = std(0x2a2d33, { metalness: .6, roughness: .3 }), lien = std(0x6b7380, { metalness: .5, roughness: .3 });
  const feuille = grp(), a = .16, pts = [];
  for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) { if (Math.abs(q + r) > 4) continue; const cx = a * 1.5 * q, cz = a * Math.sqrt(3) * (r + q / 2); for (let k = 0; k < 6; k++) { const an = k * Math.PI / 3; pts.push([cx + Math.cos(an) * a, cz + Math.sin(an) * a]); } }
  const vus = new Map(); pts.forEach(([x, z]) => { const k = Math.round(x * 100) + ',' + Math.round(z * 100); if (!vus.has(k)) vus.set(k, [x, z]); });
  const at = [...vus.values()]; at.forEach(([x, z]) => feuille.add(boule(.028, noir, x, 0, z)));
  for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) { const d = Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]); if (Math.abs(d - a) < .01) feuille.add(baton([at[i][0], 0, at[i][1]], [at[j][0], 0, at[j][1]], .009, lien, 6)); }
  feuille.position.y = 1.05; feuille.rotation.x = -.35;
  const rouleau = grp(tour([[.15, -.12], [.32, -.12], [.32, .12], [.15, .12]], std(0xe9d9a6, { roughness: .4, transparent: true, opacity: .9 }), 48), cyl(.15, .15, .24, std(0x8a6b45, { roughness: .8 }), 0, 0, 0, 32));
  rouleau.rotation.x = Math.PI / 2; rouleau.position.set(-.8, .32, .3);
  const bande = m(new T.PlaneGeometry(.22, .9), std(0xf3e6b8, { transparent: true, opacity: .75, side: T.DoubleSide, roughness: .3 }), -.45, .35, .3, -Math.PI / 2, 0, -.5);
  const graphite = m(bosseler(new T.BoxGeometry(.5, .14, .35, 6, 2, 6), .06, 4, 3), std(0x3b3d42, { metalness: .7, roughness: .45, flatShading: true }), .65, .07, .35);
  return anim(grp(feuille, rouleau, bande, graphite), t => { feuille.position.y = 1.05 + Math.sin(t * 1.2) * .05; feuille.rotation.z = Math.sin(t * .7) * .1; });
};
M['foldit'] = () => {
  const ecran = toile(512, 320, (g, w, h) => { g.fillStyle = '#0d1b2a'; g.fillRect(0, 0, w, h); g.lineWidth = 10; g.lineCap = 'round'; const c = ['#ff7d45', '#ffdb13', '#65cbf3', '#0053d6']; for (let i = 0; i < 4; i++) { g.strokeStyle = c[i]; g.beginPath(); g.moveTo(60 + i * 100, 80); g.bezierCurveTo(120 + i * 90, 260, 40 + i * 110, 40, 140 + i * 95, 240); g.stroke(); } g.fillStyle = '#9fe870'; g.font = '700 40px system-ui,sans-serif'; g.fillText('Score : 9 999', 20, 300); });
  const pc = grp(boite(1.4, .9, .06, std(0x1b1b1f, { metalness: .5, roughness: .3 }), 0, 1.0, 0), m(new T.PlaneGeometry(1.3, .8), new T.MeshBasicMaterial({ map: ecran, toneMapped: false }), 0, 1.0, .032), cyl(.04, .04, .4, ACIER(), 0, .4, -.05), boite(.5, .03, .3, ACIER(), 0, .2, -.05));
  const man = grp(boite(.5, .1, .22, std(0x2f3542, { roughness: .4 })), boule(.12, std(0x2f3542, { roughness: .4 }), -.24, -.03, .02, [1, .7, 1.1]), boule(.12, std(0x2f3542, { roughness: .4 }), .24, -.03, .02, [1, .7, 1.1]));
  [[.15, 0x3fc46c], [.22, 0xff5a4f], [.15, 0x2fb7ff]].forEach(([x, c], i) => man.add(boule(.03, lum(c, .6), x + (i === 1 ? 0 : 0), .06, i === 1 ? .0 : (i ? -.05 : .05))));
  man.add(cyl(.035, .035, .04, std(0x111111), -.12, .07, 0, 16)); man.position.set(.55, .3, .55); man.rotation.y = -.4;
  const prot = grp(); const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60; pts.push(V3(Math.sin(t * 13) * .22 + (t - .5) * .3, .3 + t * .7 + Math.sin(t * 20) * .04, Math.cos(t * 11) * .2)); }
  prot.add(tube(pts, .035, std(0xffdb13, { roughness: .35 }), 200, 8)); prot.position.set(-.75, .9, .3);
  return anim(grp(pc, man, prot), t => { prot.rotation.y = t * .8; });
};
M['steak-cultive'] = () => {
  const pain = std(0xd99a4e, { roughness: .6 }), viande = std(0x8c3a2b, { roughness: .8 });
  const burger = grp(tour([[0, 0], [.48, 0], [.5, .06], [.47, .12], [0, .12]], pain, 40), m(bosseler(new T.CylinderGeometry(.46, .46, .14, 40, 2), .05, 6, 2), viande, 0, .2, 0), m(new T.CylinderGeometry(.5, .5, .015, 40), std(0x6cc24a, { roughness: .6 }), 0, .28, 0), tour([[0, .28], [.48, .29], [.5, .36], [.4, .52], [.2, .58], [0, .59]], pain, 40));
  for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .12 + (i % 4) * .07; burger.add(m(new T.SphereGeometry(.015, 8, 6), std(0xfff3d6), Math.cos(a) * r, .55 - r * .25, Math.sin(a) * r)); }
  burger.position.y = .05;
  const boite = grp(cyl(.55, .55, .06, verre(0xe8f7ff, { opacity: .35 }), 0, .03, 0, 48), m(new T.TorusGeometry(.55, .012, 8, 64), verre(0xffffff, { opacity: .5 }), 0, .06, 0, Math.PI / 2));
  const tube1 = grp(cyl(.07, .07, .6, verre(0xe8f7ff, { opacity: .3 }), 0, .3, 0, 24), cyl(.06, .06, .35, std(0xd94b62, { transparent: true, opacity: .8, roughness: .2 }), 0, .2, 0, 24), cyl(.075, .075, .06, std(0x2fb7ff), 0, .62, 0, 24));
  tube1.position.set(.8, 0, -.2);
  const cells = grp(); for (let i = 0; i < 18; i++) cells.add(boule(.035, std(0xe46a7a, { transparent: true, opacity: .8 }), Math.cos(i) * (.2 + (i % 3) * .1), .75 + (i % 4) * .05, Math.sin(i * 1.3) * .25));
  cells.position.set(.8, .3, -.2);
  return anim(grp(boite, burger, tube1, cells), t => { cells.rotation.y = t * .6; cells.children.forEach((c, i) => c.position.y = .1 + ((t * .2 + i / 18) % 1) * .5); });
};
M['pluton'] = () => {
  const tex = toile(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c9a27e'); gr.addColorStop(.5, '#b07d5a'); gr.addColorStop(1, '#8a5a40'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${60 + Math.random() * 60},${40 + Math.random() * 30},30,${Math.random() * .25})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 14, 0, TAU); g.fill(); } g.fillStyle = '#f4ece0'; g.save(); g.translate(w * .5, h * .55); g.scale(1.1, 1); g.beginPath(); g.moveTo(0, 40); g.bezierCurveTo(-70, -10, -60, -70, -15, -50); g.bezierCurveTo(-5, -45, 0, -35, 0, -30); g.bezierCurveTo(5, -45, 40, -75, 70, -40); g.bezierCurveTo(85, -15, 40, 20, 0, 40); g.fill(); g.restore(); });
  const pl = boule(.6, std(0xffffff, { map: tex, roughness: .9 }), 0, 1.05, 0); pl.rotation.y = -Math.PI / 2;
  const sonde = grp(boite(.16, .12, .14, OR()), m(new T.CylinderGeometry(.14, .14, .02, 24), std(0xf0f0f0, { metalness: .5, roughness: .3 }), 0, .1, 0), cyl(.03, .03, .16, std(0x333333), -.1, 0, 0, 12, 0, 0, Math.PI / 2));
  const orb = grp(sonde); orb.position.y = 1.05;
  const charon = boule(.16, std(0x9a948c, { roughness: .95 }), 0, 0, 0); const orbC = grp(charon); orbC.position.y = 1.05;
  return anim(grp(pl, orb, orbC), t => { pl.rotation.y = -Math.PI / 2 + t * .2; const a = t * .5; sonde.position.set(Math.cos(a) * 1.0, .35 * Math.sin(a * .5), Math.sin(a) * 1.0); sonde.lookAt(0, 0, 0); charon.position.set(Math.cos(-t * .3 + 2) * .95, -.2, Math.sin(-t * .3 + 2) * .95); });
};
M['tham-luang'] = () => {
  const roche = std(0x6e6259, { roughness: .95, flatShading: true });
  const voute = m(bosseler(new T.SphereGeometry(1, 40, 24, 0, Math.PI, 0, Math.PI / 2), .12, 2.5, 3), std(0x5a4e46, { roughness: .95, flatShading: true, side: T.DoubleSide, envMapIntensity: .4 }), 0, 0, -.1, 0, Math.PI + .6, 0, [1.1, 1, .8]);
  const sol = m(bosseler(new T.CylinderGeometry(1.1, 1.15, .18, 48, 3), .04, 3, 1), roche, 0, -.09, 0);
  const eau = m(new T.CircleGeometry(.85, 48), std(0x2a6f8f, { transparent: true, opacity: .75, roughness: .05, metalness: .2 }), 0, .03, .15, -Math.PI / 2);
  const corde = tube([[-.9, .5, -.2], [-.4, .35, 0], [.2, .4, .2], [.8, .6, .1]], .012, std(0xffc93c, { roughness: .5 }), 40, 6);
  const plongeur = grp(m(new T.CapsuleGeometry(.07, .3, 6, 12), std(0x1b1b1f, { roughness: .5 }), 0, 0, 0, 0, 0, Math.PI / 2), cyl(.05, .05, .25, std(0xffd23d, { metalness: .6, roughness: .3 }), 0, .09, 0, 16, 0, 0, Math.PI / 2), boule(.06, std(0x1b1b1f), .22, .02, 0), boule(.035, lum(0xfff2b0, 2.5), .28, .05, 0));
  plongeur.position.set(0, .12, .2);
  const groupe = grp(); for (let i = 0; i < 13; i++) { const x = -.55 + (i % 7) * .09, z = -.35 + Math.floor(i / 7) * .12; groupe.add(m(new T.CapsuleGeometry(.025, .07, 4, 8), std([0xff5a4f, 0x2fb7ff, 0xffd23d][i % 3], { roughness: .5 }), x, .37, z)); groupe.add(boule(.025, std(0xe0b48a), x, .46, z)); }
  const rocher = m(bosseler(new T.IcosahedronGeometry(.28, 2), .15, 3, 5), roche, -.25, .15, -.3);
  return anim(grp(voute, sol, eau, rocher, groupe, corde, plongeur), t => { plongeur.position.x = Math.sin(t * .5) * .5; plongeur.rotation.y = Math.cos(t * .5) > 0 ? 0 : Math.PI; });
};
M['ingenuity'] = () => {
  const g = grp(), corps = std(0xe0ddd6, { roughness: .4, metalness: .2 }), noir = std(0x1b1b1f, { roughness: .4 }), fibre = std(0x2a2a2a, { roughness: .35, metalness: .3 });
  g.add(boite(.3, .26, .3, corps, 0, .55, 0)); g.add(boite(.31, .02, .31, OR(), 0, .69, 0));
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => g.add(baton([x * .12, .45, z * .12], [x * .48, 0, z * .48], .012, std(0xcfd3d8, { metalness: .8, roughness: .3 }))));
  g.add(cyl(.025, .025, .75, ACIER(), 0, 1.05, 0));
  const pale = (y) => { const p = grp(); [0, Math.PI].forEach(a => p.add(m(new T.BoxGeometry(1.2, .015, .12), fibre, Math.cos(a) * 0, 0, 0, 0, a, 0))); p.position.y = y; return p; };
  const h1 = pale(.95), h2 = pale(1.1); g.add(h1, h2);
  g.add(boite(.36, .015, .22, std(0x1c2c5a, { metalness: .5, roughness: .25 }), 0, 1.44, 0)); g.add(cyl(.02, .02, .05, ACIER(), 0, 1.42, 0));
  g.add(boule(.025, noir, .1, .5, .16));
  const sol = cyl(1.0, 1.05, .06, std(0xb5552b, { roughness: 1 }), 0, -.03, 0, 48);
  const pous = grp(); for (let i = 0; i < 20; i++) pous.add(boule(.03, std(0xc8794a, { transparent: true, opacity: .5, roughness: 1, depthWrite: false }), Math.cos(i) * .4, .05, Math.sin(i * 1.7) * .4));
  const vol = grp(g); return anim(grp(sol, vol, pous), t => { h1.rotation.y = t * 25; h2.rotation.y = -t * 25; vol.position.y = .25 + Math.sin(t * .8) * .2; pous.children.forEach((d, i) => { const k = (t * .4 + i / 20) % 1; d.position.set(Math.cos(i) * (.3 + k * .5), .03 + k * .15, Math.sin(i * 1.7) * (.3 + k * .5)); d.material.opacity = .45 * (1 - k); }); });
};

/* ---------- Éclairage d'ambiance ---------- */
const envs = new WeakMap();
function env(r) {
  if (envs.has(r)) return envs.get(r);
  const pm = new T.PMREMGenerator(r), s = new T.Scene();
  s.add(new T.Mesh(new T.BoxGeometry(12, 7, 12), new T.MeshBasicMaterial({ color: 0x2a2b30, side: T.BackSide })));
  const p = (w, h, x, y, z, rx, ry, c, k) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); s.add(o); };
  p(7, 2, 0, 3.4, 0, Math.PI / 2, 0, 0xffffff, 5); p(2.5, 3, -5.9, 1, 0, 0, Math.PI / 2, 0xffe6c8, 3); p(2.5, 3, 5.9, 1, 1, 0, -Math.PI / 2, 0xcfe0ff, 2); p(3, 2, 0, 1.5, -5.9, 0, 0, 0xffffff, 1.6); p(8, 8, 0, -3.4, 0, -Math.PI / 2, 0, 0x6b5a48, .8);
  const t = pm.fromScene(s, .04).texture; pm.dispose(); envs.set(r, t); return t;
}

/* ---------- Vignettes : image fixe d'un modèle, pour les cartes ---------- */
let vr = null, vs = null, vc = null, vsocle = null; const vcache = new Map();
function vignette(id, couleur) {
  const k = id + '|' + couleur; if (vcache.has(k)) return vcache.get(k);
  if (!vr) {
    vr = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); vr.setSize(480, 400, false); vr.setPixelRatio(1);
    vr.outputEncoding = T.sRGBEncoding; vr.toneMapping = T.ACESFilmicToneMapping; vr.toneMappingExposure = 1.05;
    vs = new T.Scene(); vs.environment = env(vr); vs.add(new T.HemisphereLight(0xffffff, 0x444450, .35));
    const d = new T.DirectionalLight(0xffffff, .9); d.position.set(2, 4, 3); vs.add(d);
    vsocle = grp(m(new T.CylinderGeometry(.62, .66, .1, 64), std(0x1a1b1f, { roughness: .3, metalness: .4 }), 0, -.05, 0), m(new T.TorusGeometry(.64, .008, 6, 96), lum(0xffffff, 1.5), 0, 0, 0, Math.PI / 2));
    vs.add(vsocle);
    vc = new T.PerspectiveCamera(32, 480 / 400, .01, 50); vc.position.set(Math.sin(-.6) * 2.9, 1.35, Math.cos(-.6) * 2.9); vc.lookAt(0, .45, 0);
  }
  const mod = creer(id); if (!mod) return null;
  if (mod.userData.anim) mod.userData.anim(1.5);
  vsocle.children[1].material.color.set(couleur || '#ffffff'); vsocle.children[1].material.emissive.set(couleur || '#ffffff');
  vs.add(mod); vr.render(vs, vc); const url = vr.domElement.toDataURL('image/png'); vs.remove(mod);
  vcache.set(k, url); return url;
}

function creer(id, taille = 1) { const f = M[id]; if (!f) return null; const g = normaliser(f(), taille); g.userData.id = id; return g; }

/* ---------- Visionneuse : examiner un modèle sous tous les angles ---------- */
function visionneuse(boite, id, opts = {}) {
  let r; try { r = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return null; }
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const cv = r.domElement; cv.className = 'scene3d'; cv.setAttribute('aria-hidden', 'true'); boite.appendChild(cv);
  const s = new T.Scene(); s.environment = env(r);
  s.add(new T.HemisphereLight(0xffffff, 0x444450, .35));
  const d = new T.DirectionalLight(0xffffff, .9); d.position.set(2, 4, 3); s.add(d);
  const socle = m(new T.CylinderGeometry(.62, .66, .1, 64), std(0x1a1b1f, { roughness: .3, metalness: .4 }), 0, -.05, 0); s.add(socle);
  const anneau = m(new T.TorusGeometry(.64, .006, 6, 96), lum(opts.couleur || 0xffffff, 1.5), 0, 0, 0, Math.PI / 2); s.add(anneau);
  const piv = new T.Group(); s.add(piv);
  let mod = creer(id); if (mod) piv.add(mod);
  const cam = new T.PerspectiveCamera(35, 1, .01, 50);
  const v = { lacet: -.6, tangage: .3, dist: 3.3, auto: !opts.fixe, stop: false };
  const taille = () => { const w = boite.clientWidth, h = boite.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(taille); ro.observe(boite); taille();
  let g = null;
  cv.addEventListener('pointerdown', e => { g = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); v.auto = false; opts.surAuto && opts.surAuto(false); });
  cv.addEventListener('pointermove', e => { if (!g) return; v.lacet -= (e.clientX - g.x) * .01; v.tangage = Math.max(-.2, Math.min(1.3, v.tangage + (e.clientY - g.y) * .008)); g.x = e.clientX; g.y = e.clientY; });
  cv.addEventListener('pointerup', () => g = null); cv.addEventListener('pointercancel', () => g = null);
  cv.addEventListener('wheel', e => { if (!opts.zoom) return; e.preventDefault(); v.dist = Math.max(1.4, Math.min(5.5, v.dist * (1 + e.deltaY * .001))); }, { passive: false });
  const t0 = performance.now();
  const boucle = now => {
    if (v.stop || !document.contains(cv)) { fermer(); return; }
    const t = (now - t0) / 1000, calme = opts.calme && opts.calme();
    if (v.auto && !calme) v.lacet += .006;
    if (mod && mod.userData.anim && !calme) mod.userData.anim(t);
    cam.position.set(Math.sin(v.lacet) * Math.cos(v.tangage) * v.dist, .5 + Math.sin(v.tangage) * v.dist, Math.cos(v.lacet) * Math.cos(v.tangage) * v.dist);
    cam.lookAt(0, .42, 0);
    r.render(s, cam); requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
  function fermer() { if (v.stop && !r) return; v.stop = true; ro.disconnect(); if (r) { r.dispose(); r = null; } }
  return {
    fermer, canvas: cv,
    tourner(a) { v.lacet += a; v.auto = false; },
    pencher(a) { v.tangage = Math.max(-.2, Math.min(1.3, v.tangage + a)); },
    zoomer(k) { v.dist = Math.max(1.4, Math.min(5.5, v.dist * k)); },
    basculer() { v.auto = !v.auto; return v.auto; },
    get auto() { return v.auto; },
    changer(id2, c) { if (mod) piv.remove(mod); mod = creer(id2); if (mod) piv.add(mod); if (c) { anneau.material.color.set(c); anneau.material.emissive.set(c); } }
  };
}

window.Modeles = { a: id => !!M[id], creer, env, visionneuse, vignette, liste: () => Object.keys(M) };
}
