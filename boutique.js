/* Boutique caméléon (défi Decathlon « Smart description »).
   Une seule sous-page « description de produit » qui change de gabarit, de discours et de fonctions
   selon l'article : le moteur caméléon lit les données du produit (boutique-data.js, tirées des JSON
   Decathlon) et calcule un indice de complexité. Puis la page s'adapte au niveau du visiteur.
   Tout tourne dans le navigateur : aucune donnée envoyée, aucun achat réel. */
window.Boutique = (() => {
  const B = window.BOUTIQUE || [];
  let h = null;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = s => Number(String(s).replace(',', '.'));
  const euros = n => n.toFixed(2).replace('.', ',') + ' €';
  const maj1 = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const trouve = id => B.find(p => p.id === id);
  const img = (u, w = 900) => u + '?format=auto&quality=70&f=' + w + 'x0';

  /* ---------- Préférences du visiteur (gardées dans ce navigateur) ---------- */
  const DEF = { niveau: '', epure: false, pointure: '', taille: '', entrejambe: '', poids: 75, bagages: 8, terrain: 'gravier', sport: '', usage: '', couleur: {}, lot: 1, onglet: 0, priorites: [] };
  let S = { ...DEF };
  try { S = { ...DEF, ...JSON.parse(localStorage.getItem('musee-boutique') || '{}') }; } catch (e) {}
  const sauver = () => { try { localStorage.setItem('musee-boutique', JSON.stringify(S)); } catch (e) {} };

  const NIVEAUX = [
    { id: 'debutant', nom: 'Débutant', aide: 'Je découvre : explique-moi simplement.' },
    { id: 'confirme', nom: 'Confirmé', aide: "Je pratique : l'essentiel et les chiffres clés." },
    { id: 'expert', nom: 'Expert', aide: 'Je veux toute la fiche technique.' }
  ];

  /* ---------- Moteur caméléon : quel gabarit pour ce produit ? ---------- */
  const prixMin = p => Math.min(...p.modeles.flatMap(m => m.skus.filter(s => s.enLigne).map(s => s.prix)).filter(Boolean));
  const niveauProduit = p => (p.caracteristiques['niveau de pratique'] || [])[0] || 'tous niveaux';
  function profil(p) {
    const r = [];
    const ajoute = (v, t) => r.push({ v: Math.round(v * 10) / 10, t });
    ajoute(p.famille === 'MATERIEL' ? 2.5 : 0.5, p.famille === 'MATERIEL' ? `Famille « matériel » (${p.groupe})` : `Famille « habillement » (${p.groupe})`);
    const prix = prixMin(p);
    ajoute(Math.min(3, Math.max(0, Math.log10(prix))), `Prix : ${euros(prix)} (plus c'est cher, plus on a besoin de détails pour choisir)`);
    ajoute(Math.min(2, p.fonctions.length * 0.2), `${p.fonctions.length} fiche${p.fonctions.length > 1 ? 's' : ''} technique${p.fonctions.length > 1 ? 's' : ''} dans les données`);
    const np = niveauProduit(p);
    ajoute(/confirm|expert/.test(np) ? 1.5 : 0, `Pensé pour un niveau « ${np} »`);
    if (p.limite) ajoute(1, `Une limite d'usage à respecter : « ${p.limite} »`);
    if (p.notice) ajoute(0.5, 'Une notice de montage en PDF');
    const score = Math.min(10, r.reduce((a, x) => a + x.v, 0));
    const gabarit = score >= 5 ? 'atelier' : 'vestiaire';
    return { score: Math.round(score * 10) / 10, raisons: r, gabarit };
  }

  /* ---------- Lecture des tableaux par taille cachés dans les textes Decathlon ---------- */
  const TAILLES = 'XXL|XL|XS|S|M|L';
  function tables(p) {
    const T = [];
    p.fonctions.forEach(f => {
      let label = f.titre, cur = null;
      f.texte.split('\n').forEach(l => {
        const m = l.trim().match(new RegExp(`^((?:${TAILLES})(?:\\/(?:${TAILLES}))*)\\s*[-:]\\s*([\\d.,]+)(?:\\s*-\\s*([\\d.,]+))?\\s*(mm|kg|cm)`, 'i'));
        if (m) {
          if (!cur) { cur = { label, unite: m[4].toLowerCase(), v: {} }; T.push(cur); }
          m[1].split('/').forEach(t => { cur.v[t] = m[3] ? [num(m[2]), num(m[3])] : num(m[2]); });
        } else if (l.trim()) { label = l.trim().replace(/\s*:\s*$/, ''); cur = null; }
      });
    });
    const nom = t => /cintre/i.test(t.label) ? 'cintre' : /potence/i.test(t.label) ? 'potence' : /manivelle/i.test(t.label) ? 'manivelle' : /hauteur/i.test(t.label) ? 'tige' : /pèse|poids/i.test(t.label) ? 'poids' : t.unite === 'cm' ? 'guide' : t.label;
    const o = {}; T.forEach(t => { o[nom(t)] = t; }); return o;
  }
  const valeur = (t, taille) => t && t.v[taille];
  /* Sports cités dans l'accroche d'abord (le tennis pour ces chaussettes) */
  const sportsTries = p => [...p.sports].sort((a, b) => (p.accroche + p.pourQui).toLowerCase().includes(b) - (p.accroche + p.pourQui).toLowerCase().includes(a));
  const tout = p => [p.accroche, p.pourQui, p.tests, p.garantie, p.entretien, p.rangement, ...p.atouts.map(a => a.titre + ' ' + a.texte), ...p.fonctions.map(f => f.titre + ' ' + f.texte)].filter(Boolean).join('\n');

  /* ---------- Vulgarisation : un glossaire appliqué au texte selon le niveau ---------- */
  const GLOSSAIRE = [
    [/freins? à disques? hydrauliques?/i, 'des freins qui marchent avec un liquide, comme sur une moto : puissants même sous la pluie'],
    [/1x12|mono plateau/i, "un seul plateau devant et 12 vitesses derrière : moins de réglages, une chaîne qui saute moins"],
    [/cassette 11\/44|11\/44T/i, 'du plus petit pignon (11 dents, pour aller vite) au plus grand (44 dents, pour grimper)'],
    [/tubeless/i, 'sans chambre à air : un liquide bouche tout seul les petits trous'],
    [/fourche carbone|en carbone/i, 'le carbone est une matière très légère et rigide'],
    [/aluminium 6061/i, 'un métal léger et solide, facile à réparer'],
    [/700x45C?|45 ?mm de large|45x700/i, 'des pneus larges de 4,5 cm : ils accrochent mieux sur les chemins'],
    [/bikepacking/i, 'un voyage à vélo, avec des sacoches, en autonomie'],
    [/flare/i, "un cintre qui s'écarte vers le bas : on tient mieux le vélo dans les descentes"],
    [/ISO 4210/i, 'la norme de sécurité des vélos'],
    [/bouclette/i, 'des petites boucles de fil qui font un coussin sous le pied'],
    [/élasthanne/i, 'une fibre élastique qui garde la chaussette en place'],
    [/abrasion/i, "l'usure par frottement"]
  ];
  function vulgariser(t, niveau) {
    let s = esc(t);
    if (niveau !== 'debutant') return s;
    GLOSSAIRE.forEach(([re, def]) => { s = s.replace(re, m => `<span class="glose">${m}<span class="glose-def"> (${esc(def)})</span></span>`); });
    return s;
  }
  /* Ce que chaque atout change concrètement, pour un débutant */
  const BENEFICE = {
    'résistance au frottement': 'Elles durent plus longtemps, même avec des appuis répétés.',
    'limitation des irritations': "Moins d'ampoules, même après une longue partie.",
    'maintien du produit': 'Elles ne glissent pas dans la chaussure.',
    'nombre de vitesses': 'Tu trouves toujours une vitesse facile, même dans une côte raide.',
    'puissance de freinage': "Tu t'arrêtes vite et sans forcer, même sur un chemin mouillé.",
    'rendement': 'Tu avances bien sur la route comme sur les chemins.',
    'légèreté': 'Facile à porter dans un escalier ou à mettre sur un porte-vélo.',
    'capacité de chargement': 'Toi et tes bagages : 110 kg au total, pas plus.'
  };

  /* ---------- Résumés selon le niveau (aussi lus à voix haute) ---------- */
  function resume(p, niveau) {
    const c = p.caracteristiques, T = tables(p), gab = profil(p).gabarit;
    if (gab === 'vestiaire') {
      const mat = (c['matière principale'] || ['coton'])[0], sports = sportsTries(p).slice(0, 3).join(', ');
      if (niveau === 'debutant') return `${maj1(p.nature)} de sport en ${mat}, vendues par lot de 3 paires. Pour le ${sports}. Le talon et le bout du pied sont renforcés : elles s'usent moins vite. Un coussin de fil sous le pied évite les ampoules.`;
      if (niveau === 'expert') return `${p.nom}. Composition : ${(p.modeles[0].composition || '').replace(/^.*?:\s*/, '').replace(/(\d+)\.0%/g, '$1 %')}. Tige ${(c['hauteur de la chaussette'] || [''])[0]}, épaisseur ${(c['épaisseur de la chaussette'] || [''])[0]}, ${(c['zones renforcées'] || []).join(' et ')}. Testées en laboratoire : abrasion, UV, vieillissement accéléré, lavages répétés. Impact climat : ${num(p.co2.total).toFixed(2).replace('.', ',')} kilo d'équivalent CO2.`;
      return `${p.nom}. Lot de 3 paires, ${mat} majoritaire avec un peu d'élasthanne pour le maintien. Talon et pointe renforcés, bouclette sous la plante. Note moyenne ${String(p.avis.notation).replace('.', ',')} sur 5, sur ${p.avis.count.toLocaleString('fr-FR')} avis.`;
    }
    const poids = valeur(T.poids, 'M'), g = T.guide;
    if (niveau === 'debutant') return `Un ${p.nature} : un vélo de route avec des pneus larges, pour rouler sur la route et sur les chemins. Il a 12 vitesses, dont des très faciles pour grimper, et des freins puissants même sous la pluie. Il pèse environ ${String(poids).replace('.', ',')} kilos. Il existe en ${Object.keys(g.v).length} tailles, de ${g.v.XS[0]} à ${g.v.XL[1]} centimètres.`;
    if (niveau === 'expert') return `${p.nom}. Cadre aluminium 6061 double épaisseur, ${(tout(p).match(/poids du cadre est de (\d+)/i) || [, '?'])[1]} grammes en M, fourche carbone à pivot aluminium. Transmission SRAM Apex 1 fois 12, plateau 40 dents, cassette 11-44. Freins hydrauliques Apex, disques 160 millimètres Centerlock. Axes traversants 12 par 100 et 12 par 142. Pneus Hutchinson Touareg 45 millimètres, tubeless ready, passage jusqu'à 50. Charge maximale 110 kilos.`;
    return `${p.nom}. Transmission SRAM Apex 1 fois 12 vitesses, freins à disque hydrauliques, pneus de 45 millimètres. Environ ${String(poids).replace('.', ',')} kilos en taille M. Cadre garanti à vie. Pensé pour les sorties régulières en gravel et les premières aventures en bikepacking.`;
  }
  /* Toutes les phrases lues à voix haute (pour pré-enregistrer la voix naturelle) */
  const textesAudio = () => B.flatMap(p => NIVEAUX.map(n => resume(p, n.id)));

  /* ---------- Avis clients (exemples) et tri intelligent ---------- */
  /* Le JSON fourni ne contient que la note moyenne et le nombre d'avis : ces avis d'exemple, rédigés pour la démo,
     servent à montrer le tri. Ils sont présentés comme tels sur la page. */
  const AVIS = {
    'chaussettes-rs100': [
      { note: 5, niveau: 'debutant', usage: 'tennis', titre: 'Parfaites pour commencer', texte: 'Confortables, pas d\'ampoules après deux heures de tennis. Le prix est imbattable.' },
      { note: 4, niveau: 'confirme', usage: 'padel', titre: 'Bonne tenue', texte: 'Le talon renforcé tient bien. Après six mois de padel, aucune usure. Un peu chaudes en été.' },
      { note: 5, niveau: 'expert', usage: 'tennis', titre: 'Solides au lavage', texte: 'Lavées à 40 degrés des dizaines de fois, elles gardent leur forme. La bouclette amortit bien les appuis.' },
      { note: 3, niveau: 'debutant', usage: 'badminton', titre: 'Taille un peu petite', texte: 'Je fais du 42, la taille 39/42 serre un peu. Prenez la taille au-dessus si vous êtes entre deux pointures.' },
      { note: 5, niveau: 'confirme', usage: 'squash', titre: 'Confort et maintien', texte: 'Elles ne glissent pas dans la chaussure, même sur les changements de direction rapides.' },
      { note: 4, niveau: 'expert', usage: 'padel', titre: 'Bon rapport qualité-prix', texte: 'Coton agréable, mais elles sèchent plus lentement qu\'une chaussette technique en polyester.' }
    ],
    'gravel-grvl-af': [
      { note: 5, niveau: 'debutant', usage: 'sorties', titre: 'Mon premier gravel', texte: 'Facile à prendre en main, les vitesses sont simples avec un seul plateau. Je me sens en sécurité dans les descentes grâce aux freins.' },
      { note: 4, niveau: 'confirme', usage: 'bikepacking', titre: 'Parfait pour voyager', texte: 'Trois jours de bikepacking avec sacoches sur la fourche. Confortable, mais je passerais les pneus en tubeless.' },
      { note: 5, niveau: 'expert', usage: 'sorties', titre: 'Géométrie bien pensée', texte: 'Cadre nerveux, la cassette 11-44 passe partout. Le poids reste raisonnable pour de l\'aluminium. Freinage précis.' },
      { note: 3, niveau: 'confirme', usage: 'velotaf', titre: 'Pédales à changer', texte: 'Les pédales plates fournies sont basiques. Avec des pédales automatiques, c\'est un autre vélo. Taille conforme au guide.' },
      { note: 4, niveau: 'debutant', usage: 'velotaf', titre: 'Pour aller au travail', texte: 'Je l\'utilise tous les jours. Compatible garde-boue et porte-bagage, très pratique. Entre deux tailles, j\'ai pris la plus petite.' },
      { note: 5, niveau: 'expert', usage: 'bikepacking', titre: 'Fiable sur la durée', texte: '4000 kilomètres sans souci. Le boîtier BSA fileté et les disques Centerlock simplifient l\'entretien à la maison.' }
    ]
  };
  const THEMES = [
    { id: 'confort', nom: 'Confort', mots: /confort|ampoule|amort|agréable/i },
    { id: 'durabilite', nom: 'Durabilité', mots: /usure|lav|solide|fiable|kilomètres|six mois|entretien/i },
    { id: 'taille', nom: 'Taille', mots: /taille|pointure|serre|petite/i },
    { id: 'securite', nom: 'Freinage et sécurité', mots: /frein|sécurité|descente/i },
    { id: 'prix', nom: 'Prix', mots: /prix|rapport/i },
    { id: 'polyvalence', nom: 'Polyvalence', mots: /passe partout|tubeless|garde-boue|sacoches|travail|tous les jours/i }
  ];
  function trierAvis(p, niveau) {
    const usageVisiteur = profil(p).gabarit === 'vestiaire' ? S.sport : S.usage;
    return (AVIS[p.id] || []).map(a => {
      const pourquoi = []; let score = 0;
      if (a.niveau === niveau) { score += 3; pourquoi.push('même niveau que toi'); }
      if (usageVisiteur && a.usage === usageVisiteur) { score += 3; pourquoi.push(`même usage (${a.usage})`); }
      S.priorites.forEach(t => { const th = THEMES.find(x => x.id === t); if (th && th.mots.test(a.texte + ' ' + a.titre)) { score += 2; pourquoi.push(`parle de ${th.nom.toLowerCase()}`); } });
      if (a.note <= 3) { score += 0.5; pourquoi.push('avis critique, utile pour se décider'); }
      return { ...a, score, pourquoi };
    }).sort((x, y) => y.score - x.score);
  }
  function syntheseAvis(p) {
    const l = AVIS[p.id] || [];
    return THEMES.map(th => { const k = l.filter(a => th.mots.test(a.texte + ' ' + a.titre)); return { ...th, n: k.length, moy: k.length ? k.reduce((s, a) => s + a.note, 0) / k.length : 0 }; }).filter(t => t.n);
  }

  /* ---------- Morceaux communs ---------- */
  const etoiles = n => `<span class="pr-etoiles" aria-hidden="true">${'★'.repeat(Math.round(n))}${'☆'.repeat(5 - Math.round(n))}</span>`;
  const radios = (nom, liste, val, cls = '') => `<div class="seg ${cls}" role="radiogroup">${liste.map(x => `<label><input type="radio" name="${nom}" value="${esc(x.id)}" data-b="${nom}" id="${nom}-${esc(x.id)}" ${x.id === val ? 'checked' : ''}><span>${esc(x.nom)}</span></label>`).join('')}</div>`;
  const section = (cls, titre, corps, sur = '') => `<section class="pr-bloc ${cls}" aria-labelledby="t-${cls.split(' ')[0]}">${sur ? `<p class="pr-sur">${sur}</p>` : ''}<h2 id="t-${cls.split(' ')[0]}">${titre}</h2>${corps}</section>`;

  function barreNiveau(p, niveau, auto) {
    return `<div class="pr-outils" role="group" aria-label="Adapter la fiche">
      <fieldset class="pr-niveau"><legend>Je suis</legend>${radios('niveau', NIVEAUX, niveau)}
        <p class="pr-aide" id="aide-niveau">${esc(NIVEAUX.find(n => n.id === niveau).aide)}${auto ? ` <em>Choisi pour toi : ce produit vise un niveau « ${esc(niveauProduit(p))} ».</em>` : ''}</p></fieldset>
      <div class="pr-boutons">
        <label class="bascule"><input type="checkbox" data-b="epure" ${S.epure ? 'checked' : ''}><span>Lecture épurée</span></label>
        ${h.boutonLire('produit')}
      </div>
    </div>`;
  }

  function cartel(p, pf) {
    return `<details class="pr-cameleon ne">
      <summary><span class="pr-cam-ico" aria-hidden="true"></span>Comment cette page s'adapte · indice de complexité <strong>${String(pf.score).replace('.', ',')} / 10</strong></summary>
      <div class="pr-cam-corps">
        <p>Le moteur caméléon lit les données Decathlon du produit et additionne ces indices :</p>
        <ul>${pf.raisons.map(r => `<li><span class="pr-pts">+${String(r.v).replace('.', ',')}</span> ${esc(r.t)}</li>`).join('')}</ul>
        <p>Sous 5, la page prend le gabarit <strong>Vestiaire</strong> : clair, rapide, centré sur les lots, la taille et la solidité.
        À partir de 5, elle prend le gabarit <strong>Atelier</strong> : géométrie, composants, réglages, disponibilité de l'atelier.
        Ensuite ton niveau change le discours : glossaire en clair pour un débutant, fiche complète pour un expert, et les avis sont triés pour toi.</p>
        <p>Ici : gabarit <strong>${pf.gabarit === 'atelier' ? 'Atelier' : 'Vestiaire'}</strong>. ${B.filter(x => x.id !== p.id).map(x => `<a class="lien" href="#produit-${x.id}">Voir la fiche « ${esc(x.nature)} » <span aria-hidden="true">›</span></a>`).join(' ')}</p>
      </div></details>`;
  }

  function galerie(p, m) {
    return `<div class="pr-galerie">
      <div class="pr-image"><img src="${img(m.images[0])}" alt="${esc(m.couleur === p.modeles[0].couleur && p.modeles.length === 1 ? p.nom : p.nature + ', coloris ' + m.couleur)}" id="pr-img" width="900" height="900" decoding="async" onerror="this.closest('.pr-image').classList.add('sans-image')"></div>
      <div class="pr-vignettes ne" role="group" aria-label="Autres photos">${m.images.map((u, i) => `<button type="button" data-b="photo" data-u="${esc(u)}" aria-pressed="${i === 0}" aria-label="Photo ${i + 1}"><img src="${img(u, 160)}" alt="" loading="lazy" width="80" height="80"></button>`).join('')}</div>
    </div>`;
  }

  function avisBloc(p, niveau) {
    const tri = trierAvis(p, niveau), syn = syntheseAvis(p);
    return section('pr-avis ne', 'Les avis, triés pour toi', `
      <p class="pr-note">${etoiles(p.avis.notation)} <strong>${String(p.avis.notation).replace('.', ',')} / 5</strong> sur ${p.avis.count.toLocaleString('fr-FR')} avis Decathlon.</p>
      <fieldset class="pr-prio"><legend>Ce qui compte pour moi</legend><div class="pr-puces">${THEMES.filter(t => syn.some(s => s.id === t.id)).map(t => `<label class="puce"><input type="checkbox" data-b="prio" value="${t.id}" ${S.priorites.includes(t.id) ? 'checked' : ''}><span>${esc(t.nom)}</span></label>`).join('')}</div></fieldset>
      <ul class="pr-themes" aria-label="Synthèse par thème">${syn.map(t => `<li><span>${esc(t.nom)}</span><span class="pr-jauge" aria-hidden="true"><i style="width:${t.moy * 20}%"></i></span><span>${String(t.moy.toFixed(1)).replace('.', ',')} / 5 · ${t.n} avis</span></li>`).join('')}</ul>
      <ol class="pr-liste-avis">${tri.slice(0, niveau === 'debutant' ? 3 : 6).map(a => `<li class="pr-un-avis">
        <p class="pr-avis-tete">${etoiles(a.note)}<span class="sr">${a.note} sur 5.</span> <strong>${esc(a.titre)}</strong></p>
        <p>${esc(a.texte)}</p>
        <p class="pr-avis-meta">${esc(NIVEAUX.find(n => n.id === a.niveau).nom)} · ${esc(a.usage)}${a.pourquoi.length ? ` · <span class="pr-pourquoi">En haut car : ${esc(a.pourquoi.join(', '))}</span>` : ''}</p></li>`).join('')}</ol>
      <p class="pr-petit">Le fichier Decathlon ne donne que la note moyenne. Ces avis sont des <strong>exemples rédigés pour la démo</strong> : ils montrent comment le tri met en haut les avis de ton niveau, de ton usage et de tes priorités.</p>`, 'Tri intelligent');
  }

  /* ================= Gabarit VESTIAIRE (produit du quotidien) ================= */
  const LOTS = [1, 2, 3, 5];
  const IDEES_SPORT = {
    tennis: ['Balles de tennis', 'Surgrip de raquette', 'Poignets éponge'], padel: ['Balles de padel', 'Grip antidérapant', 'Sac de padel'],
    badminton: ['Volants', 'Grip éponge', 'Chaussures indoor'], squash: ['Balles de squash', 'Lunettes de protection', 'Grip'],
    pickleball: ['Balles de pickleball', 'Raquette de pickleball', 'Casquette']
  };
  function modeleChoisi(p) { const c = S.couleur[p.id]; return p.modeles.find(m => m.id === c) || p.modeles.filter(m => m.enLigne).sort((a, b) => b.skus.reduce((s, x) => s + x.magasins, 0) - a.skus.reduce((s, x) => s + x.magasins, 0))[0] || p.modeles[0]; }
  function tailleChaussette(p, pt) {
    const tailles = modeleChoisi(p).skus.map(s => s.taille);
    const plages = tailles.map(t => { const [a, b] = t.split('/').map(Number); return { t, a, b }; });
    if (!pt) return null;
    const dans = plages.find(x => pt >= x.a && pt <= x.b);
    if (dans) return { t: dans.t, msg: `Pour une pointure ${String(pt).replace('.', ',')}, prends la taille <strong>${dans.t}</strong>.` };
    const apres = plages.find(x => pt < x.a), avant = [...plages].reverse().find(x => pt > x.b);
    if (apres && avant) return { t: apres.t, msg: `Tu es entre deux tailles : prends la <strong>${apres.t}</strong>. Le coton se resserre un peu au lavage, et des avis disent que la taille serre légèrement.` };
    return { t: null, msg: `Pas de taille pour la pointure ${pt} dans ce modèle : les tailles vont de ${plages[0].a} à ${plages[plages.length - 1].b}.` };
  }
  function vestiaire(p, niveau, pf) {
    const m = modeleChoisi(p), c = p.caracteristiques, prix = m.skus.find(s => s.enLigne)?.prix || m.skus[0].prix;
    const tc = tailleChaussette(p, num(S.pointure) || 0);
    const sku = tc && tc.t ? m.skus.find(s => s.taille === tc.t) : null;
    const lot = LOTS.includes(+S.lot) ? +S.lot : 1;
    const sport = S.sport || '';
    const co2 = p.co2, total = num(co2.total);
    const partie = (k, n) => ({ k, n, v: num(co2[k]) });
    const parts = [partie('production', 'Fabrication'), partie('transport', 'Transport'), partie('use', 'Lavages (utilisation)'), partie('endOfLife', 'Fin de vie')];
    parts.splice(0, parts.length, ...parts.filter(x => x.v >= 0.005));
    const autres = total - parts.reduce((a, x) => a + x.v, 0);
    if (autres > 0.01) parts.splice(1, 0, { k: 'mat', n: 'Matières et confection', v: autres });
    return `
    <div class="pr-haut">
      ${galerie(p, m)}
      <div class="pr-infos">
        <p class="pr-sur">${esc(p.marque)} · ${esc(p.nature)} · réussite du quotidien</p>
        <h1 tabindex="-1">${esc(p.nom)}</h1>
        <p class="pr-note">${etoiles(p.avis.notation)} <a href="#pr-avis">${String(p.avis.notation).replace('.', ',')} / 5 · ${p.avis.count.toLocaleString('fr-FR')} avis</a></p>
        <p class="pr-resume">${vulgariser(resume(p, niveau), niveau)}</p>
        <fieldset class="pr-couleurs"><legend>Coloris : <strong>${esc(m.couleur)}</strong>${m.enLigne ? '' : ' (en magasin seulement)'}</legend>
          <div class="pr-pastilles">${p.modeles.map(x => `<label class="pr-pastille" style="--h:${x.hexa}"><input type="radio" name="couleur" value="${x.id}" data-b="couleur" ${x.id === m.id ? 'checked' : ''}><span><i aria-hidden="true"></i><b class="sr">${esc(x.couleur)}</b></span></label>`).join('')}</div></fieldset>
        <fieldset class="pr-lots"><legend>Combien de paires ?</legend>
          <div class="pr-lots-grille">${LOTS.map(q => `<label class="pr-lot"><input type="radio" name="lot" value="${q}" data-b="lot" ${q === lot ? 'checked' : ''}><span><strong>${q * 3} paires</strong><small>${q} lot${q > 1 ? 's' : ''} · ${euros(prix * q)}</small>${q === 2 ? '<em>Une paire par jour, du lundi au samedi</em>' : q === 5 ? '<em>Pour toute la saison</em>' : ''}</span></label>`).join('')}</div>
          <p class="pr-prix"><strong>${euros(prix * lot)}</strong> soit ${euros(prix / 3)} la paire</p></fieldset>
        <div class="pr-taille">
          <label for="pr-pointure" class="lab">Ma pointure</label>
          <div class="pr-ligne"><input id="pr-pointure" type="number" inputmode="decimal" min="30" max="50" step="0.5" value="${esc(S.pointure)}" data-b="pointure" aria-describedby="pr-taille-res">
          <details class="pr-pied"><summary>Je ne la connais pas</summary><label for="pr-pied-cm">Longueur de mon pied, en cm</label><input id="pr-pied-cm" type="number" min="18" max="33" step="0.5" data-b="piedcm"></details></div>
          <p id="pr-taille-res" class="pr-res" aria-live="polite">${tc ? tc.msg + (sku ? ` ${sku.enLigne ? 'Disponible en ligne' : 'Pas en ligne'}${sku.magasins ? `, et dans ${sku.magasins} magasin${sku.magasins > 1 ? 's' : ''}` : ''}.` : '') : 'Entre ta pointure : le guide te donne la taille de chaussette.'}</p>
        </div>
        <a class="btn btn-plein pr-achat" href="${esc(p.url)}" target="_blank" rel="noopener">Voir sur decathlon.fr<span class="sr"> (nouvel onglet)</span></a>
        <p class="pr-petit">Musée d'école : aucun achat ici, le bouton ouvre la vraie fiche Decathlon.</p>
      </div>
    </div>
    ${cartel(p, pf)}
    <div class="pr-grille">
      ${section('pr-solide', 'Solide là où ça frotte', `
        <div class="pr-chaussette">
          <svg viewBox="0 0 240 210" role="img" aria-labelledby="svg-ch-t"><title id="svg-ch-t">Chaussette : talon, pointe et dessous du pied renforcés</title>
            <defs><clipPath id="clip-ch"><path d="M70 8h62v104c0 8 4 13 12 15l58 13c22 5 30 22 24 38-5 15-18 20-36 19l-98-6c-26-2-34-18-30-40l8-40Z"/></clipPath></defs>
            <path class="ch-fond" d="M70 8h62v104c0 8 4 13 12 15l58 13c22 5 30 22 24 38-5 15-18 20-36 19l-98-6c-26-2-34-18-30-40l8-40Z"/>
            <g clip-path="url(#clip-ch)"><path class="ch-bande" d="M60 8h80v14H60z"/>
              <ellipse class="ch-zone z-talon" cx="62" cy="172" rx="36" ry="34"/><ellipse class="ch-zone z-pointe" cx="226" cy="175" rx="38" ry="36"/>
              <rect class="ch-zone z-boucle" x="40" y="186" width="200" height="30"/></g>
            <path class="ch-trait" d="M70 8h62v104c0 8 4 13 12 15l58 13c22 5 30 22 24 38-5 15-18 20-36 19l-98-6c-26-2-34-18-30-40l8-40Z"/></svg>
          <ul class="pr-zones">
            <li><i class="z-talon" aria-hidden="true"></i><span><strong>Talon renforcé</strong> : ${esc((p.atouts.find(a => /frottement/.test(a.titre)) || {}).texte || '')}</span></li>
            <li><i class="z-pointe" aria-hidden="true"></i><span><strong>Pointe renforcée</strong> : le gros orteil ne perce pas la chaussette.</span></li>
            <li><i class="z-boucle" aria-hidden="true"></i><span><strong>Sous le pied</strong> : ${vulgariser((p.fonctions[0] || {}).texte?.split('\n')[0] || '', niveau)}</span></li>
          </ul>
        </div>
        ${niveau === 'expert' ? `<p class="pr-petit">${esc(p.tests)}</p>` : ''}`, 'Résistance')}
      ${section('pr-terrain ne', 'Sur ton terrain', `
        <p>Choisis ton sport : la fiche te dit ce que la chaussette fait pour toi, et ce qui va avec.</p>
        <div class="pr-puces">${sportsTries(p).slice(0, 8).map(s => `<label class="puce"><input type="radio" name="sport" value="${esc(s)}" data-b="sport" ${s === sport ? 'checked' : ''}><span>${esc(maj1(s))}</span></label>`).join('')}</div>
        <div class="pr-res" aria-live="polite">${sport ? `<p><strong>${esc(maj1(sport))}</strong> : ${/tennis|padel|squash|badminton|pickleball/.test(sport) ? 'beaucoup de démarrages et de pas chassés. La bouclette sous la plante amortit les appuis, le talon renforcé encaisse les freinages.' : 'des appuis vifs et répétés : la bouclette amortit, les renforts durent.'}</p>
          <p class="pr-sur">Pour compléter</p><ul class="pr-acc">${(IDEES_SPORT[sport] || ['Gourde', 'Sac de sport', 'Serviette microfibre']).map(x => `<li><a href="https://www.decathlon.fr/search?Ntt=${encodeURIComponent(x)}" target="_blank" rel="noopener">${esc(x)}<span class="sr"> (nouvel onglet)</span></a></li>`).join('')}</ul>` : ''}</div>`, 'Mise en situation')}
      ${section('pr-vie pr-large', 'Seconde vie et impact', `
        <p>Une paire, de la fabrication à la poubelle : <strong>${total.toFixed(2).replace('.', ',')} kg</strong> d'équivalent CO₂ (donnée Decathlon).</p>
        <ul class="pr-co2">${parts.map(x => `<li><span>${esc(x.n)}</span><span class="pr-jauge" aria-hidden="true"><i style="width:${Math.max(1, x.v / total * 100)}%"></i></span><span>${x.v.toFixed(2).replace('.', ',')} kg</span></li>`).join('')}</ul>
        <ul class="pr-conseils">
          <li><strong>Lave-les en programme délicat</strong> : ${esc(p.entretien.split('\n')[0].toLowerCase())} Les lavages pèsent pour ${Math.round(num(co2.use) / total * 100)} % de leur impact.</li>
          <li><strong>Garantie ${esc(p.garantie)} an</strong> : renforts testés contre l'abrasion et les lavages répétés.</li>
          <li><strong>En fin de vie</strong> : en chiffon d'atelier pour ton vélo, puis au point de collecte textile.</li>
        </ul>`, 'Réparabilité')}
      ${niveau === 'expert' ? section('pr-fiche', 'Fiche complète', specs(p)) : ''}
      ${avisBloc(p, niveau)}
    </div>`;
  }

  /* ================= Gabarit ATELIER (équipement technique) ================= */
  const TERRAINS = [{ id: 'route', nom: 'Route', d: 0.3 }, { id: 'gravier', nom: 'Gravier', d: 0 }, { id: 'terre', nom: 'Chemin de terre', d: -0.15 }, { id: 'boue', nom: 'Boue', d: -0.35 }];
  const USAGES = [{ id: 'sorties', nom: 'Sorties du week-end' }, { id: 'bikepacking', nom: 'Bikepacking' }, { id: 'velotaf', nom: 'Aller au travail' }];
  function tailleVelo(p, taille, jambe) {
    const g = tables(p).guide; if (!g || !taille) return null;
    const ordre = Object.keys(g.v);
    const ok = ordre.filter(t => taille >= g.v[t][0] && taille <= g.v[t][1]);
    if (!ok.length) return { t: null, msg: `Ce vélo va de ${g.v[ordre[0]][0]} à ${g.v[ordre[ordre.length - 1]][1]} cm : pas de taille pour ${taille} cm.` };
    let t = ok[0], msg;
    const [a, b] = g.v[t];
    if (ok.length > 1) msg = `Tu es pile entre ${ok.join(' et ')}. Conseil Decathlon : prends la plus petite, <strong>${t}</strong>, pour une position plus confortable et un vélo plus maniable sur les chemins.`;
    else if (b - taille <= 1.5 && ordre[ordre.indexOf(t) + 1]) {
      const sup = ordre[ordre.indexOf(t) + 1], ratio = jambe ? jambe / taille : 0;
      if (ratio > 0.47) { t = sup; msg = `Tu es en haut de la taille ${ok[0]}, avec de longues jambes (entrejambe ${jambe} cm) : la <strong>${sup}</strong> te laissera plus de hauteur de selle.`; }
      else msg = `Tu es en haut de la taille ${t}. Entre deux tailles, la plus petite (<strong>${t}</strong>) donne un vélo plus maniable.${jambe ? '' : ' Indique ton entrejambe pour affiner.'}`;
    } else msg = `Pour ${taille} cm, la taille conseillée est <strong>${t}</strong> (${a} à ${b} cm).`;
    return { t, msg };
  }
  function geometrie(p, t) {
    const T = tables(p), k = { XS: .9, S: .95, M: 1, L: 1.05, XL: 1.1, XXL: 1.13 }[t] || 1;
    const v = n => valeur(T[n], t);
    const BB = [300, 262], sel = [300 - 34 * k, 262 - 160 * k], tete = [300 + 128 * k, 262 - 140 * k], ar = [142, 252], av = [462, 252];
    const pivot = [tete[0] + 12, tete[1] + 42], stem = 34 + ((v('potence') || 80) - 60) / 40 * 18, man = 24 * ((v('manivelle') || 172.5) / 172.5);
    const L = (a, b, c = '') => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${c}"/>`;
    const tige = [sel[0] - 8 * k, sel[1] - 26 * k];
    const potence = [tete[0] + stem, tete[1] - 6];
    const etiq = (x, y, txt, id) => `<g class="geo-etiq" data-part="${id}"><text x="${x}" y="${y}">${esc(txt)}</text></g>`;
    return `<svg viewBox="0 0 600 390" class="pr-geo" role="img" aria-labelledby="geo-t geo-d"><title id="geo-t">Géométrie du vélo en taille ${esc(t)}</title>
      <desc id="geo-d">Schéma avec les cotes de la taille ${esc(t)} : cintre ${v('cintre') || '?'} mm, potence ${v('potence') || '?'} mm, manivelles ${v('manivelle') || '?'} mm, tige de selle ${v('tige') || '?'} mm.</desc>
      <g class="geo-roues"><circle cx="${ar[0]}" cy="${ar[1]}" r="96"/><circle cx="${av[0]}" cy="${av[1]}" r="96"/><circle cx="${ar[0]}" cy="${ar[1]}" r="82" class="fin"/><circle cx="${av[0]}" cy="${av[1]}" r="82" class="fin"/></g>
      <g class="geo-cadre">${L(BB, sel)}${L(sel, tete)}${L(tete, pivot)}${L(pivot, BB)}${L(BB, ar)}${L(ar, sel)}${L(pivot, av)}</g>
      <g class="geo-part" data-part="tige">${L(sel, tige)}<path d="M${tige[0] - 22} ${tige[1] - 2}h44" class="epais"/></g>
      <g class="geo-part" data-part="potence">${L(tete, potence)}<path d="M${potence[0]} ${potence[1]}c14 0 18 10 16 22s-10 18-18 16" class="epais"/></g>
      <g class="geo-part" data-part="manivelle"><circle cx="${BB[0]}" cy="${BB[1]}" r="11"/>${L(BB, [BB[0] + man * .6, BB[1] + man * .8])}</g>
      ${etiq(tige[0] - 150, tige[1] - 10, `Tige ${v('tige') || '?'} mm`, 'tige')}
      ${etiq(potence[0] - 250, potence[1] - 30, `Potence ${v('potence') || '?'} · cintre ${v('cintre') || '?'} mm`, 'potence')}
      ${etiq(BB[0] - 190, BB[1] + 110, `Manivelles ${v('manivelle') || '?'} mm`, 'manivelle')}
      <text x="420" y="382" class="geo-legende" text-anchor="middle">Taille ${esc(t)} · ${String(v('poids') || '').replace('.', ',')} kg</text></svg>`;
  }
  function specs(p) {
    return `<dl class="pr-specs">${Object.entries(p.caracteristiques).filter(([, v]) => !v.every(x => /non concern/i.test(x))).map(([k, v]) => `<div><dt>${esc(maj1(k))}</dt><dd>${esc(v.join(', '))}</dd></div>`).join('')}
      ${p.poids ? `<div><dt>Poids communiqué</dt><dd>${esc(p.poids)}</dd></div>` : ''}${p.modeles[0].composition ? `<div><dt>Composition</dt><dd>${esc(p.modeles[0].composition)}</dd></div>` : ''}</dl>`;
  }
  /* Créneaux d'atelier : simulés (pas de réservation réelle), mais stables d'un affichage à l'autre */
  function creneaux() {
    const j = new Date(); j.setHours(0, 0, 0, 0);
    const out = [];
    for (let d = 1; out.length < 5 && d < 10; d++) {
      const x = new Date(j.getTime() + d * 864e5); if (x.getDay() === 0) continue;
      const graine = x.getDate() * 7 + x.getMonth() * 31;
      const h = ['9 h 30', '11 h', '14 h', '16 h 30', '18 h'].filter((_, i) => (graine + i * 3) % 4 !== 0);
      out.push({ jour: x.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }), heures: h, cle: x.toISOString().slice(0, 10) });
    }
    return out;
  }
  function accessoires(p) {
    const t = tout(p), A = [];
    const ref = (re) => (t.match(re) || [])[1];
    if (/pédales automatiques/i.test(t)) A.push({ nom: 'Pédales automatiques', pourquoi: 'Le vélo est livré avec des pédales plates. Decathlon conseille des pédales automatiques pour exploiter pleinement le vélo.', q: 'pédales automatiques gravel', quand: ['sorties', 'bikepacking'] });
    const v = ref(/valves ref (\d+)/i), l = ref(/liquide préventif ref (\d+)/i);
    if (v) A.push({ nom: 'Kit tubeless : valves et liquide', pourquoi: `Les roues sont « tubeless ready », mais le kit n'est pas fourni (réf. ${v} et ${l}). Moins de crevaisons sur les cailloux.`, q: v, quand: ['terre', 'boue', 'gravier', 'bikepacking'] });
    const s = ref(/stickers de protection transparents suivants : (\d+)/i);
    if (s) A.push({ nom: 'Stickers de protection du cadre', pourquoi: `Avec des sacoches, le cadre frotte. Ces films (réf. ${s}) résistent à l'eau et aux UV.`, q: s, quand: ['bikepacking', 'boue'] });
    if (/inserts/i.test(t)) A.push({ nom: 'Sacoches de fourche', pourquoi: 'La fourche a trois inserts de chaque côté pour des sacoches ou des porte-bidons.', q: 'sacoche fourche vélo', quand: ['bikepacking'] });
    if (/garde boue et porte bagage/i.test(t)) A.push({ nom: 'Garde-boue et porte-bagage', pourquoi: 'Le cadre et la fourche sont compatibles : utile pour rouler tous les jours.', q: 'garde boue gravel', quand: ['velotaf', 'boue'] });
    const ctx = [S.usage, S.terrain];
    return A.map(a => ({ ...a, pertinent: a.quand.some(x => ctx.includes(x)) })).sort((a, b) => b.pertinent - a.pertinent);
  }
  function reparabilite(p) {
    const t = tout(p), R = [];
    if (/BSA/.test(t)) R.push(['Boîtier de pédalier fileté BSA', 'un standard qui se démonte avec des outils courants.']);
    if (/centerlock/i.test(t)) R.push(['Disques Centerlock', "se changent en un tour de clé, sans abîmer le moyeu."]);
    if (/tubeless ready/i.test(t)) R.push(['Roues tubeless ready', 'on répare une petite crevaison sans démonter le pneu.']);
    if (/1x12|mono plateau/i.test(t)) R.push(['Un seul plateau', 'pas de dérailleur avant : moins de pièces à régler et à remplacer.']);
    if (/clé dynamométrique/i.test(t)) R.push(['Clé dynamométrique fournie', 'pour serrer juste, sans casser la fourche carbone.']);
    if (p.piecesUrl) R.push(['Pièces détachées', 'Decathlon vend les pièces de ce modèle.']);
    return R;
  }
  function atelier(p, niveau, pf) {
    const T = tables(p), m = p.modeles[0], ordre = Object.keys(T.guide.v);
    const tv = tailleVelo(p, num(S.taille) || 0, num(S.entrejambe) || 0);
    const t = (tv && tv.t) || 'M', sku = m.skus.find(s => s.taille === t) || m.skus[0];
    const prix = sku.prix, avant = sku.prixAvant, fin = sku.finPromo ? new Date(new Date(sku.finPromo).getTime() - 1) : null;
    const pneu = tout(p), pmin = num((pneu.match(/mini\s*:\s*([\d,.]+)\s*bar/i) || [])[1] || 2.5), pmax = num((pneu.match(/maxi\s*:\s*([\d,.]+)\s*bar/i) || [])[1] || 3.5);
    const lim = num((p.limite.match(/(\d+)\s*Kg/i) || [])[1] || 110), poidsVelo = valeur(T.poids, t) || 11;
    const poids = num(S.poids) || 75, sac = num(S.bagages) || 0, ter = TERRAINS.find(x => x.id === S.terrain) || TERRAINS[1];
    const charge = poids + sac;
    const pression = Math.min(pmax, Math.max(pmin, pmin + (charge - 55) / (lim - 55) * (pmax - pmin) + ter.d));
    const fonctionsVues = niveau === 'debutant' ? p.fonctions.filter(f => /TRANSMISSION|FREINAGE|PNEUS|POSITION/i.test(f.titre)) : p.fonctions.filter(f => !/CHOISIR LA TAILLE|POIDS DU VELO/i.test(f.titre));
    const onglet = Math.min(+S.onglet || 0, fonctionsVues.length - 1);
    const acc = accessoires(p), rep = reparabilite(p), cr = creneaux();
    const garanties = [...p.garantie.matchAll(/(à vie|\d+ ans?) pour (?:le |la |les )?([^,.]+)/g)].map(x => ({ duree: x[1], quoi: x[2].trim(), ans: x[1] === 'à vie' ? 12 : parseInt(x[1]) }));
    return `
    <div class="pr-haut">
      ${galerie(p, m)}
      <div class="pr-infos">
        <p class="pr-sur">${esc(p.marque)} · ${esc(p.nature)} · fiche atelier</p>
        <h1 tabindex="-1">${esc(p.nom)}</h1>
        <p class="pr-note">${etoiles(p.avis.notation)} <a href="#pr-avis">${String(p.avis.notation).replace('.', ',')} / 5 · ${p.avis.count} avis</a></p>
        <p class="pr-resume">${vulgariser(resume(p, niveau), niveau)}</p>
        <p class="pr-prix-velo"><strong>${euros(prix)}</strong>${avant ? ` <s><span class="sr">au lieu de </span>${euros(avant)}</s> <span class="pr-remise">−${Math.floor((1 - prix / avant) * 100)} %</span>` : ''}${fin ? `<small>Prix jusqu'au ${fin.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</small>` : ''}</p>
        <div class="pr-dispo" role="group" aria-label="Disponibilité par taille">${m.skus.map(s => `<span class="${s.taille === t ? 'on' : ''} ${s.magasins ? '' : 'rupture'}"><b>${esc(s.taille)}</b>${s.magasins ? `${s.magasins} magasin${s.magasins > 1 ? 's' : ''}` : 'en ligne'}</span>`).join('')}</div>
        <a class="btn btn-plein pr-achat" href="${esc(p.url)}" target="_blank" rel="noopener">Voir sur decathlon.fr<span class="sr"> (nouvel onglet)</span></a>
        <p class="pr-petit">Musée d'école : aucun achat ici, le bouton ouvre la vraie fiche Decathlon.</p>
      </div>
    </div>
    ${cartel(p, pf)}
    <div class="pr-grille">
      ${section('pr-geom pr-large', 'Ma taille, ma géométrie', `
        <div class="pr-geo-grille">
          <div class="pr-form">
            <label for="pr-taille-cm" class="lab">Ma taille (cm)</label><input id="pr-taille-cm" type="number" inputmode="numeric" min="140" max="210" value="${esc(S.taille)}" data-b="taille" aria-describedby="pr-tv-res">
            <label for="pr-jambe" class="lab">Mon entrejambe (cm, facultatif)</label><input id="pr-jambe" type="number" inputmode="numeric" min="60" max="100" value="${esc(S.entrejambe)}" data-b="entrejambe">
            <p id="pr-tv-res" class="pr-res" aria-live="polite">${tv ? tv.msg : `Entre ta taille : on lit le guide Decathlon (${ordre.map(x => `${x} ${T.guide.v[x][0]}–${T.guide.v[x][1]}`).join(', ')}) et on t'explique.`}</p>
            ${niveau !== 'debutant' ? `<table class="pr-table"><caption class="sr">Cotes par taille</caption><thead><tr><th scope="col">Taille</th>${['cintre', 'potence', 'manivelle', 'tige', 'poids'].map(k => `<th scope="col">${{ cintre: 'Cintre', potence: 'Potence', manivelle: 'Manivelle', tige: 'Tige', poids: 'Poids' }[k]}</th>`).join('')}</tr></thead>
              <tbody>${ordre.map(x => `<tr class="${x === t ? 'on' : ''}"><th scope="row">${x}</th>${['cintre', 'potence', 'manivelle', 'tige', 'poids'].map(k => `<td>${String(valeur(T[k], x) ?? '–').replace('.', ',')}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="pr-petit">Millimètres, sauf le poids (kg). Valeurs lues dans les textes Decathlon.</p>` : ''}
          </div>
          <div class="pr-geo-vue">${geometrie(p, t)}</div>
        </div>`, 'Guide des tailles intelligent')}
      ${section('pr-sim ne', 'Sur ton terrain', `
        <fieldset><legend>Terrain</legend>${radios('terrain', TERRAINS, ter.id)}</fieldset>
        <div class="pr-ligne2"><div><label class="lab" for="pr-poids">Mon poids (kg)</label><input id="pr-poids" type="number" min="35" max="140" value="${poids}" data-b="poids"></div>
        <div><label class="lab" for="pr-sacs">Bagages (kg)</label><input id="pr-sacs" type="number" min="0" max="40" value="${sac}" data-b="bagages"></div></div>
        <div class="pr-res" aria-live="polite">
          <p class="pr-pression"><span class="pr-gros">${pression.toFixed(1).replace('.', ',')} bar</span> conseillés (plage Hutchinson : ${String(pmin).replace('.', ',')} à ${String(pmax).replace('.', ',')} bar).</p>
          <p>${ter.id === 'route' ? 'Sur route, un peu plus de pression : le vélo roule plus vite.' : ter.id === 'boue' ? 'Dans la boue, moins de pression : le pneu s\'écrase et accroche mieux.' : ter.id === 'terre' ? 'Sur la terre, une pression moyenne : du confort sans pincer la chambre.' : 'Sur le gravier, le pneu de 45 mm absorbe les cailloux.'}</p>
          <p class="pr-charge ${charge > lim ? 'trop' : ''}"><span class="pr-jauge" aria-hidden="true"><i style="width:${Math.min(100, charge / lim * 100)}%"></i></span>Charge : ${charge} kg sur ${lim} kg autorisés${charge > lim ? ' : <strong>trop lourd</strong>, allège tes bagages.' : '.'} Le vélo pèse ${String(poidsVelo).replace('.', ',')} kg en plus.</p>
        </div>`, 'Mise en situation')}
      ${section('pr-atouts', 'Ce que ça change pour toi', `<ul class="pr-atouts-l">${p.atouts.map(a => `<li><strong>${esc(maj1(a.titre))}</strong> ${niveau === 'debutant' ? esc(BENEFICE[a.titre] || a.texte) : vulgariser(a.texte, niveau)}</li>`).join('')}</ul>`)}
      ${section('pr-compo pr-large ne', niveau === 'debutant' ? 'Les pièces importantes' : 'Composants', `
        <div class="pr-onglets" role="tablist" aria-label="Composants">${fonctionsVues.map((f, i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="pan-${i}" aria-selected="${i === onglet}" tabindex="${i === onglet ? 0 : -1}" data-b="onglet" data-i="${i}">${esc(maj1(f.titre.toLowerCase()))}</button>`).join('')}</div>
        ${fonctionsVues.map((f, i) => `<div role="tabpanel" id="pan-${i}" aria-labelledby="tab-${i}" ${i === onglet ? '' : 'hidden'} tabindex="0" class="pr-panneau">${f.texte.split('\n\n').map(par => `<p>${vulgariser(par, niveau).replace(/\n/g, '<br>')}</p>`).join('')}</div>`).join('')}`, 'Explorer')}
      ${section('pr-acc ne', 'Accessoires conseillés', `
        <fieldset><legend>Mon usage</legend>${radios('usage', USAGES, S.usage)}</fieldset>
        <ul class="pr-acc-l">${acc.map(a => `<li class="${a.pertinent ? 'pertinent' : ''}"><strong>${esc(a.nom)}</strong>${a.pertinent ? ' <span class="pr-badge">pour ton usage</span>' : ''}<p>${esc(a.pourquoi)}</p><a class="lien" href="https://www.decathlon.fr/search?Ntt=${encodeURIComponent(a.q)}" target="_blank" rel="noopener">Chercher sur decathlon.fr<span class="sr"> (nouvel onglet)</span> <span aria-hidden="true">›</span></a></li>`).join('')}</ul>
        <p class="pr-petit">Chaque conseil vient du texte Decathlon du vélo (références comprises), et remonte quand il colle à ton terrain ou à ton usage.</p>`, 'Recommandation contextuelle')}
      ${section('pr-atelier ne', "Disponibilité de l'atelier", `
        <p>Montage, réglages ou passage en tubeless : choisis un créneau dans l'atelier le plus proche.</p>
        <div class="pr-creneaux">${cr.map(c => `<div class="pr-jour"><p>${esc(maj1(c.jour))}</p><div>${c.heures.map(hh => `<button type="button" class="pr-cren" data-b="creneau" data-j="${esc(c.jour)}" data-h="${esc(hh)}">${esc(hh)}</button>`).join('')}</div></div>`).join('')}</div>
        <p class="pr-res" id="pr-cren-res" aria-live="polite"></p>
        <p class="pr-petit">Démo : créneaux simulés, aucune réservation n'est envoyée.</p>`, 'Atelier')}
      ${section('pr-vie pr-large', 'Seconde vie et réparabilité', `
        <ul class="pr-garanties">${garanties.map(g => `<li><span>${esc(maj1(g.quoi))}</span><span class="pr-jauge" aria-hidden="true"><i style="width:${g.ans / 12 * 100}%"></i></span><strong>${esc(g.duree)}</strong></li>`).join('')}</ul>
        <ul class="pr-conseils">${rep.map(([a, b]) => `<li><strong>${esc(a)}</strong> : ${esc(b)}</li>`).join('')}</ul>
        <p class="pr-sur">Entretien</p>
        <ul class="pr-conseils"><li>Avant chaque sortie : pression des pneus et freins.</li><li>Après la boue : nettoyer, sans jet haute pression.</li><li>${esc(p.rangement.split('\n')[0])}</li></ul>
        ${p.piecesUrl ? `<a class="lien" href="${esc(p.piecesUrl)}" target="_blank" rel="noopener">Pièces détachées de ce vélo<span class="sr"> (nouvel onglet)</span> <span aria-hidden="true">›</span></a>` : ''}`, 'Réparabilité')}
      ${niveau === 'expert' ? section('pr-fiche pr-large', 'Fiche technique complète', `${specs(p)}<p class="pr-petit">${esc(p.tests)}</p>${p.notice ? `<a class="lien" href="${esc(p.notice)}" target="_blank" rel="noopener">Notice du vélo (PDF)<span class="sr"> (nouvel onglet)</span> <span aria-hidden="true">›</span></a>` : ''}`) : ''}
      ${avisBloc(p, niveau)}
    </div>`;
  }

  /* ---------- Pages ---------- */
  function pageProduit(id) {
    const p = trouve(id); if (!p) return null;
    const pf = profil(p);
    const auto = !S.niveau, niveau = S.niveau || (/confirm/.test(niveauProduit(p)) ? 'confirme' : /expert/.test(niveauProduit(p)) ? 'expert' : 'debutant');
    const corps = pf.gabarit === 'atelier' ? atelier(p, niveau, pf) : vestiaire(p, niveau, pf);
    return {
      titre: p.nom,
      lire: { produit: resume(p, niveau) },
      html: `<div class="produit gab-${pf.gabarit}" data-produit="${p.id}" data-niveau="${niveau}" ${S.epure ? 'data-epure' : ''}>
        <div class="wrap">
          <p class="fil"><a href="#hall">Hall</a> / <a href="#boutique">Boutique du musée</a> / ${esc(maj1(p.nature))}</p>
          ${barreNiveau(p, niveau, auto)}
          ${corps}
        </div></div>`
    };
  }
  function pageBoutique() {
    return {
      titre: 'Boutique du musée',
      html: `<div class="boutique"><div class="wrap">
        <p class="fil"><a href="#hall">Hall</a> / Boutique du musée</p>
        <p class="surtitre">Boutique du musée · avec Decathlon</p>
        <h1 tabindex="-1">Des réussites à emporter.</h1>
        <p class="chapo">Le musée raconte les grandes réussites. Le sport en fait aussi de petites : une chaussette qui ne s'use pas, un vélo qui part à l'aventure. Ici, chaque fiche produit est <strong>caméléon</strong> : elle change de forme, de discours et d'outils selon l'objet, et selon ton niveau.</p>
        <div class="bq-grille">${B.map(p => { const pf = profil(p), m = modeleChoisi(p); return `<a class="bq-carte gab-${pf.gabarit}" href="#produit-${p.id}">
          <span class="bq-img"><img src="${img(m.images[0], 600)}" alt="" loading="lazy" width="600" height="600" onerror="this.parentNode.classList.add('sans-image')"></span>
          <span class="bq-gab">Gabarit ${pf.gabarit === 'atelier' ? 'Atelier' : 'Vestiaire'} · complexité ${String(pf.score).replace('.', ',')} / 10</span>
          <strong>${esc(p.nom)}</strong>
          <span>${esc(p.accroche.split('\n')[0])}</span>
          <span class="bq-prix">À partir de ${euros(prixMin(p))}</span></a>`; }).join('')}</div>
        <section class="bq-explique" aria-labelledby="bq-t"><h2 id="bq-t">Une seule page, deux mondes.</h2>
          <ul><li><strong>Vestiaire</strong> (produit simple) : choix du lot, guide pointure, zones renforcées, impact CO₂.</li>
          <li><strong>Atelier</strong> (produit technique) : guide des tailles avec géométrie, simulateur de pression, composants, créneaux d'atelier, réparabilité.</li>
          <li><strong>Pour tout le monde</strong> : niveau débutant, confirmé ou expert, lecture épurée, lecture à voix haute, avis triés pour toi.</li></ul></section>
      </div></div>`
    };
  }

  /* ---------- Interactions ---------- */
  function rerendre(focusSel) {
    const y = window.scrollY;
    h.rendre(false);
    window.scrollTo(0, y);
    if (focusSel) { const el = h.main.querySelector(focusSel); if (el) el.focus({ preventScroll: true }); }
  }
  function installer(aide) {
    h = aide;
    const main = h.main;
    const idProduit = () => main.querySelector('[data-produit]')?.dataset.produit;
    main.addEventListener('change', e => {
      const el = e.target, b = el.dataset.b, id = idProduit(); if (!b || !id) return;
      const sel = el.id ? '#' + CSS.escape(el.id) : null;
      if (b === 'niveau') { S.niveau = el.value; sauver(); rerendre(sel); h.annoncer(`Fiche adaptée au niveau ${NIVEAUX.find(n => n.id === el.value).nom}.`); return; }
      if (b === 'epure') { S.epure = el.checked; sauver(); main.querySelector('.produit').toggleAttribute('data-epure', S.epure); h.annoncer(S.epure ? "Lecture épurée : seulement l'essentiel." : 'Fiche complète.'); return; }
      if (b === 'couleur') { S.couleur[id] = el.value; sauver(); rerendre(`input[name=couleur][value="${el.value}"]`); h.annoncer('Coloris ' + (trouve(id).modeles.find(m => m.id === el.value) || {}).couleur); return; }
      if (b === 'lot') { S.lot = +el.value; sauver(); rerendre(`input[name=lot][value="${el.value}"]`); return; }
      if (b === 'sport') { S.sport = el.value; sauver(); rerendre(`input[name=sport][value="${CSS.escape(el.value)}"]`); return; }
      if (b === 'terrain' || b === 'usage') { S[b] = el.value; sauver(); rerendre(`input[name=${b}][value="${el.value}"]`); return; }
      if (b === 'prio') { S.priorites = [...main.querySelectorAll('[data-b=prio]:checked')].map(x => x.value); sauver(); rerendre(`[data-b=prio][value="${el.value}"]`); h.annoncer('Avis triés à nouveau.'); return; }
      if (b === 'piedcm') { const cm = num(el.value); if (cm) { S.pointure = String(Math.round(1.5 * (cm + 1.5) * 2) / 2); sauver(); rerendre('#pr-pointure'); h.annoncer(`Pointure estimée : ${S.pointure}.`); } return; }
      if (['pointure', 'taille', 'entrejambe', 'poids', 'bagages'].includes(b)) { S[b] = el.value; sauver(); rerendre(sel); return; }
    });
    main.addEventListener('click', e => {
      const el = e.target.closest('[data-b]'); if (!el || !idProduit()) return;
      const b = el.dataset.b;
      if (b === 'photo') { const i = main.querySelector('#pr-img'); i.src = img(el.dataset.u); el.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === el))); }
      if (b === 'onglet') { S.onglet = +el.dataset.i; sauver(); choisirOnglet(el); }
      if (b === 'creneau') {
        main.querySelectorAll('.pr-cren').forEach(x => x.setAttribute('aria-pressed', String(x === el)));
        main.querySelector('#pr-cren-res').textContent = `Créneau choisi : ${el.dataset.j}, ${el.dataset.h}. (Démo : rien n'est envoyé.)`;
      }
    });
    /* Onglets au clavier : flèches, Début, Fin */
    main.addEventListener('keydown', e => {
      const t = e.target.closest('[role=tab]'); if (!t) return;
      const l = [...t.parentNode.querySelectorAll('[role=tab]')], i = l.indexOf(t);
      const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: l.length - 1 }[e.key];
      if (k === undefined) return;
      e.preventDefault(); const n = l[(k + l.length) % l.length]; S.onglet = l.indexOf(n); sauver(); choisirOnglet(n); n.focus();
    });
    function choisirOnglet(tab) {
      tab.parentNode.querySelectorAll('[role=tab]').forEach(x => { const on = x === tab; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; main.querySelector('#' + x.getAttribute('aria-controls')).hidden = !on; });
    }
  }

  return { installer, pageProduit, pageBoutique, profil, resume, textesAudio, tables, trouve };
})();
