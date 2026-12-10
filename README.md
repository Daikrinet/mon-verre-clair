# Mon Verre Clair

Appli web installable (PWA) pour faire le point sur sa consommation d'alcool, sans jugement. Toutes les données restent sur le téléphone (IndexedDB) ; sauvegarde et restauration par fichier.

## Développement

- `npm install` puis `npm test` : tests unitaires (Node 20+).
- `npm run e2e` : parcours complet et hors-ligne dans Chrome (Playwright).
- Aucune étape de build : les fichiers à la racine sont servis tels quels.

## Mise en ligne sur Cloudflare Pages

1. Cloudflare > Workers & Pages > Créer > Pages > Se connecter à Git, puis choisir ce dépôt.
2. Framework : aucun. Commande de build : vide. Dossier de sortie : `/`.
3. Déployer. Chaque push sur `main` redéploie automatiquement.

**À chaque modification publiée, incrémenter `VERSION` dans `sw.js`**, sinon les téléphones gardent l'ancienne version en cache. Le fichier `_headers` empêche le cache du service worker et de la page.
