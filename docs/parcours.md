# Écrans et parcours

## Première visite : accueil en présentation + 4 questions (`#bienvenue`)
La présentation a « Passer » (qui mène droit à l'appli) et « C'est parti » ; chaque question a aussi « Passer ». Quatre petits points comptent les questions.
0. **Présentation** : « Salut ! Ici, on compte tes verres d'alcool, pas les reproches. », puis « On a quelques questions pour préparer au mieux ton expérience. Une minute, et tout est facultatif. » Plus de question « Qu'est-ce qui t'amène ? ».
1. **Ton objectif** avec − n + (0 à 50), à 10 au départ pour tout le monde, petit mot qui change selon le chiffre → `profile.g`.
2. **Tu bois quoi, d'habitude ?** → favoris.
3. **Un peu sur toi** (sexe, poids, permis, facultatifs).
4. **Prêt pour un petit défi ?** Oui / Non. « Oui » : « Essaye d'estimer ta consommation d'ici dimanche. » (sur une seule ligne) et un compteur ; « Terminer » enregistre et verrouille le chiffre (`profile.defis`) puis mène à « Ma semaine ». Sans réponse ou « Non » : rien n'est enregistré. Le texte « C'est prêt ! » sur le bouton + est sur cet écran.
La marque `profile.onboarded` empêche de le revoir ; posée automatiquement pour les utilisateurs qui avaient déjà des données.

## Ma semaine (accueil, `#semaine`)
Titre « Ma semaine », navigation entre semaines, puis deux vues (Résumé ouvert par défaut ; l'ancien `#bilan` y mène aussi).
- **Petit défi** (Résumé) : tant qu'aucun verre n'est noté cette semaine (et qu'un premier verre existe ailleurs), une ligne « Prêt pour un petit défi ? » ouvre une fenêtre avec un compteur et « Je relève le défi ». Ensuite une pastille « 🔒 Défi : tu as prévu N verres », puis, la semaine terminée, un encart prévu → réel.
- **Résumé** : gros chiffre en verres standard, phrase douce, objectif si différent de 10, barres par jour (un tap ouvre Jour par jour), croissants et kcal, jours à plus de 2 verres, jours sans, comparaison SPF avec 10 pastilles, « Tes moments », repère santé, lien « Besoin d'en parler ? » vers la ligne d'écoute.
- **Jour par jour** : détail de chaque jour (heure ou moment, suppression avec Annuler, « + Ajouter » sur un jour). Jours avant la première utilisation : « Pas encore suivi ».

## Ajouter un verre (bouton +, `#ajouter`)
Quand ? (une ligne « Aujourd'hui · heure · Modifier » ; dépliée : Aujourd'hui, Hier, 5 jours précédents, Autre jour → heure (Maintenant, −1 h, −2 h, réglable) ou moment pour un jour passé ; déplié d'office pour un autre jour) → Mes favoris → Toutes les boissons (onglets Bières, Vins, Forts, Cocktails ; formats de bière) → Boisson personnalisée → bouton « Ajouter N boissons · quand » (seulement une fois une boisson choisie). Pas de bandeau « Mon Verre Clair » sur cet écran, « ? » pour l'aide.

## Historique (`#historique`)
Onglets Mois (calendrier coloré), Semaines (4 dernières, comparées à l'objectif), Jour (détail et suppression). Pas de saisie.

## Conduite (`#conduite`)
Estimation, verres du jour, « Noter un verre maintenant », encadré d'avertissement.

## Profil (`#profil`)
Sexe, poids, permis, objectif (avec info repère santé), texte plus grand, sauvegarder/restaurer mes données, installer l'appli, repères, « Comment l'appli calcule ».

## Partout
Bouton « Aide » (Alcool Info Service), bandeau d'installation (Android : bouton direct ; iPhone : guide en 3 gestes), messages avec « Annuler ».
