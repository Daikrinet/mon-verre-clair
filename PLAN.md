# Bilan « Faisons le point » en appli web installable : plan de construction

> **Pour les agents :** sous-skill requis : superpowers:subagent-driven-development (recommandé) ou superpowers:executing-plans, tâche par tâche. Les étapes sont des cases `- [ ]`.

**But :** transformer le carnet V1 en appli web installable (PWA) dont l'accueil est le bilan express de la semaine, avec calories, argent et comparaison, toutes les données restant sur le téléphone.

**Architecture :** site statique sans étape de build : un `index.html` (structure + CSS Pêche et menthe) et des modules JavaScript natifs. Les calculs sont des fonctions pures testées sous Node ; le stockage passe par IndexedDB derrière une petite interface ; un service worker met l'appli en cache pour le hors-ligne.

**Technos :** HTML, CSS, JavaScript ES modules, IndexedDB, Service Worker, manifeste web. Tests : `node --test` (Node 20+), `fake-indexeddb` en dépendance de dev uniquement.

**Spec :** https://claude.ai/artifact/Pr9BTqJPfz9cgMnGz1Phbd (doc de conception validé le 10/12/2026). Code de départ : `/mnt/project-files/app/index.html` (V1). Maquettes : https://claude.ai/artifact/Bcgv7g2RZQMokpQUPqyTDn (ambiance A).

## Contraintes globales

- Code dans `/mnt/project-files/pwa/` (dépôt git local initialisé à la tâche 1).
- Aucune donnée ne quitte le téléphone : pas de fetch vers un serveur, pas d'analytics, pas de police chargée depuis un CDN au runtime (Fredoka et Nunito embarquées en woff2 dans `pwa/fonts/`).
- « Verre » = verre standard de 10 g d'alcool : `units(ml, deg) = ml * deg / 100 * 0.8 / 10` (repris de la V1).
- Calories : `kcal = ml * deg / 100 * 0.8 * 7 + ml * sucre`, où `sucre` (kcal/ml) est propre à chaque préréglage ; pour une boisson personnalisée, `sucre = SUCRE[famille]` avec SUCRE = { biere: 0.12, vin: 0.125, fort: 0, cocktail: 0.77 }.
- Bières par paliers (`BEER_TIERS`) : Légère (jusqu'à 5,5 %, valeur 5, sucre 0.12), Moyenne (5,5 à 7,5 %, valeur 6.5, sucre 0.12), Forte (plus de 7,5 %, valeur 9, sucre 0.15) ; formats (`BEER_SIZES`) : Demi 250 ml, Bouteille 330 ml, Pinte 500 ml. Nom enregistré : « Bière moyenne · bouteille 33 cl ». Degré exact saisissable (remplace la valeur du palier).
- Les 17 autres préréglages (nom, famille, ml, degré, sucre kcal/ml) : Vin rouge vin 125 13 0.125 ; Vin rosé vin 125 12.5 0.125 ; Vin blanc vin 125 12 0.125 ; Champagne ou crémant vin 100 12 0.125 ; Kir vin 120 11.5 0.3 ; Cidre biere 250 4.5 0.2 ; Whisky fort 40 40 0 ; Pastis fort 20 45 0 ; Rhum fort 40 40 0 ; Ti-punch fort 60 33 0.5 ; Vodka fort 40 40 0 ; Digestif (cognac, calvados) fort 30 40 0 ; Liqueur ou crème fort 40 25 1.2 ; Apéritif (porto, vermouth) fort 70 17 0.5 ; Spritz cocktail 180 9 0.35 ; Gin tonic cocktail 200 8 0.27 ; Mojito cocktail 250 6.4 0.5. Ordre d'affichage : celui-ci, groupé par famille.
- Famille d'une boisson : champ `fam` du préréglage ; pour une boisson personnalisée ou un verre ancien sans `fam`, par nom si le nom correspond à un préréglage (y compris les anciens noms V1 : Bière, Pinte de bière, Bière forte, Cidre → biere ; Verre de vin, Coupe de champagne → vin ; Apéritif, Alcool fort → fort), sinon par degré (< 8 → biere, 8 à 16 → vin, > 16 → fort).
- Prix par défaut par boisson de référence : biere 3 € (250 ml), vin 3 € (125 ml), fort 4 € (40 ml), cocktail 8 € (180 ml) ; prix d'une boisson = prix de référence × ml / ml de référence. Modifiables dans le profil.
- Équivalent nourriture : croissant = 250 kcal.
- Repères : plus de 10 verres sur 7 jours, ou plus de 2 verres un jour, ou aucun jour sans alcool = dépassement.
- Comparaison (SPF 2024) : textes exacts dans la tâche 2.
- Style : fond #fff1e8, accent #ff7a59, menthe #c9f0df, cartes blanches, texte #3a2a2a, Fredoka (repli Nunito). Aucun rouge d'alerte. Tutoiement. Cibles tactiles ≥ 44 px. Option « Texte plus grand » conservée.
- Indication conduite : logique V1 inchangée (`bac`, β 0,10, r 0,7/0,6, seuils 0,5 et 0,2 g/L), jamais « tu peux conduire ».
- Les données de la page claude.ai V1 ne sont pas migrées (autre origine, prototype).

## Points de vigilance (Review Focus)

1. Stockage indisponible (navigation privée, IndexedDB refusé) : l'appli marche en mémoire et affiche « Tes données ne seront pas gardées sur ce navigateur ». Test tâche 3.
2. Fichier de restauration invalide ou d'une autre appli : message d'erreur, aucune donnée modifiée. Test tâche 3.
3. Restaurer deux fois le même fichier : pas de doublon (fusion par `id`). Test tâche 3.
4. Fenêtre des 7 jours autour de minuit et du changement d'heure : un verre à 23 h 59 reste sur son jour. Test tâche 2.
5. Prérempli du bilan : un verre déjà au carnet ne peut être ni retiré ni ré-enregistré depuis le bilan. Test tâche 4.

---

### Task 1: Calculs purs (`calc.js`)

**Fichiers :** créer `pwa/js/calc.js`, `pwa/tests/calc.test.js`, `pwa/package.json` (`"type":"module"`, script `test: node --test tests/`), `.gitignore` (`node_modules`).

**Interfaces produites :**
- `units(ml:number, deg:number) -> number`
- `family(drink:{n:string, ml:number, deg:number, fam?:string}) -> "biere"|"vin"|"fort"|"cocktail"`
- `kcal(drink) -> number`
- `price(drink, prices?:{biere,vin,fort,cocktail}) -> number` (défauts des contraintes globales)
- `PRESETS` : les 17 des contraintes globales, chacun `{n, fam, ml, deg, sucre, s}` où `s` est le libellé « 12,5 cl · 13 % ».
- `BEER_TIERS`, `BEER_SIZES` et `beer(tier:"legere"|"moyenne"|"forte", size:"demi"|"bouteille"|"pinte", exactDeg?:number) -> {n, fam:"biere", ml, deg, sucre}`.
- `BILAN_DRINKS` : `{vin:"Vin rouge", fort:"Whisky", cocktail:"Spritz"}` ; l'icône bière utilise `profile.beer = {tier, size}` (défaut `{tier:"legere", size:"demi"}`).
- Un `Drink` enregistré garde `n, ml, deg` et ajoute `fam` et `sucre` pour que les calories restent justes si les préréglages changent.
- `bac(drinks, profile, now) -> {c, beta} | null` (copié de la V1 en fonction pure)

- [ ] **Étape 1 : tests qui échouent**
```js
test("units bière 25 cl 5 %", () => assert.equal(units(250,5), 1));
const P = n => PRESETS.find(p => p.n === n);
test("17 préréglages + 3 paliers", () => { assert.equal(PRESETS.length, 17); assert.equal(Object.keys(BEER_TIERS).length, 3); });
test("kcal demi légère = 100", () => assert.equal(Math.round(kcal(beer("legere","demi"))), 100));
test("pinte forte = 3,6 verres et ≈ 327 kcal", () => { const b = beer("forte","pinte"); assert.equal(Math.round(units(b.ml,b.deg)*10)/10, 3.6); assert.equal(Math.round(kcal(b)), 327); });
test("degré exact remplace le palier", () => assert.equal(beer("moyenne","bouteille",7.2).deg, 7.2));
test("kcal vin rouge ≈ 107", () => assert.equal(Math.round(kcal(P("Vin rouge"))), 107));
test("kcal whisky ≈ 90", () => assert.equal(Math.round(kcal(P("Whisky"))), 90));
test("kcal spritz ≈ 154", () => assert.equal(Math.round(kcal(P("Spritz"))), 154));
test("kcal mojito ≈ 215", () => assert.equal(Math.round(kcal(P("Mojito"))), 215));
test("ancien verre V1 sans fam ni sucre", () => assert.equal(Math.round(kcal({n:"Alcool fort",ml:30,deg:40})), 67));
test("famille par nom", () => assert.equal(family({n:"Coupe de champagne",ml:100,deg:12}), "vin"));
test("famille perso par degré", () => { assert.equal(family({n:"Perso",ml:100,deg:7.9}),"biere"); assert.equal(family({n:"Perso",ml:100,deg:16}),"vin"); assert.equal(family({n:"Perso",ml:40,deg:16.1}),"fort"); });
test("prix pinte = 2 × demi", () => assert.equal(price(beer("legere","pinte")), 6));
test("bac sans profil = null", () => assert.equal(bac([], {}, Date.now()), null));
```
- [ ] **Étape 2 :** `cd /mnt/project-files/pwa && npm test` → échec (module absent).
- [ ] **Étape 3 :** implémenter dans `pwa/js/calc.js` avec les valeurs des contraintes globales.
- [ ] **Étape 4 :** `npm test` → tout passe.
- [ ] **Étape 5 :** `git init` (première fois) puis `git commit -m "feat: calculs verres, calories, prix"`.

### Task 2: Statistiques de la semaine et messages (`week.js`)

**Fichiers :** créer `pwa/js/week.js`, `pwa/tests/week.test.js`.

**Interfaces :**
- Consomme : `units`, `kcal`, `price` (tâche 1).
- Produit : `last7Days(now:Date) -> Date[]` (7 débuts de jour locaux, le plus ancien d'abord, aujourd'hui en dernier) ; `weekStats(drinks, now, prices?) -> {total, perDay:number[7], kcal, croissants, eurosYear, daysOver2, daysZero, exceeds}` ; `comparisonText(exceeds:boolean, sex?:"h"|"f") -> string`.

`total` arrondi à l'entier pour l'affichage du bilan ; `croissants = Math.round(kcal/250)` ; `eurosYear = Math.round(somme des prix × 52 / 100) * 100`.

Textes exacts de `comparisonText` :
- dépasse, sans sexe : « Tu fais partie des 22 % d'adultes qui dépassent les repères. Près de 8 sur 10 restent en dessous. »
- dépasse, h : « Tu fais partie des 30 % d'hommes qui dépassent les repères. 7 sur 10 restent en dessous. »
- dépasse, f : « Tu fais partie des 15 % de femmes qui dépassent les repères. Plus de 8 sur 10 restent en dessous. »
- ne dépasse pas, sans sexe : « Comme près de 8 adultes sur 10, tu restes sous les repères. »
- ne dépasse pas, h : « Comme 7 hommes sur 10, tu restes sous les repères. »
- ne dépasse pas, f : « Comme plus de 8 femmes sur 10, tu restes sous les repères. »

- [ ] **Étape 1 : tests qui échouent**
```js
test("semaine exemple de la maquette", () => { // 0,1,0,2,4,5,2 bières sur les 7 jours
  const s = weekStats(sampleWeek(), NOW); assert.equal(s.total,14); assert.equal(s.daysZero,2); assert.equal(s.daysOver2,2); assert.equal(s.exceeds,true); assert.equal(s.croissants,6); });
test("aucun jour sans alcool suffit à dépasser", () => assert.equal(weekStats(oneBeerEveryDay(), NOW).exceeds, true));
test("23 h 59 reste sur son jour", () => assert.deepEqual(weekStats([beerAt(2026,11,9,23,59)], new Date(2026,11,10,12)).perDay, [0,0,0,0,0,1,0]));
test("changement d'heure : 7 jours distincts", () => assert.equal(new Set(last7Days(new Date(2026,2,30,12)).map(d=>d.getDate())).size, 7));
test("textes de comparaison", () => { assert.match(comparisonText(true), /22 %/); assert.match(comparisonText(false,"f"), /plus de 8 femmes/); });
```
- [ ] **Étape 2 :** `npm test` → échec.
- [ ] **Étape 3 :** implémenter `pwa/js/week.js`.
- [ ] **Étape 4 :** `npm test` → tout passe.
- [ ] **Étape 5 :** `git commit -m "feat: statistiques sur 7 jours et comparaison"`.

### Task 3: Stockage local, sauvegarde et restauration (`store.js`)

**Fichiers :** créer `pwa/js/store.js`, `pwa/tests/store.test.js` (dev : `npm i -D fake-indexeddb`).

**Interfaces produites :**
- `openStore(idb = globalThis.indexedDB) -> Promise<Store>` ; base `carnet`, magasins `drinks` (clé `id`) et `settings` (clé `profile`). Si `idb` absent ou l'ouverture échoue : renvoie un Store en mémoire avec `store.persistent === false`.
- `Store` : `allDrinks() -> Promise<Drink[]>`, `addDrinks(Drink[])`, `removeDrink(id)`, `getProfile() -> Promise<Profile>`, `setProfile(Profile)`, `persistent:boolean`.
- `requestPersist() -> Promise<boolean>` (`navigator.storage?.persist?.()`, `false` si absent).
- `exportData(store) -> Promise<string>` : JSON `{app:"mon-carnet-alcool", version:1, exportedAt, drinks, profile}`.
- `importData(store, text) -> Promise<{added:number}>` : fusion par `id`, lève `Error("Fichier non reconnu")` si JSON invalide ou `app` différent, sans rien écrire.
- `Drink` = `{id, t, n, ml, deg, u}` (format V1) ; `Profile` = `{s, w, p, g, prices?, big?}`.

- [ ] **Étape 1 : tests qui échouent** : `addDrinks` puis `allDrinks` relit ; `openStore(undefined)` donne `persistent === false` et fonctionne ; `importData(store,"pas du json")` rejette et `allDrinks()` inchangé ; `importData` du même export deux fois → `added` vaut 0 la seconde fois ; export puis import dans un store vide restitue drinks et profile.
- [ ] **Étape 2 :** `npm test` → échec.
- [ ] **Étape 3 :** implémenter `pwa/js/store.js`.
- [ ] **Étape 4 :** `npm test` → tout passe.
- [ ] **Étape 5 :** `git commit -m "feat: stockage IndexedDB, sauvegarde et restauration"`.

### Task 4: Logique du bilan (`bilan.js`)

**Fichiers :** créer `pwa/js/bilan.js`, `pwa/tests/bilan.test.js`.

**Interfaces :**
- Consomme : `family`, `BILAN_DRINKS` (t. 1), `last7Days` (t. 2), `Drink`.
- Produit : `createBilan(existing:Drink[], now:Date) -> Bilan` avec `bilan.days` = 7 entrées `{date, locked: Drink[], added: DrinkSpec[]}` (`locked` = verres du carnet, `added` = boissons ajoutées ici) ; `bilan.add(dayIndex, spec)`, `bilan.remove(dayIndex, spec)` (par nom) (retire seulement dans `added`, sans effet si absent). L'icône bière ajoute `beer(profile.beer.tier, profile.beer.size)`, les 3 autres icônes `BILAN_DRINKS[fam]`, le bouton « Autre » le préréglage ou la bière choisie ; `bilan.allDrinks(now) -> Drink[]` (existants + nouveaux, pour `weekStats`) ; `bilan.newDrinks(now) -> Drink[]` (seulement les ajoutés : jours passés à 20 h 00 locales, aujourd'hui à `now`, `id` unique `"b"+t+aléa`).

- [ ] **Étape 1 : tests qui échouent** : un vin du carnet hier apparaît dans `days[5].locked` ; `remove(5,P("Vin rouge"))` ne le retire pas ; `add(2,beer("legere","demi"))` puis `newDrinks` donne 1 verre à 20:00 du jour 2 avec `fam:"biere"` ; `add(6,P("Pastis"))` donne un verre daté `now` ; `newDrinks` ne contient jamais un `id` existant.
- [ ] **Étape 2 :** `npm test` → échec.
- [ ] **Étape 3 :** implémenter.
- [ ] **Étape 4 :** `npm test` → tout passe.
- [ ] **Étape 5 :** `git commit -m "feat: logique du bilan de la semaine"`.

### Task 5: Écrans, style et navigation (`index.html`, `ui.js`, `app.js`)

**Fichiers :** créer `pwa/index.html`, `pwa/js/ui.js` (rendu), `pwa/js/app.js` (démarrage, routes), `pwa/fonts/*.woff2`.

**Interfaces :** consomme tout ce qui précède. Routes par hash : `#bilan` (défaut), `#resultat`, `#carnet`, `#profil`.

Contenu, repris des maquettes ambiance A et de la spec :
- `#bilan` : titre « Mes N verres de la semaine », 7 lignes (initiale du jour + date), 4 grosses icônes (bière, vin, alcool fort, cocktail) avec − et +, plus un bouton « Autre » qui ouvre la liste rangée par famille (bières : palier puis format) ; en haut, « Ma bière habituelle : demi légère » modifiable (palier, format), gardée dans le profil ; les verres `locked` affichés avec une pastille « déjà noté » ; bouton « Faisons le point ».
- `#resultat` : total en grand dans un verre qui se remplit (seule animation, coupée si `prefers-reduced-motion`) ; phrase bienveillante ; 4 cartes : « ≈ X € par an à ce rythme », « ≈ N croissants (K kcal cette semaine) », « N soirées à plus de 2 verres », « N jours sans alcool, bien joué » (ou « Pas encore de jour sans alcool cette semaine ») ; `comparisonText` ; « Repère santé : 10 verres max par semaine, pas plus de 2 par jour, et des jours sans. » ; boutons « Suivre mes semaines » (`addDrinks(newDrinks)` puis `#carnet`) et « Refaire le point plus tard ».
- `#carnet` : port de la V1 (jour, semaine, mois, les préréglages groupés par famille, bières par palier et format, degré exact possible, conduite) en Pêche et menthe, avec les calories ajoutées aux bilans jour, semaine et mois.
- `#profil` : champs V1 + prix par famille + « Sauvegarder mon carnet » (télécharge `mon-carnet-AAAA-MM-JJ.json`) + « Restaurer » (sélecteur de fichier) + « Texte plus grand ».
- Bandeau discret si `store.persistent === false`, et invitation à installer (pas-à-pas iPhone : Partager puis « Sur l'écran d'accueil » ; Android : menu puis « Installer l'appli »).
- Bouton Aide permanent : Alcool Info Service 0 980 980 930 (8 h à 23 h, 7 j/7), numéro aussi affiché en texte.

- [ ] **Étape 1 :** `npx serve pwa` puis vérification avec Playwright en 390 × 844 : capture de chaque route, aucune erreur console, aucun défilement horizontal.
- [ ] **Étape 2 :** parcours complet : ajouter 3 bières au bilan, voir le résultat, « Suivre mes semaines », recharger, les 3 verres sont au carnet.
- [ ] **Étape 3 :** `git commit -m "feat: écrans bilan, résultat, carnet et profil"`.

### Task 6: Installation et hors-ligne

**Fichiers :** créer `pwa/manifest.webmanifest` (name « Mon carnet alcool », short_name « Mon carnet », display standalone, theme_color #ff7a59, background_color #fff1e8, icônes 192 et 512 et maskable), `pwa/sw.js` (cache de tous les fichiers à l'installation, stratégie cache d'abord, version de cache à incrémenter), `pwa/icons/*.png`.

- [ ] **Étape 1 :** Playwright : après un premier chargement, passer hors-ligne et recharger → l'accueil s'affiche.
- [ ] **Étape 2 :** Lighthouse (`npx lighthouse --only-categories=pwa` ou l'onglet Application) : manifeste valide, service worker actif.
- [ ] **Étape 3 :** `git commit -m "feat: installation et hors-ligne"`.

### Task 7: Mise en ligne (accord de Dada requis)

Hébergement statique gratuit. GitHub Pages gratuit exige un dépôt public ; sinon Netlify ou Cloudflare Pages avec un dépôt privé. Le choix et la création du compte ou du dépôt se font avec Dada avant toute publication.

- [ ] **Étape 1 :** publier `pwa/` sur l'hébergeur choisi (HTTPS obligatoire pour le service worker).
- [ ] **Étape 2 :** ouvrir l'URL sur iPhone et Android, installer, ajouter un verre, couper le réseau, rouvrir : le verre est là.
