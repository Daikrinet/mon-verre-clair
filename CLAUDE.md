# Mon Verre Clair : consignes pour Claude

Appli web installable (PWA) qui aide chacun à se rendre compte de sa consommation d'alcool, **sans morale**. Site : https://mon-verre-clair.pages.dev. Dépôt : github.com/Daikrinet/mon-verre-clair.

À lire avant de travailler : ce fichier, puis `docs/decisions.md` (le pourquoi de chaque choix) et `docs/backlog.md` (ce qui reste).

## Travailler avec le porteur du projet
- L'appeler **Dada**. Répondre **en français**, de façon concise, précise et claire. Dada aime être **challengé** : donner un avis franc, recommander une option.

## Méthode de travail (à suivre à chaque demande)
1. **Reformuler la demande et donner un avis franc** (risques, alternative plus simple).
2. **Pour tout changement visible : maquette d'abord**, à valider par Dada **avant d'écrire le code**.
   - Format : une page HTML avec des téléphones côte à côte, dans le style Pêche et menthe (modèles : `docs/maquettes/reorganisation.html`, `docs/maquettes/defi-janvier.html`), publiée comme artifact ou envoyée en captures d'écran.
   - Ajouter sous la maquette « ce qui change » et les points à trancher, avec une recommandation.
3. Construire en TDD (test qui échoue, puis code), lancer `npm test` et les e2e.
4. **Montrer le rendu réel** (captures à 390 px, vérification à 360 et 320 px) et **attendre l'accord explicite de Dada (« go ») avant chaque push** : un push sur `main` publie le site en production.
5. Après le push : vérifier que le déploiement Cloudflare a réussi, puis le dire à Dada.
6. Noter toute nouvelle décision dans `docs/decisions.md` et mettre à jour `docs/backlog.md`.
- **Plan validé par Dada avant toute action sur Cloudflare.**

## Principes produit (non négociables)
- **Miroir, pas juge.** Jamais moralisateur ni culpabilisant. Humour bienveillant pour décomplexer, jamais moqueur envers les buveurs. Pas de blocage « pour ton bien » (ex. : l'objectif n'est pas plafonné à 10, voir `docs/decisions.md`).
- **Mobile d'abord** : 99 % des usages sont sur téléphone. Tester à 360 px et 320 px de large.
- **Données uniquement sur le téléphone** : pas de compte, pas de serveur, pas de statistiques d'usage. Sauvegarde et restauration par fichier.
- **Pas de bouton de partage** (refus explicite de Dada).
- **Conduite** : estimation indicative seulement, ne jamais écrire « tu peux conduire ». L'éthylotest ou l'alcootest reste la référence. Mention de non-responsabilité sur l'écran Conduite.
- **Loi Évin** : ne jamais montrer l'alcool de façon attirante, rester sur l'angle santé et prise de conscience.
- Les URL gardent les `#` (`#ajouter`, `#bilan`…) : choix de Dada.

## Technique
- Site statique **sans étape de build** : `index.html` (structure + tout le CSS) et modules ES natifs dans `js/`.
  - `calc.js` calculs purs (verres standard, calories, prix, bières, alcoolémie)
  - `week.js` statistiques d'une semaine calendaire, textes de comparaison
  - `entry.js` saisie : moments, heure, favoris, « Tes moments », raisons et objectif de l'accueil
  - `store.js` IndexedDB (repli mémoire), export/import, nettoyage du profil importé
  - `ui.js` petites briques d'affichage ; `app.js` écrans, navigation, actions
- `sw.js` : cache hors-ligne. **Incrémenter `VERSION` à chaque mise en ligne** (actuellement `carnet-v12`).
- Clés internes à ne pas changer (compatibilité des données) : base IndexedDB `carnet`, champ `app: "mon-carnet-alcool"` des sauvegardes.
- Toute donnée importée passe par `sanitizeProfile` / `validDrink` ; tout texte affiché passe par `esc()`.

## Commandes
```bash
npm install
npm test                       # tests unitaires (Node 20+, fuseau Europe/Paris)
npm run e2e                    # parcours complet, hors-ligne, installation (Chrome : /usr/bin/google-chrome)
node e2e/narrow.mjs            # noms de boissons coupés à 360 px ?
node e2e/demo.mjs . <dossier>  # captures avec données d'exemple
```
Méthode : test qui échoue d'abord, puis le code (TDD). Vérifier le rendu en capture avant de montrer à Dada.

## Mise en ligne
Push sur `main` → Cloudflare Pages déploie en 1 à 2 minutes (voir `docs/deploiement.md`). Après le push, vérifier que le déploiement a réussi.

## Documentation
- `docs/decisions.md` : décisions et leurs raisons, dans l'ordre
- `docs/design.md` : ambiance « Pêche et menthe », ton, composants
- `docs/boissons-et-calculs.md` : boissons, paliers de bière, formules, sources
- `docs/alcoolemie.md` : estimation d'alcoolémie et messages Conduite
- `docs/parcours.md` : écrans et parcours
- `docs/deploiement.md` : hébergement Cloudflare Pages
- `docs/historique.md` : ce qui a été livré
- `docs/backlog.md` : à faire, idées, points ouverts
- `docs/plans/` : plans de construction passés
