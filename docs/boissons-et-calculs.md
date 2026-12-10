# Boissons, calculs et sources

## Verre standard
10 g d'alcool pur. `grammes = volume (ml) × degré ÷ 100 × 0,8` ; `verres = grammes ÷ 10`.

## Bières : 3 paliers × 3 formats
| Palier | Degré | Exemples | Calcul | Sucre (kcal/ml) |
| --- | --- | --- | --- | --- |
| Légère | jusqu'à 5,5 % | blonde classique, blanche | 5 % | 0,12 |
| Moyenne | 5,5 à 7,5 % | IPA, ambrée, saison | 6,5 % | 0,12 |
| Forte | plus de 7,5 % | triple, abbaye, impériale | 9 % | 0,15 |

Formats : demi 25 cl, bouteille 33 cl, pinte 50 cl. Degré exact possible.

## Autres boissons (17)
| Boisson | Famille | Volume | Degré | Sucre (kcal/ml) |
| --- | --- | --- | --- | --- |
| Vin rouge | vin | 12,5 cl | 13 % | 0,125 |
| Vin rosé | vin | 12,5 cl | 12,5 % | 0,125 |
| Vin blanc | vin | 12,5 cl | 12 % | 0,125 |
| Champagne ou crémant | vin | 10 cl | 12 % | 0,125 |
| Kir | vin | 12 cl | 11,5 % | 0,3 |
| Cidre | bière | 25 cl | 4,5 % | 0,2 |
| Whisky | fort | 4 cl | 40 % | 0 |
| Pastis / Ricard | fort | 2 cl | 45 % | 0 |
| Rhum | fort | 4 cl | 40 % | 0 |
| Ti-punch | fort | 6 cl | 33 % | 0,5 |
| Vodka | fort | 4 cl | 40 % | 0 |
| Digestif (cognac, calvados) | fort | 3 cl | 40 % | 0 |
| Liqueur ou crème | fort | 4 cl | 25 % | 1,2 |
| Apéritif (porto, vermouth) | fort | 7 cl | 17 % | 0,5 |
| Spritz | cocktail | 18 cl | 9 % | 0,35 |
| Gin tonic | cocktail | 20 cl | 8 % | 0,27 |
| Mojito | cocktail | 25 cl | 6,4 % | 0,5 |

Boisson personnalisée : nom, volume, degré ; famille déduite du degré ; sucre par famille (bière 0,12, vin 0,125, fort 0, cocktail 0,77).

## Calories
`kcal = grammes d'alcool × 7 + volume (ml) × sucre`. Équivalent : 1 croissant = 250 kcal.

## Argent
Prix par défaut (modifiables dans le profil) : bière 3 € pour 25 cl, vin 3 € pour 12,5 cl, fort 4 € pour 4 cl, cocktail 8 € pour 18 cl (proportionnels au volume).
**€ par an** = dépense des jours suivis ÷ nombre de jours suivis × 365, arrondi à 100 €, affiché seulement à partir de **3 jours suivis**.

## Semaine et repères
- Semaine calendaire, du lundi au dimanche. Jours « suivis » = jours écoulés depuis le premier jour d'utilisation (`profile.since`, ou le plus ancien verre noté).
- Repères Santé publique France : **max 10 verres par semaine, 2 par jour, des jours sans alcool**.
- « Dépasse les repères » = plus de 10 verres dans la semaine, ou un jour à plus de 2, ou aucun jour sans sur 7 jours suivis.

## Comparaison
Baromètre de Santé publique France 2024 : **22,2 %** des adultes dépassent les repères (hommes 30,3 %, femmes 14,6 %). Textes exacts dans `js/week.js`.

## « Tes moments »
Moments : Midi (5 h-16 h), Apéro (16 h-19 h 30), Repas du soir (19 h 30-22 h), Soirée (22 h-minuit), Nuit (minuit-5 h). Un verre d'un jour passé garde le moment choisi (heure type : 12 h 30, 18 h 30, 20 h 30, 22 h 30, 23 h 45). Calcul sur 28 jours, affiché à partir de 15 verres : part du moment principal et jour de la semaine le plus fréquent.

## Aide
Alcool Info Service : **0 980 980 930**, appel anonyme et gratuit, 8 h-23 h, 7 jours sur 7. Rappel : ne pas arrêter brutalement sans avis médical en cas de forte consommation quotidienne.
