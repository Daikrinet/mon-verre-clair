# Design : ambiance « Pêche et menthe »

Choisie par Dada « sans hésitation » parmi trois ambiances.

## Couleurs
| Rôle | Variable | Valeur |
| --- | --- | --- |
| Fond | `--bg` | `#fff1e8` (pêche) |
| Texte | `--ink` | `#3a2a2a` |
| Texte secondaire | `--mute` | `#7a6560` |
| Cartes | `--card` | `#ffffff` |
| Pêche douce | `--soft` | `#ffd9c6` |
| Accent (corail) | `--acc` / `--acc2` | `#ff7a59` / `#e8603f` |
| Menthe | `--mint` / `--mint2` | `#c9f0df` / `#2f9e74` |
| Traits | `--line` | `#f1d9cb` |

- Menthe = positif (jour sans, dans l'objectif). Corail/pêche = « au-dessus » : jamais de rouge alarmant.
- Avertissement Conduite : fond `#fff6d9`, bordure `#ffd25e`, pictogramme triangle.

## Typographie et formes
- Police **Fredoka** (fichier local `fonts/fredoka-latin.woff2`), formes rondes, cartes à grands rayons (16 à 26 px).
- Option « Texte plus grand » dans le profil (`html.big`).
- Cibles tactiles d'au moins 44 px.

## Composants
- Menu bas : 4 onglets avec icône + libellé (11 à 12 px, une ligne), bouton **+** central rond corail ; onglet actif en corail avec pastille pêche derrière l'icône.
- Boissons : icône, nom **sur une seule ligne** (format et précisions en dessous), compteur − n +, étoile de favori.
- Pastilles de jours, barres de la semaine (menthe ≤ 2 verres, corail au-dessus, pointillés pour les jours à venir).

## Ton des textes
- Tutoiement, phrases courtes, chaleureuses. Humour léger qui décomplexe (« Ici, on compte tes verres d'alcool, pas les reproches »).
- Jamais de leçon. Les écarts « arrivent » ; on met en avant ce qui est réussi.
- Loi Évin : pas de visuel qui rend l'alcool attirant.
