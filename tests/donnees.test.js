import { describe, it, expect, beforeAll } from 'vitest';
import { charger } from './charger.js';

let M;
beforeAll(async () => { await charger('data.js'); M = window.MUSEE; });

describe('Données du musée (sujet national : 2006 à 2046)', () => {
  it('expose 36 réussites réelles, toutes entre 2006 et 2026', () => {
    expect(M.oeuvres).toHaveLength(36);
    M.oeuvres.forEach(o => { expect(o.annee).toBeGreaterThanOrEqual(2006); expect(o.annee).toBeLessThanOrEqual(2026); });
  });
  it('chaque réussite réelle a au moins une source avec un lien https', () => {
    M.oeuvres.forEach(o => {
      expect(o.sources.length, o.id).toBeGreaterThan(0);
      o.sources.forEach(s => expect(s.url, o.id).toMatch(/^https:\/\//));
    });
  });
  it('les réussites du futur sont toutes après 2026 (fiction)', () => {
    expect(M.futur.length).toBeGreaterThan(0);
    M.futur.forEach(o => expect(o.annee).toBeGreaterThan(2026));
  });
  it('les identifiants sont uniques', () => {
    const ids = [...M.oeuvres, ...M.futur].map(o => o.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('chaque œuvre réelle appartient à une salle ou à une collection existante', () => {
    const lieux = new Set([...M.salles, ...(M.collections || [])].map(s => s.id));
    M.oeuvres.forEach(o => expect(lieux.has(o.salle), o.id).toBe(true));
  });
  it('la visite guidée, le quiz et l’exposition éphémère pointent vers de vraies œuvres', () => {
    const ids = new Set([...M.oeuvres, ...M.futur].map(o => o.id));
    M.ephemere.oeuvres.forEach(id => expect(ids.has(id), id).toBe(true));
    expect(M.visite.length).toBeGreaterThan(0);
    M.quiz.forEach(q => { expect(q.choix.length).toBeGreaterThan(1); expect(q.bon).toBeGreaterThanOrEqual(0); expect(q.bon).toBeLessThan(q.choix.length); expect(ids.has(q.oeuvre), q.oeuvre).toBe(true); });
  });
});
