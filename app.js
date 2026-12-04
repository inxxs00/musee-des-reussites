/* Musée des réussites : navigation, rendu des pages, confort de visite, voix. */
{
const M = window.MUSEE, I = window.ICONES;
const $ = (s, r = document) => r.querySelector(s);
const main = $('#contenu');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico = (n, cls = '') => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" class="${cls}"><g class="ic">${I[n] || I.cible}</g></svg>`;
const salle = id => M.salles.find(s => s.id === id) || (M.collections || []).find(s => s.id === id);
const estSalle = id => M.salles.some(s => s.id === id);
const nomLieu = s => (estSalle(s.id) ? 'Salle ' : '') + s.nom;
/* Souvenirs du futur : œuvres déjà ouvertes (gardées dans ce navigateur) */
let vus = new Set();
try { vus = new Set(JSON.parse(localStorage.getItem('musee-vus') || '[]')); } catch (e) {}
const voir = id => { if (vus.has(id)) return; vus.add(id); try { localStorage.setItem('musee-vus', JSON.stringify([...vus])); } catch (e) {} };
const cvar = id => `--c:var(--${id})`;
const parSalle = id => M.oeuvres.filter(o => o.salle === id).sort((a, b) => a.annee - b.annee);
const tous = () => [...M.oeuvres].sort((a, b) => a.annee - b.annee);
const trouve = id => M.oeuvres.find(o => o.id === id) || M.futur.find(o => o.id === id);

/* ---------- Préférences ---------- */
const DEF = { taille: '1', theme: 'auto', simple: false, espace: false, mouvement: false, vitesse: 1, sons: true, voixNav: '', sansIA: false };
let P = { ...DEF };
try { P = { ...DEF, ...JSON.parse(localStorage.getItem('musee-prefs') || '{}') }; } catch (e) {}
const sauver = () => { try { localStorage.setItem('musee-prefs', JSON.stringify(P)); } catch (e) {} };
const txt = o => (P.simple && o.simple) ? o.simple : o.texte;

function appliquer() {
  const r = document.documentElement;
  r.style.setProperty('--taille', P.taille);
  if (P.theme === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', P.theme);
  r.setAttribute('data-espace', P.espace ? 'on' : 'off');
  r.setAttribute('data-mouvement', P.mouvement ? 'off' : 'on');
  const t = { '1': 'taille-1', '1.25': 'taille-2', '1.5': 'taille-3' }[P.taille] || 'taille-1';
  $('#' + t).checked = true;
  $('#theme-' + ({ auto: 'auto', light: 'clair', dark: 'sombre', contrast: 'contraste' }[P.theme] || 'auto')).checked = true;
  $('#opt-simple').checked = P.simple;
  $('#opt-espace').checked = P.espace;
  $('#opt-mouvement').checked = P.mouvement;
  $('#opt-sons').checked = P.sons;
  $('#opt-sansia').checked = P.sansIA;
  $('#opt-vitesse').value = P.vitesse;
  $('#out-vitesse').textContent = '×' + Number(P.vitesse).toFixed(1).replace('.', ',');
}

document.querySelectorAll('input[name=taille]').forEach(i => i.addEventListener('change', () => { P.taille = i.value; sauver(); appliquer(); }));
document.querySelectorAll('input[name=theme]').forEach(i => i.addEventListener('change', () => { P.theme = i.value; sauver(); appliquer(); rendre(false); }));
$('#opt-simple').addEventListener('change', e => { P.simple = e.target.checked; sauver(); appliquer(); rendre(false); annoncer(P.simple ? 'Langage simple activé.' : 'Langage simple désactivé.'); });
$('#opt-espace').addEventListener('change', e => { P.espace = e.target.checked; sauver(); appliquer(); });
$('#opt-mouvement').addEventListener('change', e => { P.mouvement = e.target.checked; sauver(); appliquer(); revelations(); });
$('#opt-sansia').addEventListener('change', e => { P.sansIA = e.target.checked; sauver(); rendre(false); annoncer(P.sansIA ? 'Mode sans IA activé : le copilote devient une recherche simple.' : 'Copilote IA réactivé.'); });
$('#opt-sons').addEventListener('change', e => { P.sons = e.target.checked; sauver(); if (P.sons && C) C.son('jeton'); });
$('#opt-vitesse').addEventListener('input', e => { P.vitesse = Number(e.target.value); sauver(); appliquer(); });
$('#btn-test-voix').addEventListener('click', () => parler('Bonjour, et bienvenue au musée des réussites. Je vais te lire les œuvres, à ton rythme.'));
$('#opt-voix').addEventListener('change', e => { P.voixNav = e.target.value; sauver(); chargerVoix(); parler('Voici ma voix. Elle te plaît ?'); });

const btnA = $('#btn-a11y'), pan = $('#panneau-a11y');
function panneau(ouvrir) {
  pan.hidden = !ouvrir; btnA.setAttribute('aria-expanded', String(ouvrir));
  if (ouvrir) $('#titre-a11y').setAttribute('tabindex', '-1'), $('#titre-a11y').focus(); else btnA.focus();
}
btnA.addEventListener('click', () => panneau(pan.hidden));
$('#btn-fermer-a11y').addEventListener('click', () => panneau(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pan.hidden) panneau(false); });

/* ---------- Voix ---------- */
const synth = window.speechSynthesis;
let voixFr = null, enLecture = null, voixListe = [];
/* Les navigateurs proposent souvent d'abord des voix « gadget » très robotiques (Eddy, Grandma, Rocko…).
   On classe les voix françaises : voix neuronales ou premium d'abord, puis les voix classiques de bonne qualité. */
function noteVoix(v) {
  const n = v.name;
  let s = /^fr(-|_)FR/i.test(v.lang) ? 3 : /^fr/i.test(v.lang) ? 2 : -99;
  if (/natural|neural|premium|enhanced|amélior|siri/i.test(n)) s += 20;
  if (/online/i.test(n)) s += 8;
  if (/google/i.test(n)) s += 6;
  if (/audrey|aurélie|amélie|thomas|marie|denise|vivienne|eloise|henri|julie|paul|hortense|claude|virginie|daniel|celine|céline|léa/i.test(n)) s += 5;
  if (/eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|jacques|compact|espeak|bad|bells|zarvox|whisper|bubbles/i.test(n)) s -= 15;
  if (v.localService === false) s += 1;
  return s;
}
function chargerVoix() {
  if (!synth) return;
  voixListe = synth.getVoices().filter(v => /^fr/i.test(v.lang)).sort((a, b) => noteVoix(b) - noteVoix(a));
  voixFr = voixListe.find(v => v.voiceURI === P.voixNav) || voixListe[0] || null;
  const sel = $('#opt-voix'); if (!sel) return;
  sel.innerHTML = `<option value="" ${!P.voixNav ? 'selected' : ''}>Siwis, voix naturelle du musée ★</option>` + voixListe.map(v => `<option value="${esc(v.voiceURI)}" ${P.voixNav && v === voixFr ? 'selected' : ''}>${esc(v.name.replace(/\s*\(.*\)$/, ''))} · voix du navigateur</option>`).join('');
}
/* Voix naturelle pré-enregistrée (Piper, voix Siwis) : liste des phrases disponibles */
let clips = new Set();
fetch('audio/voix/index.json').then(r => r.ok ? r.json() : []).then(l => { clips = new Set(l); }).catch(() => {});
const lecteur = new Audio(); lecteur.preload = 'auto';
if (synth) { chargerVoix(); synth.onvoiceschanged = chargerVoix; }
function stopVoix() { if (synth) synth.cancel(); lecteur.pause(); enLecture = null; majBoutonsVoix(); }
/* Lecture phrase par phrase : pauses naturelles entre les phrases, et pas de coupure sur les longs textes. */
function parler(texte, fin, cle = 'x') {
  if (!synth && !clips.size) { annoncer("La lecture à voix haute n'est pas disponible dans ce navigateur."); return; }
  if (synth) synth.cancel(); lecteur.pause();
  const morceaux = Voix.phrases(texte); let i = 0;
  enLecture = cle; majBoutonsVoix();
  const suite = () => {
    if (enLecture !== cle) return;
    if (i >= morceaux.length) { enLecture = null; majBoutonsVoix(); if (fin) fin(); return; }
    const p = morceaux[i++], k = Voix.cle(p);
    /* phrase pré-enregistrée avec la voix naturelle, sauf si une voix du navigateur a été choisie */
    if (!P.voixNav && clips.has(k)) {
      lecteur.src = 'audio/voix/' + k + '.m4a';
      lecteur.playbackRate = Number(P.vitesse) || 1; lecteur.preservesPitch = true;
      lecteur.onended = () => setTimeout(suite, 140);
      lecteur.onerror = () => { lecteur.onerror = null; parlerNavigateur(p, suite); };
      lecteur.play().catch(() => parlerNavigateur(p, suite));
      return;
    }
    parlerNavigateur(p, suite);
  };
  suite();
}
function parlerNavigateur(p, suite) {
    if (!synth) { setTimeout(suite, 0); return; }
    const u = new SpeechSynthesisUtterance(p);
    u.lang = voixFr ? voixFr.lang : 'fr-FR'; u.rate = (Number(P.vitesse) || 1) * .95; u.pitch = 1; if (voixFr) u.voice = voixFr;
    u.onend = () => setTimeout(suite, 120);
    u.onerror = e => { if (e.error !== 'interrupted' && e.error !== 'canceled') { enLecture = null; majBoutonsVoix(); } };
    synth.speak(u);
}
function majBoutonsVoix() {
  document.querySelectorAll('[data-lire]').forEach(b => {
    const on = enLecture === b.dataset.lire;
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('.lbl').textContent = on ? 'Arrêter la lecture' : 'Écouter';
    b.querySelector('.ondes-voix').hidden = !on;
  });
}
const boutonLire = cle => `<button type="button" class="btn" data-lire="${esc(cle)}" aria-pressed="false">${ico('ondes')}<span class="lbl">Écouter</span><span class="ondes-voix" hidden aria-hidden="true"><i></i><i></i><i></i></span></button>`;
main.addEventListener('click', e => {
  const b = e.target.closest('[data-lire]'); if (!b) return;
  const cle = b.dataset.lire;
  if (enLecture === cle) { stopVoix(); return; }
  const t = textesALire[cle]; if (t) parler(t, null, cle);
  if (cle === 'oeuvre' && location.hash.startsWith('#oeuvre-')) IA.signal(location.hash.slice(8), 1.5);
});
let textesALire = {};

/* ---------- Annonces et titre ---------- */
function annoncer(m) { const a = $('#annonce'); a.textContent = ''; setTimeout(() => a.textContent = m, 60); }

/* ---------- Pages ---------- */
/* ---------- Hall : grand titre, vitrine des salles qui défile, plan ---------- */
const ETAPES = () => [...M.salles.map((s, i) => ({ id: s.id, nom: s.nom, icone: s.icone, num: 'Salle ' + (i + 1), intro: s.intro, os: parSalle(s.id), lien: '#salle-' + s.id, entrer: 'Entrer dans la salle' })),
  { id: 'futur', nom: 'Aile du futur', icone: 'fusee', num: '2027 à 2046, fiction', intro: "Des réussites qu'on peut espérer. Imaginées, rayées et marquées « Fiction » partout.", os: M.futur, lien: '#futur', entrer: "Visiter l'aile du futur" }];
let salleActive = 'sante';
/* Œuvre exposée pour chaque salle dans la vitrine du hall */
const VEDETTE = { sante: 'arn-messager', climat: 'accord-paris', espace: 'james-webb', numerique: 'alphago', societe: 'droits-handicap', futur: 'f-mars' };
function pageHall() {
  const n = id => parSalle(id).length;
  const piece = (s, i) => `<a class="piece" style="grid-area:${s.id};${cvar(s.id)}" href="#salle-${s.id}">
      <span class="piece-num" aria-hidden="true">${i + 1}</span>${ico(s.icone)}
      <span class="piece-nom">${esc(s.nom)}</span><span class="piece-info">${n(s.id)} œuvres</span></a>`;
  const barres = [];
  for (let a = 2006; a <= 2046; a++) {
    const k = M.oeuvres.filter(o => o.annee === a).length + M.futur.filter(o => o.annee === a).length;
    barres.push(`<i class="${a > 2026 ? 'f' : ''}" style="height:${k ? 25 + k * 30 : 6}%"></i>`);
  }
  const nbSources = M.oeuvres.reduce((a, o) => a + o.sources.length, 0);
  const et = ETAPES(), act = et.find(e => e.id === salleActive) || et[0], sauves = M.futur.filter(o => vus.has(o.id)).length;
  const chiffre = (v, l) => `<div class="revele"><dt>${l}</dt><dd>${v}</dd></div>`;
  return {
    titre: 'Hall',
    html: `<section class="hero"><div class="wrap">
      <p class="surtitre">Nuit de l'Info 2026 · 20<sup>e</sup> édition</p>
      <h1 tabindex="-1">Musée des réussites <span>de l'Humanité.</span></h1>
      <p class="hero-sous">Une obscure IA t'a projeté en 2046. Tu en es revenu avec des souvenirs du futur, qui s'effacent déjà. Les voici : vingt ans de progrès réels, de 2006 à 2026, chacun avec sa source. Puis vingt ans de réussites imaginées, jusqu'en 2046.</p>
      <div class="btns hero-btns"><a class="btn btn-plein" href="#musee-3d">${ico('reseau')}Entrer dans le musée en 3D</a><a class="btn" href="#visite-1">${ico('ondes')}Visite guidée à voix haute</a><a class="lien" href="#frise">Voir la frise <span aria-hidden="true">›</span></a></div>
      <p class="souvenirs"><a href="#futur"><span class="puces" aria-hidden="true">${M.futur.map(o => `<i class="${vus.has(o.id) ? 'ok' : ''}"></i>`).join('')}</span>${sauves} souvenir${sauves > 1 ? 's' : ''} du futur sauvé${sauves > 1 ? 's' : ''} sur ${M.futur.length}<span aria-hidden="true"> ›</span></a></p>
      <dl class="chiffres">${chiffre(M.oeuvres.length, 'œuvres réelles')}${chiffre(nbSources, 'sources officielles')}${chiffre(M.futur.length, 'œuvres imaginées')}${chiffre(M.visite.length, 'étapes de visite guidée')}</dl>
    </div></section>

    <section class="section-copilote" aria-labelledby="cp-titre"><div class="wrap">${Copilote.bloc(false)}</div></section>

    <section class="vitrine-salles" aria-labelledby="titre-salles"><div class="wrap">
      <div class="vs-tete revele"><p class="surtitre">Cinq salles et une aile du futur</p><h2 id="titre-salles">Chaque réussite devient un objet en 3D.</h2>
        <p>Fais défiler ou choisis une couleur. Glisse sur le modèle pour le voir sous tous les angles.</p></div>
      <div class="vs-grille">
        <div class="vs-scene">
          <div class="tableau scene-hall" data-ic="${act.icone}" data-id="${VEDETTE[act.id]}" style="--c:var(--vif-${act.id})" role="img" aria-label="Modèle 3D : ${esc(trouve(VEDETTE[act.id]).titre)}">${ico(act.icone)}</div>
          <div class="pastilles" role="group" aria-label="Choisir une salle">${et.map(e => `<button type="button" class="pastille-salle" data-salle="${e.id}" aria-pressed="${e.id === act.id}" style="--c:var(--vif-${e.id})"><span class="rond" aria-hidden="true"></span><span>${esc(e.id === 'futur' ? 'Futur' : e.nom.split(' ')[0])}</span></button>`).join('')}</div>
          <p class="vs-legende" id="vs-legende">${esc(act.nom)} · ${esc(trouve(VEDETTE[act.id]).titre)}</p>
        </div>
        <div class="vs-etapes">${et.map(e => `<article class="vs-etape${e.id === act.id ? ' actif' : ''}" id="etape-${e.id}" data-salle="${e.id}" style="--c:var(--vif-${e.id})">
          <p class="vs-num">${esc(e.num)}</p><h3>${esc(e.nom)}</h3><p>${esc(e.intro)}</p>
          <ul class="vs-titres">${e.os.slice(0, 3).map(o => `<li><span>${esc(o.annee)}</span>${esc(o.titre)}</li>`).join('')}</ul>
          <a class="lien" href="${e.lien}">${e.entrer} <span aria-hidden="true">›</span></a></article>`).join('')}</div>
      </div>
    </div></section>

    <section class="section-expos"><div class="wrap">
      <div class="section-tete revele"><p class="surtitre">Collections et expositions</p><h2>Ce qu'on n'attendait pas.</h2><p>Une collection d'objets insolites, une exposition qui ne dure qu'une nuit, une boutique et une salle de jeux pour découvrir le musée autrement.</p></div>
      <div class="expos">
        <a class="expo revele" href="#salle-insolite" style="${cvar('insolite')}">${ico('ruban')}<span class="surtitre">Collection permanente</span><strong>Collection insolite</strong><span>${parSalle('insolite').length} réussites inattendues : ruban adhésif, jeu vidéo, steak de laboratoire, hélicoptère martien.</span></a>
        <a class="expo expo-eph revele" href="#ephemere" style="${cvar('insolite')}">${ico('cible')}<span class="surtitre">Exposition éphémère</span><strong>${esc(M.ephemere.titre)}</strong><span>${M.ephemere.oeuvres.length} réussites nées en décembre, réunies le temps d'une nuit. Ferme au lever du soleil.</span></a>
        <a class="expo expo-boutique revele" href="#boutique">${ico('sac')}<span class="surtitre">Boutique du musée · avec Decathlon</span><strong>Des réussites à emporter</strong><span>Une fiche produit caméléon : elle ne montre pas une paire de chaussettes comme un vélo gravel, et s'adapte à ton niveau.</span></a>
        <a class="expo expo-table revele" href="#table">${ico('jeton')}<span class="surtitre">Salle de jeux · aucun argent réel</span><strong>La Table du Temps</strong><span>Mise tes jetons de mémoire : une roulette que l'IA pipe selon tes goûts, et Ada, une croupière qui bluffe.</span></a>
      </div>
    </div></section>

    <section class="section-plan"><div class="wrap">
      <div class="section-tete revele"><p class="surtitre">Plan</p><h2>Tout le musée, d'un coup d'œil.</h2><p>Choisis une salle sur le plan.</p></div>
      <nav aria-label="Plan du musée" class="revele">
        <div class="plan">
          <a class="piece p-frise" href="#frise"><span class="piece-nom">Galerie de la frise</span><span class="piece-info">Toutes les œuvres de 2006 à 2046</span><span class="mini-frise" aria-hidden="true">${barres.join('')}</span></a>
          ${M.salles.map(piece).join('')}
          <div class="piece p-hall"><span class="piece-nom">Hall d'accueil</span><span class="piece-info">Point de départ de la visite guidée</span><span class="ici">Tu es ici</span></div>
          <a class="piece p-futur" href="#futur">${ico('fusee')}<span class="piece-nom">Aile du futur</span><span class="piece-info">${M.futur.length} œuvres imaginées, 2027 à 2046. Fiction.</span></a>
        </div>
      </nav>
      <div class="bande-cta revele">
        <div><h2>Visite guidée, ${M.visite.length} étapes</h2><p>Un parcours pas à pas, avec lecture à voix haute. Environ 5 minutes.</p></div>
        <div class="btns"><a class="btn btn-plein" href="#visite-1">${ico('ondes')}Commencer la visite</a><a class="btn" href="#quiz">${ico('cible')}Faire le quiz</a></div>
      </div>
    </div></section>`
  };
}

/* Vitrine du hall : l'étape au centre de l'écran choisit la sculpture */
let C = null; /* casino, installé au démarrage */
let scene3D = null, vis3D = null, verrou = 0, obsEtapes = null;
const bouge = () => !matchMedia('(prefers-reduced-motion: reduce)').matches && !P.mouvement;
function choisirSalle(id, force) {
  const e = ETAPES().find(x => x.id === id), t = main.querySelector('.scene-hall');
  if (!e || !t || (id === salleActive && !force)) return;
  salleActive = id;
  t.style.setProperty('--c', `var(--vif-${id})`);
  const ved = trouve(VEDETTE[id]);
  t.setAttribute('aria-label', 'Modèle 3D : ' + ved.titre);
  t.dataset.ic = e.icone; t.dataset.id = ved.id;
  if (!t.classList.contains('en-3d')) { const sv = t.querySelector('svg'); if (sv) sv.outerHTML = ico(e.icone); }
  main.querySelectorAll('.pastille-salle').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.salle === id)));
  main.querySelectorAll('.vs-etape').forEach(a => a.classList.toggle('actif', a.dataset.salle === id));
  main.querySelector('#vs-legende').textContent = `${e.nom} · ${ved.titre}`;
  if (vis3D) vis3D.changer(ved.id, getComputedStyle(t).color);
  else if (scene3D && t.classList.contains('en-3d')) scene3D.changer(e.icone, getComputedStyle(t).color);
}
function initHall() {
  if (obsEtapes) obsEtapes.disconnect();
  const etapes = main.querySelectorAll('.vs-etape'); if (!etapes.length) return;
  obsEtapes = new IntersectionObserver(es => { if (Date.now() < verrou) return; es.forEach(x => { if (x.isIntersecting) choisirSalle(x.target.dataset.salle); }); }, { rootMargin: '-48% 0px -48% 0px' });
  etapes.forEach(a => obsEtapes.observe(a));
}
main.addEventListener('click', e => {
  const b = e.target.closest('.pastille-salle'); if (!b) return;
  choisirSalle(b.dataset.salle);
  verrou = Date.now() + 1000;
  const a = main.querySelector('#etape-' + b.dataset.salle);
  const scene = main.querySelector('.vs-scene');
  const y = a.getBoundingClientRect().top + scrollY - innerHeight / 2 + Math.min(a.offsetHeight, innerHeight) / 2 + (getComputedStyle(scene).position === 'sticky' && innerWidth < 900 ? scene.offsetHeight / 2 : 0);
  window.scrollTo({ top: y, behavior: bouge() ? 'smooth' : 'auto' });
});
addEventListener('scroll', () => {
  if (!scene3D) return;
  const z = main.querySelector('.vs-etapes'); if (!z) return;
  const r = z.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight / 2 - r.top) / r.height));
  scene3D.defiler(bouge() ? Math.sin(p * Math.PI * 6) * .35 : 0);
}, { passive: true });

/* Apparitions douces au défilement (seulement si les animations sont permises) */
let obsRevele = null;
function revelations() {
  const r = document.documentElement;
  r.classList.toggle('anim', bouge() && 'IntersectionObserver' in window);
  if (obsRevele) obsRevele.disconnect();
  obsRevele = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('vu'); obsRevele.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
  main.querySelectorAll('.revele, .cartels > li').forEach((el, i) => { el.style.setProperty('--i', i % 6); obsRevele.observe(el); });
}

function cartel(o, fiction) {
  const c = fiction ? 'futur' : o.salle, efface = fiction && !vus.has(o.id);
  return `<li><article class="cartel${efface ? ' efface' : ''}" style="${cvar(c)}">
    <div class="cartel-oeuvre" data-ic="${o.icone}" data-id="${o.id}">${ico(o.icone)}${fiction ? '<span class="badge-fiction">Fiction</span>' : ''}</div>
    <div class="cartel-corps"><span class="date">${esc(o.date || o.annee)}</span>
    <h3><a href="#oeuvre-${o.id}">${esc(o.titre)}</a></h3>
    <p>${esc(premiere(txt(o)))}</p>${efface ? `<p class="efface-note">${ico('ondes')}Souvenir qui s'efface : ouvre-le pour le sauver.</p>` : ''}</div></article></li>`;
}
const premiere = t => { const m = t.match(/^.*?[.!?](\s|$)/); return m ? m[0].trim() : t; };

function pageSalle(id) {
  const s = salle(id); if (!s) return null;
  const os = parSalle(id);
  const col = !estSalle(id), i = M.salles.indexOf(s), prec = col ? null : M.salles[i - 1], suiv = col ? null : M.salles[i + 1];
  textesALire['salle'] = `${nomLieu(s)}. ${s.intro} ` + os.map(o => `${o.date}. ${o.titre}.`).join(' ');
  return {
    titre: nomLieu(s),
    html: `<div class="salle-tete" style="${cvar(id)}"><div class="wrap">${ico(s.icone)}
      <div><p class="fil"><a href="#hall">Hall</a> / ${col ? 'Collection' : 'Salle ' + (i + 1)}</p><h1 tabindex="-1">${esc(s.nom)}</h1><p>${esc(s.intro)}</p>
      <div class="btns" style="margin-top:1rem">${boutonLire('salle')}</div></div></div></div>
      <div class="wrap"><ul class="cartels" style="${cvar(id)}">${os.map(o => cartel(o)).join('')}</ul>
      <div class="suite" style="margin:0 0 3rem">
        ${prec ? `<a class="btn" href="#salle-${prec.id}">← Salle ${esc(prec.nom)}</a>` : '<a class="btn" href="#hall">← Hall</a>'}
        ${suiv ? `<a class="btn" href="#salle-${suiv.id}">Salle ${esc(suiv.nom)} →</a>` : col ? '<a class="btn" href="#ephemere">Exposition éphémère →</a>' : '<a class="btn" href="#futur">Aile du futur →</a>'}
      </div></div>`
  };
}

function pageOeuvre(id) {
  const o = trouve(id); if (!o) return null;
  voir(o.id);
  const fiction = !o.salle, s = fiction ? null : salle(o.salle);
  const liste = fiction ? M.futur : parSalle(o.salle);
  const i = liste.indexOf(o), prec = liste[i - 1], suiv = liste[i + 1];
  const c = fiction ? 'futur' : o.salle;
  textesALire['oeuvre'] = `${o.titre}. ${o.date || o.annee}. ${fiction ? 'Fiction. ' : ''}${txt(o)}`;
  return {
    titre: o.titre,
    html: `<div class="wrap" style="${cvar(c)};--v:var(--vif-${c})"><div class="oeuvre">
      <div class="vitrine"><div class="tableau" data-ic="${o.icone}" data-id="${o.id}" role="img" aria-label="Modèle 3D : ${esc(o.titre)}">${ico(o.icone)}</div>
        <div class="btns commandes-3d" hidden>
          <button type="button" class="btn" data-3d="gauche" aria-label="Tourner la sculpture vers la gauche">↺</button>
          <button type="button" class="btn" data-3d="pause" aria-pressed="false">Rotation</button>
          <button type="button" class="btn" data-3d="droite" aria-label="Tourner la sculpture vers la droite">↻</button>
          <span class="aide-3d">Glisse sur le modèle pour le voir sous tous les angles.</span>
        </div></div>
      <div class="oeuvre-texte">
        ${depuis3D ? '<p><a class="btn btn-plein" href="#musee-3d">← Retour au musée en 3D</a></p>' : ''}
        <p class="fil"><a href="#hall">Hall</a> / ${fiction ? '<a href="#futur">Aile du futur</a>' : `<a href="#salle-${s.id}">${esc(nomLieu(s))}</a>`}</p>
        <div class="meta"><span class="pastille">${esc(o.date || o.annee)}</span>${fiction ? '<span class="pastille">Fiction, œuvre imaginée</span>' : ''}</div>
        <h1 tabindex="-1">${esc(o.titre)}</h1>
        <p class="texte">${esc(txt(o))}</p>
        <div class="btns">${boutonLire('oeuvre')}</div>
        ${fiction ? `<div class="sources"><h2>Fiction</h2><p>Cette œuvre est imaginée par l'équipe du musée. Ce n'est pas un fait réel.</p></div>` :
        `<div class="sources"><h2>Sources</h2><ul>${o.sources.map(x => `<li><a href="${esc(x.url)}" rel="noopener" target="_blank">${esc(x.nom)}<span class="sr"> (nouvel onglet)</span></a></li>`).join('')}</ul></div>`}
        <div class="suite">
          ${prec ? `<a class="btn" href="#oeuvre-${prec.id}">← ${esc(prec.titre)}</a>` : '<span></span>'}
          ${suiv ? `<a class="btn" href="#oeuvre-${suiv.id}">${esc(suiv.titre)} →</a>` : `<a class="btn" href="${fiction ? '#frise' : '#salle-' + o.salle}">Retour ${fiction ? 'à la frise' : estSalle(o.salle) ? 'à la salle' : 'à la collection'}</a>`}
        </div>
      </div></div></div>`
  };
}

let filtre = 'tout';
function pageFrise() {
  const toutes = [...tous(), ...M.futur.map(f => ({ ...f, fiction: true }))];
  const vis = toutes.filter(o => filtre === 'tout' || (filtre === 'futur' ? o.fiction : o.salle === filtre));
  const pct = a => ((a - 2006) / 40 * 100).toFixed(2);
  const pts = toutes.map((o, k) => {
    const meme = toutes.slice(0, k).filter(x => x.annee === o.annee).length;
    return `<span class="pt" style="left:${pct(o.annee)}%;height:${22 + meme * 22}%;${cvar(o.fiction ? 'futur' : o.salle)}"></span>`;
  }).join('');
  const ans = [2006, 2016, 2026, 2036, 2046].map(a => `<span class="an ${a % 20 ? 'mid' : ''}" style="left:${pct(a)}%">${a}</span>`).join('');
  let seuil = false;
  const items = vis.map(o => {
    let h = '';
    if (o.fiction && !seuil) { seuil = true; h = `<li class="seuil">Aujourd'hui, 2026. Après cette ligne, tout est imaginé.</li>`; }
    const c = o.fiction ? 'futur' : o.salle;
    return h + `<li class="${o.fiction ? 'fic' : ''}" style="${cvar(c)}"><span class="annee">${o.annee}</span>
      <a href="#oeuvre-${o.id}"><strong>${esc(o.titre)}</strong><span>${o.fiction ? 'Fiction' : esc(nomLieu(salle(o.salle)))}</span></a></li>`;
  }).join('');
  const f = (v, l, c) => `<button type="button" data-filtre="${v}" aria-pressed="${filtre === v}" ${c ? `style="${cvar(c)}"` : ''}>${l}</button>`;
  return {
    titre: 'Frise',
    html: `<div class="wrap"><div class="frise-tete"><h1 tabindex="-1">La grande frise, 2006 à 2046</h1>
      <p>Chaque trait est une œuvre. À gauche du trait pointillé, le réel. À droite, la zone rayée : la fiction.</p></div>
      <div class="echelle" aria-hidden="true"><span class="zone-f" style="left:${pct(2026.5)}%"></span>${pts}<span class="auj" style="left:${pct(2026.5)}%"><span>Aujourd'hui</span></span>${ans}</div>
      <div class="filtres" role="group" aria-label="Filtrer la frise">${f('tout', 'Tout')}${[...M.salles, ...(M.collections || [])].map(s => f(s.id, esc(s.nom), s.id)).join('')}${f('futur', 'Fiction', 'futur')}</div>
      <p class="sr" id="compte">${vis.length} œuvres affichées</p>
      <ol class="ligne" aria-describedby="compte">${items}</ol></div>`
  };
}
main.addEventListener('click', e => {
  const b = e.target.closest('[data-filtre]'); if (!b) return;
  filtre = b.dataset.filtre; rendre(false);
  const nb = main.querySelector(`[data-filtre="${filtre}"]`); if (nb) nb.focus();
  annoncer($('#compte').textContent);
});

let auto = false;
function pageVisite(n) {
  const k = Math.min(Math.max(1, n || 1), M.visite.length), e = M.visite[k - 1];
  let ap = '';
  const cible = e.cible.startsWith('oeuvre-') ? trouve(e.cible.slice(7)) : null;
  if (cible) ap = `<div class="apercu" style="${cvar(cible.salle)}"><div class="cartel-oeuvre" data-ic="${cible.icone}" data-id="${cible.id}">${ico(cible.icone)}</div><div class="cartel-corps"><span class="date">${esc(cible.date)}</span><h2 style="font-size:1.2rem;margin:0">${esc(cible.titre)}</h2><a class="btn" href="#oeuvre-${cible.id}" style="align-self:flex-start;margin-top:.6rem">Voir la fiche complète</a></div></div>`;
  else ap = `<div class="apercu" style="${cvar(e.cible === 'futur' ? 'futur' : 'numerique')}"><div class="cartel-oeuvre" data-ic="${e.cible === 'futur' ? 'fusee' : e.cible === 'frise' ? 'reseau' : 'accessibilite'}">${ico(e.cible === 'futur' ? 'fusee' : e.cible === 'frise' ? 'reseau' : 'accessibilite')}</div><div class="cartel-corps"><a class="btn" href="#${e.cible}" style="align-self:flex-start">Ouvrir : ${esc(e.titre)}</a></div></div>`;
  textesALire['etape'] = `Étape ${k}. ${e.titre}. ${e.texte}`;
  return {
    titre: 'Visite guidée, étape ' + k, k,
    html: `<div class="wrap"><div class="visite">
      <div class="etape-carte">
        <div class="progression" aria-hidden="true">${M.visite.map((_, j) => `<i class="${j < k ? 'ok' : ''}"></i>`).join('')}</div>
        <p class="fil">Visite guidée, étape ${k} sur ${M.visite.length}</p>
        <h1 tabindex="-1">${esc(e.titre)}</h1>
        <p class="texte">${esc(e.texte)}</p>
        <div class="btns">${boutonLire('etape')}
          <label class="bascule"><input type="checkbox" id="opt-auto" ${auto ? 'checked' : ''}><span>Enchaîner les étapes</span></label></div>
        <div class="suite">
          ${k > 1 ? `<a class="btn" href="#visite-${k - 1}">← Précédente</a>` : '<a class="btn" href="#hall">← Hall</a>'}
          ${k < M.visite.length ? `<a class="btn btn-plein" href="#visite-${k + 1}">Suivante →</a>` : '<a class="btn btn-plein" href="#quiz">Finir avec le quiz</a>'}
        </div>
      </div>${ap}</div></div>`
  };
}
main.addEventListener('change', e => {
  if (e.target.id !== 'opt-auto') return;
  auto = e.target.checked;
  if (auto) lireEtape();
});
function lireEtape() {
  const m = location.hash.match(/^#visite-(\d+)$/); const k = m ? +m[1] : 1;
  parler(textesALire['etape'], () => { if (auto && k < M.visite.length) setTimeout(() => { if (auto) location.hash = 'visite-' + (k + 1); }, 900); else if (k >= M.visite.length) auto = false; }, 'etape');
}

function pageFutur() {
  return {
    titre: 'Aile du futur',
    html: `<div class="futur-tete" style="${cvar('futur')}"><div class="wrap"><div class="encart">
      <p class="fil"><a href="#hall">Hall</a> / Aile du futur</p><h1 tabindex="-1">Aile du futur, 2027 à 2046</h1>
      <p><strong>Tout ici est imaginé.</strong> Ce sont des réussites que l'on peut espérer. Elles ne sont pas réelles et n'ont pas de source.</p></div></div></div>
      <div class="wrap"><ul class="cartels" style="${cvar('futur')}">${M.futur.map(o => cartel(o, true)).join('')}</ul>
      ${blocMesReussites()}
      <div class="bande-cta"><div><h2>Tu as tout vu ?</h2><p>Teste ce que tu as retenu de la visite.</p></div><a class="btn btn-plein" href="#quiz">${ico('cible')}Faire le quiz</a></div></div>`
  };
}

/* ---------- Tes réussites imaginées (gardées dans ce navigateur) ---------- */
const PICTOS = [['fusee', 'Fusée'], ['coeur', 'Cœur'], ['feuille', 'Feuille'], ['planete', 'Planète'], ['puce', 'Puce'], ['mains', 'Mains'], ['livre', 'Livre'], ['soleil', 'Soleil'], ['vague', 'Vague'], ['globe', 'Globe']];
let mes = [];
try { mes = JSON.parse(localStorage.getItem('musee-mes-reussites') || '[]').filter(o => o && o.titre); } catch (e) {}
const sauverMes = () => { try { localStorage.setItem('musee-mes-reussites', JSON.stringify(mes)); } catch (e) {} };
let brouillon = { titre: '', annee: '2046', texte: '', icone: 'fusee' }, erreursMes = {};
function blocMesReussites() {
  const err = k => erreursMes[k] ? `<p class="erreur" id="err-${k}">${esc(erreursMes[k])}</p>` : '';
  const desc = k => erreursMes[k] ? ` aria-describedby="err-${k}" aria-invalid="true"` : '';
  const ans = []; for (let a = 2027; a <= 2046; a++) ans.push(`<option value="${a}" ${String(a) === brouillon.annee ? 'selected' : ''}>${a}</option>`);
  const liste = mes.length ? `<ul class="cartels" style="${cvar('futur')}">${[...mes].sort((a, b) => a.annee - b.annee).map(o => `<li><article class="cartel">
      <div class="cartel-oeuvre" data-ic="${esc(o.icone)}">${ico(o.icone)}<span class="badge-fiction">Fiction</span></div>
      <div class="cartel-corps"><span class="date">${esc(o.annee)}, imaginée par toi</span><h3>${esc(o.titre)}</h3><p>${esc(o.texte)}</p>
      <button type="button" class="btn" data-suppr="${esc(o.id)}" style="align-self:flex-start">Retirer<span class="sr"> : ${esc(o.titre)}</span></button></div></article></li>`).join('')}</ul>` : '';
  return `<section class="mes-reussites" aria-labelledby="titre-mes" style="${cvar('futur')}">
    <h2 id="titre-mes">Et toi, quelle réussite ajouterais-tu ?</h2>
    <p>Imagine une réussite entre 2027 et 2046. Elle s'ajoute à cette salle, marquée « Fiction ». Elle reste seulement dans ton navigateur : personne d'autre ne la voit.</p>
    ${liste}
    <form id="form-mes" class="form-mes" novalidate>
      <div class="champ"><label for="mes-titre">Titre de ta réussite</label>${err('titre')}
        <input id="mes-titre" name="titre" maxlength="80" required placeholder="Par exemple : L'eau potable pour tout le monde" value="${esc(brouillon.titre)}"${desc('titre')}></div>
      <div class="champ champ-court"><label for="mes-annee">Année</label>
        <select id="mes-annee" name="annee">${ans.join('')}</select></div>
      <div class="champ champ-court"><label for="mes-icone">Pictogramme</label>
        <select id="mes-icone" name="icone">${PICTOS.map(([v, l]) => `<option value="${v}" ${v === brouillon.icone ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="champ champ-large"><label for="mes-texte">Ce qui change grâce à elle</label>${err('texte')}
        <textarea id="mes-texte" name="texte" rows="3" maxlength="300" required placeholder="En deux ou trois phrases."${desc('texte')}>${esc(brouillon.texte)}</textarea></div>
      <div class="btns champ-large"><button type="submit" class="btn btn-plein">${ico('fusee')}Ajouter au musée</button></div>
    </form></section>`;
}
main.addEventListener('input', e => {
  const f = e.target.form; if (!f || f.id !== 'form-mes') return;
  brouillon[e.target.name] = e.target.value;
});
main.addEventListener('submit', e => {
  if (e.target.id !== 'form-mes') return;
  e.preventDefault();
  const f = e.target, titre = f.titre.value.trim(), texte = f.texte.value.trim();
  brouillon = { titre: f.titre.value, annee: f.annee.value, texte: f.texte.value, icone: f.icone.value };
  erreursMes = {};
  if (!titre) erreursMes.titre = 'Donne un titre à ta réussite.';
  if (!texte) erreursMes.texte = 'Explique en une phrase ce qui change.';
  if (erreursMes.titre || erreursMes.texte) {
    rendre(false);
    main.querySelector(erreursMes.titre ? '#mes-titre' : '#mes-texte').focus();
    annoncer(Object.values(erreursMes).join(' '));
    return;
  }
  const o = { id: 'm' + Date.now(), titre, texte, annee: +f.annee.value, icone: PICTOS.some(p => p[0] === f.icone.value) ? f.icone.value : 'fusee' };
  mes.push(o); sauverMes();
  brouillon = { titre: '', annee: '2046', texte: '', icone: 'fusee' };
  rendre(false);
  const b = main.querySelector(`[data-suppr="${o.id}"]`); if (b) b.closest('article').scrollIntoView({ block: 'center', behavior: P.mouvement ? 'auto' : 'smooth' });
  main.querySelector('#titre-mes').setAttribute('tabindex', '-1'); main.querySelector('#titre-mes').focus({ preventScroll: true });
  annoncer(`« ${titre} » a rejoint l'aile du futur.`);
});
main.addEventListener('click', e => {
  const b = e.target.closest('[data-suppr]'); if (!b) return;
  const o = mes.find(x => x.id === b.dataset.suppr); if (!o) return;
  mes = mes.filter(x => x !== o); sauverMes(); rendre(false);
  const t = main.querySelector('#titre-mes'); t.setAttribute('tabindex', '-1'); t.focus();
  annoncer(`« ${o.titre} » a été retirée.`);
});

/* ---------- Musée en 3D ---------- */
let depuis3D = false;
function pageMusee3D() {
  const et = ETAPES();
  return { titre: 'Musée en 3D', html: `<div class="immersif" id="immersif">
    <div class="imm-scene" id="imm-scene"></div>
    <div class="imm-haut">
      <a class="imm-btn" href="#hall">← Quitter</a>
      <p class="imm-lieu" id="imm-lieu" aria-live="polite">Hall d'accueil</p>
      <canvas class="imm-carte" id="imm-carte" width="168" height="168" aria-hidden="true"></canvas>
    </div>
    <nav class="imm-salles" aria-label="Aller directement à une salle">
      <button type="button" class="imm-puce" data-aller="-1" style="--c:#fff"><span aria-hidden="true"></span>Hall</button>
      ${et.map((e, i) => `<button type="button" class="imm-puce" data-aller="${i}" style="--c:var(--vif-${e.id})"><span aria-hidden="true"></span>${esc(e.id === 'futur' ? 'Futur' : e.nom.split(' ')[0])}</button>`).join('')}
    </nav>
    <section class="imm-oeuvre" id="imm-oeuvre" hidden aria-live="polite" aria-label="Œuvre devant toi">
      <span class="imm-date" id="imm-date"></span><h2 id="imm-titre"></h2><p id="imm-texte"></p>
      <div class="btns"><button type="button" class="imm-btn imm-plein" data-imm="examiner">Examiner en 3D <kbd>R</kbd></button><button type="button" class="imm-btn" data-imm="lire">Écouter <kbd>L</kbd></button><button type="button" class="imm-btn" data-imm="ouvrir">Fiche <kbd>E</kbd></button></div>
    </section>
    <section class="imm-examen" id="imm-examen" hidden role="dialog" aria-modal="true" aria-labelledby="ex-titre">
      <div class="ex-scene" id="ex-scene"></div>
      <div class="ex-haut"><div><span class="imm-date" id="ex-date"></span><h2 id="ex-titre"></h2></div><button type="button" class="imm-btn" data-ex="fermer">Fermer <kbd>Échap</kbd></button></div>
      <div class="ex-bas">
        <p id="ex-texte"></p>
        <div class="btns">
          <button type="button" class="imm-btn" data-ex="gauche" aria-label="Tourner vers la gauche">↺</button>
          <button type="button" class="imm-btn" data-ex="auto" aria-pressed="true">Rotation auto</button>
          <button type="button" class="imm-btn" data-ex="droite" aria-label="Tourner vers la droite">↻</button>
          <button type="button" class="imm-btn" data-ex="moins" aria-label="Éloigner">−</button>
          <button type="button" class="imm-btn" data-ex="plus" aria-label="Rapprocher">+</button>
          <button type="button" class="imm-btn" data-imm="lire">Écouter</button>
        </div>
        <p class="ex-aide">Glisse pour tourner autour, molette ou + et − pour zoomer, flèches du clavier aussi.</p>
      </div>
    </section>
    <div class="imm-joy" id="imm-joy" aria-hidden="true"><span></span></div>
    <p class="imm-reprendre" id="imm-reprendre" hidden>Clique sur la scène pour regarder avec la souris. Échap pour libérer la souris.</p>
    <div class="imm-accueil" id="imm-accueil"><div class="imm-carte-accueil">
      <p class="surtitre">Visite libre</p>
      <h1 tabindex="-1">Entre dans le musée.</h1>
      <p>Un hall, six portes, six salles. Chaque innovation est exposée en 3D sur son socle : approche-toi pour lire son cartel, et examine-la sous tous les angles.</p>
      <ul class="imm-touches">
        <li><span><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> ou <kbd>↑</kbd><kbd>↓</kbd></span>Marcher</li>
        <li><span>Souris, <kbd>←</kbd><kbd>→</kbd></span>Regarder, tourner</li>
        <li><span><kbd>Maj</kbd></span>Marcher plus vite</li>
        <li><span><kbd>R</kbd></span>Examiner l'œuvre sous tous les angles</li>
        <li><span><kbd>E</kbd> · <kbd>L</kbd></span>Ouvrir la fiche · Écouter</li>
        <li class="tactile"><span>Joystick, glisser</span>Sur téléphone : marcher, regarder</li>
      </ul>
      <p class="imm-erreur" id="imm-erreur" hidden>Ton navigateur ne peut pas afficher la 3D. Le musée classique contient exactement les mêmes œuvres.</p>
      <div class="btns"><button type="button" class="btn btn-plein" id="imm-entrer" disabled>Chargement du musée…</button><a class="lien" href="#hall">Préférer le musée classique <span aria-hidden="true">›</span></a></div>
    </div></div>
  </div>` };
}
let ctrl3D = null, examen = null;
function examiner(o) {
  const z = main.querySelector('#imm-examen'); if (!z || !window.Modeles) return;
  if (document.pointerLockElement) document.exitPointerLock();
  fermerExamen(true);
  const c = o.salle || 'futur';
  examen = Modeles.visionneuse(main.querySelector('#ex-scene'), o.id, { zoom: true, couleur: getComputedStyle(document.documentElement).getPropertyValue('--vif-' + c).trim() || '#fff', calme: () => !bouge(), surAuto: v => { const b = z.querySelector('[data-ex=auto]'); if (b) b.setAttribute('aria-pressed', String(v)); } });
  if (!examen) return;
  examen.oeuvre = o;
  z.querySelector('#ex-date').textContent = (o.date || o.annee) + (o.salle ? '' : ' · Fiction');
  z.querySelector('#ex-titre').textContent = o.titre;
  z.querySelector('#ex-texte').textContent = premiere(txt(o));
  z.querySelector('[data-ex=auto]').setAttribute('aria-pressed', 'true');
  z.hidden = false; z.querySelector('[data-ex=fermer]').focus();
  annoncer('Tu examines : ' + o.titre + '. Flèches pour tourner, Échap pour revenir.');
}
function fermerExamen(silence) {
  if (!examen) return;
  examen.fermer(); examen = null;
  const z = main.querySelector('#imm-examen'); if (z) { z.hidden = true; const s = z.querySelector('#ex-scene'); if (s) s.innerHTML = ''; }
  if (!silence) annoncer('Retour dans la salle.');
}
document.addEventListener('keydown', e => {
  if (!examen) return;
  const k = e.key;
  if (k === 'Escape') { e.preventDefault(); fermerExamen(); }
  else if (k === 'ArrowLeft') { e.preventDefault(); examen.tourner(-.3); }
  else if (k === 'ArrowRight') { e.preventDefault(); examen.tourner(.3); }
  else if (k === 'ArrowUp') { e.preventDefault(); examen.pencher(.15); }
  else if (k === 'ArrowDown') { e.preventDefault(); examen.pencher(-.15); }
  else if (k === '+' || k === '=') examen.zoomer(.85);
  else if (k === '-') examen.zoomer(1.18);
}, true);
function lancer3D() {
  const zone = main.querySelector('#imm-scene'); if (!zone) return;
  const ent = main.querySelector('#imm-entrer');
  const echec = () => { main.querySelector('#imm-erreur').hidden = false; ent.textContent = 'Indisponible'; };
  charger3D().then(() => window.Musee3D || new Promise((ok, ko) => { const e = document.createElement('script'); e.src = 'musee3d.js'; e.onload = ok; e.onerror = ko; document.body.appendChild(e); }))
    .then(() => document.fonts ? Promise.race([document.fonts.load('700 40px "Atkinson Hyperlegible"'), new Promise(r => setTimeout(r, 1500))]) : 0)
    .then(() => {
      if (!main.contains(zone) || !window.Musee3D || !window.Modeles) return echec();
      const et = ETAPES(), accueil = main.querySelector('#imm-accueil');
      ctrl3D = window.Musee3D.monter(zone, {
        salles: et.map(e => ({ ...e, oeuvres: e.os })), txt,
        mouvement: bouge,
        verrouPossible: () => accueil.hidden,
        verrou: v => { const r = main.querySelector('#imm-reprendre'); if (r) r.hidden = v || !matchMedia('(pointer:fine)').matches || !accueil.hidden ? true : false; },
        carte: main.querySelector('#imm-carte'), joystick: main.querySelector('#imm-joy'),
        lieu: i => { const nom = i < 0 ? "Hall d'accueil" : (et[i].id === 'futur' ? 'Aile du futur, fiction' : 'Salle ' + et[i].nom); const l = main.querySelector('#imm-lieu'); if (l) l.textContent = nom; main.querySelectorAll('[data-aller]').forEach(b => b.setAttribute('aria-current', String(+b.dataset.aller === i))); },
        proche: o => {
          const z = main.querySelector('#imm-oeuvre'); if (!z) return;
          z.hidden = !o; z.oeuvre = o;
          if (o) { main.querySelector('#imm-date').textContent = (o.date || o.annee) + (o.salle ? '' : ' · Fiction'); main.querySelector('#imm-titre').textContent = o.titre; main.querySelector('#imm-texte').textContent = premiere(txt(o)); }
        },
        ouvrir: o => { depuis3D = true; if (document.pointerLockElement) document.exitPointerLock(); stopVoix(); location.hash = 'oeuvre-' + o.id; },
        pause: () => !!examen,
        examiner: o => examiner(o),
        lire: o => parler(`${o.titre}. ${o.date || o.annee}. ${o.salle ? '' : 'Fiction. '}${txt(o)}`, null, 'imm')
      });
      if (!ctrl3D) return echec();
      ent.disabled = false; ent.textContent = 'Entrer';
    }).catch(echec);
}
main.addEventListener('click', e => {
  if (e.target.closest('#imm-entrer')) {
    const acc = main.querySelector('#imm-accueil'); acc.hidden = true;
    if (matchMedia('(pointer:fine)').matches && ctrl3D && ctrl3D.canvas.requestPointerLock) { const p = ctrl3D.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); }
    main.querySelector('#imm-lieu').focus?.();
    annoncer("Tu es dans le hall d'accueil. Utilise les flèches pour marcher, ou les boutons de salle.");
    return;
  }
  const b = e.target.closest('[data-aller]');
  if (b && ctrl3D) { ctrl3D.aller(+b.dataset.aller); main.querySelector('#imm-accueil').hidden = true; return; }
  const x = e.target.closest('[data-ex]');
  if (x && examen) { const k = x.dataset.ex; if (k === 'fermer') fermerExamen(); else if (k === 'gauche') examen.tourner(-Math.PI / 4); else if (k === 'droite') examen.tourner(Math.PI / 4); else if (k === 'plus') examen.zoomer(.8); else if (k === 'moins') examen.zoomer(1.25); else x.setAttribute('aria-pressed', String(examen.basculer())); return; }
  const c = e.target.closest('[data-imm]');
  if (c) { const o = examen ? examen.oeuvre : main.querySelector('#imm-oeuvre').oeuvre; if (!o) return; if (c.dataset.imm === 'examiner') { examiner(o); return; } if (c.dataset.imm === 'lire') parler(`${o.titre}. ${txt(o)}`, null, 'imm'); else { depuis3D = true; stopVoix(); location.hash = 'oeuvre-' + o.id; } }
});

/* ---------- Exposition éphémère : une nuit seulement ---------- */
let minuteur = null;
const deux = n => String(n).padStart(2, '0');
function texteCompte() {
  const r = new Date(M.ephemere.fin) - Date.now();
  if (r <= 0) return "L'exposition a fermé au lever du soleil, le 4 décembre 2026 à 8 h 01. Elle reste visible en archive.";
  const s = Math.floor(r / 1000), j = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  return `Fermeture au lever du soleil, dans ${j ? j + ' j ' : ''}${h} h ${deux(m)} min ${deux(s % 60)} s`;
}
function pageEphemere() {
  const E = M.ephemere, os = E.oeuvres.map(trouve).filter(Boolean).sort((a, b) => a.annee - b.annee);
  textesALire['ephemere'] = `Exposition éphémère : ${E.titre}. ${E.intro} ` + os.map(o => `${o.date}. ${o.titre}.`).join(' ');
  return {
    titre: 'Exposition éphémère',
    html: `<div class="eph-tete" style="${cvar('insolite')}"><div class="wrap">
      <p class="fil"><a href="#hall">Hall</a> / Exposition éphémère</p>
      <p class="surtitre">Exposition éphémère · une seule nuit</p>
      <h1 tabindex="-1">${esc(E.titre)}</h1>
      <p>${esc(E.intro)}</p>
      <p class="compte" id="eph-compte">${texteCompte()}</p>
      <div class="btns">${boutonLire('ephemere')}</div>
    </div></div>
    <div class="wrap">
      <ul class="cartels eph-cartels">${os.map(o => cartel(o)).join('')}</ul>
      <section class="lettre" aria-labelledby="titre-lettre" style="${cvar('futur')}">
        <span class="badge-fiction">Fiction</span>
        <h2 id="titre-lettre">Lettre de 2046 aux Nuitudiants</h2>
        <p>Nuitudiantes, Nuitudiants de 2026,</p>
        <p>Je vous écris depuis 2046. D'ici, je vois ce que vous ne voyez pas encore : beaucoup des réussites de ce musée ont commencé petit. Un ruban adhésif. Un jeu vidéo. Une équipe qui ne voulait pas abandonner.</p>
        <p>Les innovations de demain seront peut-être les vôtres. Faites-les ouvertes, accessibles, et ensemble.</p>
        <p class="signe">Une visiteuse du musée, en 2046.</p>
      </section>
    </div>`
  };
}
function lancerMinuteur() {
  clearInterval(minuteur);
  minuteur = setInterval(() => { const c = main.querySelector('#eph-compte'); if (!c) { clearInterval(minuteur); return; } c.textContent = texteCompte(); }, 1000);
}

function pageSources() {
  const n = M.oeuvres.reduce((a, o) => a + o.sources.length, 0);
  return {
    titre: 'Sources',
    html: `<div class="wrap page-texte"><h1 tabindex="-1">Sources et méthode</h1>
      <p>Les ${M.oeuvres.length} œuvres réelles s'appuient sur ${n} sources. Nous avons privilégié les organismes officiels : ONU, OMS, agences spatiales, prix Nobel, agences du médicament. Les œuvres de 2027 à 2046 sont des fictions et sont marquées comme telles partout.</p>
      <h2>Accessibilité</h2>
      <p>Le musée se parcourt entièrement au clavier. Le texte peut être agrandi, les couleurs passées en contraste fort, les textes réécrits en langage simple et lus à voix haute. La police Atkinson Hyperlegible a été conçue par le Braille Institute pour les personnes malvoyantes. Aucune information ne passe par la couleur seule : la fiction est toujours rayée et nommée.</p>
      ${[...M.salles, ...(M.collections || [])].map(s => `<h2>${esc(nomLieu(s))}</h2><ol class="liste-sources">${parSalle(s.id).map(o => `<li><a href="#oeuvre-${o.id}"><strong>${esc(o.titre)}</strong></a> (${esc(o.date)})<br>${o.sources.map(x => `<a href="${esc(x.url)}" rel="noopener" target="_blank">${esc(x.nom)}</a>`).join(' ; ')}</li>`).join('')}</ol>`).join('')}
      </div>`
  };
}


let Q = { i: 0, score: 0, rep: null };
function pageQuiz() {
  const n = M.quiz.length;
  if (Q.i >= n) {
    textesALire['quiz'] = `Quiz terminé. Tu as ${Q.score} bonnes réponses sur ${n}.`;
    return { titre: 'Quiz, résultat', html: `<div class="wrap page-texte"><div class="etape-carte quiz">
      <p class="fil">Quiz de fin de visite</p><h1 tabindex="-1">${Q.score} sur ${n}</h1>
      <p class="texte">${Q.score === n ? 'Parfait. Tu connais le musée par cœur.' : Q.score >= n / 2 ? 'Bravo, belle visite.' : 'Pas mal. Fais un tour dans les salles et retente ta chance.'}</p>
      <div class="btns"><button type="button" class="btn btn-plein" data-quiz="rejouer">Rejouer</button><a class="btn" href="#hall">Retour au hall</a></div></div></div>` };
  }
  const q = M.quiz[Q.i], o = trouve(q.oeuvre), c = o.salle;
  const rep = Q.rep;
  textesALire['quiz'] = `Question ${Q.i + 1}. ${q.q} ` + q.choix.map((x, j) => `Réponse ${j + 1} : ${x}.`).join(' ');
  return { titre: 'Quiz, question ' + (Q.i + 1), html: `<div class="wrap page-texte"><div class="etape-carte quiz" style="${cvar(c)}">
    <div class="progression" aria-hidden="true">${M.quiz.map((_, j) => `<i class="${j < Q.i + (rep !== null ? 1 : 0) ? 'ok' : ''}"></i>`).join('')}</div>
    <p class="fil">Quiz de fin de visite, question ${Q.i + 1} sur ${n}</p>
    <form id="form-quiz"><fieldset ${rep !== null ? 'disabled' : ''}><legend><h1 tabindex="-1">${esc(q.q)}</h1></legend>
      <div class="choix">${q.choix.map((x, j) => `<label class="choix-l ${rep !== null && j === q.bon ? 'bon' : ''} ${rep === j && j !== q.bon ? 'faux' : ''}"><input type="radio" name="rq" value="${j}" ${rep === j ? 'checked' : ''}><span>${esc(x)}</span>${rep !== null && j === q.bon ? '<b>Bonne réponse</b>' : ''}${rep === j && j !== q.bon ? '<b>Ta réponse</b>' : ''}</label>`).join('')}</div></fieldset>
      <p class="erreur" id="erreur-quiz" hidden>Choisis une réponse avant de valider.</p>
      ${rep === null ? `<div class="btns">${boutonLire('quiz')}<button type="submit" class="btn btn-plein">Valider</button></div>` : ''}
    </form>
    <div id="retour-quiz" aria-live="polite">${rep !== null ? `<p class="texte"><strong>${rep === q.bon ? 'Bravo !' : 'Raté.'}</strong> ${esc(premiere(txt(o)))}</p>
      <div class="btns"><a class="btn" href="#oeuvre-${o.id}">Revoir l'œuvre</a><button type="button" class="btn btn-plein" data-quiz="suite">${Q.i + 1 < n ? 'Question suivante' : 'Voir mon score'}</button></div>` : ''}</div>
    </div></div>` };
}
main.addEventListener('change', e => { if (e.target.name === 'rq') { const er = main.querySelector('#erreur-quiz'); if (er) er.hidden = true; } });
main.addEventListener('submit', e => {
  if (e.target.id !== 'form-quiz') return;
  e.preventDefault();
  const v = e.target.querySelector('input[name=rq]:checked');
  if (!v) {
    const er = main.querySelector('#erreur-quiz'); er.hidden = false;
    main.querySelector('input[name=rq]').focus(); annoncer('Choisis une réponse.'); return;
  }
  Q.rep = +v.value; if (Q.rep === M.quiz[Q.i].bon) { Q.score++; C.gagner(2, 'bonne réponse au quiz'); }
  if (Q.i + 1 === M.quiz.length) setTimeout(() => C.gagner(5, 'quiz terminé', 'quiz-fini'), 1500);
  rendre(false);
  const b = main.querySelector('[data-quiz=suite]'); if (b) b.focus();
});
main.addEventListener('click', e => {
  const b = e.target.closest('[data-quiz]'); if (!b) return;
  if (b.dataset.quiz === 'rejouer') Q = { i: 0, score: 0, rep: null }; else { Q.i++; Q.rep = null; }
  stopVoix(); rendre(false);
  const t = main.querySelector('h1'); if (t) t.focus();
  annoncer(document.title.split(' | ')[0]);
});

/* ---------- 3D ---------- */
/* three.js (600 Ko) n'est chargé qu'à la première page qui montre une sculpture. */
let chargement3D = null;
function charger3D() {
  if (!chargement3D) {
    const un = src => new Promise((ok, ko) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = ko; document.body.appendChild(e); });
    chargement3D = un('lib/three.min.js').then(() => un('lib/SVGLoader.js')).then(() => Promise.all([un('sculpture.js'), un('modeles.js')])).catch(() => {});
  }
  return chargement3D;
}
function troisD() {
  const S = window.Sculpture;
  if (!S) {
    if (main.querySelector('[data-ic]')) { const h = location.hash; charger3D().then(() => { if (window.Sculpture && location.hash === h) troisD(); }); }
    return;
  }
  const t = main.querySelector('.tableau[data-ic]');
  if (vis3D) { vis3D.fermer(); vis3D = null; }
  if (t && t.dataset.id && window.Modeles && Modeles.a(t.dataset.id)) {
    S.demonter(); scene3D = null;
    t.querySelectorAll('svg').forEach(x => x.remove()); t.classList.add('en-3d');
    vis3D = Modeles.visionneuse(t, t.dataset.id, { couleur: getComputedStyle(t).color || '#fff', calme: () => !bouge(), surAuto: majPause });
    if (vis3D) { const c = main.querySelector('.commandes-3d'); if (c) c.hidden = false; majPause(); }
  } else if (t) {
    S.demonter();
    scene3D = S.monter(t, t.dataset.ic, { oscille: t.classList.contains('scene-hall') });
    if (scene3D) {
      const c = main.querySelector('.commandes-3d'); if (c) c.hidden = false;
      majPause();
    }
  } else { S.demonter(); scene3D = null; }
  requestAnimationFrame(() => { S.vignettes(main); vignettesModeles(); });
}

/* Vignettes des cartes : vrais modèles 3D, une image par image d'écran pour ne pas bloquer la page */
function vignettesModeles() {
  if (!window.Modeles) return;
  const els = [...main.querySelectorAll('[data-id]:not(.tableau)')].filter(el => Modeles.a(el.dataset.id));
  const suite = () => {
    const el = els.shift(); if (!el) return;
    if (document.contains(el)) {
      try {
        const url = Modeles.vignette(el.dataset.id, getComputedStyle(el).color);
        if (url) { let img = el.querySelector('img.vignette'); if (!img) { img = document.createElement('img'); img.className = 'vignette'; img.alt = ''; el.prepend(img); } img.src = url; el.classList.add('en-3d', 'modele'); }
      } catch (e) { return; }
    }
    requestAnimationFrame(suite);
  };
  requestAnimationFrame(suite);
}
function majPause() { const b = main.querySelector('[data-3d=pause]'); if (b) { const on = vis3D ? vis3D.auto : window.Sculpture.enRotation(); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? 'Arrêter la rotation' : 'Lancer la rotation'; } }
main.addEventListener('click', e => {
  const b = e.target.closest('[data-3d]'); if (!b) return;
  const S = window.Sculpture, k = b.dataset['3d'];
  if (vis3D) { if (k === 'gauche') vis3D.tourner(-Math.PI / 4); else if (k === 'droite') vis3D.tourner(Math.PI / 4); else vis3D.basculer(); majPause(); return; }
  if (k === 'gauche') S.tourner(-Math.PI / 4); else if (k === 'droite') S.tourner(Math.PI / 4); else { S.basculer(); majPause(); }
});

/* ---------- Routeur ---------- */
let derniere = '';
function rendre(focus = true) {
  const h = (location.hash || '#hall').slice(1);
  let p = null, nav = h;
  textesALire = {};
  if (h === 'hall' || h === '' || h === 'contenu') { p = pageHall(); nav = 'hall'; }
  else if (h.startsWith('salle-') && h !== 'salle-insolite') { p = pageSalle(h.slice(6)); nav = ''; }
  else if (h.startsWith('oeuvre-')) { p = pageOeuvre(h.slice(7)); nav = ''; }
  else if (h === 'frise') p = pageFrise();
  else if (h === 'visite' || h.startsWith('visite-')) { p = pageVisite(+h.split('-')[1] || 1); nav = 'visite'; }
  else if (h === 'futur') p = pageFutur();
  else if (h === 'sources') p = pageSources();
  else if (h === 'musee-3d') p = pageMusee3D();
  else if (h === 'insolite') { p = pageSalle('insolite'); nav = 'insolite'; }
  else if (h === 'salle-insolite') { p = pageSalle('insolite'); nav = 'insolite'; }
  else if (h === 'ephemere') p = pageEphemere();
  else if (h === 'quiz') { if (derniere !== 'quiz') Q = { i: 0, score: 0, rep: null }; p = pageQuiz(); }
  else if (h === 'table') p = C.pageTable();
  else if (h === 'copilote') p = Copilote.pageDoc();
  else if (h === 'boutique') { p = Boutique.pageBoutique(); nav = 'boutique'; }
  else if (h.startsWith('produit-')) { p = Boutique.pageProduit(h.slice(8)); nav = 'boutique'; }
  else if (h === 'casser') { p = pageHall(); nav = 'hall'; }
  if (!p) { p = C.page404(); nav = ''; }
  if (p.lire) Object.assign(textesALire, p.lire);
  if (h === 'contenu') { main.focus(); return; }
  main.innerHTML = p.html;
  document.title = p.titre + ' | Musée des réussites';
  document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav === nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.documentElement.classList.toggle('plein-ecran', h === 'musee-3d');
  fermerExamen(true);
  if (h !== 'musee-3d') { ctrl3D = null; if (window.Musee3D) window.Musee3D.demonter(); if (!h.startsWith('oeuvre-')) depuis3D = false; }
  majBoutonsVoix();
  scene3D = null;
  troisD();
  initHall();
  revelations();
  if (h === 'musee-3d') lancer3D();
  if (h === 'ephemere') lancerMinuteur();
  if (h === 'table') C.apres();
  if (h === 'casser') { history.replaceState(null, '', '#hall'); derniere = 'hall'; setTimeout(() => Casse.lancer(), 900); }
  if (focus && derniere !== h) {
    if (enLecture && !(nav === 'visite' && auto)) stopVoix();
    window.scrollTo(0, 0);
    const t = main.querySelector('h1'); if (t) t.focus({ preventScroll: true });
    annoncer(p.titre);
    if (nav === 'visite' && auto) lireEtape();
    recompenser(h);
  }
  derniere = h;
}
/* Jetons de mémoire gagnés en visitant (une seule fois par découverte), et signal d'intérêt pour l'IA */
function recompenser(h) {
  const o = h.startsWith('oeuvre-') && trouve(h.slice(7));
  setTimeout(() => {
    if (o) { if (o.salle) IA.signal(o.id, 1); C.gagner(o.salle ? 1 : 3, o.salle ? 'nouvelle œuvre découverte' : 'souvenir du futur sauvé', 'vu-' + o.id); }
    else if (h === 'visite-' + M.visite.length) C.gagner(5, 'visite guidée terminée', 'visite-fin');
    else if (h === 'frise') C.gagner(2, 'galerie de la frise visitée', 'frise');
    else if (h === 'musee-3d') C.gagner(2, 'entrée dans le musée 3D', 'musee-3d');
    else if (h.startsWith('produit-') && Boutique.trouve(h.slice(8))) C.gagner(2, 'fiche caméléon découverte', 'boutique-' + h.slice(8));
  }, 1200);
}
window.addEventListener('hashchange', () => { if (dlg.open) dlg.close(); rendre(true); });
main.addEventListener('click', e => { if (e.target.closest('[data-ouvre-mnemo]')) $('#btn-mnemo').click(); });
IA.charger(M.oeuvres);
Casse.installer({ bouge, annoncer, voir, trouve, son: t => C.son(t), gagner: (...a) => C.gagner(...a), majHall: () => rendre(false) });
document.getElementById('btn-casse').addEventListener('click', () => Casse.lancer());
Boutique.installer({ main, rendre, annoncer, boutonLire });
Copilote.installer({ M, esc, ico, premiere, salle, annoncer, sansIA: () => P.sansIA });
/* Bouton « Demander à Mnémo », sur toutes les pages : ouvre le copilote dans une fenêtre
   (dans le hall et sur la page du copilote, il amène simplement au copilote déjà affiché). */
const dlg = $('#dlg-mnemo');
$('#btn-mnemo').addEventListener('click', () => {
  const ici = main.querySelector('[data-cp]');
  if (ici) { ici.scrollIntoView({ behavior: bouge() ? 'smooth' : 'auto', block: 'center' }); ici.querySelector('input').focus({ preventScroll: true }); return; }
  $('#dlg-mnemo-corps').innerHTML = Copilote.bloc(true);
  dlg.showModal(); dlg.querySelector('input').focus();
});
$('#dlg-mnemo-fermer').addEventListener('click', () => dlg.close());
dlg.addEventListener('close', () => { $('#dlg-mnemo-corps').innerHTML = ''; $('#btn-mnemo').focus(); });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
C = Casino.installer({ M, esc, ico, trouve, tous, cvar, txt, premiere, vus, voir, annoncer, parler, bouge, salle, nomLieu, main, rendre, troisD, sonsActifs: () => P.sons });
document.querySelectorAll('[data-i]').forEach(g => g.innerHTML = I[g.dataset.i] || '');
appliquer();
rendre(false);
}
