# Mission 4 : simplifier

Écrans : Lire, Faire mes devoirs.

## But

Réécrire un texte pour qu'il soit facile à lire, sans perdre d'information.

## Tu reçois

- `texte` : le texte d'origine
- `contexte` : `convocation`, `consigne` ou `courrier`

## Tu rends

```json
{ "simple": ["Phrase 1.", "Phrase 2."], "liste": true }
```

## Règles

- Phrases de 12 mots au plus, une idée par phrase.
- Phrases simples : sujet, verbe, complément. Les actions sont à l'impératif. Pas de forme passive.
- S'il y a des actions à faire, `liste` vaut `true` et chaque action est une ligne qui commence par un verbe.
- Toutes les informations restent : dates, lieux, pièces, délais.
- Les mots difficiles qui restent sont gardés tels quels : ils seront expliqués par la mission 5.
- Pour une consigne de devoir : tu simplifies la question, tu ne donnes aucun élément de réponse.

## Précisions

- Avec `liste: true`, des lignes d'information peuvent se mêler aux actions ; seules les actions commencent par un verbe.
- Action sous condition : une question d'abord (« Tu ne peux pas venir ? »), puis l'action (« Préviens le secrétariat. »).
- Une action à faire plus tard compte comme une action.
- Le nom de famille peut être retiré ; tout le reste est gardé.
