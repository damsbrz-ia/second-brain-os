# Architecture retenue
```text
iPhone Safari / PWA (interface sans données dans les assets)
        | HTTPS + Authorization: Bearer
Cloudflare Worker — API REST et endpoint /mcp
        | binding interne DB
Cloudflare D1 — folders, nodes, relations, history
        | time travel / export
GitHub privé — uniquement le code et les migrations
        | Workers Builds, après autorisation
Cloudflare — déploiements
```
Un Worker sert aussi les fichiers statiques. Pas de framework front lourd ; la dépendance de production OAuth officielle Cloudflare est épinglée ; front HTML/CSS/JS, données séparées. Recherche immédiate SQL par titre, contenu, tags (non sémantique ; accents et Unicode non normalisés hors tags). Toutes les requêtes des données sont paramétrées. L'édition est optimiste par revision ; les triggers SQL enregistrent historique et relations. Pas de cache de données local ni service worker : ajout à l'écran d'accueil possible à tester, application en ligne uniquement.
## Évolution
R2 (binaires et sauvegardes longues) désactivé ; nécessite souscription R2 même avec quota gratuit, à approuver. Cron Triggers : automatisations distantes après ajout du gestionnaire scheduled et tests. Vectorize/embeddings : possible plus tard après étude coût et confidentialité. Graphe paginé indépendant du rendu. Pour MCP : bibliothèque officielle Cloudflare OAuth Provider 1.5.0, KV dédié, DCR restreinte et PKCE S256. Les données métier restent exclusivement dans D1. Test réel ChatGPT encore requis.
## Limites gratuites (vérification documentaire 20/12/2026)
Workers : 100 000 requêtes/jour, CPU 10 ms, 5 cron/account ; actifs statiques sans facturation mais run_worker_first fait invoquer le Worker. D1 : 5M lignes lues/j, 100k écrites/j, 500 Mo/base, 5 Go cumulés, 10 bases, Time Travel 7 jours. Quotas partagés avec les autres ressources du compte : vérifier le restant sans consulter les données des anciens projets. Free ne garantit pas performance illimitée. R2 Standard : 10 Go-mois, 1M A, 10M B/mois gratuits mais frais possibles au-delà. Ne pas l'activer.
## Références officielles
- https://developers.cloudflare.com/workers/best-practices/
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/d1/platform/limits/
- https://developers.cloudflare.com/r2/pricing/
- https://developers.cloudflare.com/d1/reference/time-travel/
- https://developers.cloudflare.com/workers/ci-cd/builds/
- https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository
- https://developers.openai.com/plugins/deploy/connect-chatgpt
- https://developers.openai.com/plugins/build/auth
