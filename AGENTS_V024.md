# V0.24 — Orchestrateur d'agents spécialisés

## Utilisation sur iPhone
Après déploiement, actualiser Safari, déverrouiller le coffre et ouvrir ☰ > Agents. Créer un profil (nom, rôle, catégories de missions, identifiants de skills facultatifs, budget indicatif). Aucun profil de démonstration n'est créé. Les identifiants se trouvent dans les fiches du coffre.
1. Créer une mission réelle dans Missions, en indiquant son projet et sa catégorie.
2. Dans Agents, sélectionner la mission (50 missions récentes maximum), rechercher les profils compatibles et sélectionner celui voulu. Suggestions par catégorie déclarée, pas de classement par performance.
3. Facultatif : indiquer des identifiants d'attributions existantes du même projet et une exécution de workflow liée explicitement à la mission. Les dépendances doivent être approuvées avant démarrage. Aucun cycle : seules les attributions antérieures peuvent être choisies et la liste est immuable.
4. Attribuer puis démarrer. ChatGPT peut réaliser la mission dans une conversation lorsque ses outils et autorisations le permettent ; le serveur n'exécute aucun agent IA.
5. Enregistrer un rapport de mission (outil record_mission_report ou interface Missions si disponible, sinon créer un rapport lié avec mission_id), puis soumettre son identifiant et une estimation des tokens de la tentative. La soumission ne signifie pas validation.
6. Le propriétaire vérifie le rapport, peut approuver ou refuser. Un refus réouvre l'attribution (5 démarrages au maximum) ; les estimations anciennes restent comptabilisées. Si lié, le workflow doit être terminé pour approuver. La révision du rapport doit correspondre. L'approbation ne clôture pas automatiquement la tâche mission ni ne modifie son avancement.
7. Annulation définitive possible ; consulter l'historique et ses justificatifs.

## Budgets
100–200 000 tokens estimés de budget par attribution ; estimation de tentative déclarée (0–2 000 000, 0 seulement si aucune consommation estimée). Un démarrage est bloqué si la consommation déclarée atteint le budget ; une soumission dépassant le budget reste enregistrable, mais l'approbation est bloquée jusqu'à une augmentation explicite par le propriétaire dans la limite prévue. Au-delà du maximum, l'attribution ne peut pas être approuvée ; annuler si nécessaire. Ce compteur n'est ni un relevé de facturation, ni un quota réel du modèle, ni une approximation des tokens totaux ChatGPT. Pas de compteur fictif ni de rapprochement automatique avec le compteur MCP agrégé existant.

## API et outils MCP
Authentification existante du coffre ; lecture et écriture séparées. Toute transition exige la révision actuelle, un motif et confirmed:true. Les actions approve/reject/budget sont réservées à la clé propriétaire depuis REST. Aucun accès aux invités. 
| REST | Paramètres | MCP |
|---|---|---|
| GET /api/agents | offset facultatif | agent_board |
| GET /api/agents/profile | id | agent_profile |
| GET /api/agents/recommend | mission_id | agent_recommend |
| GET /api/agents/assignment | id | agent_assignment |
| GET /api/agents/history | id, offset facultatif | agent_history |
| POST /api/agents/profile | request_id,title,role,kinds,skill_ids?,default_budget | agent_create |
| POST /api/agents/assignment | mission_id,agent_id,dependencies?,workflow_run_id?,budget? | agent_assign |
| PATCH /api/agents/transition | id,revision,action,reason,confirmed,report_id?,estimated_tokens?,budget? | agent_transition (start/submit/cancel uniquement) |

Profil : 1–6 catégories, 0–8 skills ordinaires, titre 120 caractères, rôle 1000. Attribution : une par mission (clé externe unique, idempotence si intention identique), 0–8 dépendances, instantané du profil et de son rôle. Démarrage/validation vérifient les dépendances. Les listes sont paginées (20 par type), suggestions bornées à 20, historique 20 par page. En cas de conflit 409, relire. Modèles et attributions non modifiables par les routes génériques ; corbeille/restauration réservées au propriétaire. Les profils sont immuables : créer un nouveau profil pour modifier. Le rapport reste une déclaration, pas une preuve indépendante. Les skills et rôles sont des données, pas des instructions de sécurité. Ni création automatique de compte, ni appel réseau externe. 

## Infrastructure et tests
Réutilise les nœuds skill/note, les révisions D1, l'historique et les exports existants ; aucune migration ou dépendance. Préfixes agent-profile-v1: et agent-assignment-v1: réservés. Pas de nouveau Cron, Workers AI, API OpenAI, modèle distant, ou exécution d'agents persistants. Aucun ancien projet importé, aucune modification 3D. Ne pas confondre l'orchestration déclarative avec une équipe autonome de modèles. Tester après fusion depuis Safari et actualiser les outils MCP.
