# Rapport de tests — V0.1.0 — 20/12/2026
Commande exécutée : npm test (Node 24.24.0, node:sqlite, base éphémère en mémoire, adaptation des primitives bind/all/first/run de D1). Résultat : 7 suites de test passées, 0 échec. Les données de test sont uniquement en mémoire et distinctes du futur environnement personnel.
1. Base vide, 30 dossiers, historique vide, authentification refusée, lecture seule et origine inter-site refusées, CSP.
2. Création et renommage de dossier, note, recherche tags/favoris, modification, conflit revision, corbeille/restauration, historique.
3. Projets, déduplication external_id, tâches, avancement 50 %, rapport et contexte.
4. Relations par tags incertaines, confirmation, retrait, lien manuel, graphe.
5. Rendez-vous invalides refusés, conversion UTC, export paginé et table arbitraire interdite.
6. MCP initialize/list/call local, lecture/écriture, écriture refusée en lecture seule et accès anonyme refusé.
7. Type invalide, métadonnées invalides, contenu trop long, chaînes SQL/HTML conservées comme données.
Contrôle de syntaxe : node --check src/worker.mjs et public/app.mjs.
## Non exécuté
Wrangler/Miniflare, Cloudflare Workers et D1 distant, connecteur GitHub, Safari iOS et PWA réelle, MCP Inspector et ChatGPT, OAuth, temps CPU en charge, quotas, tests visuels et restauration D1. Node SQLite n'est pas l'environnement D1 : exécuter les migrations dans une base de staging avant production. Les fonctionnalités UI sont codées, mais l'interaction réelle n'est pas validée ici. Pas de livraison considérée stable de production.
## Plan de validation distante
Isoler un environnement de test, lancer tests CI et migrations, vérifier 401 sans clé et 403 en écriture lecture seule, ajouter/éditer/rechercher note avec UI Safari iPhone, tester conflits (deux onglets), création tâches/rapports et progression, relations, restauration corbeille et export, aperçu PWA et rotation de clé. Vérifier les logs sans clé, quotas et Time Travel. Tester restauration sur nouvelle base D1, puis protocole MCP réel et OAuth une fois implémenté. Conserver les preuves sans données privées dans le rapport.
