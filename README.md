# Pass'Dys

## Architecture

```
PassDys/
  web/                 front : SvelteKit (SPA) + TypeScript + Tailwind
  api/                 back : NestJS + TypeScript + Drizzle
    src/db/schema/     description des tables
    drizzle/           migrations SQL générées
  shared/              schémas Zod communs à web et api
  Dockerfile           image de développement de web et api
  docker-compose.yml   web + api + PostgreSQL + Adminer
  .env                 identifiants de la base (non versionné)
```

| Service | Adresse |
|---|---|
| Front | http://localhost:5173 |
| API | http://localhost:3000 |
| Adminer | http://localhost:8080 (serveur `db`, identifiants du `.env`) |
| PostgreSQL | `localhost:5433` depuis le Mac, `db:5432` depuis les conteneurs |

## Premier lancement

```bash
cp .env.example .env
```

```bash
docker compose up -d --build
```

```bash
docker compose exec -w /app/api api npx drizzle-kit migrate
```

## Docker

Démarrer :

```bash
docker compose up -d
```

Arrêter (les données sont conservées) :

```bash
docker compose down
```

Voir l'état des services :

```bash
docker compose ps
```

Lire les journaux (`api`, `web` ou `db`) :

```bash
docker compose logs -f api
```

Redémarrer après une modification dans `shared/` :

```bash
docker compose restart web api
```

## Migrations

1. Modifier le fichier de la feature dans `api/src/db/schema/`.
2. Générer la migration, puis relire le fichier SQL créé dans `api/drizzle/` :

```bash
docker compose exec -w /app/api api npx drizzle-kit generate
```

3. L'appliquer :

```bash
docker compose exec -w /app/api api npx drizzle-kit migrate
```

Ne jamais modifier ni supprimer une migration déjà appliquée : pour annuler un changement, le retirer du schéma et générer une nouvelle migration. Pour supprimer la dernière migration générée mais pas encore appliquée :

```bash
docker compose exec -w /app/api api npx drizzle-kit drop
```

## Ajouter une dépendance

Sur le Mac (Node 26), dans le bon projet (`web`, `api` ou `shared`) :

```bash
npm install nom-du-paquet -w api
```

Puis reconstruire l'image et le `node_modules` des conteneurs (la base n'est pas touchée) :

```bash
docker compose down && docker volume rm passdys_node_modules && docker compose up -d --build
```

## Base de données

Console SQL :

```bash
docker compose exec db psql -U passdys -d passdys
```

Repartir d'une base vide (supprime toutes les données), puis réappliquer les migrations :

```bash
docker compose down && docker volume rm passdys_db-data && docker compose up -d
```

```bash
docker compose exec -w /app/api api npx drizzle-kit migrate
```

## Qualité du code

```bash
npm run lint -w web
```

```bash
npm run lint -w api
```

```bash
npm run format -w web
```

```bash
npm run format -w api
```

```bash
npm run check -w web
```
