# Second Brain OS · V1.6

Nouvelle application personnelle indépendante, sans données de démonstration ni ancien projet. Interface bleu nuit, violette et cyan, mobile-first, dossiers et sous-dossiers, édition Markdown (source), API REST et serveur MCP OAuth 2.1 avec bibliothèque officielle Cloudflare.

## Démarrer depuis un iPhone
Lire SETUP_IPHONE.md en premier. Le code est conçu pour GitHub privé + Cloudflare Workers Static Assets + D1 (offre gratuite). Le dépôt et le Worker D1 dédiés sont créés. Le déploiement V0.2 ajoute le namespace KV dédié aux jetons OAuth. Ne jamais associer le Worker à un ancien dépôt ou à une ancienne base.

## État
- V0.9 : espaces partagés séparés, accès individuels et révocables. Voir [Collaboration](COLLABORATION.md).
- V0.8 propose un durcissement de l’accès MCP et des réponses plus légères, sans changer l’API REST.
- Tests locaux et limites documentés dans [AUDIT_V08.md](AUDIT_V08.md). Ne pas confondre validation locale et validation en production sur iPhone.
- Le dépôt peut être public : n’y ajoute jamais de clé, de sauvegarde ou de contenu personnel.

## Développement
Node.js 22.13+ :
```sh
npm test
# Après configuration du vrai identifiant D1 :
npx wrangler d1 migrations apply second-brain-os-db --local
# Créer .dev.vars (ignoré par Git) : OWNER_TOKEN=<clé aléatoire de 48 caractères>
npx wrangler dev
```
Le code n’utilise aucun service payant ni API OpenAI. OAuth est issu du package officiel Cloudflare ; voir MCP_SETUP.md. Utiliser npm ci, puis npm run test:oauth pour les tests locaux isolés.
<!-- Déploiement V0.2 OAuth -->

V0.10 : sauvegarde chiffrée par espace collaboratif, restauration isolée et réduction des droits des membres. Voir [COLLABORATION.md](COLLABORATION.md). Migration 0007 avant déploiement ; aucune nouvelle ressource.

V0.11 : [Mémoire intelligente et compteur MCP](MEMORY_V011.md). Les tokens affichés sont des estimations des échanges MCP du coffre, non la consommation globale de ChatGPT.

V0.12 : [Missions, workflows, rapports et animation du trou noir](MISSIONS_V012.md). Migration 0009 additive ; actualiser les outils MCP après déploiement.

V0.13 : [Intelligence et galaxie de mémoire](INTELLIGENCE_GALAXY_V013.md). Projection de nœuds réels, caméra 3D/2D, préparation ciblée, priorités et bilan quotidien. Migration 0010.

### V0.14 — Galaxie immersive
Moteur WebGL local, décor cosmique procédural et étoiles/relations réelles, mode immersion, voyage caméra, Éco/HD, pause et secours Canvas 2D. Aucune migration supplémentaire. [Guide et vérification iPhone](GALAXY_V014.md).

### V0.15 — Mémoire autonome
Contrôles structurels automatiques et revue ciblée, cartographie des skills, couverture de mission, instantanés quotidiens et filtres temporels de galaxie. Migration additive 0011. [Guide et limites](MEMORY_V015.md).

### V0.16 — Obsidian
Refonte graphique noir, graphite, blanc et accents orange, interface responsive et introduction WebGL locale (maillages 3D, disque d'accrétion procédural et repli 2D). Aucun changement de données ou de permissions, aucune migration. Voir [DESIGN_V016.md](DESIGN_V016.md).

### V0.17 — Progression attestée
Feuille de route par projet, versions à trois étapes avec rapports justificatifs et historique, clôture explicite des tâches ordinaires. Le compteur global conserve le calcul à partir des tâches réelles ; aucun ancien rapport n'est automatiquement validé. Voir [RELEASES_V017.md](RELEASES_V017.md). Pas de migration.

### V0.18 — Mémoire intelligente avancée
Recherche FTS enrichie de synonymes locaux, relecture déclarée, comparaison et archivage contrôlé des doublons stricts. Voir [MEMORY_V018.md](MEMORY_V018.md). Aucun modèle distant ni nouvelle ressource Cloudflare.

### V0.19 — Intelligence documentaire
Extraction locale des PDF, OCR français/anglais, aperçu révisable, recherche dans les pièces jointes, aperçu extractif via MCP. Migration additive 0013. [Guide et limites](DOCUMENTS_V019.md).

### V0.20 — Exploration documentaire
Recherche de mots ou de phrases uniquement dans les fichiers indexés, filtres PDF/image/texte, lecteur paginé et passages via trois outils MCP. Aucune migration. [Guide](DOCUMENTS_V020.md).

### V0.21 — Assistant de recherche
[Guide Recherche assistée](RESEARCH_V021.md) : recherche croisée de sources, comparateur d'extraits, références et budgets MCP. Sans IA hébergée supplémentaire, migration ni dépendance.

### V0.22 — Centre de pilotage
[Guide Pilotage](PILOT_V022.md) : briefing à la demande, priorités et objectifs, calendrier, progression réelle et suggestions de missions à confirmer. Sans nouvelle ressource ni migration.

### V0.23 — Workflows structurés
Modèles et exécutions durables, conditions, résultats manuels, validation propriétaire, reprise, historique et quotidien opt-in. Voir [WORKFLOWS_V023.md](WORKFLOWS_V023.md). Sept outils MCP privés, pas de migration ni service supplémentaire.

### V0.24 — Orchestrateur d'agents
Profils réutilisables, attribution explicite par catégorie, dépendances, missions et workflows, budget estimé déclaré, rapport et validation propriétaire. Voir [AGENTS_V024.md](AGENTS_V024.md). Huit outils MCP privés ; aucune exécution IA distante automatique.

### V1.0 — Tableau de bord
Les compteurs et l’anneau utilisent les fiches hors corbeille de /api/overview. Les tâches ouvertes excluent les tâches terminées et archivées. Le graphique présente jusqu’à sept relevés disponibles de /api/memory-evolution, en heure de Paris. Les relevés partiels sont signalés par ≥. Un relevé peut différer du total actuel. La sphère sur le raccourci Galaxie est décorative. Ouvre la galaxie pour parcourir les relations réelles.

Aucune migration supplémentaire. Pour vérifier sur iPhone après fusion, recharge Safari, ouvre Accueil, compare les compteurs aux dossiers et fais défiler le menu jusqu’en bas. Vérifie aussi la recherche, la création, le verrouillage et Collaboration.

## V1.4 — Capture de la galaxie
Dans Accueil ou Galaxie, choisis une vue puis touche Capture. Utilise Écran, 9:16 ou Carré. Glisse pour déplacer la vue, pince pour zoomer et touche la scène pour masquer ou retrouver les commandes. Pause fige le mouvement. PNG demande au navigateur de télécharger la scène seule. Quitter ou Échap revient au studio. Pour une vidéo, utilise l’enregistrement d’écran iOS et arrête-le avant de quitter la capture.

Le PNG est produit localement à la résolution de rendu, avec les limites Éco ou HD existantes. Les titres, menus et légendes sont absents. La forme du réseau et les couleurs des catégories restent visibles. Vérifie le résultat avant tout partage. Sur un navigateur sans dialogue modal, la commande est absente.

## V1.5 — Rejouer la croissance de la galaxie
Dans Accueil ou Galaxie, choisis une vue puis touche Rejouer sous la scène ou dans Capture. Le curseur parcourt uniquement les jours de création à Paris. Le nombre précédé de + indique les créations du jour parmi les fiches chargées et filtrées. Le cumul peut dépasser le nombre visible en mode Focus. Le bouton 1× passe à 2× puis 4× (1,6 s, 0,8 s ou 0,4 s par jour actif).

Suspendre arrête les changements de date. Pause contrôle séparément le mouvement de la caméra. Déplace le curseur pour examiner une date. Retour au présent ou un changement de filtre restaure la sélection actuelle sans limite de lecture. En Capture, touche le fond pour masquer ou retrouver les commandes. Le PNG ne contient ni date ni titre.

La lecture utilise les fiches encore présentes et leurs relations actuelles. Les suppressions, les anciennes versions et les dates de création des liens ne sont pas reconstituées. Les fiches sans date valide restent accessibles au présent. Si aucune date ne peut être utilisée, le lecteur est masqué. Avec un seul jour, la lecture automatique est désactivée. Aucun envoi supplémentaire au serveur.

## V1.6 — Explorer les connexions
Depuis Accueil ou Galaxie, sélectionne une fiche puis touche « Définir comme départ ». Sélectionne une autre fiche puis « Définir comme arrivée ». Ouvre Explorer les connexions et touche Afficher le chemin. Les étapes sont cliquables pour centrer la caméra. Le mode Capture permet de masquer les titres et exporter la scène isolée.

Le calcul utilise les relations confirmées et les fiches chargées dans la sélection actuelle (filtres et date de lecture). Il parcourt les relations dans les deux sens, avec leur orientation originale indiquée dans la liste. Il minimise le nombre de liens, sans évaluer la pertinence sémantique. Les chemins longs affichent les 50 premières étapes et la destination dans la liste ; la scène conserve toutes les fiches et relations du chemin. Aucun chemin trouvé ne prouve pas une absence de relation hors des données chargées. Effacer le chemin revient à la sélection actuelle. Changer de projection, de filtre ou de date réinitialise la recherche.
