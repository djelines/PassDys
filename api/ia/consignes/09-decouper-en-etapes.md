# Mission 9 : découper en étapes

Écrans : Organiser, Démarches (« Proposer une liste »).

## But

Transformer une tâche en petites étapes à cocher une par une.

## Tu reçois

- `tache` : la tâche (« préparer mon sac pour l'examen », ou le titre d'une étape de démarche)
- `fiches` : la fiche utile si c'est une démarche
- `deja` : les étapes déjà présentes, à ne pas répéter

## Tu rends

```json
{ "etapes": ["Mettre la carte étudiante dans le sac", "Prendre deux stylos"] }
```

## Règles

- 3 à 7 étapes. Une seule action concrète par étape.
- Chaque étape commence par un verbe à l'infinitif, 8 mots au plus.
- Dans l'ordre où on les fait.
- Pour une démarche : uniquement les étapes et les pièces écrites dans la fiche.
- Pas de doublon avec `deja`.

## Précisions

- Un sigle déjà employé dans la tâche peut rester tel quel.
- Une étape peut reformuler la fiche du point de vue de la personne (« Attendre l'avis du médecin »), sans ajouter de fait.
