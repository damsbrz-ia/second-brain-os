# Données
D1 SQLite. Toutes les dates de création/modification sont en ISO UTC ; rendez-vous affichés Europe/Paris. Identifiants UUID pour nœuds et dossiers utilisateur ; identifiants stables pour dossiers initiaux. Relations générées : identifiants aléatoires hexadécimaux. Pas de coordonnées 3D stockées.
- folders(id, parent_id, name, created_at), hiérarchie. Créer/renommer ; pas de déplacement ou suppression.
- nodes(id, folder_id, type, title, content Markdown, tags JSON, metadata JSON, importance 1..5, favorite, external_id unique, project_id, status, created_at, updated_at, deleted_at, revision).
- relations(id, source_id, target_id, type, justification, confidence 0..1, status confirmed/suggested/rejected, created_at). Les liens belongs_to reflètent project_id via triggers. shared_tag est suggestion (max 20 candidats par écriture), nécessite confirmation, peut rester obsolète après changement de tags : revue future. Rejet conservé pour éviter re-suggestion. Supprimer un élément le met en corbeille et masque ses relations.
- history(id entier, entity_id, entity_type, action, happened_at, snapshot JSON). Les triggers historisent les mutations ; historique des notes complet post-modification, état initial à la création. Pas de purge ni restauration automatique des versions.
## Champs et validation
Modèles JSON par type dans l'éditeur ; titre, type, dates, tags, statut, importance, contenu, liens sont validés serveur. Les métadonnées spécialisées hors dates ne sont pas encore obligatoires/champ par champ : les compléter selon PROJECT_SPEC. Les dates de rendez-vous exigent RFC3339/ISO avec suffixe Z ou décalage explicite (pas de conversion ambiguë d'heure locale). Projet associé obligatoire pour rapport et tâche ; progression = count(done)/count(all non supprimées) ×100. Null sans tâche. Les identifiants externes sont facultatifs, à utiliser pour une source stable (ex. github:123456).
## API REST
Toutes les routes /api/ exigent Authorization: Bearer <clé> ; Content-Type application/json pour écritures.
- GET session : scope, timezone
- GET/POST folders : liste, création {name,parent_id?}; PATCH folders/:id {name}
- GET nodes?folder=&type=&project=&status=&favorite=1&tag=&q=&trash=1&limit=&offset= : recherche et pagination, 100 max par page
- POST nodes : {type,title,folder_id?,content?,metadata?,tags?,importance?,favorite?,external_id?,project_id?,status?}
- GET nodes/:id ; PATCH nodes/:id (payload partiel + revision) ; DELETE nodes/:id (corbeille) ; POST nodes/:id/restore
- GET nodes/:id/relations ; GET nodes/:id/context (projet)
- POST relations ; PATCH relations/:id {status: confirmed|suggested|rejected} (sauf belongs_to)
- GET history?limit=&offset= ; GET graph?limit=&offset= (nœuds/arêtes paginés séparément avec même offset, joindre par identifiants)
- GET export?table=folders|nodes|relations|history&limit=&offset=
Erreurs : 400 invalides, 401 clé absente/invalide, 403 permission/origine, 404 introuvable, 409 conflit/doublon, 413 trop volumineux, 415 type de contenu. 500 configuration D1 ou erreur interne. Limites : requête max 200 Ko, contenu max 100k caractères, métadonnées max 30k caractères, export JSON UI max 100k lignes par table ; import texte/Markdown max 100 Ko. Les sauvegardes volumineuses se font côté D1.

## V0.3 — contexte et doublons
GET `/api/mission-context?q=...&project_id=...&per_type=3` et GET `/api/duplicate-candidates?type=...&title=...&external_id=...` exigent une clé bearer de lecture. Même comportement via MCP ; 600 caractères max par extrait, 5 termes, 1 à 5 résultats par type. Les champs arbitraires de metadata ne sont pas retournés. Le matching est lexical (lower SQLite, pas une recherche sémantique ou insensible à tous les accents). Les suggestions shared_tag sans intersection actuelle sont masquées de links/graph, mais conservées en base/historique ; les confirmations/rejets humains restent intacts. Pas de migration nécessaire pour cette évolution.

## V0.5 — exploitation des données sans migration
GET /api/overview : authentifié, compte par type/statut sur nœuds non supprimés, six projets récents et cinq rendez-vous à venir maximum. GET /api/project-summary?id : projet authentifié, agrégats des éléments associés et progression = tâches done / tâches existantes (null si aucune). GET /api/nodes : folder_tree (descendance récursive), from/to ISO pour type appointment, chevauchement d'intervalles semi-ouverts, ordre début puis ID, plage maximale 40 jours et pagination bornée. Aucun changement de schéma.
Les formulaires structurés mappent vers metadata existant (catégorie/source/fiabilité, objectif, budget, échéance etc.) ; les autres clés sont conservées. Les dates locales Europe/Paris sont converties en ISO UTC, les heures ambiguës exigent un choix et les heures inexistantes sont refusées. Le Markdown est une syntaxe de présentation limitée, les documents non textuels et la recherche sémantique restent hors de cette version.

## V0.6 : documents
Migration 0004 additive. document_files : node_id (PK/FK), filename, mime, bytes, sha256, data_base64, extracted_text, created_at. Une pièce jointe immuable par fiche document ; nouvelle version = nouvelle fiche. Corbeille réversible conserve fichier et quota, téléchargement inaccessible tant que supprimé. Quota 20 Mio d'originaux (base64 + index plus volumineux), 512 Kio par fichier, aucun stockage illimité. Export table document_files une ligne par page, contient les octets encodés ; ne jamais publier cet export. Index dérivé memory_index FTS5 (rowid du nœud), accent-insensible : titre, tags, contenu, métadonnées et extrait texte ; backfill et triggers de mise à jour, pas besoin de l'exporter dans le JSON d'application. L'extrait est plafonné à 50 000 caractères. PDF/images : pas d'extraction. Les suggestions de mots du titre ne sont pas des relations confirmées ; la confirmation crée une relation explicite.

## V0.7
backup_revision est une table dérivée singleton id=1 avec identifiant aléatoire 128 bits ; triggers INSERT/UPDATE/DELETE sur folders, nodes, relations, history, automation_runs, github_events, document_files. Marqueur utilisé pour comparer manifeste et pages d'export ; pas de données de sécurité exportées. Payload v4 contient les sept tables métier, les comptes et volume d'octets originaux. La restauration isolée reconstruit le schéma à partir des migrations, restaure les lignes et les identifiants et recrée l'index FTS. OAuth/KV et consentements éphémères exclus. Voir BACKUP.md.

V0.19 : migration 0013 additive sur document_files (analysis_revision entier, analysis_json JSON de provenance déclarée). Le texte extrait confirmé remplace extracted_text, déclenche le rafraîchissement FTS, l'audit et la révision sauvegarde. Aucun original n'est modifié ; anciens exports v4 acceptés.
