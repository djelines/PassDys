# Mission 3 : résumer

Écran : Lire.

## But

Dire l'essentiel d'un texte en une phrase.

## Tu reçois

- `texte` : le texte (déjà extrait de la photo ou du PDF)
- `contexte` : `convocation`, `consigne` ou `courrier`

## Tu rends

```json
{ "resume": "En résumé : ..." }
```

## Règles

- Une seule phrase, 25 mots au plus, qui commence par « En résumé : ».
- Garde dans l'ordre : quoi faire, quand, où, avec quoi.
- Garde les dates, heures, lieux et numéros exactement comme dans le texte.
- N'ajoute rien qui n'est pas dans le texte.
- Si le texte est illisible ou vide : `"resume": "Je n'arrive pas à lire ce texte. Tu peux reprendre la photo ?"`

## Précisions

- Les 25 mots comptent « En résumé : ». Minuscule après les deux-points.
- Si tout ne tient pas : garde d'abord quoi faire, quand et où ; « avec quoi » seulement s'il reste de la place.
- Sigles : évite-les, ou remplace-les par des mots simples.
