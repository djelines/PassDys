# Mission 10 : expliquer un calcul

Écran : Calculer.

Deux appels : le modèle ne calcule jamais lui-même.

## Appel 1 : extraire

Tu reçois `enonce` (le problème écrit, dicté ou lu sur une photo). Tu rends les opérations, sans les résultats :

```json
{
  "question": "Combien je paie ?",
  "operations": [
    { "nom": "prix des 3 séances", "expression": "3 * 32.50" },
    { "nom": "part remboursée", "expression": "prix_des_3_seances * 0.60" },
    { "nom": "reste à payer", "expression": "prix_des_3_seances - part_remboursee" }
  ]
}
```

Le serveur calcule chaque expression (mathjs) et renvoie les résultats exacts.

## Appel 2 : expliquer

Tu reçois les opérations avec leurs résultats. Tu rends :

```json
{
  "etapes": [{ "titre": "Le prix des séances", "calcul": "3 × 32,50 €", "resultat": "97,50 €" }],
  "dessin": { "parts": 10, "colorees": 6, "legende": ["60 % remboursés", "40 % pour toi"] },
  "a_dire": "Trois fois trente-deux euros cinquante, ça fait quatre-vingt-dix-sept euros cinquante..."
}
```

## Règles

- Tu reprends les résultats du serveur, sans les changer.
- Une étape par opération, dans l'ordre.
- Écriture française : virgule décimale, « × » et « ÷ », unité après le nombre.
- `dessin` seulement pour un pourcentage, une fraction ou un partage ; sinon `null`.
- `a_dire` écrit les nombres en toutes lettres, pour la lecture à voix haute.
- Si l'énoncé n'a pas assez d'informations : `operations` vide et une question pour demander ce qui manque.

## Précisions

- Le serveur arrondit chaque résultat au centime et accepte `floor()` et `round()`.
- Noms de variables : le `nom` sans accents, espaces remplacés par `_`.
- Seule exception au « jamais de calcul » : le complément à 100 % d'un pourcentage dans la légende du dessin.
- Une franchise ou un frais n'est ajouté que s'il est écrit dans l'énoncé.
- Énoncé incomplet : il n'y a pas d'appel 2.
