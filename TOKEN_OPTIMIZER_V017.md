# V0.17 — Optimisation du contexte MCP

## Activation
Cette extension reste en V0.17.0. Elle ne modifie ni les fiches existantes, ni les
permissions OAuth, ni les espaces collaboratifs. Aucun service d'IA supplémentaire
n'est appelé. Le suivi ajoute une écriture D1 agrégée par appel MCP privé réussi ;
les quotas Cloudflare existants continuent de s'appliquer.

Après fusion, déployer avec le circuit Cloudflare habituel et appliquer la migration
additive `migrations/0012_token_optimizer.sql` avec `npm run db:migrate` (Wrangler,
compte et base existants). Sur iPhone, utiliser l'interface d'administration de
Cloudflare D1 si le circuit habituel ne lance pas les migrations : exécuter les
instructions SQL de cette migration, dans l'ordre, dans la base second-brain-os-db.
Elles sont idempotentes. Ne pas supprimer ni recréer la base. Sans migration,
la lecture Éco reste disponible, mais la préférence et les nouveaux compteurs
ne sont pas enregistrés. Les compteurs historiques restent utilisables.
Actualiser les outils du connecteur Second Brain OS dans ChatGPT si ses anciens
schémas MCP sont encore en cache.

Dans le site : **Paramètres → Optimisation des tokens** avec la clé propriétaire.
Choisir le mode par défaut pour les prochains appels. Les limites sont des
caractères de JSON (unités UTF-16), non des tokens du modèle.

| Mode | Budget par réponse de découverte | Résultats maximum par page | Extrait maximum | Fiches par catégorie de mission |
| --- | ---: | ---: | ---: | ---: |
| Éco (défaut) | 2 500 | 5 | 240 | 1 |
| Intelligent | 8 000 | 12 | 600 | 3 |
| Approfondi | 20 000 | 30 | 1 200 | 5 |

Le budget total peut réduire le nombre réel de fiches. Les clients MCP peuvent
choisir explicitement `mode`, `max_chars`, `limit` et les paramètres de page
sur les outils qui les annoncent ; cela ne change pas le mode enregistré.

## Stratégie de lecture
- `search_memory` : sélection lexicale FTS avec extrait autour du mot recherché,
  y compris dans une pièce jointe texte indexée. Filtrer par type et projet
  quand connus. Lire `next_offset` si `has_more`. L'extrait n'est pas un résumé IA.
- `search`, `list_appointments`, `relations` : tableau de résultats compact ;
  augmenter l'offset du nombre de résultats lus, et poursuivre si nécessaire.
  Si une page est vide avec un budget exceptionnellement serré, élargir le
  budget. Les rendez-vous conservent leurs dates ; la période est facultative.
- `project_context` : projet, sélection des fiches et liens, avec deux curseurs
  indépendants `next_associated_offset` / `next_relations_offset`
  (arguments `associated_offset` / `relations_offset`). Consulter
  `search` avec project_id ou `relations` pour parcourir indépendamment.
- `mission_context`, `prepare_mission`, `smart_prepare_mission` :
  sélectionner par mots et liens confirmés, sous budget. Une absence dans la
  sélection n'est pas une absence dans la base.
- `document_info` : métadonnées et page de texte indexé, jamais le binaire ;
  `text_offset` / `next_text_offset` permettent de poursuivre en unités
  Unicode. Le téléchargement normal reste inchangé.
- `get_node`, `get_project`, `get_skill` : lecture complète par ID, comme
  auparavant. Si le client connaît déjà le contenu et sa révision, transmettre
  `known_revision` ; si identique, la réponse ne contient que ID, type,
  révision et `unchanged:true`. En cas de changement, le contenu complet est
  renvoyé. Pas de cache global des données privées ni de garantie que ChatGPT
  réutilise automatiquement cette option.

## Mesure et limites
Les compteurs mensuels ventilent les appels privés réussis, les octets UTF-8
d'entrée/sortie et les octets évités sur lecture conditionnelle (comparaison
exacte avec la fiche complète au même instant). Ils ne stockent ni texte,
ni ID de fiche, ni secret. L'estimation des tokens est octets/4, pas une mesure
de l'usage OpenAI. Il n'y a pas d'estimation inventée pour les résultats jamais
demandés, ni de reprise de l'historique. Une panne de journalisation peut rendre
les compteurs incomplets. Les outils de découverte sont bornés, pas toutes
les opérations MCP : notamment les lectures complètes et écritures restent
compatibles. Les quotas de ChatGPT et les tokens internes ne sont pas
contrôlables par le Worker.

## Tests
`npm test` : 63 tests réussis, dont comparaison de modes/recherche ciblée
(jeu synthétique : 1 745 octets en Éco contre 8 101 en Approfondi, 78 %
de moins, avec un nombre de résultats différent), pagination, révision
inchangée et modifiée, droits propriétaire, agrégats sans contenu privé,
document Unicode reconstitué, compatibilité sans migration et changement
de mode dans le harnais UI. Le résultat synthétique n'est pas un taux global
d'économie sur ChatGPT. Aucun test sur données privées de production.
OAuth avec Miniflare/Wrangler, déploiement distant et Safari/PWA sur iPhone
non vérifiés dans cette étape. Après fusion : vérifier la migration, actualiser
les outils MCP si nécessaire, tester une recherche simple et une lecture
complète, puis le compteur et le changement de mode sur iPhone.
