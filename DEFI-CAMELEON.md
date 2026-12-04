# Défi Decathlon « Description produit caméléon » (Smart description)

**Projet** : Musée des réussites de l'Humanité (Nuit de l'Info 2026).
**Page déployée** : https://inxxs00.github.io/musee-des-reussites/#boutique
- Chaussettes : https://inxxs00.github.io/musee-des-reussites/#produit-chaussettes-rs100
- Vélo gravel : https://inxxs00.github.io/musee-des-reussites/#produit-gravel-grvl-af

**Code source** : https://github.com/inxxs00/musee-des-reussites

## L'idée

Le musée raconte les réussites de l'Humanité. Sa **boutique** présente des « réussites à emporter » : une chaussette qui ne s'use pas, un vélo qui part à l'aventure. Elle est accessible depuis le menu (« Boutique ») et depuis une carte du hall.

Il n'y a **qu'une seule sous-page produit** (`#produit-<id>`, fonction `pageProduit` de `boutique.js`). Elle se transforme selon deux choses :
1. **L'article** :
   - un « moteur caméléon » lit les données Decathlon et calcule un indice de complexité sur 10 ;
   - il choisit ensuite l'un des deux gabarits, **Vestiaire** ou **Atelier**.
2. **Le visiteur** : son niveau (débutant, confirmé ou expert), son usage, ses priorités, et la lecture épurée.

Le bloc « Comment cette page s'adapte », sur chaque fiche, montre le calcul au jury et au visiteur.

## Lancer le projet

Il n'y a rien à installer. Dans le dossier du projet, lancez `python3 -m http.server 8765`, puis ouvrez http://localhost:8765/#boutique.

Pour régénérer les données à partir des JSON du défi (`donnees/decathlon/`), lancez `python3 outils/boutique-donnees.py`.

## Niveau 1 : interface à géométrie variable

L'indice additionne des points tirés des données :

| Indice | Chaussettes | Vélo |
|---|---|---|
| Famille (habillement ou matériel) | +0,5 | +2,5 |
| Prix (en log : 3,79 € ou 1149,99 €) | +0,6 | +3 |
| Nombre de fiches techniques (1 ou 14) | +0,2 | +2 |
| Niveau visé (débutant ou confirmé) | 0 | +1,5 |
| Limite d'usage (110 kg) | – | +1 |
| Notice PDF | – | +0,5 |
| **Total** | **1,3 → Vestiaire** | **10 → Atelier** |

- **Vestiaire** (chaussettes) :
  - une page claire et arrondie ;
  - le choix des **lots** (3 à 15 paires, avec le prix par paire) et des **coloris** réels ;
  - un guide **pointure → taille** ;
  - un schéma des **zones renforcées** (talon, pointe, bouclette).
- **Atelier** (vélo) :
  - un plan technique sombre ;
  - la **géométrie** dessinée selon la taille ;
  - le tableau des cotes par taille ;
  - la **disponibilité par taille** (nombre de magasins) ;
  - les **composants** en onglets ;
  - les **créneaux d'atelier** ;
  - la promotion et sa date de fin.

Ces valeurs ne sont pas codées en dur. Les cotes par taille (cintre, potence, manivelles, tige de selle, poids) et le guide des tailles **sont lus dans les textes Decathlon** par un petit analyseur (fonction `tables`).

## Niveau 2 : créativité UX et écosystème sportif

- **Guide des tailles intelligent** :
  - Pour le vélo, on entre sa taille et, si on veut, son entrejambe. Le site lit les plages du guide Decathlon. Entre deux tailles, il applique le conseil de Decathlon (« prendre la plus petite »). Avec de longues jambes, en haut de plage, il propose la taille au-dessus. Le schéma et le tableau suivent la taille choisie.
  - Pour les chaussettes, on entre sa pointure, ou bien la longueur du pied, qui est convertie en pointure. Le site indique aussi la disponibilité dans le coloris choisi.
- **Mise en situation terrain** :
  - Vélo : on choisit le terrain (route, gravier, terre, boue), son poids et ses bagages. Le site calcule la **pression conseillée** dans la plage Hutchinson du fichier (2,5 à 3,5 bar) et vérifie la **charge maximale** de 110 kg.
  - Chaussettes : on choisit son sport et on voit ce que la chaussette apporte.
- **Recommandation contextuelle d'accessoires** :
  - Vélo : les conseils viennent du texte Decathlon, avec les références :
    - les pédales automatiques conseillées ;
    - le kit tubeless (réf. 8551979 et 8363393), non fourni ;
    - les stickers de protection (réf. 8486947) ;
    - les sacoches sur les inserts de fourche ;
    - les garde-boue.

    Ceux qui collent à l'usage et au terrain du visiteur remontent en premier.
  - Chaussettes : des idées selon le sport choisi.
- **Seconde vie et réparabilité** :
  - Vélo : les garanties (cadre à vie, fourche 5 ans, composants 2 ans) et les points qui facilitent la réparation, détectés dans le texte (boîtier BSA, Centerlock, tubeless ready, mono-plateau, clé dynamométrique fournie, pièces détachées). S'y ajoutent l'entretien et le lien vers les pièces détachées.
  - Chaussettes : l'impact climat de Decathlon (1,45 kg CO₂e), avec le détail fabrication, transport, lavages et fin de vie, et des conseils d'entretien.

## Niveau 3 : accessibilité augmentée

- HTML sémantique :
  - `fieldset` et `legend`, de vrais boutons radio ;
  - onglets ARIA au clavier (flèches, Début, Fin) ;
  - tableau avec en-têtes ;
  - schémas SVG avec titre et description ;
  - résultats annoncés (`aria-live`) ;
  - focus visible ;
  - cibles d'au moins 44 px.
- **Lecture épurée (anti-surcharge cognitive)** : une seule colonne et un texte plus grand. Seul l'essentiel reste : prix, taille, points clés, réparabilité.
- **Synthèse audio du produit** : le bouton « Écouter » lit le résumé **adapté au niveau choisi**, avec la voix naturelle Siwis (Piper, libre), pré-enregistrée.
- Les réglages du musée s'appliquent aussi :
  - taille du texte ;
  - thème clair, sombre ou **contraste fort** (le gabarit Atelier passe en noir et jaune) ;
  - texte aéré pour la dyslexie ;
  - réduction des animations.
- Mise en page vérifiée sur téléphone (390 px), sans défilement horizontal.

## Niveau 4 : personnalisation et IA contextuelle

Toute la personnalisation est faite par un **moteur intelligent local**. Il tourne dans le navigateur, sans clé d'API et sans envoyer de données :
- **Niveau du visiteur** : il est proposé automatiquement selon le niveau visé par le produit (« Choisi pour toi »), et on peut le changer.
  - **Débutant** : un résumé vulgarisé, et un glossaire appliqué au texte (par exemple « freins à disques hydrauliques » devient « des freins qui marchent avec un liquide : puissants même sous la pluie »). Les atouts sont traduits en bénéfices concrets, et seuls les composants importants sont montrés.
  - **Confirmé** : l'essentiel et les chiffres clés.
  - **Expert** : la fiche technique complète, les tests de laboratoire (ISO 4210), la notice PDF et la composition exacte.
- **Tri intelligent des avis** :
  - un score pour chaque avis : même niveau, même usage ou même sport, thèmes choisis par le visiteur (confort, durabilité, taille, freinage…) ;
  - un petit bonus pour les avis critiques, utiles pour se décider ;
  - chaque avis dit **pourquoi** il est en haut ;
  - une **synthèse par thème** est calculée (note moyenne et nombre d'avis).

  Le JSON fourni ne contient que la note moyenne et le nombre d'avis. Les avis affichés sont donc des **exemples rédigés pour la démo**, et c'est écrit sur la page.

## Choix techniques

- **Sans framework**, comme le reste du musée (JavaScript, CSS et SVG).
- `outils/boutique-donnees.py` réduit les JSON du défi, d'environ 370 ko, à `boutique-data.js` (environ 20 ko).
- Les photos viennent du CDN média de Decathlon. Si une image ne charge pas, un motif la remplace.
- Les choix du visiteur sont gardés dans son navigateur (`localStorage`, clé `musee-boutique`).
- **Aucun achat** : le bouton ouvre la vraie fiche decathlon.fr. Les créneaux d'atelier sont simulés et rien n'est envoyé.
- La visite d'une fiche rapporte des jetons de mémoire (voir le défi casino).

## Usage de l'IA et difficultés

- Le code a été écrit avec l'aide d'un assistant IA (Claude Code), puis relu et testé dans le navigateur, sur ordinateur et sur téléphone.
- Difficulté : les données utiles (cotes par taille, pression des pneus, références d'accessoires) sont cachées dans des textes libres. Nous les extrayons par des expressions régulières plutôt que de les recopier à la main, pour que la page suive les données.
- Limite connue : sans vrais avis dans le JSON, le tri porte sur des exemples.
