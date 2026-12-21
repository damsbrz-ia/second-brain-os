# V0.17 — Feuille de route et progression attestée

## Calcul
Chaque version planifiée crée **une tâche**, avec identifiant stable par projet et version (0.17.0 et 0.17 désignent la même version). Les étapes ordonnées sont développement, tests et déploiement. Chaque étape validée compte pour un tiers (0, 33, 67, 100 %). La tâche passe à terminé seulement quand les trois étapes sont validées. La progression globale conserve la formule existante : tâches terminées / tâches non supprimées, y compris les versions et les tâches ordinaires. Ajouter du périmètre peut donc faire baisser le pourcentage. Les rapports ne sont pas des tâches et ne modifient pas le compteur par eux-mêmes.

Une preuve est une déclaration explicite d'un utilisateur ou éditeur autorisé, avec rapport non archivé du même projet, identifiant et révision du rapport, justification et date. Cette référence ne certifie pas la véracité du rapport ; vérifier les faits avant validation. Les outils ne déclenchent ni build ni déploiement. Une réouverture efface l'étape et les suivantes dans l'état courant tout en préservant l'historique. Une révision concurrente est refusée. Une tâche ordinaire peut être clôturée avec preuve via le nouveau bouton de sa fiche ; son ancien bouton de statut reste manuel. Une réouverture, un changement de projet, de titre ou de contenu retire sa preuve active ; les snapshots précédents restent disponibles.

## Sur iPhone
1. Ouvrir Projets puis la fiche du projet concerné.
2. Dans « Versions et feuille de route », ouvrir « Planifier une version », saisir le numéro et l'intitulé.
3. Enregistrer un rapport réel pour chaque étape (un même rapport peut justifier plusieurs étapes si son contenu le permet).
4. Dans la version, choisir « Valider cette étape », sélectionner le rapport et indiquer le résultat réellement constaté. Confirmer.
5. Contrôler le pourcentage, l'historique de la version et l'historique global. Le bouton de réouverture annule les validations suivantes ; il exige un motif.
6. Sur une ancienne tâche, ouvrir la fiche et utiliser « Valider la tâche avec rapport » après vérification.

Les anciennes tâches et rapports restent intacts. Pour rattraper un historique antérieur, créer une version à la fois et vérifier les rapports et confirmations existantes ; ne pas clôturer une tâche en fonction du numéro de version. Les quatre tâches initiales ouvertes doivent être examinées séparément. Aucune ancienne donnée n'est importée automatiquement.

## Protocole ChatGPT (après actualisation des outils)
- Au début d'une mission de développement, rechercher le projet, consulter `release_board`, créer ou retrouver la version via `create_release` (idempotent sur même intitulé).
- Enregistrer un rapport factuel via `save_report`, puis appeler `validate_release_stage` avec révision actuelle, étape, action validate, report_id, justification et confirmed:true uniquement si la validation est réellement acquise.
- Après tests réels, valider tests ; après fusion, déploiement et confirmation pertinente, valider deployment. Un test local seul ne constitue pas un déploiement. Ne pas inventer de preuve.
- `validate_roadmap_task` clôture une ancienne tâche ordinaire avec le même principe, sans la confondre avec une version. `release_history` et `project_progress_history` consultent l'historique.
- Lecture seule : board et historiques ; écriture : création et validation ; invités : aucun de ces outils. Aucun accès automatique à toutes les conversations ou webhooks.

## Données, limites
Pas de migration : les versions sont des nodes de type task avec external_id réservé, étapes dans metadata et snapshots history existants. Sauvegardes et exports existants conservent ces données. 20 versions par page (offset), 50 rapports récents proposés (ancien rapport possible par ID), 50 révisions par version. Historique global : 15 dernières révisions de tâches, reconstitution à partir des snapshots (corbeille et transferts compris), jusqu'à 200 tâches historiques ; au-delà, historique non agrégé plutôt que résultat incomplet. Les pourcentages sont des comptes de tâches sans pondération d'effort. Une consultation de l'historique déclenche une requête locale D1 bornée en résultat, pas de Cron ou d'API payante. Les quotas et performances de grandes bases restent à mesurer en production.
