# V0.22 — Centre de pilotage intelligent
## Utilisation sur iPhone
1. Ouvrir Second Brain OS, déverrouiller le coffre et choisir Pilotage dans le menu ou les raccourcis d'accueil.
2. Choisir Aujourd'hui, 7 jours ou 30 jours. Le briefing est recalculé à la demande à partir des données réelles ; Actualiser le briefing relance le calcul. Aucune nouvelle notification ou tâche Cron.
3. Les compteurs donnent les totaux des projets, tâches et objectifs non terminés/non archivés et non supprimés. Les échéances regroupent ces trois types, pas les rendez-vous. Les dates absentes ou invalides sont exclues des retards ; elles restent à vérifier.
4. Les priorités présentent les tâches et projets ouverts, puis les objectifs ont leur propre liste. Consulter la fiche ouvre le contenu exact.
5. Les projets affichent les tâches terminées / toutes tâches non supprimées (y compris les archivées, comme la fiche projet existante). Sans tâche, aucun pourcentage. Les connaissances, skills, décisions et rapports liés sont vérifiés par project_id ou relation confirmée dans les deux sens ; les archives et suggestions de relation sont exclues. Une catégorie sans lien ne signifie pas que les données sont absentes du coffre.
6. Préparer cette mission ouvre un formulaire prérempli de titre, objectif, catégorie et projet. Modifier et valider explicitement Créer la mission pour enregistrer. Aucune mission n'est créée ni exécutée automatiquement. Les utilisateurs en lecture seule peuvent consulter les fiches mais pas préparer une écriture.
7. Le calendrier du briefing affiche les rendez-vous en cours et à venir dans un intervalle glissant de 24/168/720 heures à partir du calcul, horaire affiché Europe/Paris. Le filtre des échéances couvre aujourd'hui et les jours calendaires suivants, bornes inclusives.

## API et MCP
- GET /api/pilot (Bearer coffre) et outil MCP lecture seule `pilot_briefing`.
- Paramètres optionnels : days = 1, 7 (défaut), 30 ; mode eco/intelligent/deep ; max_chars 1500–20000 ; limit 1–10. Les par défaut viennent du profil d'optimisation.
- Réponse : day/through Europe/Paris, appointment_through UTC, totals, listes priorities/goals/projects/appointments, truncated (vrai si des éléments existent mais ne sont pas inclus), notice. Chaque élément expose ID et révision. Projets : tâches total/done/open, progress nullable, catégories missing_links et proposition de mission. Les extraits de contenus ne sont pas transmis.
- Les comptes sont calculés par agrégats SQL. Les listes sont bornées (10 maximum par catégorie, 6 projets/rendez-vous maximum), puis réduites équitablement selon le budget JSON, sans modifier les compteurs. Affichage web : 8/6 et 12000 caractères. Les lectures parallèles constituent un briefing vivant, pas une transaction instantanée globale ; actualiser après une modification.
- Priorisation : retard, aujourd'hui, échéance proche, sans date, plus tard, invalide ; puis importance décroissante, échéance et dernière modification. Le rang de retard n'est pas une prédiction d'urgence réelle.
- Après déploiement, actualiser le plugin et demander : « Utilise pilot_briefing avec days:7, liste les priorités réelles, explique les suggestions, distingue absence de lien et absence de savoir. N'exécute rien sans mon accord. »
- Les invités n'ont pas accès à cet outil privé ; les droits existants sont conservés. Le compteur MCP mesure ses appels selon la méthode existante.

## Limites / coût
Aucune génération IA serveur, prédiction d'activité, notification supplémentaire, modification automatique de tâches ou donnée importée. Aucun nouveau service, migration, dépendance, clé ou dépense. Les requêtes réutilisent D1, les index existants et les quotas actuels. Aucun benchmark à très grande échelle. Les recommandations sont des règles explicables, non des conclusions certaines. Vérifier les échéances et les liens avant d'agir.
