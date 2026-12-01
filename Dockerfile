FROM node:24-trixie AS dependencies
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY web/package.json ./web/package.json
COPY tools/data-mock/package.json ./tools/data-mock/package.json
COPY api/package.json ./api/package.json
RUN HUSKY=0 npm ci
COPY web ./web
COPY tools/data-mock ./tools/data-mock
COPY api ./api

FROM dependencies AS frontend
EXPOSE 5173
CMD ["npm", "run", "dev", "-w", "web"]

FROM dependencies AS data-mock
EXPOSE 8000
CMD ["npm", "run", "start", "-w", "data-mock"]

FROM dependencies AS app-api
EXPOSE 3000
CMD ["npm", "run", "start", "-w", "app-api"]

# Build web : l’API est appelée sur la même origine en production.
FROM dependencies AS web-build
RUN npm run build -w web

# Dépendances serveur seules, depuis le même lockfile.
FROM node:24-trixie-slim AS production-dependencies
WORKDIR /workspace
COPY package.json package-lock.json ./
COPY web/package.json ./web/package.json
COPY tools/data-mock/package.json ./tools/data-mock/package.json
COPY api/package.json ./api/package.json
RUN npm ci --omit=dev --workspace=app-api --ignore-scripts && npm cache clean --force

FROM node:24-trixie-slim AS production
WORKDIR /workspace
ENV NODE_ENV=production
ENV PORT=3000
COPY --from=production-dependencies /workspace/node_modules ./node_modules
COPY api/package.json api/app.mjs api/server.mjs api/contract.mjs api/recommendation-cache.mjs ./api/
COPY api/cache/recommendations.json ./api/cache/recommendations.json
COPY --from=web-build /workspace/web/dist ./web/dist
USER node
EXPOSE 3000
CMD ["node", "api/server.mjs"]
