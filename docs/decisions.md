# Décisions (et pourquoi)

Toutes prises avec Dada en décembre 2026.

## Intention
- **But** : aider les gens à se rendre compte de leur consommation. Constat de départ de Dada : en buvant très peu lui-même, il voit que la consommation autour de lui est élevée. **Éveiller les consciences, pas moraliser.**
- Les personnes visées ne se pensent pas concernées et ne tiendront pas un carnet quotidien : d'où une **porte d'entrée « faire le point sur sa semaine, de mémoire, en moins d'une minute »**.
- Résultat d'abord en **équivalents concrets** (calories en croissants, jours chargés, jours sans), puis une **comparaison douce** aux autres adultes (Santé publique France). Repères officiels en retrait.
- Design **attractif, coloré, rassurant** ; pas de rouge alarmant.

## Forme et technique
- **Une seule appli** : le bilan sert d'accueil du suivi (au départ « carnet »).
- **PWA, données uniquement sur le téléphone** (IndexedDB + stockage persistant), sauvegarde/restauration par fichier, invitation à installer (bouton direct sur Android, guide en 3 gestes sur iPhone). Pas de store pour l'instant (Capacitor plus tard si besoin).
- **Nom** : « Mon Verre Clair » (écran d'accueil : « Verre Clair »).  Nom court « Verre Clair » confirmé par Dada (10/12). `start_url` : `./#semaine`.
- **Hébergement** : Cloudflare Pages de Dada, branché sur le dépôt GitHub public. Pas GitHub Pages ni Netlify.
- **Semaine calendaire** (lundi → dimanche), pas glissante.
- **URL avec #** conservées (Dada a renoncé aux adresses propres).

## Boissons
- Les **20 boissons les plus bues en France** (pas de classement officiel ; sélection inspirée de FranceAgriMer 2024).
- **Bières en 3 paliers** (idée de Dada, le degré des bières artisanales varie beaucoup) : légère, moyenne, forte, chacune en demi (25 cl), bouteille (33 cl), pinte (50 cl). Degré exact possible.
- « Pastis / Ricard » (demande de Dada). Formats affichés avec leur contenance en petit.
- **Calories** incluses partout (demande de Dada).

## Refonte de la saisie (10/12)
- **Un seul écran « Ajouter un verre »** (bouton + central), plutôt que deux façons de saisir (bilan et carnet), qui perdaient l'utilisateur.
- **L'heure compte** (Dada) : pour la conduite, et pour repérer les moments où l'on pourrait éviter de boire. Aujourd'hui = heure exacte (maintenant, −1 h, −2 h). Jour passé = **moment** (Midi, Apéro, Repas du soir, Soirée, Nuit) ou heure précise : on se souvient mieux du moment que de l'heure, et une heure par défaut (20 h) fausserait les « moments ».
- **Favoris étoilés choisis par l'utilisateur** (pas devinés : « l'appli me connaît » peut mettre mal à l'aise). Ils remplacent « ma bière habituelle ».
- **Compteur − n +** sur chaque boisson (idée de Dada, comme les sites de courses).
- Menu bas : **Ma semaine · Historique · + · Conduite · Profil**, avec icônes (libellés gardés par Dada). « Faire le point » → « Ma semaine » ; « Faisons le point » → « Voir mon bilan de la semaine ». Le carnet devient **Historique**, sans saisie.
- **« Tes moments »** dans le bilan, seulement à partir de 15 verres sur 4 semaines (en dessous, une tendance n'en est pas une).

## Accueil de première visite
- 4 écrans, chacun avec « Passer » : à quoi sert l'appli + ce qui t'amène (curiosité, faire le point, lever le pied, relever un défi) ; objectif suggéré selon la raison (10, 10, 7, 0) ; boissons habituelles → favoris ; profil. **Remplacé le 10/12**, voir « Accueil avec le petit défi » plus bas.
- Ton **drôle et bienveillant** (demande de Dada).

## Relecture (10/12)
- Les jours **avant la première utilisation** ne comptent pas comme « jours sans alcool » (« Pas encore suivi »).
- ~~Le € par an n'est extrapolé qu'à partir de 3 jours suivis.~~ Supprimé le 10/12 (voir plus bas).
- Le bouton dit « Ajouter N **boissons** » (une pinte = 2 verres standard).
- L'objectif s'affiche sous « Ma semaine » s'il est différent de 10.
- **Objectif libre de 0 à 50** : « bloquer à 10, c'est déjà un jugement » (Dada). Au-delà de 10, simple info neutre sur le repère santé.
- Estimation d'alcoolémie possible **sans sexe indiqué** (coefficient le plus prudent).

## Conduite
- Estimation indicative, jamais « tu peux conduire ». Encadré d'avertissement avec pictogramme et **mention de non-responsabilité** (demande de Dada).

## Promotion
- **Pas de bouton de partage** (refus de Dada).
- Validé : prévenir l'entourage (Dada s'en charge) et ~~un mode défi de janvier~~ (abandonné le 10/12, voir plus bas).

## Premier test utilisateur (10/12)
- La personne n'a pas compris tout de suite que l'appli parlait d'alcool : le nom évite exprès le mot. Ajout d'une accroche sous le nom (« Ta conso d'alcool, sans jugement »), du mot « alcool » dès la première phrase de l'accueil, dans le titre de la page et les descriptions.

## Écran « Ajouter un verre » allégé (10/12)
- Écran jugé « trop chargé » par Dada. Maquette validée : `docs/maquettes/ajout-verre.html`.
- **Un seul titre** : le bandeau « Mon Verre Clair » est masqué sur cet écran, « Aide » devient un « ? » sur la ligne du titre.
- **« Quand » replié** en une ligne (« Aujourd'hui · 16:09 · Modifier »), déplié d'un tap ; déplié d'office pour un autre jour.
- Le format de bière n'est plus répété sous le nom (les puces demi / 33 cl / pinte sont juste au-dessus). La barre de validation n'apparaît qu'après un premier choix.
- Écartés : ajout en un tap avec « Annuler » (casse « Ajouter N boissons »), fusion des formats dans la ligne (cache le choix qui change le calcul). Inchangés : compteur − n +, étoile, bouton + central.
- Le récap « Ma sélection · N verres standard » garde son titre : il couvre toutes les familles (vin + bière), les lignes ne montrent que l'onglet affiché.
- À regarder à l'usage : si les mêmes verres reviennent presque toujours, pousser les favoris plutôt qu'alléger encore l'écran.

## « Ma semaine » en un seul écran, sans coût (10/12)
- Deux écrans portaient le même onglet « Ma semaine » (le bilan et la semaine jour par jour) et l'un ou l'autre s'ouvrait au hasard de la dernière adresse gardée (`#bilan` ou `#semaine`). Confusant (Dada).
- **Un seul écran « Ma semaine », deux vues** (choix B de Dada, maquette `docs/maquettes/ma-semaine.html`) : **Résumé** (gros chiffre, phrase, objectif, barres par jour, équivalences, comparaison, « Tes moments ») et **Jour par jour** (liste, « + Ajouter », suppression). Ouvre toujours sur Résumé ; un tap sur une barre ouvre Jour par jour à ce jour.
- L'ancien `#bilan` redirige vers « Ma semaine ». Plus de lien « Voir mon bilan de la semaine ».
- **Le coût (€) disparaît** : jugé « bien trop approximatif », et « l'objectif c'est la santé avant tout » (Dada). Retirés : le € par an, les prix moyens du profil, le mot « euros » dans l'accueil et la description du site. Les anciennes sauvegardes restent lisibles (le champ `prices` est ignoré à l'import).
- **Mode défi de janvier abandonné** (Dada) : maquette supprimée, plus de carte d'invitation prévue. L'option « Relever un défi » de l'accueil a été retirée le 10/12 avec la question « Qu'est-ce qui t'amène ? ».

## Bouton « Aide » retiré du bandeau (10/12)
- « Aide » ouvrait la ligne d'écoute Alcool Info Service, pas une aide sur l'appli. Il encombrait le haut de chaque écran (Dada).
- Retiré du bandeau et de l'écran « Ajouter ». L'accès reste : lien discret « Besoin d'en parler ? » en bas du Résumé de Ma semaine, et carte dans le Profil avec le numéro. La fenêtre d'aide est inchangée.
- **Don (Weero, PayPal)** : repoussé, à revoir plus tard (maquette `docs/maquettes/aide-et-don.html`).

## Ma semaine quand rien n'est noté (10/12)
- La grande carte verte « Fais le point, de mémoire » et son gros bouton sont supprimés (doublon du + du menu). À la place : une ligne **blanche** (le mint prêtait à confusion avec le premier bloc, Dada) « Des verres oubliés ? · Ajoute-les sur les jours passés », qui ouvre Jour par jour ; une phrase d'aide en haut de Jour par jour. La ligne disparaît dès qu'un verre est noté.
- Tant qu'aucun verre n'a jamais été noté, la phrase du Résumé est « Rien de noté pour l'instant. » : « Chapeau ! » serait faux (rien n'a été saisi). « Chapeau » reste pour une semaine sans verre quand l'appli est déjà utilisée.

## Retouches de texte (10/12)
- « sans alcool, bien joué » devient « sans alcool » : pas de jugement, même positif (Dada). Idem pour « Chapeau ! » et « Belle semaine » : remplacés par « Aucun verre cette semaine. » et « Cette semaine, tu restes dans les repères. »
- Jour par jour : « Pas encore suivi, à ajouter de mémoire » tient sur une ligne (320 et 390 px).
- Conduite sans poids dans le profil : message explicite (« Je ne peux pas estimer ton taux pour l'instant… il me faut ton poids ») avec « Dans le doute, ne conduis pas » et un bouton « Compléter mon profil ». Le poids est la seule donnée obligatoire ; sexe et permis affinent.

## Profil enregistré tout de suite (10/12)
- Dada a changé son sexe de Homme à Femme et la comparaison de Ma semaine disait toujours « hommes » : le profil ne s'enregistrait qu'avec le bouton « Enregistrer », que rien n'obligeait à toucher.
- Sexe, poids, permis et objectif sont enregistrés dès qu'on les change (toast « Profil enregistré. »). **Le bouton « Enregistrer » est supprimé** (Dada) ; une phrase le dit au bas du formulaire.

## Retours des utilisateurs (10/12)
- Un **formulaire Google** (créé par Dada) reçoit les avis, via une carte « Un avis, une idée, un bug ? » dans le Profil (grande carte, tutoiement « Dis-moi », « s'ouvre sur un autre site »). Lien ouvert dans un nouvel onglet ; **aucune donnée de l'appli n'est transmise** (ni verres, ni profil, ni version).
- Pas de pop-up ni de rappel. Si les retours sont rares après quelques semaines, ajouter une ligne en bas de « Ma semaine ».
- À vérifier côté Dada : formulaire testé en navigation privée (son adresse ne doit apparaître nulle part), « Collecter les adresses e-mail » désactivé.
- Le **don** (Weero, PayPal) reste repoussé.

## « Prêt pour un petit défi ? » (10/12)
- **Idée de Dada** : confronter l'idée qu'on se fait de sa consommation à la réalité. Version retenue : en début de semaine, **avant le premier verre noté**, la personne prévoit son nombre de verres. Le chiffre est **verrouillé**, puis comparé à la réalité en fin de semaine, sans jugement.
- **Léger, jamais primordial** (demande de Dada) : une simple ligne en haut du Résumé, qui disparaît d'elle-même dès qu'un verre est noté cette semaine. Pas de grande carte, pas de blocage, pas de rappel.
- **Règles** : proposé seulement sur la semaine en cours, après un premier verre noté dans l'appli (pour ne pas doubler « Des verres oubliés ? »). Compteur de 0 à 99, départ à 6. « Plus tard » ferme sans rien enregistrer.
- **Verrouillage** : `withDefi` refuse de modifier un chiffre existant, et l'import d'une sauvegarde n'écrase jamais un défi déjà enregistré. On ne peut pas empêcher de tricher (ajouter ou supprimer des verres, effacer les données) : seule l'estimation est verrouillée, sans punition.
- **Affichage** : en cours de semaine, une pastille « 🔒 Défi : tu as prévu N verres » ; semaine terminée, un encart « Ton petit défi » (prévu → réel) avec une phrase neutre dans les deux sens. Semaine sans verre noté : « 0 verre noté sur cette semaine. ». La comparaison n'apparaît jamais en direct, pour ne pas devenir un deuxième objectif.
- **Données** : `defis` dans le profil, `{ "AAAA-MM-JJ du lundi": nombre }`, assaini à l'import (`sanitizeProfile`). Distinct de l'objectif : l'objectif est ce que la personne vise, le défi est ce qu'elle prévoit.
- **Vocabulaire** : « défi » n'a pas de gagnant ni de perdant (« ni bon ni mauvais chiffre »). Différent du défi de janvier, abandonné.

## Accueil avec le petit défi (10/12)
- **Maquette** : `docs/maquettes/accueil-defi.html`, validée par Dada.
- **« Qu'est-ce qui t'amène ? » supprimée** : elle ne servait qu'à préremplir l'objectif (10, 10, 7, 0) et `profile.why` n'était lu nulle part. C'était aussi une question de diagnostic (« Lever le pied ») posée avant d'avoir gagné la confiance, et « Relever un défi » se confondait avec le petit défi. Le champ `why` des anciennes sauvegardes est simplement ignoré à l'import.
- **Présentation** : annonce « On a quelques questions pour préparer au mieux ton expérience. » ; « Passer » sur cet écran mène droit à « Ma semaine ». L'objectif démarre à 10 pour tout le monde (repère santé).
- **Profil** : le titre « Dernière petite question » devient « Un peu sur toi », puisqu'il n'est plus le dernier écran.
- **Le défi se propose à la fin**, en question Oui / Non (idée de Dada) : plus léger, facultatif, sans écran de plus. Phrase de Dada : « Essaye d'estimer ta consommation d'ici dimanche. », reprise aussi dans la fenêtre de « Ma semaine ». Elle doit tenir sur une seule ligne : la police s'adapte à la largeur (environ 12,8 px à 320 px, 16 px à 390 px), et elle passe à la ligne seulement en mode « texte plus grand ».
- **Un seul bouton « Terminer »** remplace « Faire le point de ma semaine » et « Voir l'appli ». Il mène à « Ma semaine » et, si « Oui » est choisi, enregistre et verrouille le chiffre. Sans réponse ou avec « Non », rien n'est enregistré.
- **Effet d'ancrage connu** : l'écran Objectif a déjà montré le repère de 10 verres. Accepté : c'est un jeu, pas une étude.
- **Objectif à 0** : « Zéro. Le grand défi ! » devient « Zéro. On sera là pour compter… les jours sans. », pour ne pas le confondre avec le petit défi.

