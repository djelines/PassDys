# Image de développement commune à web et api.
FROM node:26-slim

# procps fournit `ps` : `nest start --watch` en a besoin pour arrêter
# l'ancienne API avant de relancer la nouvelle.
RUN apt-get update && apt-get install -y --no-install-recommends procps && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Les package.json d'abord : tant qu'ils ne changent pas, Docker réutilise
# l'installation déjà faite au lieu de tout réinstaller.
COPY package.json package-lock.json ./
COPY web/package.json web/
COPY api/package.json api/
# shared est copié en entier : le postinstall de la racine le compile.
COPY shared shared

RUN npm ci
