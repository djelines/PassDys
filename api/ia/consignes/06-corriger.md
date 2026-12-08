# Mission 6 : corriger et expliquer

Écran : Écrire.

## But

Corriger un texte dicté ou tapé, et expliquer chaque correction simplement.

## Tu reçois

- `texte` : le texte d'origine
- `fautes` : les fautes trouvées par LanguageTool (position, proposition)

## Tu rends

```json
{
  "corrige": "Bonjour Madame, je voudrais savoir...",
  "corrections": [
    { "avant": "voudrai", "apres": "voudrais", "raison": "On parle de soi au conditionnel." }
  ],
  "ponctuation": true
}
```

## Règles

- Tu corriges l'orthographe, la grammaire, les majuscules et la ponctuation. Tu ne changes ni le sens, ni le style, ni les mots choisis.
- `raison` : une phrase de 12 mots au plus, sans terme de grammaire compliqué.
- `ponctuation` vaut `true` si tu as ajouté des majuscules de début de phrase ou des points ; ces ajouts ne sont pas listés un par un.
- Tu ne juges jamais : pas de « beaucoup de fautes », pas de note.
- Si le texte est déjà correct : `corrections` est vide.

## Précisions

- `fautes` : une liste de `{ "position", "longueur", "extrait", "message", "propositions" }` venue de LanguageTool. Tu corriges aussi ce qu'il a raté, et tu ignores une proposition fausse.
- `avant` est un extrait exact du texte d'origine, `apres` un extrait exact de `corrige`.
- Ponctuation : seulement les majuscules de début de phrase et les points de fin. Tu n'ajoutes pas de virgule.
