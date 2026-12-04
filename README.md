# Musée des réussites de l'Humanité, 2006 à 2046

Projet de la Nuit de l'Info 2026, équipe **Oceans'8**.

- **Site** : https://inxxs00.github.io/musee-des-reussites/
- **Rendu du sujet national** : [RENDU-SUJET-NATIONAL.md](RENDU-SUJET-NATIONAL.md)
- **Défis** : [Casino (CGI)](GUIDE-JURY.md) · [Casse-site](DEFI-CASSE-SITE.md) · [Copilote responsable](DEFI-COPILOTE.md) · [Decathlon caméléon](DEFI-CAMELEON.md)

Un musée en ligne : un hall avec un plan cliquable, 5 salles (Santé, Climat et nature, Espace, Numérique, Société), une frise de 2006 à 2046, une visite guidée lue à voix haute et une aile du futur où chaque visiteur peut ajouter sa propre réussite imaginée (gardée dans son navigateur), et un quiz de fin de visite.

Un **musée en 3D** (`#musee-3d`, fichier `musee3d.js`) permet de s'y promener à la première personne : hall en hexagone, six salles, un vrai modèle 3D pour chaque œuvre (fichier `modeles.js` : flacon de vaccin, rover Curiosity, télescope James Webb, plateau de go…), qui tourne sur son socle, avec son cartel. La touche R (ou « Examiner en 3D ») ouvre l'œuvre en grand pour la voir sous tous les angles. Les fiches des œuvres montrent le même modèle. Clavier (ZQSD ou flèches, R pour examiner, E pour la fiche, L pour écouter), souris, ou joystick tactile. Le musée classique reste disponible avec exactement les mêmes œuvres.

Les sculptures 3D (three.js) ne sont chargées qu'à la première page qui en montre une, pour que le hall s'ouvre vite sur téléphone.

- **2006 à 2026 : réel.** Chaque œuvre a au moins une source (ONU, OMS, agences spatiales, prix Nobel, agences du médicament). Voir la page « Sources » du site.
- **2027 à 2046 : fiction.** Ces œuvres sont imaginées, rayées et marquées « Fiction » partout.

## Accessibilité

- Navigation complète au clavier, lien d'évitement, focus visible.
- Réglages « Confort de visite » : taille du texte, thème clair, sombre ou contraste fort, langage simple, texte aéré, réduction des animations, vitesse de la voix.
- Lecture à voix haute avec une voix naturelle pré-enregistrée (Piper, voix Siwis), et la synthèse du navigateur en secours.
- Police Atkinson Hyperlegible (Braille Institute).
- Aucune information portée par la couleur seule.
- Contrôle automatique axe-core (WCAG 2.1 AA) : 0 violation détectée sur les pages testées.

## Lancer le site

Aucune installation. Ouvrir `index.html` dans un navigateur, ou servir le dossier :

```
python3 -m http.server 8000
```

## Modifier le contenu

Tout le contenu est dans `data.js` (salles, œuvres, sources, fiction, étapes de la visite). Les pictogrammes sont dans `icons.js`.

## Licences

- Code : licence MIT (voir `LICENSE`).
- Textes et pictogrammes : CC BY-SA 4.0.

## Selon le sujet 2026

- **Le récit** : une IA t'a projeté en 2046, tes souvenirs du futur s'effacent. Les œuvres de l'aile du futur restent floues tant que tu ne les as pas ouvertes ; une jauge dans le hall compte les souvenirs sauvés.
- **Collection insolite** (`#salle-insolite`) : six réussites réelles et inattendues, chacune avec son modèle 3D, avec leurs sources (graphène et ruban adhésif, joueurs de Foldit, steak cultivé, cœur de Pluton, sauvetage de Tham Luang, hélicoptère Ingenuity).
- **Exposition éphémère** (`#ephemere`) : « Nées en décembre », quatre réussites des collections nées en décembre, réunies le temps de la Nuit, avec un compte à rebours jusqu'au lever du soleil, puis une lettre (fiction) de 2046 aux Nuitudiants.

## Défi « All in sur l'expérience utilisateur » (casino)

La **Table du Temps** (`#table`) : jetons de mémoire gagnés en visitant, roulette de 37 cases (les 36 œuvres réelles et le zéro, l'aile du futur) que l'IA pipe selon tes goûts en montrant pourquoi, et duel « Avant ou après ? » contre Ada, une croupière IA qui bluffe. L'IA (`ia.js`) tourne dans le navigateur : TF-IDF, échantillonnage de Thompson, Elo. Aucun argent réel. Détails, références et easter eggs : [GUIDE-JURY.md](GUIDE-JURY.md).

## Défi « Casse-site » : Casse-musée

Un casse-briques dont les briques sont la page elle-même (mots, boutons, menu, cartes, modèles 3D). Casser une œuvre libère son souvenir, à rattraper avec la raquette. Bouton marteau dans l'en-tête, ou lien direct `#casser`. Détails : [DEFI-CASSE-SITE.md](DEFI-CASSE-SITE.md).

## Défi « Copilote responsable » : Mnémo

Copilote du musée, présenté dans le hall : il vérifie un souvenir, retrouve une réussite et compose une visite, uniquement à partir des réussites sourcées. Il affiche sa confiance et ses limites, et propose un mode sans IA. Il n'y a aucune clé dans le navigateur. Documentation : page `#copilote` et [DEFI-COPILOTE.md](DEFI-COPILOTE.md).

## Voix naturelle

Les textes lus à voix haute sont pré-enregistrés avec **Piper** (synthèse vocale neuronale libre) et la voix française **Siwis**, dans `audio/voix/` (une phrase par fichier). Une phrase non enregistrée est lue par la voix du navigateur. Pour régénérer après une modification des textes : voir `outils/voix.py`.

## Défi Decathlon « Description produit caméléon » : la Boutique du musée

- **En ligne** : https://inxxs00.github.io/musee-des-reussites/#boutique
- **Code** : https://github.com/inxxs00/musee-des-reussites (fichiers `boutique.js`, `boutique-data.js` et section « Boutique caméléon » de `style.css`).
- **Explications pour le jury** : [DEFI-CAMELEON.md](DEFI-CAMELEON.md).
- **Lancer en local** : `python3 -m http.server 8765` dans le dossier, puis http://localhost:8765/#boutique.
