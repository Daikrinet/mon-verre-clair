# Mon Verre Clair

**Un miroir, pas un juge.** Mon Verre Clair aide chacun à se rendre compte de ce qu'il boit vraiment, en une minute et sans morale. On remplit sa semaine de mémoire, et l'appli traduit les verres en choses concrètes : l'argent sur un an, les calories, les soirées chargées, les jours sans. Pour ceux qui le souhaitent, un carnet permet ensuite de suivre ses semaines.

Toutes les données restent sur le téléphone. Il n'y a ni compte, ni serveur, ni publicité, ni statistiques d'usage.

<p>
  <img src="docs/captures/1-bilan.png" width="200" alt="Écran « Mes verres de la semaine »">
  <img src="docs/captures/2-saisie.png" width="200" alt="Ajout des verres d'un jour">
  <img src="docs/captures/3-resultat.png" width="200" alt="Écran de résultat « Faisons le point »">
  <img src="docs/captures/4-carnet.png" width="200" alt="Carnet de la semaine">
</p>

## Ce que fait l'appli

### Faire le point (écran d'accueil)
- On remplit **sa semaine (du lundi au dimanche) de mémoire**, en moins d'une minute, avec 4 gros boutons : bière, vin, alcool fort, cocktail. Un bouton « Autre boisson » donne accès à toute la liste.
- **Ma bière habituelle** : comme le degré des bières varie beaucoup, on choisit une fois son palier et son format.
- L'écran de résultat montre :
  - le total en verres standards ;
  - l'**argent dépensé** sur un an à ce rythme ;
  - les **calories** de la semaine, avec leur équivalent en croissants ;
  - le nombre de **soirées à plus de 2 verres** ;
  - les **jours sans alcool**, salués ;
  - une **comparaison douce** avec les autres adultes en France.
- « Suivre mes semaines » enregistre la semaine dans le carnet, sans doublon avec ce qui y est déjà noté.

### Le carnet
- On note un verre en un geste, maintenant ou plus tôt dans la journée.
- On consulte ses bilans par **jour, semaine et mois**, avec les verres, les calories, les jours sans alcool et les jours à plus de 2 verres.
- On fixe un objectif personnel (10 verres par semaine au maximum).
- L'appli donne une **estimation d'alcoolémie** et l'heure estimée du retour sous le seuil légal. Cette estimation est indicative (voir l'avertissement plus bas).

### 20 boissons courantes
Les bières sont classées en **3 paliers**, chacun disponible en demi (25 cl), bouteille (33 cl) ou pinte (50 cl). On peut aussi saisir le degré exact.

| Palier | Degré | Exemples | Valeur de calcul |
| --- | --- | --- | --- |
| Légère | jusqu'à 5,5 % | blonde classique, blanche | 5 % |
| Moyenne | 5,5 à 7,5 % | IPA, ambrée, saison | 6,5 % |
| Forte | plus de 7,5 % | triple, abbaye, impériale | 9 % |

Les 17 autres boissons :
- **vins** : rouge, rosé, blanc, champagne ou crémant, kir ;
- **cidre** ;
- **alcools forts et apéritifs** : whisky, pastis, rhum, ti-punch, vodka, digestif, liqueur, apéritif ;
- **cocktails** : spritz, gin tonic, mojito.

On peut aussi créer une boisson personnalisée (volume et degré).

## Confidentialité
- Les verres et le profil sont stockés **uniquement dans le téléphone**, dans le stockage du navigateur (IndexedDB). Rien n'est envoyé nulle part.
- Le sexe et le poids sont facultatifs. Ils ne servent qu'à l'estimation d'alcoolémie et à la comparaison.
- **Sauvegarder mon carnet** crée un fichier que l'on garde soi-même. **Restaurer** le réimporte, par exemple sur un nouveau téléphone. Les fichiers importés sont vérifiés et nettoyés.

## Installer sur son téléphone
L'appli est une appli web installable (PWA). Elle fonctionne aussi hors connexion.
- **iPhone (Safari)** : bouton Partager, puis « Sur l'écran d'accueil ».
- **Android (Chrome)** : menu ⋮, puis « Installer l'appli ».

L'installation est recommandée. Sur iPhone, Safari peut effacer les données d'un site non installé après 7 jours sans visite, alors qu'une appli installée est protégée ([WebKit](https://webkit.org/?p=14403)).

## Mise en ligne (Cloudflare Pages)
1. Dans Cloudflare, va dans Workers & Pages, puis Créer, puis Pages, puis « Se connecter à Git ». Choisis ce dépôt.
2. Framework : aucun. Commande de build : laisse vide. Dossier de sortie : `/`.
3. Lance le déploiement. Ensuite, chaque push sur `main` redéploie l'appli automatiquement.

> **À chaque modification publiée, incrémente `VERSION` dans `sw.js`.** Sinon, les téléphones gardent l'ancienne version en cache. Le fichier `_headers` empêche la mise en cache du service worker et de la page.

## Développement
Il n'y a aucune étape de build : les fichiers de la racine sont servis tels quels (HTML, CSS, modules JavaScript natifs).

```
js/calc.js    calculs : verres standards, calories, prix, bières, alcoolémie
js/week.js    statistiques sur 7 jours et textes de comparaison
js/store.js   stockage IndexedDB (ou mémoire), sauvegarde et restauration
js/bilan.js   logique du bilan « Faisons le point »
js/ui.js      petites briques d'affichage
js/app.js     écrans, navigation, actions
sw.js         cache hors-ligne
```

```bash
npm install
npm test        # tests unitaires (Node 20+, fuseau Europe/Paris)
npm run e2e     # parcours complet et hors-ligne dans Chrome (Playwright)
```

Pour tester en local : `npx serve .`, puis ouvre l'adresse affichée.

## Comment l'appli calcule
- **Verre standard** = 10 g d'alcool pur. Grammes = volume (ml) × degré ÷ 100 × 0,8.
- **Calories** = 7 kcal par gramme d'alcool, plus les sucres propres à chaque boisson. Ces sucres sont des estimations, à recouper avec la table [Ciqual](https://ciqual.anses.fr/).
- **Repères** ([Santé publique France](https://www.santepubliquefrance.fr/determinants-de-sante/alcool)) : 10 verres maximum par semaine, 2 maximum par jour, et des jours sans alcool.
- **Comparaison** ([Baromètre de Santé publique France 2024](https://www.santepubliquefrance.fr/determinants-de-sante/alcool/documents/rapport-synthese/consommation-d-alcool-depassement-des-reperes-a-moindre-risque.-barometre-de-sante-publique-france-resultats-de-l-edition-2024)) : 22,2 % des adultes dépassent les repères (30,3 % des hommes, 14,6 % des femmes).
- **Choix des boissons** : le vin et la bière dominent la consommation. Parmi les spiritueux vendus en grande distribution, les whiskies, les anisés et les rhums représentent plus de 70 % des volumes ([FranceAgriMer, 2024](https://www.franceagrimer.fr/sites/default/files/2026-02/09_FICHE_FILIERE_SPIRITUEUX_2026.pdf)). Les ordres de grandeur des calories sont cohérents avec ceux du [NHS](https://www.nhs.uk/live-well/alcohol-advice/calories-in-alcohol/).
- **Alcoolémie** : formule de Widmark (coefficient 0,7 pour un homme, 0,6 pour une femme), avec une absorption considérée comme immédiate et une élimination prudente de 0,10 g/L par heure. Seuils légaux : 0,5 g/L, et 0,2 g/L en permis probatoire.

## ⚠️ Avertissement
L'estimation d'alcoolémie est **purement indicative**. Le corps de chacun réagit différemment selon le repas, la fatigue ou les médicaments. **Seul un éthylotest ou un alcootest fait foi.** Dans le doute, ne conduis pas.

Mon Verre Clair n'est pas un dispositif médical. Si tu bois beaucoup chaque jour, n'arrête pas d'un coup sans avis médical.

## Besoin d'en parler ?
**Alcool Info Service : 0 980 980 930**. L'appel est anonyme et gratuit, de 8 h à 23 h, 7 jours sur 7. Tu peux aussi aller sur [alcool-info-service.fr](https://www.alcool-info-service.fr) (chat et forum).
