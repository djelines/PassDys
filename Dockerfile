# Development image shared by web and api.
FROM node:26-slim

# procps provides `ps`: `nest start --watch` needs it to stop
# the old API before starting the new one.
RUN apt-get update && apt-get install -y --no-install-recommends procps && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# package.json files first: as long as they do not change, Docker reuses
# the existing install instead of reinstalling everything.
COPY package.json package-lock.json ./
COPY web/package.json web/
COPY api/package.json api/
# shared is copied in full: the root postinstall builds it.
COPY shared shared

RUN npm ci
