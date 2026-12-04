import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { charger } from './charger.js';

let IA, M;
beforeAll(async () => { await charger('data.js', 'ia.js'); M = window.MUSEE; IA = window.IA; IA.charger(M.oeuvres); });
beforeEach(() => IA.oublier());

describe('IA : recherche TF-IDF et similarité cosinus', () => {
  it('retrouve le vaccin contre Ebola', () => {
    const r = IA.chercher('vaccin Ebola', 3);
    expect(r.length).toBeGreaterThan(0);
    expect(r[0].o.titre.toLowerCase()).toContain('ebola');
    expect(r[0].score).toBeGreaterThan(0);
    expect(r[0].score).toBeLessThanOrEqual(1);
  });
  it('trie les résultats par score décroissant et respecte la limite', () => {
    const r = IA.chercher('espace planète Mars', 4);
    expect(r.length).toBeLessThanOrEqual(4);
    for (let i = 1; i < r.length; i++) expect(r[i - 1].score).toBeGreaterThanOrEqual(r[i].score);
  });
  it('ne renvoie rien pour une requête vide ou faite de mots vides', () => {
    expect(IA.chercher('')).toEqual([]);
    expect(IA.chercher('le la les de')).toEqual([]);
  });
});

describe('IA : roue pipée (Thompson + softmax)', () => {
  it('donne une loi de probabilité valide sur les 37 cases', () => {
    const p = IA.probabilites(new Set());
    const somme = Object.values(p.pr).reduce((a, b) => a + b, 0) + p.zero;
    expect(somme).toBeCloseTo(1, 6);
    expect(Object.keys(p.pr)).toHaveLength(36);
    expect(p.zero).toBeCloseTo(1 / 37, 6);
    Object.values(p.pr).forEach(x => expect(x).toBeGreaterThan(0));
  });
  it('apprend : une salle aimée gagne en préférence', () => {
    const o = M.oeuvres.find(x => x.salle === 'espace');
    const avant = IA.preferences(['espace'])[0].moyenne;
    for (let i = 0; i < 5; i++) IA.signal(o.id, 2);
    expect(IA.preferences(['espace'])[0].moyenne).toBeGreaterThan(avant);
    expect(IA.interets().length).toBeGreaterThan(0);
  });
  it('explique ses choix', () => {
    const o = M.oeuvres[0];
    IA.signal(o.id, 2);
    const raisons = IA.pourquoi(M.oeuvres[1], new Set());
    expect(Array.isArray(raisons) || typeof raisons === 'string').toBe(true);
  });
});

describe('IA : duel « avant ou après » (Elo et bluff)', () => {
  it('compose une paire d’œuvres d’années différentes avec une chance entre 0 et 1', () => {
    const p = IA.paire(M.oeuvres);
    expect(p.a.annee).not.toBe(p.b.annee);
    expect(p.chance).toBeGreaterThan(0);
    expect(p.chance).toBeLessThan(1);
  });
  it('le croupier dit la vérité ou bluffe, avec un taux entre 10 et 35 %', () => {
    const p = IA.paire(M.oeuvres);
    const c = IA.croupier(p);
    expect(['avant', 'apres']).toContain(c.verite);
    expect(c.bluff ? c.dit !== c.verite : c.dit === c.verite).toBe(true);
    expect(c.taux).toBeGreaterThanOrEqual(0.1);
    expect(c.taux).toBeLessThanOrEqual(0.35);
    IA.bluffJoue(c.bluff, true);
  });
  it('le classement Elo monte après une victoire et baisse après une défaite', () => {
    const p = IA.paire(M.oeuvres);
    const e0 = IA.etat.elo;
    expect(IA.resultatDuel(p, true)).toBeGreaterThan(e0);
    const e1 = IA.etat.elo;
    expect(IA.resultatDuel(p, false)).toBeLessThan(e1);
  });
  it('l’écart d’années visé reste entre 1 et 15 ans', () => {
    const e = IA.ecartCible();
    expect(e).toBeGreaterThanOrEqual(1);
    expect(e).toBeLessThanOrEqual(15);
  });
  it('« oublier » remet tout à zéro', () => {
    IA.signal(M.oeuvres[0].id, 2);
    IA.oublier();
    expect(IA.interets()).toEqual([]);
  });
});
