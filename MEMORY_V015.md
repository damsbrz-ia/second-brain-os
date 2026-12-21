# V0.15 — Mémoire autonome et évolution

## Utilisation sur iPhone
- Menu **Intelligence**, section **Mémoire autonome** : examiner une page de 25 fiches. Choisir le type Skill pour voir ses associations de projets (25 max., 25+ si davantage). Choisir Projet pour identifier l'absence de connaissances/skills associés. La page affiche sources ou contenus manquants, versions ou critères de validation absents, divergences de même titre, liens manquants. Ouvrir la fiche pour corriger volontairement ; les suggestions lexicales existantes peuvent être confirmées dans son éditeur.
- **Dernier contrôle autonome** : résultats du dernier lot Cron horaire existant, daté, au maximum 25 fiches. Le signal historique peut être périmé ; la page de révision en direct relit les données. Aucun texte n'est changé et aucune relation incertaine n'est automatiquement confirmée.
- **Évolution de la mémoire** : instantanés quotidiens, composition par type, liens confirmés et suggérés, diagramme des fiches et variation nette entre les deux dernières mesures complètes. Ne pas interpréter la variation nette comme le nombre de créations.
- **Galaxie** : filtre des sept/trente derniers jours ou jusqu'à une date de création (Europe/Paris). Seules les fiches actuellement présentes et leurs liens actuels sont filtrés. Ce n'est pas une reconstruction du passé ni un affichage des éléments supprimés. Historique agrégé en dessous, premiers chiffres après le premier Cron réussi.
- **Missions** : préparation ciblée avec les catégories non trouvées dans la sélection bornée, pas une affirmation de manque dans la mémoire.

## API/MCP
- GET /api/memory-health : type facultatif, limit 1–25, after et revision pour continuer. MCP memory_health : mêmes paramètres, lecture seule. La réponse contient les titres/IDs, flags stables, date de mise à jour et compte de projets pour les skills, sans contenu ni métadonnées arbitraires. La pagination refuse une révision devenue obsolète (409), recommencer alors au début.
- GET /api/memory-evolution et MCP memory_evolution : aucune entrée, lecture des 30 derniers instantanés agrégés (jour, date d'enregistrement, fiches, liens, compte par type, partial). Limites 5000 fiches/10000 liens par mesure. Les mesures partielles ne sont pas comparées comme des totaux exacts. Aucun chiffre inventé pour les jours manquants. Le graphe visuel conserve ses limites V0.14.
- Les nouveaux outils sont limités au coffre privé ; les invités d'espaces collaboratifs n'y ont pas accès. Les autorisations existantes demeurent inchangées.

## Déploiement et coûts
Migration additive **0011_memory_evolution.sql** : nouvelle table d'agrégats dérivés. La commande de déploiement habituelle doit appliquer toutes les migrations D1 avant Wrangler deploy. Aucune nouvelle ressource, dépendance, clé API ou IA externe. Le Cron existant conserve son horaire. Les instantanés dérivés et non indispensables à la restauration des fiches ne sont pas inclus dans le format de sauvegarde existant ; après restauration, de nouvelles mesures sont possibles, pas de reconstitution de l'historique.
Vérifier le plan Free et ses quotas de lecture/écriture D1 dans le tableau de bord Cloudflare (https://developers.cloudflare.com/d1/platform/pricing/). Le coût additionnel n'est pas garanti si un compte est sur un plan payant ; aucun changement de plan n'est effectué. La charge réelle et la limite CPU du Cron sur Free doivent être vérifiées en production (https://developers.cloudflare.com/workers/platform/limits/). Aucune dépense autorisée par cette version.

## Limites
L'analyse est déterministe, non sémantique : aucune connaissance inventée, aucune vérification externe de vérité, aucune confirmation de contradiction sur un simple titre, aucune IA autonome ni lecture de conversations en arrière-plan. Les relations certaines reposent sur les métadonnées et les liens confirmés ; le rapprochement lexical/tag est une proposition. Aucun ancien projet importé.
