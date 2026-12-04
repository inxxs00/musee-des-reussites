/* Casse-musée : le défi « Casse-site ». Un casse-briques dont les briques sont les vrais éléments de la page
   (titres, textes, boutons, cartes, menu). Casser une œuvre libère son souvenir : il faut le rattraper avec la raquette.
   Rien n'est détruit pour de vrai : « Réparer le musée » remet tout en place.
   app.js appelle Casse.installer(outils) ; Casse.lancer() démarre une partie sur la page affichée. */
window.Casse = (() => {
  const CIBLES = '.casse-mot,h1,h2,h3,p,li,dt,dd,a.btn,button,a.lien,.nav a,.logo,img,.tableau,.cartel-oeuvre,.piece-nom,.piece-info,.puce,.pastille-salle,.surtitre,.date,label';
  let h = null, jeu = null;

  function installer(outils) { h = outils; }

  /* ---------- Les grands textes sont découpés mot par mot : chaque mot devient une brique ---------- */
  let decoupes = [];
  function decouper() {
    const H = innerHeight;
    document.querySelectorAll('main h1, main h2, main h3, main p, main li, main dd').forEach(el => {
      if (el.closest('a,button,label,.casse-ui') || el.querySelector('a,button,input,svg,img')) return;
      const r = el.getBoundingClientRect();
      if (r.width < 220 || r.bottom < 0 || r.top > H * .8 || el.textContent.trim().split(/\s+/).length < 3) return;
      decoupes.push({ el, html: el.innerHTML });
      const marche = n => [...n.childNodes].forEach(c => {
        if (c.nodeType === 3) {
          const f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(m => { if (!m) return; if (/^\s+$/.test(m)) f.appendChild(document.createTextNode(m)); else { const s = document.createElement('casse-m'); s.className = 'casse-mot'; s.textContent = m; f.appendChild(s); } });
          c.replaceWith(f);
        } else if (c.nodeType === 1) marche(c);
      });
      marche(el);
    });
  }
  function recoller() { decoupes.forEach(d => { d.el.innerHTML = d.html; }); decoupes = []; }

  /* ---------- Choisir les briques : éléments visibles, assez grands, sans brique à l'intérieur ---------- */
  function briques() {
    const W = innerWidth, H = innerHeight;
    decouper();
    let els = [...document.querySelectorAll(CIBLES)].filter(el => {
      if (el.closest('.casse-ui,#panneau-a11y,.evitement,.sr,[hidden]')) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 12 || r.bottom < 50 || r.top > H * .8 || r.right < 0 || r.left > W) return false;
      const st = getComputedStyle(el); return st.visibility !== 'hidden' && st.opacity !== '0';
    });
    els = els.filter(el => !els.some(o => o !== el && el.contains(o)));
    return els.slice(0, 260).map(el => {
      const r = el.getBoundingClientRect(), t = el.classList.contains('casse-mot') ? el.parentElement.closest('h1,h2,h3,p,li,dd').tagName : el.tagName;
      const pv = t === 'H1' ? 2 : (t === 'H2' || el.matches('.tableau,img')) ? 2 : 1;
      const porteur = el.closest('[data-id]') || (location.hash.startsWith('#oeuvre-') && t === 'H1' && !el.classList.contains('casse-mot') ? { dataset: { id: location.hash.slice(8) } } : null);
      return { el, x: r.left, y: r.top, w: r.width, h: r.height, pv, pv0: pv, id: porteur && porteur.dataset.id, vie: true,
        couleur: (c => c === 'rgba(0, 0, 0, 0)' ? '#ffd23d' : c)(getComputedStyle(el).color) };
    });
  }

  /* ---------- Débris : une copie de l'élément tombe, l'original devient invisible ---------- */
  function briser(b) {
    b.vie = false;
    const r = b.el.getBoundingClientRect(), st = getComputedStyle(b.el);
    if (h.bouge()) {
      const c = b.el.cloneNode(true);
      c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
      c.className += ' casse-debris'; c.setAttribute('aria-hidden', 'true');
      ['font', 'color', 'background', 'borderRadius', 'padding', 'textAlign', 'lineHeight', 'letterSpacing', 'border', 'boxShadow'].forEach(p => { c.style[p] = st[p]; });
      Object.assign(c.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', margin: 0, zIndex: 9997, pointerEvents: 'none', overflow: 'hidden' });
      document.body.appendChild(c);
      const dx = (Math.random() - .5) * 240, rot = (Math.random() - .5) * 140;
      c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${innerHeight - r.top + 80}px) rotate(${rot}deg)`, opacity: .2 }],
        { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.45,0,.9,.55)', fill: 'forwards' }).onfinish = () => c.remove();
    }
    b.el.classList.remove('casse-fissure');
    b.el.classList.add('casse-cassee');
  }

  /* ---------- Une partie ---------- */
  function lancer() {
    if (jeu || location.hash === '#musee-3d') return;
    const bs = briques();
    if (bs.length < 5) { recoller(); h.annoncer('Pas assez de choses à casser ici.'); return; }
    const W = innerWidth, H = innerHeight, petit = W < 640;
    const ui = document.createElement('div');
    ui.className = 'casse-ui';
    ui.innerHTML = `<canvas aria-hidden="true"></canvas>
      <div class="casse-hud"><span class="casse-titre">Casse-musée</span><span>Score <b data-k="score">0</b></span><span data-k="vies" aria-label="Vies">♥♥♥</span><span>Briques <b data-k="reste">${bs.length}</b></span><span data-k="souv" class="casse-souv">Souvenirs 0</span><button type="button" class="casse-quitter" data-casse="quitter">Quitter <kbd>Échap</kbd></button></div>
      <p class="casse-aide" data-k="aide">${petit ? 'Glisse le doigt pour bouger la raquette. Touche pour lancer.' : 'Souris ou flèches pour bouger la raquette. Clic ou Espace pour lancer.'} Casse une œuvre et rattrape son souvenir.</p>
      <div class="casse-fin" hidden role="dialog" aria-modal="true" aria-labelledby="casse-fin-t"></div>`;
    document.body.appendChild(ui);
    const cv = ui.querySelector('canvas'), ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
    const vit = Math.max(380, Math.min(620, H * .75));
    jeu = {
      ui, bs, W, H, score: 0, vies: 3, combo: 0, souv: 0, feu: 0, fini: false,
      raq: { x: W / 2, w: petit ? 110 : 150, y: H - (petit ? 70 : 46), h: 14, xxl: 0 },
      billes: [{ x: W / 2, y: H - 80, vx: 0, vy: 0, r: 8, colle: true }],
      chutes: [], parts: [], lache: new Set(), vit, touches: {}, t: performance.now(), secousse: 0
    };
    document.documentElement.classList.add('casse-en-jeu');
    h.son('carte'); h.annoncer('Casse-musée. ' + ui.querySelector('[data-k=aide]').textContent);
    const bloque = e => { if (jeu && !jeu.fini) e.preventDefault(); };
    jeu.bloque = bloque;
    addEventListener('wheel', bloque, { passive: false }); addEventListener('touchmove', bloque, { passive: false });
    ui.addEventListener('pointermove', e => { if (e.target.closest('button')) return; jeu.raq.x = e.clientX; });
    ui.addEventListener('pointerdown', e => { if (e.target.closest('button,.casse-fin')) return; jeu.raq.x = e.clientX; envoyer(); });
    ui.addEventListener('click', e => { const b = e.target.closest('[data-casse]'); if (!b) return; const k = b.dataset.casse; if (k === 'quitter') quitter(); else if (k === 'reparer') quitter(); else if (k === 'rejouer') { quitter(); setTimeout(lancer, 900); } });
    jeu.clavier = e => {
      if (!jeu) return;
      if (e.key === 'Escape') { e.preventDefault(); quitter(); return; }
      if (jeu.fini) return;
      if (['ArrowLeft', 'ArrowRight', ' ', 'ArrowUp', 'ArrowDown', 'PageDown', 'PageUp'].includes(e.key)) e.preventDefault();
      if (e.key === ' ' || e.key === 'ArrowUp') envoyer();
      jeu.touches[e.key] = e.type === 'keydown';
    };
    addEventListener('keydown', jeu.clavier); addEventListener('keyup', jeu.clavier);
    ui.querySelector('.casse-quitter').focus({ preventScroll: true });
    requestAnimationFrame(boucle);
  }

  function envoyer() {
    if (!jeu || jeu.fini) return;
    jeu.billes.forEach(b => { if (b.colle) { b.colle = false; const a = -Math.PI / 2 + (Math.random() - .5) * .6; b.vx = Math.cos(a) * jeu.vit; b.vy = Math.sin(a) * jeu.vit; } });
    const a = jeu.ui.querySelector('[data-k=aide]'); if (a) a.classList.add('cache');
  }

  /* ---------- Boucle ---------- */
  function boucle(t) {
    if (!jeu) return;
    const J = jeu, dt = Math.min(.033, (t - J.t) / 1000); J.t = t;
    if (!J.fini) maj(dt);
    dessiner();
    requestAnimationFrame(boucle);
  }
  function maj(dt) {
    const J = jeu, R = J.raq;
    if (J.touches.ArrowLeft) R.x -= 900 * dt;
    if (J.touches.ArrowRight) R.x += 900 * dt;
    const rw = R.w * (R.xxl > 0 ? 1.6 : 1); R.xxl -= dt; J.feu -= dt; J.secousse = Math.max(0, J.secousse - dt * 30);
    R.x = Math.max(rw / 2, Math.min(J.W - rw / 2, R.x));
    for (const b of J.billes) {
      if (b.colle) { b.x = R.x; b.y = R.y - b.r - 1; continue; }
      const pas = Math.ceil(Math.hypot(b.vx, b.vy) * dt / 4);
      for (let k = 0; k < pas; k++) {
        b.x += b.vx * dt / pas; b.y += b.vy * dt / pas;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
        if (b.x > J.W - b.r) { b.x = J.W - b.r; b.vx = -Math.abs(b.vx); }
        if (b.y < b.r + 44) { b.y = b.r + 44; b.vy = Math.abs(b.vy); }
        /* raquette : l'angle dépend de l'endroit touché */
        if (b.vy > 0 && b.y + b.r >= R.y && b.y + b.r <= R.y + R.h + 10 && Math.abs(b.x - R.x) <= rw / 2 + b.r) {
          const f = (b.x - R.x) / (rw / 2), a = -Math.PI / 2 + f * 1.05, v = Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; b.y = R.y - b.r; J.combo = 0; h.son('tic');
        }
        /* briques */
        for (const br of J.bs) {
          if (!br.vie) continue;
          const nx = Math.max(br.x, Math.min(b.x, br.x + br.w)), ny = Math.max(br.y, Math.min(b.y, br.y + br.h));
          const dx = b.x - nx, dy = b.y - ny;
          if (dx * dx + dy * dy > b.r * b.r) continue;
          if (J.feu <= 0) {
            const px = Math.min(b.x + b.r - br.x, br.x + br.w - (b.x - b.r)), py = Math.min(b.y + b.r - br.y, br.y + br.h - (b.y - b.r));
            if (px < py) { b.vx = b.x < br.x + br.w / 2 ? -Math.abs(b.vx) : Math.abs(b.vx); } else { b.vy = b.y < br.y + br.h / 2 ? -Math.abs(b.vy) : Math.abs(b.vy); }
          }
          toucher(br);
          break;
        }
      }
    }
    /* billes perdues */
    J.billes = J.billes.filter(b => b.y < J.H + 30);
    if (!J.billes.length) {
      J.vies--; maj_hud(); h.son('perdu'); J.secousse = 10;
      if (J.vies <= 0) return fin(false);
      J.billes = [{ x: R.x, y: R.y - 10, vx: 0, vy: 0, r: 8, colle: true }];
      h.annoncer(`Bille perdue. Il te reste ${J.vies} vie${J.vies > 1 ? 's' : ''}.`);
    }
    /* objets qui tombent : souvenirs et bonus */
    for (const c of J.chutes) {
      c.y += c.vy * dt; c.rot += dt * 3;
      if (!c.pris && c.y + 14 >= R.y && c.y - 14 <= R.y + R.h && Math.abs(c.x - R.x) <= rw / 2 + 14) { c.pris = true; attraper(c); }
    }
    J.chutes = J.chutes.filter(c => !c.pris && c.y < J.H + 40);
    for (const p of J.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.v -= dt; }
    J.parts = J.parts.filter(p => p.v > 0);
    if (J.bs.every(b => !b.vie)) fin(true);
  }

  const BONUS = [
    { k: 'multi', nom: 'Multibille', c: '#3fd0e8' },
    { k: 'xxl', nom: 'Raquette XXL', c: '#4fd17a' },
    { k: 'feu', nom: 'Bille de feu', c: '#ff6b5e' },
    { k: 'vie', nom: 'Vie en plus', c: '#ff6fcf' }
  ];
  function toucher(br) {
    const J = jeu;
    br.pv--; J.combo++;
    if (J.feu > 0) br.pv = 0;
    if (br.pv > 0) { br.el.classList.add('casse-fissure'); br.el.style.setProperty('--fissure', 1 - br.pv / br.pv0); h.son('carte'); return; }
    briser(br);
    const pts = 10 * br.pv0 * Math.min(J.combo, 8);
    J.score += pts; J.secousse = Math.min(8, J.secousse + br.pv0 * 2);
    h.son(br.pv0 > 1 ? 'des' : 'jeton');
    const cx = br.x + br.w / 2, cy = br.y + br.h / 2;
    if (h.bouge()) for (let i = 0; i < 10 + br.pv0 * 6; i++) J.parts.push({ x: cx + (Math.random() - .5) * br.w, y: cy, vx: (Math.random() - .5) * 420, vy: -Math.random() * 380, v: .6 + Math.random() * .5, c: br.couleur, s: 2 + Math.random() * 4 });
    if (J.combo > 1) J.parts.push({ x: cx, y: cy, vx: 0, vy: -60, v: 1, texte: `×${Math.min(J.combo, 8)}  +${pts}`, c: '#ffd23d', s: 0 });
    /* une œuvre cassée libère son souvenir (une seule fois par œuvre) */
    const o = br.id && h.trouve(br.id);
    if (o && !J.lache.has(o.id)) { J.lache.add(o.id); J.chutes.push({ x: cx, y: cy, vy: 150, rot: 0, souvenir: o }); }
    else if (Math.random() < .13) { const b = BONUS[Math.floor(Math.random() * BONUS.length)]; J.chutes.push({ x: cx, y: cy, vy: 170, rot: 0, bonus: b }); }
    maj_hud();
  }
  function attraper(c) {
    const J = jeu;
    if (c.souvenir) {
      const o = c.souvenir; J.souv++; J.score += 100; h.voir(o.id);
      h.son('gagne'); toast(`<strong>Souvenir sauvé</strong> ${esc(o.titre)} <span>${esc(o.date || String(o.annee))}</span>`, o.salle || 'futur');
      h.gagner(1, 'souvenir rattrapé au Casse-musée', 'casse-' + o.id);
      h.annoncer(`Souvenir sauvé : ${o.titre}, ${o.date || o.annee}.`);
    } else {
      const b = c.bonus; h.son('gagne'); toast(`<strong>${b.nom}</strong>`, null, b.c);
      if (b.k === 'multi') { const s = J.billes[0] || { x: J.raq.x, y: J.raq.y - 20, vx: 0, vy: -J.vit }; for (let i = 0; i < 2; i++) { const a = -Math.PI / 2 + (i ? .5 : -.5); J.billes.push({ x: s.x, y: s.y, vx: Math.cos(a) * J.vit, vy: Math.sin(a) * J.vit, r: 8, colle: false }); } }
      else if (b.k === 'xxl') J.raq.xxl = 12;
      else if (b.k === 'feu') J.feu = 8;
      else if (b.k === 'vie') J.vies = Math.min(5, J.vies + 1);
      h.annoncer(b.nom + '.');
    }
    maj_hud();
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function toast(html, salle, couleur) {
    const t = document.createElement('div'); t.className = 'casse-toast';
    t.style.setProperty('--c', couleur || `var(--vif-${salle})`); t.innerHTML = html;
    jeu.ui.appendChild(t); setTimeout(() => t.remove(), 2600);
  }
  function maj_hud() {
    const J = jeu, q = k => J.ui.querySelector(`[data-k=${k}]`);
    q('score').textContent = J.score; q('vies').textContent = '♥'.repeat(Math.max(0, J.vies)) || '–';
    q('vies').setAttribute('aria-label', `${J.vies} vies`);
    q('reste').textContent = J.bs.filter(b => b.vie).length; q('souv').textContent = `Souvenirs ${J.souv}`;
  }

  /* ---------- Dessin (canevas transparent par-dessus la page) ---------- */
  function dessiner() {
    const J = jeu, ctx = J.ui.querySelector('canvas').getContext('2d'), R = J.raq, rw = R.w * (R.xxl > 0 ? 1.6 : 1);
    ctx.clearRect(0, 0, J.W, J.H);
    ctx.save();
    if (J.secousse > 0 && h.bouge()) ctx.translate((Math.random() - .5) * J.secousse, (Math.random() - .5) * J.secousse);
    /* raquette : une règle de conservateur de musée */
    const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, '#ffe58a'); g.addColorStop(1, '#c79a1e');
    ctx.fillStyle = g; rond(ctx, R.x - rw / 2, R.y, rw, R.h, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let x = -rw / 2 + 10; x < rw / 2 - 6; x += 10) ctx.fillRect(R.x + x, R.y + 2, 1.5, x % 50 === 0 ? 7 : 4);
    for (const b of J.billes) {
      const feu = J.feu > 0;
      if (feu && h.bouge()) J.parts.push({ x: b.x, y: b.y, vx: (Math.random() - .5) * 60, vy: 40, v: .3, c: '#ff8a3d', s: 5 });
      const gb = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, b.r);
      gb.addColorStop(0, '#fff'); gb.addColorStop(1, feu ? '#ff5a2a' : '#9a9dff');
      ctx.fillStyle = gb; ctx.shadowColor = feu ? '#ff5a2a' : '#9a9dff'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    }
    for (const c of J.chutes) {
      ctx.save(); ctx.translate(c.x, c.y);
      if (c.souvenir) {
        const col = getComputedStyle(document.documentElement).getPropertyValue('--vif-' + (c.souvenir.salle || 'futur')).trim() || '#ff6fcf';
        ctx.rotate(Math.sin(c.rot) * .3); ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 18;
        rond(ctx, -24, -14, 48, 28, 14); ctx.fill(); ctx.shadowBlur = 0;
        ctx.fillStyle = '#111'; ctx.font = '700 12px "Atkinson Hyperlegible",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(c.souvenir.annee), 0, 1);
      } else {
        ctx.rotate(c.rot); ctx.fillStyle = c.bonus.c; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill();
        ctx.fillStyle = '#111'; ctx.font = '700 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText({ multi: '3', xxl: '↔', feu: '✦', vie: '♥' }[c.bonus.k], 0, 1);
      }
      ctx.restore();
    }
    for (const p of J.parts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.v * 2));
      if (p.texte) { ctx.fillStyle = p.c; ctx.font = '700 18px "Atkinson Hyperlegible",sans-serif'; ctx.textAlign = 'center'; ctx.fillText(p.texte, p.x, p.y); }
      else { ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.s, p.s); }
    }
    ctx.globalAlpha = 1; ctx.restore();
  }
  function rond(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  /* ---------- Fin, réparation ---------- */
  function fin(gagne) {
    const J = jeu; J.fini = true;
    const casse = J.bs.filter(b => !b.vie).length;
    h.son(gagne ? 'jackpot' : 'perdu');
    if (gagne) h.gagner(10, 'musée entièrement cassé', 'casse-tout');
    const f = J.ui.querySelector('.casse-fin');
    f.innerHTML = `<h2 id="casse-fin-t">${gagne ? 'Tu as cassé tout le musée !' : 'Plus de billes.'}</h2>
      <p>${casse} élément${casse > 1 ? 's' : ''} cassé${casse > 1 ? 's' : ''} sur ${J.bs.length} · ${J.souv} souvenir${J.souv > 1 ? 's' : ''} sauvé${J.souv > 1 ? 's' : ''} · score ${J.score}</p>
      <p class="casse-morale">${gagne ? 'Vingt ans de réussites ne tiennent pas en une page… heureusement, elles se reconstruisent.' : 'Les souvenirs rattrapés restent sauvés dans l\'aile du futur et sur les fiches.'}</p>
      <div class="btns"><button type="button" class="btn btn-plein" data-casse="reparer">Réparer le musée</button><button type="button" class="btn" data-casse="rejouer">Rejouer</button></div>`;
    f.hidden = false; f.querySelector('button').focus();
    h.annoncer(f.textContent);
  }
  function reparer() {
    document.querySelectorAll('.casse-cassee,.casse-fissure').forEach((el, i) => {
      el.classList.remove('casse-cassee', 'casse-fissure'); el.style.removeProperty('--fissure');
      if (h.bouge()) el.animate([{ opacity: 0, transform: 'translateY(30px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: Math.min(i * 8, 900), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    });
  }
  function quitter() {
    if (!jeu) return;
    const J = jeu; jeu = null;
    removeEventListener('wheel', J.bloque); removeEventListener('touchmove', J.bloque);
    removeEventListener('keydown', J.clavier); removeEventListener('keyup', J.clavier);
    J.ui.remove(); document.querySelectorAll('.casse-debris').forEach(x => x.remove());
    document.documentElement.classList.remove('casse-en-jeu');
    recoller();
    reparer();
    const b = document.getElementById('btn-casse'); if (b) b.focus({ preventScroll: true });
    h.annoncer('Casse-musée terminé. Le musée est réparé.');
    h.majHall && h.majHall();
  }

  return { installer, lancer, quitter, get actif() { return !!jeu; } };
})();
