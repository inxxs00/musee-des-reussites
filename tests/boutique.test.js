import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { charger } from './charger.js';

let B, ch, velo, main, rendus;
const boutonLire = cle => `<button type="button" data-lire="${cle}"><span class="lbl">Écouter</span></button>`;

beforeAll(async () => {
  await charger('boutique-data.js', 'boutique.js');
  B = window.Boutique;
  ch = B.trouve('chaussettes-rs100');
  velo = B.trouve('gravel-grvl-af');
  main = document.createElement('main');
  document.body.appendChild(main);
  /* rendre() imite le routeur du site : il réaffiche la page produit courante */
  B.installer({ main, rendre: () => { rendus++; const id = location.hash.slice(9); main.innerHTML = B.pageProduit(id).html; }, annoncer: () => {}, boutonLire });
});
beforeEach(() => { localStorage.clear(); rendus = 0; });

const afficher = id => { location.hash = '#produit-' + id; main.innerHTML = B.pageProduit(id).html; };
const changer = (sel, val) => { const el = main.querySelector(sel); if (val !== undefined) el.value = val; else el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); };

describe('Moteur caméléon : un gabarit selon l’article', () => {
  it('les chaussettes prennent le gabarit Vestiaire, le vélo le gabarit Atelier', () => {
    expect(B.profil(ch).gabarit).toBe('vestiaire');
    expect(B.profil(velo).gabarit).toBe('atelier');
    expect(B.profil(ch).score).toBeLessThan(5);
    expect(B.profil(velo).score).toBeGreaterThanOrEqual(5);
  });
  it('chaque point de l’indice est expliqué', () => {
    B.profil(velo).raisons.forEach(r => { expect(typeof r.t).toBe('string'); expect(r.v).toBeGreaterThanOrEqual(0); });
  });
  it('lit les tableaux par taille cachés dans les textes Decathlon', () => {
    const T = B.tables(velo);
    expect(T.guide.v.M).toEqual([173, 180]);
    expect(T.potence.v.M).toBe(80);
    expect(T.manivelle.v.XS).toBe(165);
    expect(T.poids.v.M).toBeCloseTo(10.88);
  });
  it('rend deux pages vraiment différentes', () => {
    const a = B.pageProduit(ch.id).html, b = B.pageProduit(velo.id).html;
    expect(a).toContain('gab-vestiaire'); expect(a).toContain('Combien de paires');
    expect(b).toContain('gab-atelier'); expect(b).toContain('Ma taille, ma géométrie');
    expect(B.pageProduit('inconnu')).toBeNull();
    expect(B.pageBoutique().html).toContain('Gabarit Atelier');
  });
});

describe('Niveau du visiteur : le discours change', () => {
  it('un résumé différent par niveau, plus technique pour l’expert', () => {
    const d = B.resume(velo, 'debutant'), e = B.resume(velo, 'expert');
    expect(d).not.toBe(e);
    expect(e).toMatch(/Centerlock|axes traversants/i);
    expect(B.textesAudio()).toHaveLength(6);
  });
  it('le débutant voit le glossaire, l’expert la fiche technique complète', () => {
    afficher(velo.id);
    changer('#niveau-debutant');
    expect(main.innerHTML).toContain('glose-def');
    expect(main.innerHTML).not.toContain('Fiche technique complète');
    changer('#niveau-expert');
    expect(main.innerHTML).toContain('Fiche technique complète');
    expect(main.innerHTML).not.toContain('glose-def');
  });
});

describe('Guide des tailles intelligent', () => {
  it('vélo : taille au milieu d’une plage', () => {
    afficher(velo.id); changer('#pr-taille-cm', '176');
    expect(main.querySelector('#pr-tv-res').textContent).toMatch(/taille conseillée est M/);
  });
  it('vélo : pile entre deux tailles, on prend la plus petite (conseil Decathlon)', () => {
    afficher(velo.id); changer('#pr-taille-cm', '165');
    expect(main.querySelector('#pr-tv-res').textContent).toMatch(/plus petite, XS/);
  });
  it('vélo : en haut de plage avec de longues jambes, on monte d’une taille', () => {
    afficher(velo.id); changer('#pr-jambe', '86'); changer('#pr-taille-cm', '179');
    expect(main.querySelector('#pr-tv-res').textContent).toMatch(/la L/);
  });
  it('vélo : hors des tailles proposées', () => {
    afficher(velo.id); changer('#pr-taille-cm', '140');
    expect(main.querySelector('#pr-tv-res').textContent).toMatch(/pas de taille/);
  });
  it('chaussettes : pointure, entre deux tailles, et estimation par la longueur du pied', () => {
    afficher(ch.id); changer('#pr-pointure', '40');
    expect(main.querySelector('#pr-taille-res').textContent).toMatch(/39\/42/);
    changer('#pr-pointure', '38.5');
    expect(main.querySelector('#pr-taille-res').textContent).toMatch(/entre deux tailles/);
    changer('#pr-pied-cm', '26');
    expect(main.querySelector('#pr-pointure').value).toBe('41.5');
  });
});

describe('Mise en situation, accessoires et avis', () => {
  it('la pression conseillée reste dans la plage Hutchinson, plus basse dans la boue', () => {
    afficher(velo.id); changer('#terrain-route');
    const route = parseFloat(main.querySelector('.pr-gros').textContent.replace(',', '.'));
    changer('#terrain-boue');
    const boue = parseFloat(main.querySelector('.pr-gros').textContent.replace(',', '.'));
    expect(boue).toBeLessThan(route);
    [route, boue].forEach(p => { expect(p).toBeGreaterThanOrEqual(2.5); expect(p).toBeLessThanOrEqual(3.5); });
  });
  it('signale une charge trop lourde (110 kg maximum)', () => {
    afficher(velo.id); changer('#pr-poids', '100'); changer('#pr-sacs', '20');
    expect(main.querySelector('.pr-charge').classList.contains('trop')).toBe(true);
  });
  it('les accessoires liés à l’usage remontent en premier', () => {
    afficher(velo.id); changer('#usage-velotaf');
    const premier = main.querySelector('.pr-acc-l li');
    expect(premier.classList.contains('pertinent')).toBe(true);
  });
  it('les avis sont triés selon le niveau, l’usage et les priorités, avec la raison', () => {
    afficher(ch.id); changer('#niveau-debutant'); changer('[data-b=sport][value=tennis]'); changer('[data-b=prio][value=taille]');
    const raison = main.querySelector('.pr-pourquoi').textContent;
    expect(raison).toMatch(/même niveau|même usage|taille/);
  });
  it('lots, coloris et lecture épurée', () => {
    afficher(ch.id); changer('input[name=lot][value="2"]');
    expect(main.querySelector('.pr-prix').textContent).toMatch(/7,98/);
    const autre = ch.modeles[0].id; changer(`input[name=couleur][value="${autre}"]`);
    expect(main.querySelector('.pr-couleurs legend').textContent).toContain(ch.modeles[0].couleur);
    changer('[data-b=epure]');
    expect(main.querySelector('.produit').hasAttribute('data-epure')).toBe(true);
  });
  it('onglets au clavier et créneaux d’atelier', () => {
    afficher(velo.id);
    const tabs = main.querySelectorAll('[role=tab]');
    tabs[0].focus();
    tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    tabs[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    tabs[2].click();
    expect(main.querySelector('#pan-2').hidden).toBe(false);
    main.querySelector('.pr-cren').click();
    expect(main.querySelector('#pr-cren-res').textContent).toMatch(/Créneau choisi/);
    main.querySelectorAll('[data-b=photo]')[1].click();
    expect(main.querySelectorAll('[data-b=photo]')[1].getAttribute('aria-pressed')).toBe('true');
  });
});
