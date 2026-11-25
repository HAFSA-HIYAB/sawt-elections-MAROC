# Sawt (صوت) — Plateforme civique électorale

Application web **non partisane** à visée civique et pédagogique pour comprendre les élections législatives marocaines (2011 → 2026) : résultats nationaux, carte des 12 régions, simulateur de sièges, projection de tendances, quiz et assistant intégré.

- **Langues** : français, arabe (RTL), tamazight (tifinagh)
- **Type** : PWA (installable, utilisable hors ligne après le premier chargement)
- **Stack** : HTML / CSS / JavaScript pur, sans build ni backend obligatoire

## Fonctionnalités

| Onglet | Description |
|---|---|
| Tableau de bord | Participation, parti en tête, NEP, volatilité, répartition des 395 sièges par scrutin |
| Carte des régions | Carte SVG interactive des 12 régions (colorée par parti en tête ou par participation) |
| Évolution | Graphiques des sièges (2016-2026) et des voix (2011-2021), tableau de participation par région |
| Projection | Tendance linéaire par parti avec intervalle à 80 % (voir limites ci-dessous) |
| Comprendre le scrutin | Réforme du quotient de 2021, indices de Gallagher, Pedersen et NEP |
| Simulateur de sièges | Comparaison quotient sur les inscrits (2021) et quotient classique avec seuil de 3 % |
| Ma Région | Fiche détaillée par région : provinces, historique des sièges et de la participation, typologie K-Means |
| Quiz civique | 5 questions avec explications |
| Espace citoyen | Liens vers les portails officiels (listeselectorales.ma, elections.ma) et articles 19 et 30 de la Constitution |
| Assistant Sawt | Chatbot flottant qui répond à partir des données de l'application |

## Structure du projet

```
.
├── index.html        # Page unique : structure et onglets
├── app.js            # Logique : navigation, carte, graphiques, simulateur, quiz
├── data.js           # ELECTORAL_DATA : partis, sièges, voix, régions (tracés SVG), quiz
├── projection.js     # PROJECTION : tendances générées depuis data.js
├── lang.js           # Dictionnaires i18n (fr, ar, tz)
├── chatbot.js        # Assistant Sawt (règles locales + appel optionnel à api/chat)
├── theme.css         # Thème visuel (surcharge de Tailwind)
├── manifest.json     # Manifeste PWA
├── sw.js             # Service worker (cache hors ligne, version sawt-v14)
└── assets/icons/     # Logos et icônes (logo-sawt.png/.svg, icon-180/192/512, maskable, favicon.ico)
```

Ordre de chargement des scripts : `data.js` → `projection.js` → `lang.js` → `app.js` → `chatbot.js`.

## Lancer en local

Le service worker et le manifeste exigent un contexte HTTP (pas `file://`). Depuis le dossier du projet :

```bash
# Python
python -m http.server 8080

# ou Node
npx serve .
```

Puis ouvrir <http://localhost:8080>.

## Dépendances externes (CDN)

- [Tailwind CSS](https://cdn.tailwindcss.com)
- [Chart.js](https://cdn.jsdelivr.net/npm/chart.js)
- Google Fonts : Cairo, Newsreader, Noto Sans Tifinagh, Plus Jakarta Sans

Ces ressources sont mises en cache par `sw.js` lors du premier chargement en ligne ; sans ce premier passage, le mode hors ligne n'aura ni styles ni graphiques.

## Assistant Sawt

L'assistant fonctionne en deux temps :

1. Il tente un `POST api/chat` avec `{ messages, lang }` et attend `{ reply }`.
2. En cas d'absence de serveur ou d'erreur, il répond par **règles locales** à partir de `data.js` et `projection.js`.

Aucune clé API n'est présente dans le code client. L'assistant refuse de recommander un vote ou un parti.

Exemples de questions : « sièges 2021 PAM », « participation 2016 », « comparer 2016 et 2021 », « scrutin », « projection ».

## Mettre à jour les données

1. Modifier `data.js` (`year_metrics`, `seats_national`, `votes_national`, `regions`).
2. Régénérer `projection.js` si les parts de voix changent.
3. Incrémenter `CACHE_NAME` dans `sw.js` (ex. `sawt-v15`) pour que les utilisateurs récupèrent la nouvelle version.

## Limites et précautions

- **Projection** : modèle de régression linéaire entraîné sur 3 scrutins seulement (2011, 2016, 2021), sans prise en compte des règles, alliances ni découpages. Lors du test sur 2026, il s'est trompé (RNI annoncé en tête, PJD proche de 0 %, alors que le PAM est arrivé en tête et le PJD a obtenu 54 sièges). C'est une démonstration de méthode, **pas un outil de prévision**.
- **2026** : les résultats nationaux sont affichés comme officiels ; le détail par région est une **simulation non officielle**.
- **Participation** : les taux peuvent différer des chiffres officiels selon la méthode de calcul.
- **Détail régional** : basé sur les 305 sièges des listes locales ; les résultats nationaux portent sur 395 sièges.

## Neutralité

Sawt n'est affilié à aucun parti ni candidat. Pour toute démarche officielle (inscription, révision des listes, bureau de vote), se référer uniquement aux portails de l'État : [listeselectorales.ma](https://www.listeselectorales.ma) et [elections.ma](https://www.elections.ma).

## Sources

Données : Ministère de l'Intérieur du Royaume du Maroc ; géométries geoBoundaries / WKT.
