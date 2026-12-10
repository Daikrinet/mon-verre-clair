# Déploiement

- **Hébergement** : Cloudflare Pages, compte de Dada, projet `mon-verre-clair`, branché sur la branche `main` de github.com/Daikrinet/mon-verre-clair. URL : https://mon-verre-clair.pages.dev.
- **Build** : aucun (commande vide), dossier de sortie `/`.
- `_headers` : pas de cache pour `sw.js`, `index.html` et le manifeste, pour que les mises à jour arrivent vite.
- **Chaque push sur `main` publie en production** (1 à 2 minutes). Donc : rendu montré à Dada et accord obtenu avant chaque push. Toute autre action Cloudflare : plan validé par Dada d'abord.
- **À chaque mise en ligne, incrémenter `VERSION` dans `sw.js`**, sinon les téléphones gardent l'ancienne version en cache.
- Vérifier le déploiement : tableau de bord Cloudflare Pages, ou l'API `GET /accounts/{id}/pages/projects/mon-verre-clair/deployments` (dernier déploiement : étape `deploy`, statut `success`).
- Côté utilisateur : fermer puis rouvrir l'appli pour charger la nouvelle version.
