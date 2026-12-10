# Estimation d'alcoolémie (onglet Conduite)

**Indicative seulement.** L'éthylotest ou l'alcootest reste la référence.

## Modèle (code : `bac()` dans `js/calc.js`)
- Widmark : `taux (g/L) = grammes ÷ (poids × r)`, absorption considérée immédiate.
- `r` = 0,7 pour un homme, 0,6 pour une femme ; **0,6 si le sexe n'est pas indiqué** (le plus prudent).
- Élimination linéaire prudente : **0,10 g/L par heure**, calculée verre par verre sur les dernières 24 h.
- Il faut au moins le poids ; sinon l'écran invite à le renseigner.

## Seuils et messages
- Seuil légal 0,5 g/L ; **0,2 g/L en permis probatoire**. « Pas de permis » = message standard.
- Au-dessus de 70 % du seuil : « Ne conduis pas. », durée et heure estimées du retour sous le seuil, et du retour à zéro.
- En dessous : rappel que l'attention baisse dès le premier verre, heure estimée du retour à zéro.
- **Jamais « tu peux conduire ».** Pas de statut vert.
- Encadré d'avertissement (pictogramme) + « Mon Verre Clair ne peut être tenu responsable de ta décision de prendre le volant ni de ses conséquences. »

## Pistes non retenues pour l'instant
Fourchette basse/haute plutôt qu'un chiffre, formule de Watson (taille, âge), absorption progressive, rappel le lendemain matin.
