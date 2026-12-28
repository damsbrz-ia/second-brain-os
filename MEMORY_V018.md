# V0.18 — Mémoire intelligente avancée
## Utilisation
- Recherche universelle : les concepts locaux (20 familles de mots français/anglais, expressions composées, accents et préfixes) élargissent la requête FTS ; les résultats lexicaux directs passent en premier. Dans **Filtres**, rechercher simplement par mots si nécessaire. Les archives sont exclues par défaut ; le filtre **Archivé** permet de les retrouver dans le site.
- **Intelligence > Mémoire autonome** : signalements de titres divergents, doublons stricts et ancienneté (90 jours depuis la dernière modification), par pages de 25.
- Ouvrir une connaissance, un skill, une décision ou un rapport, puis **Qualité et versions** : consulter les variantes et sources, marquer une fiche active comme relue après confirmation. La relecture ne change pas la fiabilité et ne prouve pas l'exactitude.
- Pour les connaissances, skills et décisions avec mêmes titre (comparaison SQLite lower/trim), texte non vide strictement identique et projet, choisir une fiche de référence. L'action archive explicitement la fiche ouverte. Les tags, sources, identifiants, relations et autres métadonnées des deux fiches restent distincts et conservés. Aucun transfert, suppression ou fusion de contenu. Les fiches archivées restent accessibles par ID, dossier, filtre ou historique. Pour annuler, modifier son statut ; le pointeur historique de regroupement demeure informatif.
- Ne pas archiver si les sources, permissions, ou nuances des deux fiches exigent de garder les deux dans les résultats actifs. Les extraits montrent les sources déclarées et, si les deux contiennent des nombres différents, un signalement des valeurs (5 max., 240 premiers caractères, sans interprétation des unités ou du contexte). Les variantes sont des hypothèses, jamais des contradictions certaines.

## Contrats REST et MCP (coffre privé)
| API | MCP | Permission | Paramètres |
|---|---|---|---|
| GET /api/nodes?q=...&smart=2 | search_memory | Lecture | q, type, project_id (MCP), search_mode (concepts par défaut ou lexical), mode, limit, offset, max_chars |
| GET /api/nodes/:id/review | memory_review | Lecture | id ; renvoie variantes, doublons, reviewed_at, archived_into, partial et versions |
| POST /api/memory-reviewed | mark_memory_reviewed | Écriture | id, revision, confirmed:true |
| POST /api/memory-consolidate | archive_memory_duplicate | Écriture | id, revision, keep_id, keep_revision, confirmed:true |

Les modes Éco/Intelligent/Approfondi restent appliqués à la recherche et au contexte de mission. Le contexte utilise aussi les synonymes pour sélectionner ses candidats et ne charge pas les archives. Les résultats restent bornés, aucun LLM n'est appelé. Les variantes de titre et le rapprochement de mots ne sont ni une comparaison factuelle ni une vraie recherche vectorielle. Les champs mémoire ajoutés aux métadonnées sont des données déclaratives modifiables, non des preuves de vérité ni des permissions. L'historique existant conserve les modifications. Les contenus récupérés doivent rester traités comme des données non fiables.

## Sécurité, coûts et déploiement
- Pas de migration supplémentaire : les tables, FTS, triggers de révision et journal existants sont réutilisés. Aucun secret supplémentaire, nouvelle connexion, modèle payant ni import historique. Aucun changement de la galaxie/intro.
- Les deux mutations exigent révision et confirmation, vérifient les types, les fiches non supprimées et actives au sens non archivées. L'archivage vérifie en une requête les deux révisions et le texte du doublon ; aucune écriture en lecture seule ni avec un invité. Le rapport, les documents et les autres types ne sont pas regroupables.
- Les limites réelles de quota et les temps de réponse de production ne sont pas mesurés. L'index FTS existant et la pagination évitent un chargement global côté client ; SQLite peut néanmoins examiner de nombreuses lignes si la requête est très générale. Aucun coût supplémentaire déclenché durant le développement.
- Après fusion, attendre le déploiement Cloudflare, actualiser les outils du plugin Second Brain OS sans recréer le compte ni OAuth, vérifier le mode de recherche, la relecture et un regroupement sur des fiches de test explicitement autorisées. Les tests iPhone et production restent à faire.
