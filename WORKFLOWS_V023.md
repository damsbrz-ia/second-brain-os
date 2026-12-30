# V0.23 — Moteur de workflows structurés

## Sur iPhone
Après fusion de la PR et déploiement Cloudflare réussi, recharge Safari, déverrouille le coffre, ouvre ☰ > Workflows (également accessible depuis l'accueil).
1. Crée un modèle : nom, 1 à 8 étapes, instructions facultatives, condition et identifiant de skill si applicable.
2. Enregistre le modèle, choisis un projet ouvert, lance-le. Un identifiant de mission ouverte du même projet est facultatif.
3. Les étapes de lecture internes avancent seules. Une étape manuelle attend un résultat déclaré ; un échec peut être signalé, puis repris. Une étape de validation attend le propriétaire via le site ; il peut approuver ou refuser.
4. Consulte l'état, les résultats et l'historique ; une exécution annulée ou terminée est définitive. Les modèles sont immuables (sauf déclencheur) : crée un nouveau modèle pour modifier les étapes.
5. Facultatif : avec la clé propriétaire, activer explicitement le quotidien sur un projet. Désactiver depuis le même écran. Au plus une exécution par modèle et jour Europe/Paris ; le Cron existant lance jusqu'à trois modèles éligibles par passage horaire, sans garantie d'heure exacte. En cas d'échec du Cron, le passage suivant pourra essayer les jours/modèles encore éligibles ; aucun rattrapage des jours passés. Les exécutions déjà lancées ne sont pas annulées par la désactivation.

## Types et conditions
- check_knowledge : compte les connaissances actives directement associées au projet (project_id).
- read_skill : vérifie la présence d'un skill ordinaire actif et enregistre son titre/révision. Ne lance jamais les instructions.
- manual : attend le résultat déclaré ou un échec ; pas de preuve indépendante.
- approval : confirmation ou refus par le propriétaire sur le site ; toujours obligatoire.
- always, knowledge_present, knowledge_missing : condition evaluée au passage de l'étape ; si non satisfaite, étape ignorée. L'approbation ne peut être conditionnelle.
- Reprise d'une étape en échec, cinq tentatives au maximum ; les étapes précédentes ne sont pas rejouées. Annulation explicite possible. Les projets terminés/archivés ne peuvent pas lancer de nouvelle exécution.

## API et permissions
Toutes les routes privées ; JSON ; clés existantes. GET lecture, POST/PATCH écriture ; schedule et approve/reject réservés au propriétaire sur REST. Les espaces collaboratifs n'ont pas accès aux outils, ni au coffre.
| REST | Paramètres | MCP |
|---|---|---|
| GET /api/workflow-engine | offset facultatif, 20 modèles + 20 exécutions | workflow_engine_board |
| GET /api/workflow-engine/template | id | workflow_engine_template |
| GET /api/workflow-engine/run | id | workflow_engine_run |
| GET /api/workflow-engine/history | id, offset facultatif, 20 événements | workflow_engine_history |
| POST /api/workflow-engine/template | request_id, title, steps [{kind,title,instructions?,condition?,skill_id?}] | workflow_engine_create |
| POST /api/workflow-engine/start | request_id, template_id, project_id, mission_id? | workflow_engine_start |
| PATCH /api/workflow-engine/transition | id, revision, action, result, confirmed:true | workflow_engine_transition (complete/fail/retry/cancel uniquement) |
| PATCH /api/workflow-engine/schedule | id, revision, trigger:manual/daily, project_id, confirmed:true | aucun |
Réponses : modèle/exécution complète ou liste paginée, création avec reused. Identifiants de requête stables (max 100 caractères) pour rejouer la même intention sans créer de doublon ; revision obligatoire lors des transitions ; conflit 409 si obsolète. Limites : 8 étapes, titres 180/100 caractères, instructions 400, motifs 500, pages 20/offset 10000. Résultats explicites ; aucun indicateur de tâches projet inventé.

## Données, sécurité et coût
Les modèles sont des nœuds skill, les exécutions des notes associées à des projets (préfixes d'identifiants externes réservés). Une exécution conserve un instantané des étapes, révision du modèle et état courant. L'historique D1 existant consigne les mutations, les exportations/sauvegardes propriétaires existantes couvrent ces nœuds et historique. Les voies de modification génériques et de consolidation mémoire ne permettent pas de contourner le moteur. Corbeille/restauration de ces nœuds réservées au propriétaire. Aucun changement de schéma, aucun service externe, nouvelle dépendance ou ancien projet importé. Les quotas Workers/D1 restent ceux du compte ; pas de dépense déclenchée et surveiller les limites gratuites. Pas de génération IA serveur, de surveillance des conversations, de notification push, d'exécution de code/script ou d'appels externes automatiques. ChatGPT peut appliquer un skill autorisé dans une conversation, puis déclarer le résultat, mais le Cron n'exécute pas ChatGPT.

## Vérification après fusion
Actualiser les outils du plugin, lire workflow_engine_board (sans mutation), créer un modèle réellement souhaité, vérifier la pause et la validation depuis Safari. N'activer le quotidien que si voulu ; vérifier l'historique après un tick. Les données de test de développement restent locales.
