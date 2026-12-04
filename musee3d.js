/* Musée en 3D (three.js r147) : promenade à la première personne.
   Un hall en hexagone, six portes, six salles (cinq réelles et l'aile du futur).
   Chaque œuvre est un modèle 3D (modeles.js) qui tourne sur un socle, avec son cartel au mur.
   Musee3D.monter(boite, options) ; Musee3D.demonter(). */
{
const T = window.THREE;
const A = 9, HS = A * Math.tan(Math.PI / 6), D = 16, PORTE = 1.7, H = 4.4, YEUX = 1.65, RAYON = .45;
const POLICE = '"Atkinson Hyperlegible", system-ui, -apple-system, sans-serif';
const FONCE = { sante: '#b3261e', climat: '#1b7a3a', espace: '#3a3db0', numerique: '#006c80', societe: '#9a4d00', futur: '#a0167a' };
const VIF = { sante: '#ff6b5e', climat: '#3fc46c', espace: '#8f93ff', numerique: '#2fc3dc', societe: '#ffa23d', futur: '#ff5fc8' };
let actif = null, memoire = null;

/* Géométrie du plan : salle i, u = distance depuis le centre, v = décalage latéral */
const dir = i => { const f = i * Math.PI / 3; return { n: [Math.sin(f), -Math.cos(f)], t: [Math.cos(f), Math.sin(f)] }; };
const pt = (i, u, v) => { const { n, t } = dir(i); return [n[0] * u + t[0] * v, n[1] * u + t[1] * v]; };
const versAngle = d => Math.atan2(d[0], d[1]);

/* ---------- Textures dessinées ---------- */
function toile(w, h, dessin, jetable) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dessin(c.getContext('2d'), w, h);
  const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8;
  jetable.push(tx); return tx;
}
function lignes(g, texte, x, y, maxW, lh, max) {
  const mots = String(texte).split(/\s+/); let l = '', n = 0;
  for (const m of mots) {
    const essai = l ? l + ' ' + m : m;
    if (g.measureText(essai).width > maxW && l) {
      if (n === max - 1) { while (l && g.measureText(l + '…').width > maxW) l = l.slice(0, -1); g.fillText(l + '…', x, y + n * lh); return n + 1; }
      g.fillText(l, x, y + n * lh); n++; l = m;
    } else l = essai;
  }
  if (l) { g.fillText(l, x, y + n * lh); n++; }
  return n;
}
function texCartel(o, id, fiction, texte, jet) {
  return toile(1024, 640, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = FONCE[id]; g.fillRect(0, 0, w, 16);
    g.textBaseline = 'top';
    g.font = `700 38px ${POLICE}`; g.fillText(String(o.date || o.annee), 56, 58);
    if (fiction) { g.fillStyle = FONCE.futur; const lw = g.measureText('Fiction').width; g.beginPath(); g.roundRect ? g.roundRect(w - 96 - lw, 50, lw + 40, 56, 28) : g.rect(w - 96 - lw, 50, lw + 40, 56); g.fill(); g.fillStyle = '#fff'; g.fillText('Fiction', w - 76 - lw, 58); }
    g.fillStyle = '#1d1d1f'; g.font = `700 56px ${POLICE}`;
    const nt = lignes(g, o.titre, 56, 128, w - 112, 64, 2);
    g.fillStyle = '#55555b'; g.font = `400 34px ${POLICE}`;
    lignes(g, texte, 56, 128 + nt * 64 + 26, w - 112, 46, nt > 1 ? 5 : 6);
  }, jet);
}
function texPanneau(num, nom, intro, id, jet) {
  return toile(2048, 1024, (g, w, h) => {
    g.fillStyle = FONCE[id]; g.fillRect(0, 0, w, h);
    if (id === 'futur') { g.fillStyle = 'rgba(255,255,255,.08)'; for (let x = -h; x < w; x += 90) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 45, h); g.lineTo(x + 45 + h, 0); g.lineTo(x + h, 0); g.fill(); } }
    g.textBaseline = 'top'; g.fillStyle = 'rgba(255,255,255,.78)'; g.font = `700 76px ${POLICE}`; g.fillText(num, 120, 140);
    g.fillStyle = '#fff'; g.font = `700 210px ${POLICE}`; lignes(g, nom, 112, 250, w - 240, 210, 2);
    g.font = `400 64px ${POLICE}`; g.fillStyle = 'rgba(255,255,255,.9)'; lignes(g, intro, 120, nom.length > 14 ? 720 : 560, w - 240, 84, 3);
  }, jet);
}
function texPorte(num, nom, id, jet) {
  return toile(1024, 256, (g, w, h) => {
    g.fillStyle = '#1d1d1f'; g.fillRect(0, 0, w, h);
    g.fillStyle = VIF[id]; g.beginPath(); g.arc(110, h / 2, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1d1d1f'; g.font = `700 54px ${POLICE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, 110, h / 2 + 3);
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `700 84px ${POLICE}`; g.fillText(nom, 190, h / 2 + 4);
  }, jet);
}
function texAccueil(jet) {
  return toile(1024, 1536, (g, w, h) => {
    g.fillStyle = '#111114'; g.fillRect(0, 0, w, h);
    const q = [[FONCE.sante, 0, 0], [FONCE.climat, 1, 0], [FONCE.espace, 0, 1], [FONCE.societe, 1, 1]];
    q.forEach(([c, x, y]) => { g.fillStyle = c; g.fillRect(100 + x * 90, 140 + y * 90, 90, 90); });
    g.textBaseline = 'top'; g.fillStyle = '#fff'; g.font = `700 112px ${POLICE}`;
    lignes(g, 'Musée des réussites', 100, 380, w - 200, 120, 2);
    const gr = g.createLinearGradient(100, 0, w - 100, 0);
    ['#ff6b5e', '#ffa23d', '#3fc46c', '#2fc3dc', '#8f93ff', '#ff5fc8'].forEach((c, i) => gr.addColorStop(i / 5, c));
    g.fillStyle = gr; g.font = `700 70px ${POLICE}`; lignes(g, "de l'Humanité, 2006 à 2046", 100, 640, w - 200, 80, 2);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `400 48px ${POLICE}`;
    lignes(g, 'Bienvenue. Six portes, six salles. Approche-toi d\'une sculpture pour lire son cartel.', 100, 860, w - 200, 68, 5);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.font = `400 40px ${POLICE}`; g.fillText('Nuit de l\'Info 2026', 100, h - 150);
  }, jet);
}
function texParquet(jet) {
  const tx = toile(1024, 1024, (g, w, h) => {
    let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < h; y += 64) for (let x = -(y / 64 % 2) * 256; x < w; x += 512) {
      const l = 216 + r() * 18; g.fillStyle = `rgb(${l},${l - 16},${l - 40})`; g.fillRect(x, y, 512, 64);
      g.fillStyle = 'rgba(120,90,60,.10)'; for (let k = 0; k < 6; k++) g.fillRect(x, y + r() * 64, 512, 1.5);
      g.fillStyle = 'rgba(90,70,50,.35)'; g.fillRect(x, y, 2, 64); g.fillRect(x, y, 512, 1.5);
    }
  }, jet);
  tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(14, 14); return tx;
}
function texRayures(jet, L) {
  const tx = toile(256, 256, (g, w, h) => {
    g.fillStyle = '#f6eef3'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0cfe4';
    for (let x = -h; x < w * 2; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0); g.fill(); }
  }, jet);
  tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(L / 1.2, H / 1.2); return tx;
}

/* ---------- Construction ---------- */
function construire(sc, salles, txt, jet) {
  const murs = [], oeuvres = [];
  const matMur = new T.MeshStandardMaterial({ color: 0x2c2b30, roughness: .85, envMapIntensity: .25 }); jet.push(matMur);
  const geo = g => { jet.push(g); return g; };
  const mur = (a, b, mat = matMur, h = H, y0 = 0, ep = .3) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    const m = new T.Mesh(geo(new T.BoxGeometry(L, h, ep)), mat);
    m.position.set((a[0] + b[0]) / 2, y0 + h / 2, (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(dz, dx);
    sc.add(m); if (y0 === 0) murs.push([a, b]); return m;
  };
  const plan = (w, h, mat, x, y, z, face) => { const m = new T.Mesh(geo(new T.PlaneGeometry(w, h)), mat); m.position.set(x, y, z); m.rotation.y = versAngle(face); sc.add(m); return m; };
  const matTex = tx => { const m = new T.MeshBasicMaterial({ map: tx, toneMapped: false }); jet.push(m); return m; };

  /* sol, plafond, lumière */
  const sol = new T.Mesh(geo(new T.CircleGeometry(40, 48)), new T.MeshStandardMaterial({ map: texParquet(jet), color: 0x7a6a5c, roughness: .45, envMapIntensity: .3 }));
  jet.push(sol.material); sol.rotation.x = -Math.PI / 2; sc.add(sol);
  const plafond = new T.Mesh(geo(new T.CircleGeometry(40, 48)), new T.MeshStandardMaterial({ color: 0x1c1c20, roughness: 1, envMapIntensity: .2 }));
  jet.push(plafond.material); plafond.rotation.x = Math.PI / 2; plafond.position.y = H; sc.add(plafond);
  const matCiel = new T.MeshBasicMaterial({ color: 0xd8cfbf }); jet.push(matCiel);
  const verriere = new T.Mesh(geo(new T.CircleGeometry(3.2, 6)), matCiel); verriere.rotation.set(Math.PI / 2, 0, Math.PI / 6); verriere.position.y = H - .02; sc.add(verriere);
  sc.add(new T.HemisphereLight(0xfff1e0, 0x3a3028, .45));
  const lumHall = new T.PointLight(0xffe2b8, 1.1, 20); lumHall.position.set(0, H - .4, 0); sc.add(lumHall);

  /* accueil au centre du hall */
  const matSombre = new T.MeshStandardMaterial({ color: 0x111114, roughness: .6 }); jet.push(matSombre);
  const texA = matTex(texAccueil(jet));
  const totem = new T.Mesh(geo(new T.BoxGeometry(1.5, 2.25, .22)), [matSombre, matSombre, matSombre, matSombre, texA, texA]);
  totem.position.set(0, 1.125, 0); sc.add(totem);
  murs.push([[-.8, -.15], [.8, -.15]], [[-.8, .15], [.8, .15]], [[-.8, -.15], [-.8, .15]], [[.8, -.15], [.8, .15]]);

  salles.forEach((s, i) => {
    const { n, t } = dir(i), fic = s.id === 'futur';
    const matSalle = fic ? null : matMur;
    const matCouleur = new T.MeshStandardMaterial({ color: new T.Color(FONCE[s.id]).lerp(new T.Color(0x000000), .35), roughness: .8, envMapIntensity: .25 }); jet.push(matCouleur);
    const murSalle = (a, b) => { if (!fic) return mur(a, b, matCouleur); const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const m = new T.MeshStandardMaterial({ map: texRayures(jet, L), roughness: .9 }); jet.push(m); return mur(a, b, m); };
    /* mur du hall avec la porte, linteau */
    mur(pt(i, A, -HS), pt(i, A, -PORTE)); mur(pt(i, A, PORTE), pt(i, A, HS)); mur(pt(i, A, -PORTE), pt(i, A, PORTE), matMur, H - 3, 3);
    /* murs de la salle */
    murSalle(pt(i, A, -HS), pt(i, A + D, -HS)); murSalle(pt(i, A, HS), pt(i, A + D, HS)); murSalle(pt(i, A + D, -HS), pt(i, A + D, HS));
    /* bandeau de couleur en haut des murs */
    const matBande = new T.MeshBasicMaterial({ color: VIF[s.id] }); jet.push(matBande);
    for (const sg of [-1, 1]) { const a = pt(i, A + .2, sg * (HS - .17)), b = pt(i, A + D - .2, sg * (HS - .17)); mur(a, b, matBande, .14, H - .5, .02); }
    /* tapis au sol, verrière, lumière */
    const matTapis = new T.MeshStandardMaterial({ color: new T.Color(VIF[s.id]).lerp(new T.Color('#000000'), .55), roughness: 1, envMapIntensity: .2 }); jet.push(matTapis);
    const c = pt(i, A + D / 2, 0);
    const tapis = new T.Mesh(geo(new T.PlaneGeometry(2.4, D - 2.5)), matTapis); tapis.rotation.set(-Math.PI / 2, 0, -versAngle(n)); tapis.position.set(c[0], .012, c[1]); tapis.rotation.order = 'YXZ'; tapis.rotation.y = versAngle(n); tapis.rotation.x = -Math.PI / 2; tapis.rotation.z = 0; sc.add(tapis);
    const ciel = new T.Mesh(geo(new T.PlaneGeometry(2, D - 4)), matCiel); ciel.rotation.order = 'YXZ'; ciel.rotation.y = versAngle(n); ciel.rotation.x = Math.PI / 2; ciel.position.set(c[0], H - .02, c[1]); sc.add(ciel);
    const lum = new T.PointLight(0xffe7c4, 1.2, 22); lum.position.set(c[0], H - .5, c[1]); sc.add(lum);
    /* panneaux : au-dessus de la porte côté hall, et au fond de la salle */
    const dp = pt(i, A - .17, 0); plan(3.4, .85, matTex(texPorte(String(i < 5 ? i + 1 : '★'), s.nom, s.id, jet)), dp[0], 3.7, dp[1], [-n[0], -n[1]]);
    const df = pt(i, A + D - .17, 0); plan(7.2, 3.6, matTex(texPanneau(s.num, s.nom, s.intro, s.id, jet)), df[0], 2.25, df[1], [-n[0], -n[1]]);
    /* œuvres : trois sur chaque mur, dans l'ordre des années */
    const places = [[3.6, -1], [8, -1], [12.4, -1], [12.4, 1], [8, 1], [3.6, 1]];
    const matSocle = new T.MeshStandardMaterial({ color: 0x141417, roughness: .25, metalness: .3 }); jet.push(matSocle);
    const matAnneau = new T.MeshBasicMaterial({ color: VIF[s.id], toneMapped: false }); jet.push(matAnneau);
    const matFaisceau = new T.MeshBasicMaterial({ color: 0xfff0d8, transparent: true, opacity: .035, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }); jet.push(matFaisceau);
    const matNiche = new T.MeshStandardMaterial({ color: new T.Color(FONCE[s.id]).lerp(new T.Color('#000000'), .1), roughness: .9, envMapIntensity: .25 }); jet.push(matNiche);
    s.oeuvres.slice(0, 6).forEach((o, k) => {
      const [du, sg] = places[k], u = A + du, interieur = sg > 0 ? [-t[0], -t[1]] : [t[0], t[1]];
      const p = pt(i, u, sg * (HS - 1.3));
      const socle = new T.Mesh(geo(new T.CylinderGeometry(.6, .66, 1, 48)), matSocle); socle.position.set(p[0], .5, p[1]); sc.add(socle);
      const anneau = new T.Mesh(geo(new T.TorusGeometry(.6, .012, 6, 64)), matAnneau); anneau.rotation.x = Math.PI / 2; anneau.position.set(p[0], 1.0, p[1]); sc.add(anneau);
      const faisceau = new T.Mesh(geo(new T.CylinderGeometry(.12, .85, H - 1, 32, 1, true)), matFaisceau); faisceau.position.set(p[0], 1 + (H - 1) / 2, p[1]); sc.add(faisceau);
      murs.push([[p[0] - .65, p[1]], [p[0] + .65, p[1]]], [[p[0], p[1] - .65], [p[0], p[1] + .65]]);
      const gr = window.Modeles.creer(o.id, 1.05) || new T.Group();
      gr.position.set(p[0], 1.01, p[1]); gr.rotation.y = versAngle(interieur) + k;
      sc.add(gr);
      const pm = pt(i, u, sg * (HS - .16)); plan(2.2, 3, matNiche, pm[0], 1.9, pm[1], interieur);
      const pc = pt(i, u + 1.75 * (sg > 0 ? -1 : 1), sg * (HS - .17));
      plan(1.1, .69, matTex(texCartel(o, s.id, fic, txt(o), jet)), pc[0], 1.45, pc[1], interieur);
      oeuvres.push({ o, salle: i, x: p[0], z: p[1], gr, base: gr.rotation.y });
    });
  });
  return { murs, oeuvres };
}

/* ---------- Collisions ---------- */
function pousser(p, murs) {
  for (let it = 0; it < 3; it++) for (const [a, b] of murs) {
    const ax = b[0] - a[0], az = b[1] - a[1], L2 = ax * ax + az * az || 1;
    const k = Math.max(0, Math.min(1, ((p.x - a[0]) * ax + (p.z - a[1]) * az) / L2));
    const cx = a[0] + ax * k, cz = a[1] + az * k, dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz), m = RAYON + .15;
    if (d < m && d > 1e-6) { p.x = cx + dx / d * m; p.z = cz + dz / d * m; }
  }
}
function lieu(x, z) {
  for (let i = 0; i < 6; i++) { const { n, t } = dir(i), u = x * n[0] + z * n[1], v = x * t[0] + z * t[1]; if (u > A && Math.abs(v) < HS) return i; }
  return -1;
}

/* ---------- Mise en route ---------- */
function demonter() {
  if (!actif) return;
  const a = actif; actif = null; a.stop = true;
  memoire = { x: a.pos.x, z: a.pos.z, lacet: a.lacet };
  a.nettoyer.forEach(f => f());
  a.jet.forEach(x => x.dispose && x.dispose());
  a.r.dispose();
  if (document.pointerLockElement) document.exitPointerLock();
}

function monter(boite, o) {
  demonter();
  let r;
  try { r = new T.WebGLRenderer({ antialias: true }); } catch (e) { return false; }
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  const cv = r.domElement; cv.className = 'imm-canvas'; cv.setAttribute('aria-hidden', 'true'); boite.appendChild(cv);
  const sc = new T.Scene(); sc.background = new T.Color(0x121215); sc.fog = new T.Fog(0x121215, 18, 44); sc.environment = window.Modeles.env(r);
  const cam = new T.PerspectiveCamera(68, 1, .05, 80); cam.rotation.order = 'YXZ';
  const jet = [];
  const { murs, oeuvres } = construire(sc, o.salles, o.txt, jet);
  const a = actif = { r, stop: false, jet, nettoyer: [], pos: { x: 0, z: 6.6 }, lacet: 0, tangage: 0, touches: new Set(), joy: { f: 0, s: 0 }, pas: 0, lieu: -2, proche: null };
  if (memoire) { a.pos.x = memoire.x; a.pos.z = memoire.z; a.lacet = memoire.lacet; }
  const on = (cible, ev, f, opt) => { cible.addEventListener(ev, f, opt); a.nettoyer.push(() => cible.removeEventListener(ev, f, opt)); };

  const taille = () => { const w = boite.clientWidth, h = boite.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(taille); ro.observe(boite); a.nettoyer.push(() => ro.disconnect()); taille();

  /* regard : souris verrouillée, ou glisser (doigt, souris sans verrou) */
  const regarder = (dx, dy, k) => { a.lacet -= dx * k; a.tangage = Math.max(-1.15, Math.min(1.15, a.tangage - dy * k)); };
  on(document, 'mousemove', e => { if (document.pointerLockElement === cv) regarder(e.movementX, e.movementY, .0022); });
  let glisse = null;
  on(cv, 'pointerdown', e => {
    if (e.pointerType === 'mouse' && o.verrouPossible() && cv.requestPointerLock) { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); return; }
    glisse = { id: e.pointerId, x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId);
  });
  on(cv, 'pointermove', e => { if (!glisse || e.pointerId !== glisse.id) return; regarder(e.clientX - glisse.x, e.clientY - glisse.y, .0045); glisse.x = e.clientX; glisse.y = e.clientY; });
  on(cv, 'pointerup', () => glisse = null); on(cv, 'pointercancel', () => glisse = null);
  on(document, 'pointerlockchange', () => o.verrou(document.pointerLockElement === cv));

  /* clavier : Z Q S D (W A S D en QWERTY), flèches, Maj pour courir */
  const champ = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  on(window, 'keydown', e => {
    if (champ(e) || (o.pause && o.pause())) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(e.code)) {
      if (e.code.startsWith('Arrow')) e.preventDefault();
      a.touches.add(e.code);
    }
    if (e.code === 'KeyE' && a.proche) o.ouvrir(a.proche.o);
    if (e.code === 'KeyL' && a.proche) o.lire(a.proche.o);
    if (e.code === 'KeyR' && a.proche && o.examiner) { a.touches.clear(); o.examiner(a.proche.o); }
  });
  on(window, 'keyup', e => a.touches.delete(e.code));
  on(window, 'blur', () => a.touches.clear());

  /* joystick tactile */
  const joy = o.joystick;
  if (joy) {
    let jid = null, c0 = null; const bouton = joy.firstElementChild;
    on(joy, 'pointerdown', e => { jid = e.pointerId; joy.setPointerCapture(jid); const b = joy.getBoundingClientRect(); c0 = [b.left + b.width / 2, b.top + b.height / 2]; deplacer(e); });
    const deplacer = e => { if (e.pointerId !== jid) return; let dx = e.clientX - c0[0], dy = e.clientY - c0[1]; const d = Math.hypot(dx, dy), m = 44; if (d > m) { dx *= m / d; dy *= m / d; } a.joy.f = -dy / m; a.joy.s = dx / m; bouton.style.transform = `translate(${dx}px,${dy}px)`; };
    on(joy, 'pointermove', deplacer);
    const fin = () => { jid = null; a.joy.f = a.joy.s = 0; bouton.style.transform = ''; };
    on(joy, 'pointerup', fin); on(joy, 'pointercancel', fin);
  }

  /* carte */
  const carte = o.carte, gc = carte && carte.getContext('2d');
  function dessinerCarte() {
    if (!gc) return;
    const w = carte.width, k = w / 56, c = w / 2;
    gc.clearRect(0, 0, w, w);
    o.salles.forEach((s, i) => {
      gc.fillStyle = i === a.lieu ? VIF[s.id] : 'rgba(255,255,255,.14)';
      gc.beginPath(); [[A, -HS], [A + D, -HS], [A + D, HS], [A, HS]].forEach(([u, v], j) => { const p = pt(i, u, v); j ? gc.lineTo(c + p[0] * k, c + p[1] * k) : gc.moveTo(c + p[0] * k, c + p[1] * k); }); gc.fill();
      gc.fillStyle = VIF[s.id]; const q = pt(i, A + D - 2, 0); gc.beginPath(); gc.arc(c + q[0] * k, c + q[1] * k, 3.2, 0, 7); gc.fill();
    });
    gc.fillStyle = a.lieu === -1 ? 'rgba(255,255,255,.32)' : 'rgba(255,255,255,.14)';
    gc.beginPath(); for (let j = 0; j < 6; j++) { const p = pt(j, A, -HS); j ? gc.lineTo(c + p[0] * k, c + p[1] * k) : gc.moveTo(c + p[0] * k, c + p[1] * k); } gc.fill();
    const px = c + a.pos.x * k, pz = c + a.pos.z * k, fx = -Math.sin(a.lacet), fz = -Math.cos(a.lacet);
    gc.fillStyle = '#fff'; gc.beginPath(); gc.moveTo(px + fx * 9, pz + fz * 9); gc.lineTo(px - fx * 4 + fz * 5, pz - fz * 4 - fx * 5); gc.lineTo(px - fx * 4 - fz * 5, pz - fz * 4 + fx * 5); gc.fill();
  }

  let avant = performance.now();
  function boucle(now) {
    if (a.stop) return;
    if (!document.contains(cv)) { demonter(); return; }
    const dt = Math.min(.05, (now - avant) / 1000); avant = now;
    const K = a.touches, bouge = o.mouvement();
    let f = a.joy.f, s = a.joy.s, tour = 0;
    if (K.has('KeyW') || K.has('ArrowUp')) f += 1;
    if (K.has('KeyS') || K.has('ArrowDown')) f -= 1;
    if (K.has('KeyA')) s -= 1; if (K.has('KeyD')) s += 1;
    if (K.has('ArrowLeft')) tour += 1; if (K.has('ArrowRight')) tour -= 1;
    a.lacet += tour * 1.9 * dt;
    const n = Math.hypot(f, s); if (n > 1) { f /= n; s /= n; }
    const v = (K.has('ShiftLeft') || K.has('ShiftRight') ? 5.6 : 3.2) * dt, sy = Math.sin(a.lacet), cy = Math.cos(a.lacet);
    if (f || s) {
      a.pos.x += (-sy * f + cy * s) * v; a.pos.z += (-cy * f - sy * s) * v; pousser(a.pos, murs);
      a.pas += v * 2.4;
    }
    cam.position.set(a.pos.x, YEUX + (bouge ? Math.sin(a.pas) * .035 : 0), a.pos.z);
    cam.rotation.set(a.tangage, a.lacet, 0);
    if (bouge && !(o.pause && o.pause())) oeuvres.forEach(w => {
      w.gr.rotation.y += dt * .45;
      if (w.gr.userData.anim && Math.hypot(w.x - a.pos.x, w.z - a.pos.z) < 11) w.gr.userData.anim(now / 1000);
    });
    /* œuvre la plus proche, devant soi */
    let best = null, bd = 3.3;
    for (const w of oeuvres) {
      const dx = w.x - a.pos.x, dz = w.z - a.pos.z, d = Math.hypot(dx, dz);
      if (d < bd && (-sy * dx - cy * dz) / d > .45) { bd = d; best = w; }
    }
    if (best !== a.proche) { a.proche = best; o.proche(best && best.o); }
    const l = lieu(a.pos.x, a.pos.z);
    if (l !== a.lieu) { a.lieu = l; o.lieu(l); }
    dessinerCarte();
    r.render(sc, cam);
    requestAnimationFrame(boucle);
  }
  requestAnimationFrame(boucle);

  return {
    aller(i) {
      if (i < 0) { a.pos.x = 0; a.pos.z = 6.6; a.lacet = 0; }
      else { const { n } = dir(i), p = pt(i, A + 1.6, 0); a.pos.x = p[0]; a.pos.z = p[1]; a.lacet = Math.atan2(-n[0], -n[1]); }
      a.tangage = 0;
    },
    canvas: cv
  };
}

window.Musee3D = { monter, demonter, oublier() { memoire = null; } };
}
