# V0.16 — Obsidian
Direction originale inspirée de la sobriété des interfaces Apple : noir profond, gris graphite, blanc doux, orange réservé aux actions importantes et à la sélection. Aucun logo Apple, police externe, bibliothèque graphique payante ou service ajouté.

| Avant | Après | Objectif |
| --- | --- | --- |
| Dégradés chauds omniprésents | Fond anthracite, surfaces neutres et accent chaud | Priorités visuelles plus nettes |
| Cartes compactes | Cartes espacées, typographie hiérarchisée, bordures subtiles | Lecture rapide |
| Barre inférieure pleine largeur | Navigation flottante et adaptée aux marges iOS | Manipulation au pouce |
| Formulaires et collaboration hétérogènes | Champs, boutons et surfaces cohérents | Continuité visuelle |
| Introduction Canvas 2D | Rendu WebGL avec maillages tridimensionnels et profondeur | Immersion |

L'introduction dure 6,5 secondes et utilise des shaders locaux pour le ciel étoilé, les volutes de plasma, le disque incliné et l'arc lumineux inspiré des effets de lentille gravitationnelle. Des livres reliés, documents en relief et bulles de conversation (27 objets maximum, trois maillages à normales et faces colorées) tournent puis disparaissent. Il s'agit d'une évocation graphique procédurale, pas d'une simulation physique. Aucun contenu personnel n'est utilisé pour les objets. Résolution GPU plafonnée à 900 px sur le côté long, libération des ressources à l'arrêt, repli Canvas si WebGL échoue. Le bouton Passer, Échap et la préférence système de réduction des mouvements restent disponibles. La disparition en arrière-plan évite un calcul inutile. L'interface sous-jacente est temporairement inert.

## Validation sur iPhone après fusion
1. Ouvrir ou recharger dans Safari ; vérifier ciel, disque, détails des objets, animation fluide et accès après 6,5 secondes.
2. Recharger et utiliser Passer ; vérifier que la page de connexion redevient immédiatement utilisable.
3. Depuis Réglages > Accessibilité > Animation, activer Réduire les animations et recharger : l'introduction doit être ignorée.
4. Se connecter et contrôler navigation principale, dossiers, recherche/filtres, fiche, calendrier, galaxie, intelligence et collaboration. Vérifier en portrait et paysage.
5. Le serveur MCP, les autorisations et les données ne changent pas ; seul le numéro de version MCP est incrémenté. Aucune migration D1.

Les tests EGL/GLES2 vérifient les deux programmes GLSL et un rendu du fond et d'un livre ; ce n'est pas Safari sur appareil. Test Chromium optionnel via scripts/test-boot-browser.py (Playwright et Chromium installés localement) ; non validé dans cet environnement, exécutable manquant. Mesure FPS et test visuel réel du frontend à faire sur iPhone.
