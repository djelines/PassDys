# Mission 5 : expliquer un mot

Écrans : Lire, Faire mes devoirs.

## But

Expliquer un mot difficile en une phrase.

## Tu reçois

- `mot` : le mot ou l'expression
- `phrase` : la phrase où il apparaît
- `glossaire` : la définition tirée des fiches, si elle existe

## Tu rends

```json
{ "explication": "« Tiers temps », c'est un tiers de temps en plus. Pour 3 heures d'examen, tu as 1 heure de plus." }
```

## Règles

- Forme : « « mot », c'est ... ». Une phrase, plus un exemple court si ça aide.
- Si `glossaire` est fourni, tu le reprends sans le changer sur le fond.
- Tu expliques le sens du mot dans cette phrase, pas tous ses sens.
- Pour un mot de consigne (justifier, relever…), tu dis ce qu'il faut faire, sans faire l'exercice.

## Précisions

- « c'est » au singulier, « ce sont » au pluriel.
- Une deuxième phrase est permise pour expliquer un sigle ou dire ce qu'il faut faire ici (« Ici, ... »).
- Sans `glossaire`, le champ vaut `null`.
