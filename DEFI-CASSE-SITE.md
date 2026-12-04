# Défi « Casse-site » : Casse-musée

**Lien direct** : https://inxxs00.github.io/musee-des-reussites/#casser (la partie démarre toute seule sur le hall).
Sur n'importe quelle page du musée, le bouton **marteau** de l'en-tête lance aussi une partie.

## L'idée

Un casse-briques où **les briques sont le site lui-même** : les mots des titres et des textes, les boutons, le menu, les cartes des œuvres, les modèles 3D. On casse vraiment la page qu'on est en train de lire.

C'est le musée des réussites de l'Humanité, et une IA de 2046 nous a laissé des souvenirs qui s'effacent. Ici, on démolit le musée pour les récupérer :
- **casser une œuvre libère son souvenir**, une capsule qui affiche son année ;
- il faut la rattraper avec la raquette pour sauver le souvenir ;
- chaque souvenir sauvé compte dans le reste du site (aile du futur, fiches, jetons de mémoire).

## Les mécaniques

- **Chaque page est un niveau différent** : le hall, les salles, une fiche d'œuvre, la frise ou la page 404 donnent des niveaux différents.
- **Les titres résistent** : il faut deux coups sur les mots d'un grand titre et sur les modèles 3D. Une brique touchée tremble et se fissure.
- **Les débris tombent vraiment** : une copie de l'élément chute en tournoyant, avec des éclats de sa couleur et l'écran qui tremble.
- **Le combo** : les briques cassées sans repasser par la raquette multiplient les points (jusqu'à ×8).
- **Les bonus** :
  - Multibille ;
  - Raquette XXL ;
  - Bille de feu, qui traverse tout ;
  - Vie en plus.
- **La raquette** est une règle de conservateur de musée, et l'angle de rebond dépend de l'endroit touché.
- **La fin** : « Réparer le musée » fait revenir chaque élément à sa place, en animation. Rien n'est cassé pour de vrai.

## Les commandes

- **Sur ordinateur** : la souris ou les flèches bougent la raquette, un clic ou la barre d'espace lance la bille, et Échap quitte.
- **Sur téléphone** : on glisse le doigt pour bouger la raquette et on touche l'écran pour lancer.
- **Accessibilité** :
  - le score, les vies, les souvenirs et la fin de partie sont annoncés aux lecteurs d'écran ;
  - l'option « Réduire les animations » coupe les débris et les secousses ;
  - les sons se coupent dans « Confort de visite ».

## Le code

Tout est dans `casse.js`, en JavaScript sans bibliothèque :
- les briques sont choisies dans la page (éléments visibles, sans brique à l'intérieur), et les grands textes sont découpés mot par mot ;
- le moteur physique avance par petits pas (collisions cercle contre rectangle) ;
- un canevas transparent est posé par-dessus la page ;
- les débris sont animés avec la Web Animations API.
