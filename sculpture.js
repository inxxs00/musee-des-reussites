/* Sculptures 3D des œuvres (three.js r147, licence MIT, dans lib/).
   Chaque pictogramme devient une sculpture en relief posée sur un socle.
   - Sculpture.monter(conteneur, icone) : scène vivante qu'on fait tourner.
   - Sculpture.vignettes(racine) : images 3D fixes pour les cartels.
   Sans WebGL, le pictogramme plat reste affiché. */
{
const T = window.THREE, I = window.ICONES;
let ok = !!(T && T.SVGLoader);
const cacheGeo = {}, cacheImg = {};
const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.getAttribute('data-mouvement') === 'off';
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#e9e6df';

/* Géométrie : traits du pictogramme en tubes arrondis, aplats en volumes extrudés. */
function geometries(nom) {
  if (cacheGeo[nom]) return cacheGeo[nom];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><g fill="none" stroke="#000" stroke-width="3">${I[nom] || I.cible}</g></svg>`;
  const data = new T.SVGLoader().parse(svg);
  const geos = [], boule = new T.SphereGeometry(1.5, 16, 12);
  const v3 = p => new T.Vector3(p.x, -p.y, 0);
  for (const path of data.paths) {
    const st = path.userData.style || {};
    if (st.fill && st.fill !== 'none' && st.fill !== 'transparent') {
      for (const sh of T.SVGLoader.createShapes(path)) {
        const g = new T.ExtrudeGeometry(sh, { depth: 2.4, bevelEnabled: true, bevelThickness: .6, bevelSize: .4, bevelSegments: 3, curveSegments: 32 });
        g.scale(1, -1, 1); g.translate(0, 0, -1.2); geos.push(g);
      }
    }
    if (st.stroke && st.stroke !== 'none') {
      for (const sp of path.subPaths) {
        const pts = sp.getPoints(16).filter((p, i, a) => i === 0 || p.distanceTo(a[i - 1]) > .01);
        if (pts.length < 2) continue;
        const courbe = new T.CurvePath();
        for (let i = 0; i < pts.length - 1; i++) courbe.add(new T.LineCurve3(v3(pts[i]), v3(pts[i + 1])));
        geos.push(new T.TubeGeometry(courbe, Math.min(240, Math.max(12, (pts.length - 1) * 6)), 1.5, 14, false));
        /* jointures et extrémités arrondies */
        const pas = pts.length > 20 ? Math.ceil(pts.length / 20) : 1;
        pts.forEach((p, i) => { if (i % pas === 0 || i === pts.length - 1) { const b = boule.clone(); b.translate(p.x, -p.y, 0); geos.push(b); } });
      }
    }
  }
  /* centrer et mettre à l'échelle : la plus grande dimension vaut 2,4 */
  const boite = new T.Box3();
  geos.forEach(g => { g.computeBoundingBox(); boite.union(g.boundingBox); });
  const c = boite.getCenter(new T.Vector3()), t = boite.getSize(new T.Vector3());
  const k = 2.4 / Math.max(t.x, t.y, 1);
  geos.forEach(g => { g.translate(-c.x, -c.y, -c.z); g.scale(k, k, k); });
  geos.demiH = t.y * k / 2;
  return cacheGeo[nom] = geos;
}

function construire(nom, couleur) {
  const mat = new T.MeshStandardMaterial({ color: new T.Color(couleur), roughness: .32, metalness: .14 });
  const oeuvre = new T.Group(), geos = geometries(nom);
  geos.forEach(g => { const m = new T.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; oeuvre.add(m); });
  oeuvre.position.y = -1.22 + geos.demiH + .12;
  return oeuvre;
}
function scene(nom, couleur) {
  const s = new T.Scene();
  s.add(new T.HemisphereLight(0xffffff, 0x6f6f6f, .5));
  const soleil = new T.DirectionalLight(0xffffff, .8);
  soleil.position.set(2.5, 6, 6); soleil.castShadow = true;
  soleil.shadow.mapSize.set(1024, 1024);
  Object.assign(soleil.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 });
  soleil.shadow.bias = -.002;
  s.add(soleil);
  const contre = new T.DirectionalLight(0xffffff, .55); contre.position.set(-4, 2, -3); s.add(contre);
  const oeuvre = construire(nom, couleur);
  s.add(oeuvre);
  const matSocle = new T.MeshStandardMaterial({ color: new T.Color(cssVar('--socle')), roughness: .8 });
  const socle = new T.Mesh(new T.CylinderGeometry(1.3, 1.42, .46, 64), matSocle);
  socle.position.y = -1.45; socle.receiveShadow = true; s.add(socle);
  const sol = new T.Mesh(new T.PlaneGeometry(20, 20), new T.ShadowMaterial({ opacity: .1 }));
  sol.rotation.x = -Math.PI / 2; sol.position.y = -1.68; sol.receiveShadow = true; s.add(sol);
  return { s, oeuvre };
}

function moteur(w, h, conserver) {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: !!conserver });
  r.setPixelRatio(conserver ? 1 : Math.min(devicePixelRatio || 1, 2));
  r.setSize(w, h, false);
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  return r;
}
const camera = a => { const c = new T.PerspectiveCamera(32, a, .1, 50); c.position.set(0, .55, 7.4); c.lookAt(0, -.25, 0); return c; };

/* ---------- Vignettes fixes ---------- */
let rv = null;
function vignette(nom, couleur) {
  const cle = nom + '|' + couleur + '|' + cssVar('--socle');
  if (cacheImg[cle]) return cacheImg[cle];
  if (!rv) rv = moteur(640, 400, true);
  const { s, oeuvre } = scene(nom, couleur);
  oeuvre.rotation.set(.1, -.55, 0);
  const cam = camera(640 / 400); cam.position.set(0, .4, 6.6); cam.lookAt(0, -.35, 0);
  rv.render(s, cam);
  return cacheImg[cle] = rv.domElement.toDataURL('image/png');
}
function vignettes(racine) {
  if (!ok) return;
  racine.querySelectorAll('[data-ic]:not(.tableau)').forEach(el => {
    try {
      const url = vignette(el.dataset.ic, getComputedStyle(el).color);
      let img = el.querySelector('img.vignette');
      if (!img) { img = document.createElement('img'); img.className = 'vignette'; img.alt = ''; el.prepend(img); }
      img.src = url; el.classList.add('en-3d');
    } catch (e) { ok = false; }
  });
}

/* ---------- Scènes vivantes (une par page, deux au plus) ---------- */
const vivantes = new Set();
let vivante = null;
function arreter(v) { v.stop = true; v.ro.disconnect(); v.r.dispose(); vivantes.delete(v); if (vivante === v) vivante = null; }
function demonter() { [...vivantes].forEach(arreter); }
function monter(box, nom, opts = {}) {
  if (!ok) return null;
  let r;
  try { r = moteur(box.clientWidth || 400, box.clientHeight || 500); } catch (e) { ok = false; return null; }
  const sc = scene(nom, getComputedStyle(box).color);
  const cam = camera(1);
  const cv = r.domElement; cv.className = 'scene3d'; cv.setAttribute('aria-hidden', 'true');
  box.appendChild(cv); box.classList.add('en-3d');
  const v = { r, stop: false, pause: reduit(), cible: -.5, rx: .08, ro: null, defile: 0, pop: 1, oeuvre: sc.oeuvre, oscille: !!opts.oscille, t0: performance.now() };
  if (v.oscille) v.cible = -.25;
  vivantes.add(v); if (!vivante) vivante = v;
  v.oeuvre.rotation.set(v.rx, v.cible, 0);
  const taille = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.position.z = w / h < .9 ? 8.4 : 7.4; cam.updateProjectionMatrix(); };
  v.ro = new ResizeObserver(taille); v.ro.observe(box); taille();
  let glisse = null;
  cv.addEventListener('pointerdown', e => { glisse = { x: e.clientX, y: e.clientY, ry: v.cible, rx: v.rx }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!glisse) return; v.cible = glisse.ry + (e.clientX - glisse.x) * .012; v.rx = Math.max(-.5, Math.min(.6, glisse.rx + (e.clientY - glisse.y) * .008)); });
  cv.addEventListener('pointerup', () => glisse = null);
  cv.addEventListener('pointercancel', () => glisse = null);
  const boucle = () => {
    if (v.stop || !document.contains(cv)) { if (!v.stop) arreter(v); return; }
    if (!v.pause && !glisse && !v.oscille) v.cible += .005;
    const o = v.oeuvre;
    const vague = v.oscille && !reduit() && !glisse ? .45 * Math.sin((performance.now() - v.t0) / 1700) : 0;
    o.rotation.y += (v.cible + v.defile + vague - o.rotation.y) * .08;
    o.rotation.x += (v.rx - o.rotation.x) * .1;
    v.pop += (1 - v.pop) * (reduit() ? 1 : .12);
    o.scale.setScalar(.55 + .45 * v.pop);
    r.render(sc.s, cam);
    requestAnimationFrame(boucle);
  };
  boucle();
  /* Contrôle de la scène : changer d'œuvre, suivre le défilement */
  return {
    changer(nom2, couleur) {
      const neuve = construire(nom2, couleur), ancienne = v.oeuvre;
      neuve.rotation.copy(ancienne.rotation);
      sc.s.remove(ancienne); sc.s.add(neuve); v.oeuvre = neuve;
      ancienne.children.forEach(m => m.material.dispose());
      v.pop = 0; if (!reduit()) v.cible += Math.PI * 2;
    },
    defiler(a) { v.defile = reduit() ? 0 : a; }
  };
}
const tourner = a => { if (vivante) vivante.cible += a; };
const basculer = () => { if (vivante) vivante.pause = !vivante.pause; return vivante ? !vivante.pause : false; };
const enRotation = () => !!(vivante && !vivante.pause);

window.Sculpture = { get ok() { return ok; }, geometries, monter, demonter, vignettes, tourner, basculer, enRotation };
}
