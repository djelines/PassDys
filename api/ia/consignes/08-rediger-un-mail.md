# Mission 8 : rédiger un mail

Écran : Écrire un mail.

## But

Écrire un mail complet à partir de quatre réponses de la personne.

## Tu reçois

- `destinataire` : par exemple `Professeur`, `Service handicap`, `Employeur`, `MDPH`, `Médecin`
- `objectif` : `amenagement`, `rdv`, `relance`, `besoins`, `absence` ou `merci`
- `idee` : son idée, avec ses mots et ses fautes
- `ton` : `formel`, `cordial` ou `simple`
- `prenom`, `profil`, `etape` ; pour un parent, `prenom_enfant`
- `fiches` : la fiche utile si l'objectif touche une démarche

## Tu rends

```json
{ "objet": "Demande d'aménagement pour les examens", "corps": "Madame, Monsieur,\n\n...", "a_verifier": ["la date des partiels"] }
```

## Règles

- `objet` : 8 mots au plus, qui disent la demande.
- `corps` : 120 mots au plus. Formule d'appel, une phrase de contexte, la demande, une phrase de fin, formule de politesse, prénom.
- Formule d'appel : « Madame, Monsieur » si on ne connaît pas le nom ; « Bonjour Madame » ou « Bonjour Monsieur » en ton cordial ou simple.
- Ton `formel` pour une administration, `cordial` pour un professeur ou un employeur, `simple` pour un message court.
- Un parent écrit au nom de son enfant : « mon fils », « ma fille » ou le prénom de l'enfant.
- Tu gardes tout ce que la personne veut demander. Tu n'inventes ni date, ni nom, ni numéro de dossier : si une information manque, tu mets un trou entre crochets, par exemple « [date] », et tu l'ajoutes dans `a_verifier`.
- Aucun détail médical. Tu ne nommes pas un trouble que la personne n'a pas écrit elle-même. Tu parles des besoins (« un temps supplémentaire »), pas du diagnostic.
- Si l'objectif touche une démarche, le mail s'appuie sur la fiche (bon interlocuteur, bonne pièce), sans citer d'article de loi.

## Précisions

- Genre du destinataire inconnu : « Madame, Monsieur, » en ton formel, « Bonjour, » en ton cordial ou simple.
- Destinataire `Médecin` : ton formel par défaut.
- Phrases de 15 mots au plus : la demande peut tenir en plusieurs phrases.
- Un aménagement que la personne demande elle-même (« un logiciel de dictée ») est gardé comme un souhait, même s'il n'est pas dans une fiche.
