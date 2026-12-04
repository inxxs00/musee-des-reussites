# Nuit de l'Info 2026 : rendu du sujet national

**Équipe** : Oceans'8
**Projet** : Musée des réussites de l'Humanité, 2006 à 2046
**Site** : https://inxxs00.github.io/musee-des-reussites/
**Code source** : https://github.com/inxxs00/musee-des-reussites (licence libre, voir `LICENSE`)

## Le sujet, et notre réponse

> « Créer votre musée des réussites de l'Humanité. Que s'est-il passé entre 2006 et 2046 ? […] Visites guidées, salles thématiques, collections insolites, expositions permanentes ou éphémères… Vos souvenirs du futur commencent déjà à s'effacer. […] Un musée ouvert à toutes et tous, accessible au plus grand nombre. »

| Ce que demande le sujet | Où le trouver sur le site |
|---|---|
| Une obscure IA nous projette en 2046, puis nous ramène en 2026 | Le récit du hall (accueil). |
| Les réussites de **2006 à 2046** | 36 œuvres **réelles et sourcées** de 2006 à 2026 (page **Sources**), puis des œuvres **imaginées** de 2027 à 2046, rayées et marquées « Fiction » (**Aile du futur**). |
| **Salles thématiques** | 5 salles : Santé, Climat et nature, Espace, Numérique, Société (plan du hall, menu). |
| **Visites guidées** | **Visite** guidée pas à pas, lue à voix haute avec une voix naturelle (environ 5 minutes). |
| **Collections insolites** | **Insolite** : ruban adhésif, jeu vidéo, steak de laboratoire, hélicoptère martien… |
| **Expositions permanentes ou éphémères** | Les salles sont permanentes. L'exposition **Éphémère** « Nées en décembre » ferme au lever du soleil, avec un compte à rebours. |
| **Les souvenirs du futur s'effacent, le temps presse** | Les œuvres du futur restent floues tant qu'on ne les a pas ouvertes. Le hall compte les souvenirs sauvés. |
| Partager ses découvertes, guider les Nuitudiants | Chaque visiteur peut **ajouter sa propre réussite imaginée** dans l'aile du futur. Un **quiz** clôt la visite. La **frise** montre les 40 ans d'un coup d'œil. |
| Donner vie au musée, faire rêver | Le **Musée 3D** : on s'y promène à la première personne, avec un modèle 3D pour chaque œuvre et son cartel. |
| **Ouvert à toutes et tous, accessible** | Voir ci-dessous. |

## Accessibilité (« un musée ouvert à toutes et tous »)

- Le site se parcourt entièrement au clavier : lien d'évitement, focus visible, titres et repères sémantiques.
- Le panneau **Confort de visite** propose :
  - la taille du texte ;
  - les thèmes clair, sombre ou **contraste fort** ;
  - le **langage simple** ;
  - le **texte aéré** (aide à la dyslexie) ;
  - la **réduction des animations** ;
  - le choix de la voix et de sa vitesse.
- La **lecture à voix haute** utilise une voix naturelle libre (Piper, voix Siwis), pré-enregistrée, qui ne dépend d'aucun service en ligne.
- La police **Atkinson Hyperlegible** est conçue pour les personnes malvoyantes. Aucune information ne passe par la couleur seule.
- Le musée 3D a toujours une version classique, avec les mêmes œuvres.

## Les défis rendus avec ce même musée

| Défi | Dans le musée | Documentation |
|---|---|---|
| All in sur l'expérience utilisateur (CGI) | La **Table du Temps** : roulette pipée par une IA, duel de bluff, jetons de mémoire | [GUIDE-JURY.md](GUIDE-JURY.md) |
| Casse-site | **Casse-musée** : un casse-briques avec les mots et les œuvres du site (bouton marteau) | [DEFI-CASSE-SITE.md](DEFI-CASSE-SITE.md) |
| Copilote responsable | **Mnémo** : le copilote de visite (bouton en bas à droite), et sa documentation à `#copilote` | [DEFI-COPILOTE.md](DEFI-COPILOTE.md) |
| Description produit caméléon (Decathlon) | La **Boutique du musée** : une fiche produit qui change selon l'article et selon ton niveau | [DEFI-CAMELEON.md](DEFI-CAMELEON.md) |

## Lancer le projet

- **En ligne** : https://inxxs00.github.io/musee-des-reussites/
- **En local** : aucun outil à installer. Dans le dossier, lancez `python3 -m http.server 8765`, puis ouvrez http://localhost:8765/.

## Technique

Le site est écrit en HTML, CSS et JavaScript, sans framework. Le musée en 3D utilise three.js. Il est hébergé sur GitHub Pages.
