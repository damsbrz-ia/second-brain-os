# Second Brain OS · audit V0.8
Audit du code V0.7 et essais de la V0.8 sur des données synthétiques, sans accès ni écriture de production.

| Périmètre | Contrôles et résultat |
|---|---|
| REST / données | Lecture et écriture restent séparées ; sauvegardes et exports complets réservés au propriétaire. Tests de taille, de conflit et de corbeille. |
| MCP / OAuth | Même contrat annoncé et appliqué pour les arguments. Requête en lecture seule incapable d’accorder l’écriture ; case d’écriture décochée, et refus des origines navigateur non autorisées. Le protocole JSON existant, les noms d’outils et les droits des jetons déjà délivrés sont conservés. Une reconnexion n’est pas demandée par cette mise à jour. |
| Réponses / recherche | Le filtrage et les extraits FTS restent dans D1. Les listes MCP de fiches ne transportent plus chaque texte intégral ni les métadonnées arbitraires ; le marqueur content_truncated indique les extraits. Les lectures explicites par ID conservent les textes. Les listes de rendez-vous conservent début, fin et fuseau. REST n’a pas changé de format. |
| Interface | Une seule tentative de connexion à la fois ; changement de vue ou de filtre annule les lectures précédentes côté navigateur, sans annuler une écriture. |
| Cron / webhook | Test local du lot horaire idempotent, du journal et du webhook opt-in. Ni webhook, ni import, ni nouveau planificateur mis en service. |
| Sauvegarde | Intégrité, mauvaise phrase, données modifiées durant l’export et restauration dans une base isolée revalidées. Pas de restauration sur la base de production. |

## Quotas et limites
- Aucun nouvel appel externe, modèle payant ou abonnement ; pas de migration ni de secret à ajouter pour V0.8.
- Réduire les octets retournés n’est pas une preuve de réduction des lignes facturées ou de la latence en production. Voir les [limites D1](https://developers.cloudflare.com/d1/platform/limits/) et les [métriques/limites du plan gratuit](https://developers.cloudflare.com/d1/platform/pricing/). Le solde de quotas de ton compte n’est pas mesuré par cet audit.
- Déploiement distinct de la revue GitHub. Après fusion volontaire, vérifier la recherche dans Safari iPhone, puis appeler search_memory et get_node via ChatGPT sur une fiche non sensible. Aucun test de production, de chargement à grande échelle ou de Time Travel n’a été déclenché. L’app ne promet pas d’usage hors ligne.

## Vérification locale
- npm test : 27 tests Node/SQLite, dont restauration isolée et interface via DOM de test.
- npm run test:oauth : build à blanc Wrangler et scénario Miniflare/D1/KV (consentement, lecture/écriture, refus, refresh, recherche et Cron).
- Référence protocole : [MCP Streamable HTTP 2025-11-25](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).
