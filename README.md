# Second Brain OS — V0.1.0

Nouvelle application personnelle indépendante, sans données de démonstration ni ancien projet. Interface noire et orange, mobile-first, dossiers et sous-dossiers, édition Markdown (source), API REST et transport MCP JSON-RPC expérimental authentifié.

## Démarrer depuis un iPhone
Lire SETUP_IPHONE.md en premier. Le code est conçu pour GitHub privé + Cloudflare Workers Static Assets + D1 (offre gratuite). Le dépôt et l'infrastructure distante doivent être créés et autorisés avant de déployer. Ne jamais associer le Worker à un ancien dépôt ou à une ancienne base.

## État
- Fondations applicatives et premiers modules d'organisation développés et testés localement avec SQLite.
- Cloudflare réel, Safari iPhone, OAuth ChatGPT et restauration distante non testés.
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
Le code n'utilise aucun service payant ni API OpenAI. Le transport MCP par bearer ne remplace pas l'OAuth requis par ChatGPT.
