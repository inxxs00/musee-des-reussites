# Défi « All in sur l'expérience utilisateur » : guide pour le jury

**Projet** : Musée des réussites de l'Humanité (Nuit de l'Info 2026).
**Site en ligne** : https://inxxs00.github.io/musee-des-reussites/
**Code** : https://github.com/inxxs00/musee-des-reussites

## 1. Où se trouve la fonctionnalité, et comment l'utiliser

Le musée raconte vingt ans de réussites réelles (2006 à 2026, toutes sourcées) et vingt ans de réussites imaginées (2027 à 2046). Notre fonctionnalité s'appelle **la Table du Temps**. Elle sert à **découvrir le musée autrement**, et elle est reliée à tout le site.

1. **Les jetons de mémoire** : on les voit partout, en haut à droite du menu. Ils se gagnent **en visitant** :
   - une œuvre ouverte pour la première fois : +1 ;
   - un souvenir du futur sauvé : +3 ;
   - la visite guidée terminée : +5 ;
   - une bonne réponse au quiz : +2, et le quiz terminé : +5 ;
   - la frise ou le musée 3D : +2.

   Le hall affiche les jetons et les 6 souvenirs du futur (des jetons qui se remplissent).
2. **La Table du Temps** (`#table`, accessible par le compteur de jetons ou par la carte du hall). Elle propose deux jeux :
   - **La roulette des découvertes** :
     - une vraie roue européenne de 37 cases ;
     - les cases 1 à 36 sont **les 36 œuvres réelles du musée**, dans l'ordre chronologique ;
     - le **zéro** est l'aile du futur.

     On parie sur une salle avec ses jetons, puis on lance. L'œuvre tirée s'affiche avec son modèle 3D et un lien vers sa fiche. Les boutons « Ça m'intéresse » et « Pas pour moi » apprennent à l'IA ce qu'on aime.
   - **Avant ou après ? Duel contre Ada** :
     - Ada, la croupière IA, retourne deux cartes-œuvres, dont l'une a sa date cachée ;
     - elle dit ce qu'elle « parie »… et elle bluffe parfois ;
     - on mise, on répond, et on apprend la vraie date.
3. **Le mode hasard** : le bouton dé de l'en-tête ouvre une œuvre au hasard, choisie parmi celles qu'on n'a pas encore vues.

Tout se joue au clavier et au lecteur d'écran :
- les choix sont de vrais boutons radio ;
- les résultats sont annoncés (`aria-live`) ;
- la roue s'arrête net si l'option « Réduire les animations » est active ;
- les sons se coupent dans « Confort de visite ».

## 2. La mécanique casino et sa valeur

| Mécanique | Ce qu'elle apporte au visiteur |
|---|---|
| **Jetons** | Récompensent l'exploration et l'apprentissage, pas le hasard. Ils ne s'achètent pas, il n'y a **aucun argent réel**. |
| **Roulette** | Transforme « que voir ensuite ? » en jeu. Chaque tirage est une œuvre à découvrir. |
| **Probabilités affichées** | Pour chaque pari, le site montre les chances et **l'espérance de gain** de la roue honnête et de la roue guidée. Le texte explique l'avantage de la banque (le zéro, 2,7 %). Ici, le zéro fait au contraire *gagner* un souvenir du futur : c'est une petite leçon de probabilités. |
| **Bluff** | Le duel « Avant ou après ? » fait réfléchir à la chronologie : on ne peut pas se contenter de suivre Ada, il faut se souvenir des dates. |

## 3. Comment l'IA intervient (fichier `ia.js`)

L'IA tourne **entièrement dans le navigateur**, sans serveur, sans clé d'API et sans envoyer aucune donnée. Elle a quatre briques, chacune expliquée au visiteur dans « Comment l'IA décide » :

1. **TF-IDF et similarité cosinus** :
   - les textes des 36 œuvres sont découpés en mots, sans mots vides et réduits à leur racine, puis pondérés ;
   - le profil du visiteur est la somme des vecteurs des œuvres qu'il a ouvertes (+1), écoutées (+1,5), aimées (+2) ou rejetées (−1).
2. **Échantillonnage de Thompson** :
   - c'est le « bandit manchot », l'algorithme qui porte le nom de la machine à sous ;
   - chaque salle a une loi Bêta (succès et échecs) ;
   - l'IA tire au sort dans ces lois pour équilibrer ce que le visiteur aime et ce qu'il n'a pas encore essayé.
3. **La roue pipée, mais honnêtement** :
   - le score d'une œuvre vaut 55 % de ressemblance au profil, 30 % de tirage de Thompson et 15 % de nouveauté ;
   - il est réduit si l'œuvre est déjà vue ;
   - les scores passent ensuite par un softmax, mélangé à 15 % d'uniforme pour que toutes les cases restent possibles. Le zéro garde 1/37.
   - Sur la roue, le bord doré de chaque case est proportionnel à sa probabilité. Le visiteur voit le top 5 avec **la raison** de chaque choix (mots partagés avec ses goûts, salle préférée, œuvre pas encore vue).
4. **Elo et bluff** :
   - un classement Elo estime le niveau du visiteur ;
   - Ada choisit l'écart d'années entre les deux œuvres pour viser environ 70 % de réussite (dates plus proches quand on progresse) ;
   - elle bluffe entre 10 % et 35 % du temps, d'autant plus que le visiteur a de bonnes chances : elle essaie de le faire douter quand il est en confiance.

Un bouton « Effacer ce que l'IA sait de moi » remet tout à zéro.

## 4. Références casino supplémentaires (bonus)

1. **Page 404 thématisée** « Rien ne va plus » : les cartes 4♠ et 4♥ encadrent un jeton 0 qui tourne, avec un bouton « Une œuvre au hasard ». Essayez `#nimporte-quoi`.
2. **Mode aléatoire** : le bouton dé de l'en-tête.
3. **Sons synthétisés** (Web Audio, aucun fichier) : jeton, cliquetis de la bille, gain, perte, carte, dés, jackpot.
4. **Avatar thématisé** : Ada est un jeton de casino avec un visage. Elle fait un clin d'œil quand elle a bluffé.
5. **Easter egg 777** : tapez `7 7 7` n'importe où sur le site, pour un jackpot de 77 jetons (une fois) et des confettis en jetons.
6. **Code Konami** (↑ ↑ ↓ ↓ ← → ← → B A) : mode néon de Las Vegas.
7. **Message dans la console** du navigateur : « ♠ ♥ Les jeux sont faits ♦ ♣ ».
8. **Jackpot** : tomber sur le zéro quand c'est le dernier souvenir du futur à sauver.
9. **Roue européenne authentique** : vrai ordre des 37 numéros et vrais numéros rouges.
10. **Jetons de mise** rayés rouge et blanc, pile de jetons qui grandit avec le solde, tapis vert de la Table et du duel.
11. **Vocabulaire du croupier** : « Faites vos jeux », « Les jeux sont faits, rien ne va plus… », « Nouvelle donne ».
12. **Souvenirs du futur en jetons** dans le hall : un jeton par souvenir, qui se remplit quand on le sauve.
13. **Bandit manchot** : l'algorithme d'IA lui-même vient de la machine à sous.
14. **Avantage de la banque** expliqué et inversé : sur notre roue, le zéro fait gagner.

## 5. Lancer le projet

- **En ligne** : https://inxxs00.github.io/musee-des-reussites/#table
- **En local** : aucun outil à installer. Dans le dossier du projet, lancez `python3 -m http.server 8765`, puis ouvrez http://localhost:8765/#table.

## Fichiers

- `ia.js` : l'IA (TF-IDF, Thompson, Elo, bluff), commentée.
- `casino.js` : jetons, sons, roulette, duel, page 404 et surprises.
- `app.js` : branche le casino dans le site (routes, récompenses, signaux d'intérêt).
- `style.css` : section « Table du Temps ».
