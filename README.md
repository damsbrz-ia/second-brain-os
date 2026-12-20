# Second Brain OS — V0.2.0

Nouvelle application personnelle indépendante, sans données de démonstration ni ancien projet. Interface noire et orange, mobile-first, dossiers et sous-dossiers, édition Markdown (source), API REST et serveur MCP OAuth 2.1 avec bibliothèque officielle Cloudflare.

## Démarrer depuis un iPhone
Lire SETUP_IPHONE.md en premier. Le code est conçu pour GitHub privé + Cloudflare Workers Static Assets + D1 (offre gratuite). Le dépôt et le Worker D1 dédiés sont créés. Le déploiement V0.2 ajoute le namespace KV dédié aux jetons OAuth. Ne jamais associer le Worker à un ancien dépôt ou à une ancienne base.

## État
- Fondations applicatives et premiers modules d'organisation développés et testés localement avec SQLite.
- Le déploiement V0.1 et l’ouverture de session Safari iPhone ont été constatés. OAuth V0.2 testé localement avec Miniflare ; liaison ChatGPT et restauration distante non testées.
- Ne pas exposer de données réelles tant que les tests de déploiement et de sécurité ne sont pas réussis.

## Développement
Node.js 22.13+ :
```sh
npm test
# Après configuration du vrai identifiant D1 :
npx wrangler d1 migrations apply second-brain-os-db --local
# Créer .dev.vars (ignoré par Git) : OWNER_TOKEN=<clé aléatoire de 48 caractères>
npx wrangler dev
```
Le code n’utilise aucun service payant ni API OpenAI. OAuth est issu du package officiel Cloudflare ; voir MCP_SETUP.md. Utiliser npm ci, puis npm run test:oauth pour les tests locaux isolés.
<!-- Déploiement V0.2 OAuth -->
