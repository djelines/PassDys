# Format des exemples

Un fichier JSON par mission, même numéro que sa consigne (`08-rediger-un-mail.json`).

```json
[
  {
    "note": "ce que l'exemple montre (cas normal, fautes, demande floue, piège…)",
    "entree": { "profil": "adulte", "etape": "Études supérieures", "prenom": "Adam", "...": "les champs de la consigne" },
    "sortie": { "...": "exactement le JSON que Lio doit rendre" }
  }
]
```

Chaque exemple sert deux fois : envoyé au modèle pour lui montrer la bonne réponse, et rejoué comme test.

Personas (données fictives) : Léa, 14 ans, collège (`enfant`) ; Adam, 20 ans, étudiant (`adulte`) ; Sofia, 27 ans, salariée (`adulte`) ; Amadou, parent de Léa (`parent`, vouvoiement). Pour les cas qu'ils ne couvrent pas : Noé (primaire, `enfant`), Yanis (lycée, `enfant`), et le fils de 8 ans d'Amadou (parcours PCO).
