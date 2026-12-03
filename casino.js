/* La Table du Temps : le défi « All in sur l'expérience utilisateur ».
   Jetons de mémoire (gagnés en visitant), roulette guidée par l'IA, duel « Avant ou après ? » contre
   Ada, la croupière qui bluffe, sons, page « Rien ne va plus » et quelques surprises.
   Aucun argent réel : les jetons ne s'achètent pas et ne valent rien hors du musée.
   app.js appelle Casino.installer(outils) au démarrage et reçoit les pages et les fonctions utiles. */
window.Casino = (() => {
  /* Roue européenne : ordre réel des 37 cases, et numéros rouges */
  const ORDRE = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const ROUGES = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const PAS = 360 / 37;

  function installer(h) {
    const { M, esc, ico, trouve, tous, cvar, txt, premiere, vus, voir, annoncer, parler, bouge, salle, nomLieu, main } = h;
    const IA = window.IA;
    /* Les 36 œuvres réelles, dans l'ordre des années, deviennent les numéros 1 à 36. Le zéro, c'est l'aile du futur. */
    const NUM = tous();
    const numero = id => NUM.findIndex(o => o.id === id) + 1;
    const GROUPES = [...M.salles, ...(M.collections || [])];

    /* ---------- Jetons de mémoire ---------- */
    let J = { n: 10, recus: {}, oeufs: {} };
    try { J = { ...J, ...JSON.parse(localStorage.getItem('musee-jetons') || '{}') }; } catch (e) {}
    const garder = () => { try { localStorage.setItem('musee-jetons', JSON.stringify(J)); } catch (e) {} };
    function majCompteur(delta) {
      const c = document.getElementById('nb-jetons'); if (!c) return;
      c.textContent = J.n;
      const a = document.getElementById('jetons');
      if (a) { a.setAttribute('aria-label', `${J.n} jetons de mémoire. Aller à la Table du Temps`); if (delta && bouge()) { a.classList.remove('bump'); void a.offsetWidth; a.classList.add('bump'); } }
    }
    /* cle : pour ne gagner qu'une seule fois (par exemple la première visite d'une œuvre) */
    function gagner(n, raison, cle) {
      if (cle) { if (J.recus[cle]) return false; J.recus[cle] = 1; }
      J.n = Math.max(0, J.n + n); garder(); majCompteur(n);
      if (n > 0) { son('jeton'); annoncer(`+${n} jeton${n > 1 ? 's' : ''} de mémoire : ${raison}. Tu en as ${J.n}.`); }
      return true;
    }
    const miser = n => { if (n > J.n) return false; J.n -= n; garder(); majCompteur(-n); return true; };

    /* ---------- Sons (Web Audio, synthétisés : aucun fichier) ---------- */
    let ac = null;
    function son(type) {
      if (!h.sonsActifs()) return;
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      const t = ac.currentTime, bip = (f, d, at = 0, v = .12, forme = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = forme; o.frequency.value = f; g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(v, t + at + .005); g.gain.exponentialRampToValueAtTime(.0001, t + at + d); o.connect(g).connect(ac.destination); o.start(t + at); o.stop(t + at + d + .02); };
      if (type === 'jeton') { bip(2200, .08, 0, .08, 'triangle'); bip(3100, .1, .05, .06, 'triangle'); }
      else if (type === 'tic') bip(1400, .025, 0, .05, 'square');
      else if (type === 'gagne') [523, 659, 784, 1047].forEach((f, i) => bip(f, .22, i * .09, .1, 'triangle'));
      else if (type === 'perdu') { bip(330, .25, 0, .08, 'sawtooth'); bip(247, .35, .15, .07, 'sawtooth'); }
      else if (type === 'jackpot') [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => bip(f, .18, i * .07, .1, 'square'));
      else if (type === 'carte') bip(600, .06, 0, .05, 'triangle');
      else if (type === 'des') for (let i = 0; i < 5; i++) bip(800 + Math.random() * 900, .03, i * .05, .05, 'square');
    }

    /* ---------- La roue ---------- */
    const R = { mode: 'ia', mise: 1, pari: null, angle: 0, tourne: false, res: null, probas: null };
    const proba = () => R.probas || (R.probas = IA.probabilites(vus));
    const pCase = n => n === 0 ? 1 / 37 : (R.mode === 'ia' ? proba().pr[NUM[n - 1].id] : 1 / 37);
    function pPari(g) { let s = 0; NUM.forEach((o, i) => { if (o.salle === g) s += pCase(i + 1); }); return s; }
    const pct = x => (x * 100).toFixed(1).replace('.', ',') + ' %';

    function roueSVG() {
      const pol = (r, a) => { const t = (a - 90) * Math.PI / 180; return [(r * Math.cos(t)).toFixed(2), (r * Math.sin(t)).toFixed(2)]; };
      const secteur = (r1, r2, a1, a2) => { const [x1, y1] = pol(r2, a1), [x2, y2] = pol(r2, a2), [x3, y3] = pol(r1, a2), [x4, y4] = pol(r1, a1); return `M${x1} ${y1}A${r2} ${r2} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 0 0 ${x4} ${y4}Z`; };
      let s = '';
      ORDRE.forEach((n, i) => {
        const a1 = i * PAS - PAS / 2, a2 = a1 + PAS, o = n ? NUM[n - 1] : null;
        s += `<path d="${secteur(118, 188, a1, a2)}" class="case ${n === 0 ? 'zero' : ROUGES.has(n) ? 'rouge' : 'noire'}" data-n="${n}"/>`;
        s += `<path d="${secteur(104, 118, a1, a2)}" style="fill:var(--vif-${o ? o.salle : 'futur'})"/>`;
        s += `<path d="${secteur(190, 198, a1, a2)}" class="chaleur" data-h="${n}"/>`;
        const [x, y] = pol(168, i * PAS);
        s += `<text x="${x}" y="${y}" transform="rotate(${(i * PAS).toFixed(2)} ${x} ${y})" class="num">${n}</text>`;
        if (o) { const [ix, iy] = pol(140, i * PAS); s += `<g transform="translate(${ix} ${iy}) rotate(${(i * PAS).toFixed(2)}) translate(-8 -8) scale(.34)" class="mini ic">${window.ICONES[o.icone] || ''}</g>`; }
      });
      return `<svg viewBox="-205 -205 410 410" class="roue-svg" aria-hidden="true" focusable="false">
        <circle r="203" class="bord"/><g id="roue-g" style="transform:rotate(${R.angle}deg)">${s}
        <circle r="104" class="moyeu"/><circle r="70" class="moyeu2"/>
        <g class="croix">${[0, 90, 180, 270].map(a => `<rect x="-5" y="-66" width="10" height="56" rx="5" transform="rotate(${a})"/>`).join('')}<circle r="16"/></g></g>
        <path d="M0 -186 L-11 -207 L11 -207Z" class="pointeur"/></svg>`;
    }
    function majChaleur() {
      const zone = main.querySelector('.roue-svg'); if (!zone) return;
      const mx = Math.max(...NUM.map((_, i) => pCase(i + 1)));
      zone.querySelectorAll('.chaleur').forEach(p => { const n = +p.dataset.h; p.style.opacity = R.mode === 'ia' ? (n ? (pCase(n) / mx).toFixed(2) : .15) : 0; });
    }

    function panneauProbas() {
      const g = R.pari, ph = g ? 6 / 37 : 0, pi = g ? pPari(g) : 0;
      const top = NUM.map((o, i) => ({ o, p: pCase(i + 1) })).sort((a, b) => b.p - a.p).slice(0, 5);
      const int = IA.interets(5);
      return `
        ${g ? `<div class="chances">
          <p><strong>Tes chances sur « ${esc(nomLieu(salle(g)))} »</strong> (6 cases sur 37, gain 5 contre 1)</p>
          <div class="duo">
            <div class="${R.mode === 'honnete' ? 'actif' : ''}"><span>Roue honnête</span><b>${pct(ph)}</b><small>Espérance : ${(ph * 6 - 1 >= 0 ? '+' : '') + (ph * 6 - 1).toFixed(3).replace('.', ',')} jeton par jeton misé</small></div>
            <div class="${R.mode === 'ia' ? 'actif' : ''}"><span>Roue guidée par l'IA</span><b>${pct(pi)}</b><small>Espérance : ${(pi * 6 - 1 >= 0 ? '+' : '') + (pi * 6 - 1).toFixed(3).replace('.', ',')} jeton par jeton misé</small></div>
          </div>
          <p class="note">Sur une vraie roulette, le zéro fait perdre tout le monde : c'est l'avantage de la banque (2,7 %). Ici, le zéro te fait gagner un souvenir du futur.</p>
        </div>` : '<p class="note">Choisis une salle pour voir tes chances de gagner, calculées en direct.</p>'}
        ${R.mode === 'ia' ? `<div class="pipe">
          <p><strong>L'IA a pipé la roue pour toi.</strong> Les cases qui brillent au bord sont plus probables.</p>
          <ol class="top-ia">${top.map(({ o, p }) => `<li style="${cvar(o.salle)}"><span class="n">${numero(o.id)}</span><span class="t">${esc(o.titre)}<small>${esc(IA.pourquoi(o, vus).join(' · '))}</small></span><b>${pct(p)}</b></li>`).join('')}</ol>
          <p class="interets">${int.length ? 'Ce qui t\'intéresse, d\'après ta visite : ' + int.map(m => `<span>${esc(m)}</span>`).join('') : 'L\'IA ne te connaît pas encore : ouvre des œuvres ou réponds « Ça m\'intéresse » pour qu\'elle apprenne.'}</p>
        </div>` : '<p class="note">Roue honnête : chaque case a exactement 1 chance sur 37 (2,7 %). Compare avec la roue guidée par l\'IA.</p>'}`;
    }
    function majPanneau() { const p = main.querySelector('#probas'); if (p) p.innerHTML = panneauProbas(); majChaleur(); majMises(); }
    function majMises() {
      main.querySelectorAll('input[name=mise]').forEach(i => { i.disabled = +i.value > J.n; if (i.disabled && i.checked) { main.querySelector('input[name=mise][value="0"]').checked = true; R.mise = 0; } });
      const b = main.querySelector('#lancer'); if (b) b.textContent = R.mise ? `Lancer la roue, ${R.mise} jeton${R.mise > 1 ? 's' : ''}` : 'Lancer la roue, sans miser';
    }

    function tirer() {
      let x = Math.random(), n = 0;
      for (let k = 0; k <= 36; k++) { x -= pCase(k); if (x <= 0) { n = k; break; } }
      return n;
    }
    function lancer() {
      if (R.tourne) return;
      if (R.mise && !R.pari) { const e = main.querySelector('#err-pari'); if (e) e.hidden = false; annoncer('Choisis une salle pour ton pari, ou mise 0 jeton.'); main.querySelector('input[name=pari]').focus(); return; }
      if (R.mise && !miser(R.mise)) return;
      const n = tirer(), i = ORDRE.indexOf(n);
      R.tourne = true; R.res = null;
      main.querySelector('#resultat').innerHTML = '<p class="attente">Les jeux sont faits, rien ne va plus…</p>';
      const tours = bouge() ? 5 : 0, cible = -i * PAS + (Math.random() - .5) * PAS * .6;
      R.angle = R.angle - (R.angle % 360) - 360 * tours + cible - (R.angle % 360 > cible ? 0 : 0);
      const g = main.querySelector('#roue-g'), duree = bouge() ? 4200 : 0;
      g.style.transition = duree ? `transform ${duree}ms cubic-bezier(.12,.62,.08,1)` : 'none';
      g.style.transform = `rotate(${R.angle}deg)`;
      if (duree) { let t = 0; for (let k = 0; k < 34; k++) { t += 40 + k * k * 2.6; if (t > duree - 100) break; setTimeout(() => son('tic'), t); } }
      setTimeout(() => fin(n), duree + 80);
    }
    function fin(n) {
      R.tourne = false;
      const z = main.querySelector('#resultat'); if (!z) return;
      if (n === 0) {
        const reste = M.futur.filter(o => !vus.has(o.id));
        const f = reste.length ? reste[Math.floor(Math.random() * reste.length)] : M.futur[Math.floor(Math.random() * M.futur.length)];
        const neuf = !vus.has(f.id); voir(f.id);
        const tous6 = M.futur.every(o => vus.has(o.id));
        if (R.mise) gagner(R.mise * 6, 'le zéro rembourse six fois ta mise');
        gagner(neuf ? 10 : 3, neuf ? 'souvenir du futur sauvé' : 'souvenir du futur revu');
        son(tous6 && neuf ? 'jackpot' : 'gagne'); if (tous6 && neuf) confettis();
        z.innerHTML = `<div class="res res-zero" style="${cvar('futur')}"><p class="res-num zero">0</p><div>
          <p class="surtitre">Zéro : l'aile du futur${neuf ? ' · souvenir sauvé' : ''}</p>
          <h3>${esc(f.titre)} <span class="badge-fiction">Fiction</span></h3><p>${esc(txt(f))}</p>
          ${tous6 && neuf ? '<p class="jackpot">Jackpot ! Tous tes souvenirs du futur sont sauvés.</p>' : ''}
          <div class="btns"><a class="btn" href="#oeuvre-${f.id}">Voir l'œuvre</a></div></div></div>`;
        annoncer(`Zéro. Souvenir du futur : ${f.titre}.`);
      } else {
        const o = NUM[n - 1], gagne = R.mise && R.pari === o.salle;
        if (gagne) { gagner(R.mise * 6, 'pari gagné'); son('gagne'); } else if (R.mise) son('perdu'); else son('carte');
        R.res = o;
        z.innerHTML = `<div class="res" style="${cvar(o.salle)}">
          <div class="res-visuel" data-ic="${o.icone}" data-id="${o.id}" style="color:var(--vif-${o.salle})">${ico(o.icone)}<span class="res-num ${ROUGES.has(n) ? 'rouge' : 'noire'}">${n}</span></div>
          <div class="res-corps"><p class="surtitre">${esc(nomLieu(salle(o.salle)))} · ${esc(o.date)}</p>
          <h3>${esc(o.titre)}</h3><p>${esc(premiere(txt(o)))}</p>
          ${R.mise ? `<p class="${gagne ? 'gain' : 'perte'}">${gagne ? `Gagné : +${R.mise * 6} jetons !` : `Perdu : ta mise de ${R.mise} jeton${R.mise > 1 ? 's' : ''} reste sur la table.`}</p>` : ''}
          <p class="raison">${R.mode === 'ia' ? 'Pourquoi l\'IA te l\'a proposée : ' + esc(IA.pourquoi(o, vus).join(', ')) + '.' : 'Tirée par la roue honnête, au hasard.'}</p>
          <div class="btns"><a class="btn btn-plein" href="#oeuvre-${o.id}">Ouvrir la fiche</a><button type="button" class="btn" data-c="aime" aria-pressed="false">${ico('coeur')}Ça m'intéresse</button><button type="button" class="btn" data-c="bof">Pas pour moi</button></div>
          </div></div>`;
        annoncer(`${n}, ${ROUGES.has(n) ? 'rouge' : 'noir'}. ${o.titre}. ${R.mise ? (gagne ? 'Pari gagné.' : 'Pari perdu.') : ''}`);
      }
      R.probas = null; majPanneau(); h.troisD();
    }

    /* ---------- Duel « Avant ou après ? » contre Ada ---------- */
    const DUEL = { p: null, c: null, rep: null, mise: 1 };
    const PHRASES = { avant: 'Je parie que c\'est arrivé avant.', apres: 'Je parie que c\'est arrivé après.' };
    const AIR = ['Fais-moi confiance.', 'C\'est évident, non ?', 'Je ne bluffe jamais… enfin, presque.', 'Les cartes ne mentent pas. Moi, parfois.', 'Je le sens bien, celle-là.'];
    function donne() {
      DUEL.p = IA.paire(NUM); DUEL.c = IA.croupier(DUEL.p); DUEL.rep = null;
      DUEL.air = AIR[Math.floor(Math.random() * AIR.length)];
    }
    function carte(o, cachee) {
      return `<div class="carte-jeu ${cachee ? 'cachee' : ''}" style="${cvar(o.salle)}"><div class="face">
        <span class="coin" aria-hidden="true">${ico(o.icone)}</span>
        <span class="annee">${cachee ? '?' : o.annee}</span>
        <span class="titre">${esc(o.titre)}</span><span class="lieu">${esc(nomLieu(salle(o.salle)))}</span></div></div>`;
    }
    function duelHTML() {
      if (!DUEL.p) donne();
      const { p, c, rep } = DUEL, E = IA.etat, fait = rep !== null;
      const juste = fait && rep === c.verite, contre = fait && rep !== c.dit;
      return `<div class="duel-table">
        <div class="cartes">${carte(p.a)}<span class="vs" aria-hidden="true">?</span>${carte(p.b, !fait)}</div>
        <div class="ada">
          <svg viewBox="0 0 64 64" class="ada-av" aria-hidden="true"><circle cx="32" cy="32" r="30" class="ada-jeton"/><circle cx="32" cy="32" r="21" class="ada-face"/><circle cx="25" cy="29" r="3.2" class="ada-oeil"/><circle cx="39" cy="29" r="3.2" class="ada-oeil ${fait && c.bluff ? 'clin' : ''}"/><path d="M24 39q8 ${fait && c.bluff ? 3 : 6} 16 0" class="ada-bouche"/></svg>
          <div class="bulle" aria-live="polite">${fait ? (c.bluff ? '<strong>J\'ai bluffé !</strong> ' + (contre ? 'Bien vu, tu m\'as démasquée.' : 'Tu m\'as crue…') : '<strong>J\'ai dit la vérité.</strong> ' + (contre ? 'Il fallait me croire !' : 'On fait une belle équipe.')) : `<strong>${PHRASES[c.dit]}</strong> ${esc(DUEL.air)}`}</div>
        </div>
        <p class="question">« ${esc(p.b.titre)} » est-il arrivé <strong>avant</strong> ou <strong>après</strong> « ${esc(p.a.titre)} » (${p.a.annee}) ?</p>
        ${fait ? `<div class="verdict ${juste ? 'gain' : 'perte'}" role="status"><strong>${juste ? 'Gagné' : 'Perdu'}</strong> : ${esc(p.b.titre)}, ${esc(p.b.date)}. ${juste ? (DUEL.mise ? `+${DUEL.mise * 2 + (c.bluff && contre ? 2 : 0)} jetons.` : '') : ''}${c.bluff && contre ? ' Bonus bluff démasqué : +2.' : ''}</div>
          <div class="btns"><button type="button" class="btn btn-plein" data-c="donne">Nouvelle donne</button><a class="btn" href="#oeuvre-${p.b.id}">Voir l'œuvre</a></div>` :
        `<div class="btns choix-duel" role="group" aria-label="Ta réponse"><button type="button" class="btn btn-plein" data-c="avant">← Avant</button><button type="button" class="btn btn-plein" data-c="apres">Après →</button></div>
          <fieldset class="mises mises-duel"><legend>Ta mise</legend>${[0, 1, 2, 5].map(v => `<label><input type="radio" name="mise-duel" value="${v}" ${DUEL.mise === v ? 'checked' : ''} ${v > J.n ? 'disabled' : ''}><span class="jeton-mise">${v}</span></label>`).join('')}</fieldset>`}
        <p class="stats-ada">Ton niveau : <strong>${E.elo}</strong> · écart choisi par l'IA : ${p.ecart} an${p.ecart > 1 ? 's' : ''} (environ ${Math.round(p.chance * 100)} % de chances pour toi) · Ada bluffe en ce moment environ <strong>${Math.round(c.taux * 100)} %</strong> du temps · bluffs démasqués : ${E.bluffs.demasques} sur ${E.bluffs.faits}.</p>
      </div>`;
    }
    function repondre(r) {
      if (DUEL.rep !== null) return;
      if (DUEL.mise && !miser(DUEL.mise)) DUEL.mise = 0;
      DUEL.rep = r; const { p, c } = DUEL, juste = r === c.verite, contre = r !== c.dit;
      IA.resultatDuel(p, juste);
      IA.bluffJoue(c.bluff, c.bluff && contre);
      if (juste) { gagner(DUEL.mise * 2 + (c.bluff && contre ? 2 : 0) || 1, c.bluff && contre ? 'bluff démasqué' : 'bonne réponse au duel'); son('gagne'); } else son('perdu');
      IA.signal(p.b.id, .5);
      const z = main.querySelector('#duel'); z.innerHTML = duelHTML();
      const b = z.querySelector('[data-c=donne]'); if (b) b.focus();
      annoncer(`${juste ? 'Gagné' : 'Perdu'}. ${p.b.titre} : ${p.b.date}. ${c.bluff ? 'Ada bluffait.' : 'Ada disait vrai.'}`);
    }

    /* ---------- Page ---------- */
    function pageTable() {
      R.probas = null;
      return {
        titre: 'La Table du Temps',
        html: `<div class="table-tete"><div class="wrap">
          <p class="fil"><a href="#hall">Hall</a> / La Table du Temps</p>
          <p class="surtitre">Casino du musée · aucun argent réel</p>
          <h1 tabindex="-1">Faites vos jeux.<span> Gagnez des souvenirs.</span></h1>
          <p class="chapo">Tes <strong>jetons de mémoire</strong> se gagnent en visitant : ouvrir une œuvre, réussir le quiz, gagner un duel. Ici, tu les mises pour découvrir le musée autrement. Une IA apprend ce qui t'intéresse et pipe la roue pour toi, en te montrant toujours pourquoi.</p>
          <div class="pile" aria-hidden="true">${'<i></i>'.repeat(Math.min(12, Math.max(1, Math.ceil(J.n / 5))))}</div>
          <p class="solde">Tu as <strong id="solde">${J.n}</strong> jetons de mémoire.</p>
        </div></div>
        <div class="wrap">
          <section class="jeu roulette" aria-labelledby="t-roue">
            <div class="jeu-tete"><h2 id="t-roue">La roulette des découvertes</h2><p>37 cases : les 36 œuvres réelles, numérotées de 1 (2006) à 36 (2026), et le zéro, l'aile du futur. La couleur intérieure indique la salle.</p></div>
            <div class="roue-grille">
              <div class="roue-zone">${roueSVG()}</div>
              <div class="roue-cmd">
                <fieldset class="seg-mode"><legend>La roue</legend>
                  <label><input type="radio" name="mode" value="ia" ${R.mode === 'ia' ? 'checked' : ''}><span>Guidée par l'IA</span></label>
                  <label><input type="radio" name="mode" value="honnete" ${R.mode === 'honnete' ? 'checked' : ''}><span>Honnête</span></label>
                </fieldset>
                <fieldset class="paris"><legend>Ton pari : la salle où la bille s'arrête</legend>
                  ${GROUPES.map(s => `<label style="${cvar(s.id)}"><input type="radio" name="pari" value="${s.id}" ${R.pari === s.id ? 'checked' : ''}><span><i aria-hidden="true"></i>${esc(s.nom)}</span></label>`).join('')}
                </fieldset>
                <p class="erreur" id="err-pari" hidden>Choisis une salle, ou mise 0 jeton.</p>
                <fieldset class="mises"><legend>Ta mise</legend>${[0, 1, 5, 10].map(v => `<label><input type="radio" name="mise" value="${v}" ${R.mise === v ? 'checked' : ''}><span class="jeton-mise">${v}</span></label>`).join('')}</fieldset>
                <button type="button" class="btn btn-plein btn-lancer" id="lancer" data-c="lancer">Lancer la roue</button>
                <div id="probas" class="probas"></div>
              </div>
            </div>
            <div id="resultat" class="resultat" aria-live="polite"></div>
          </section>

          <section class="jeu" aria-labelledby="t-duel">
            <div class="jeu-tete"><h2 id="t-duel">Avant ou après ? Duel contre Ada</h2><p>Ada, la croupière IA, choisit deux œuvres selon ton niveau et te donne son avis. Attention : elle bluffe, et d'autant plus que tu es en confiance. À toi de juger quand la croire.</p></div>
            <div id="duel">${duelHTML()}</div>
          </section>

          <section class="jeu ia-explique" aria-labelledby="t-ia">
            <details><summary><h2 id="t-ia">Comment l'IA décide</h2></summary>
              <ul>
                <li><strong>Comprendre les œuvres</strong> : chaque texte est transformé en liste de mots pondérés (TF-IDF). Deux œuvres qui partagent des mots rares se ressemblent (similarité cosinus).</li>
                <li><strong>Te connaître</strong> : chaque œuvre que tu ouvres, écoutes ou aimes enrichit ton profil. Rien ne quitte ton navigateur.</li>
                <li><strong>Choisir les salles</strong> : un « bandit manchot », l'algorithme qui porte le nom de la machine à sous (échantillonnage de Thompson). Il te propose surtout ce que tu aimes, mais garde une part d'exploration pour te faire découvrir le reste.</li>
                <li><strong>Régler la difficulté</strong> : un classement Elo, comme aux échecs, estime ton niveau. Ada choisit des dates plus proches quand tu progresses, pour viser environ 70 % de réussite.</li>
                <li><strong>Bluffer</strong> : Ada bluffe entre 10 % et 35 % du temps, plus souvent quand tes chances sont grandes.</li>
              </ul>
              <div class="prefs-ia">${IA.preferences(GROUPES.map(g => g.id)).map(x => `<div style="${cvar(x.id)}"><span>${esc(salle(x.id).nom)}</span><i style="--w:${Math.round(x.moyenne * 100)}%"></i><small>${Math.round(x.moyenne * 100)} %${x.essais ? '' : ' (pas encore de données)'}</small></div>`).join('')}</div>
              <button type="button" class="btn" data-c="oublier">Effacer ce que l'IA sait de moi</button>
            </details>
          </section>
        </div>`
      };
    }
    function apres() { /* appelée par app.js après l'affichage de la page */
      if (!main.querySelector('#roue-g')) return;
      majPanneau();
    }

    /* ---------- Rien ne va plus (page introuvable) ---------- */
    function page404() {
      return {
        titre: 'Rien ne va plus',
        html: `<div class="wrap rien"><div class="cartes-404" aria-hidden="true"><span class="c404">4<small>♠</small></span><span class="c404 jeton0">0</span><span class="c404 rouge">4<small>♥</small></span></div>
          <h1 tabindex="-1">Rien ne va plus.</h1>
          <p>Cette page n'existe pas, ou ce souvenir s'est déjà effacé. La banque ne gagne pas toujours : tu peux retenter ta chance.</p>
          <div class="btns"><button type="button" class="btn btn-plein" data-c="hasard">${ico('cible')}Une œuvre au hasard</button><a class="btn" href="#hall">Retour au hall</a><a class="btn" href="#table">La Table du Temps</a></div></div>`
      };
    }

    /* ---------- Mode hasard (bouton dé de l'en-tête) ---------- */
    function hasard() {
      son('des');
      const reste = NUM.filter(o => !vus.has(o.id)), l = reste.length ? reste : NUM;
      location.hash = 'oeuvre-' + l[Math.floor(Math.random() * l.length)].id;
    }

    /* ---------- Surprises ---------- */
    function confettis() {
      if (!bouge()) return;
      const c = document.createElement('div'); c.className = 'confettis'; c.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 40; i++) { const j = document.createElement('i'); j.style.left = Math.random() * 100 + '%'; j.style.animationDelay = Math.random() * .8 + 's'; j.style.setProperty('--c', ['#ff6b5e', '#4fd17a', '#9a9dff', '#3fd0e8', '#ffad4d', '#ff6fcf', '#ffd23d'][i % 7]); c.appendChild(j); }
      document.body.appendChild(c); setTimeout(() => c.remove(), 3200);
    }
    let frappe = '';
    const KONAMI = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a';
    let konami = [];
    document.addEventListener('keydown', e => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      frappe = (frappe + e.key).slice(-3);
      if (frappe === '777') {
        frappe = ''; son('jackpot'); confettis();
        if (gagner(77, 'jackpot secret 777', 'oeuf-777')) annoncer('Jackpot ! 777 : tu gagnes 77 jetons de mémoire.'); else annoncer('Jackpot… mais tu l\'as déjà touché une fois.');
      }
      konami = [...konami, e.key].slice(-10);
      if (konami.join(' ') === KONAMI) { document.documentElement.classList.toggle('neon'); son('jackpot'); annoncer(document.documentElement.classList.contains('neon') ? 'Mode néon de Las Vegas activé.' : 'Mode néon désactivé.'); }
    });
    console.log('%c♠ ♥ Les jeux sont faits ♦ ♣%c\nTape 777 sur le site, ou le code Konami.', 'font:700 16px sans-serif;color:#ffd23d', 'color:inherit');

    /* ---------- Clics ---------- */
    main.addEventListener('change', e => {
      const t = e.target;
      if (t.name === 'mode') { R.mode = t.value; R.probas = null; majPanneau(); annoncer(R.mode === 'ia' ? 'Roue guidée par l\'IA.' : 'Roue honnête : chaque case a une chance sur 37.'); }
      else if (t.name === 'pari') { R.pari = t.value; const er = main.querySelector('#err-pari'); if (er) er.hidden = true; majPanneau(); son('jeton'); }
      else if (t.name === 'mise') { R.mise = +t.value; majMises(); son('jeton'); }
      else if (t.name === 'mise-duel') { DUEL.mise = +t.value; son('jeton'); }
    });
    main.addEventListener('click', e => {
      const b = e.target.closest('[data-c]'); if (!b) return;
      const k = b.dataset.c;
      if (k === 'lancer') lancer();
      else if (k === 'aime' || k === 'bof') {
        if (!R.res) return;
        IA.signal(R.res.id, k === 'aime' ? 2 : -1); R.probas = null; majPanneau();
        b.closest('.btns').querySelectorAll('[data-c=aime],[data-c=bof]').forEach(x => { x.disabled = true; });
        b.setAttribute('aria-pressed', 'true');
        annoncer(k === 'aime' ? 'Noté. La roue va te proposer davantage d\'œuvres de ce genre.' : 'Noté. La roue va t\'en proposer moins.');
      }
      else if (k === 'avant' || k === 'apres') repondre(k);
      else if (k === 'donne') { donne(); son('carte'); const z = main.querySelector('#duel'); z.innerHTML = duelHTML(); const f = z.querySelector('[data-c=avant]'); if (f) f.focus(); annoncer('Nouvelle donne. ' + z.querySelector('.question').textContent + ' ' + z.querySelector('.bulle').textContent); }
      else if (k === 'oublier') { IA.oublier(); R.probas = null; h.rendre(false); annoncer('L\'IA a tout oublié de toi.'); }
      else if (k === 'hasard') hasard();
    });
    document.addEventListener('click', e => { if (e.target.closest('#btn-hasard')) hasard(); });

    majCompteur();
    return { pageTable, page404, apres, gagner, son, get jetons() { return J.n; } };
  }
  return { installer };
})();
