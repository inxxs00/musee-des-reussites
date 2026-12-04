import { describe, it, expect, beforeAll } from 'vitest';
import { charger } from './charger.js';

beforeAll(() => charger('voix.js'));

describe('Voix : découpage en phrases', () => {
  it('coupe un texte en phrases sans perdre la ponctuation', () => {
    expect(window.Voix.phrases('Bonjour. Bienvenue au musée ! Ça va ?')).toEqual(['Bonjour.', 'Bienvenue au musée !', 'Ça va ?']);
  });
  it('ignore les morceaux sans lettre ni chiffre et normalise les espaces', () => {
    expect(window.Voix.phrases('  Un   texte...   ')).toEqual(['Un texte...']);
    expect(window.Voix.phrases('. . .')).toEqual([]);
  });
});

describe('Voix : clé FNV-1a partagée avec le générateur Python', () => {
  it('donne une clé hexadécimale de 8 caractères, stable', () => {
    const k = window.Voix.cle('Bonjour.');
    expect(k).toMatch(/^[0-9a-f]{8}$/);
    expect(window.Voix.cle('Bonjour.')).toBe(k);
  });
  it('ne dépend pas des espaces en trop, mais distingue les textes', () => {
    expect(window.Voix.cle('  Bonjour.  ')).toBe(window.Voix.cle('Bonjour.'));
    expect(window.Voix.cle('Bonjour !')).not.toBe(window.Voix.cle('Bonjour.'));
  });
  it('calcule la valeur FNV-1a attendue sur un exemple connu', () => {
    /* FNV-1a 32 bits de "a" = 0xe40c292c */
    expect(window.Voix.cle('a')).toBe('e40c292c');
  });
});
