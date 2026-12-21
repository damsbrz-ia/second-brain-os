# V0.14 — Galaxie immersive

Menu **Galaxie** : le moteur WebGL dessine un environnement cosmique procédural (nébuleuses, poussières, anneau lumineux et trou noir stylisé), puis les étoiles et les relations réelles obtenues via l'API authentifiée V0.13. Les étoiles du fond sont décoratives et ne représentent aucune fiche. Le trou noir n'est pas une simulation astrophysique. Aucun modèle, texture ou service externe.

- Glisser pour tourner, pincer ou utiliser +/− pour zoomer, toucher une étoile ou choisir une fiche dans la liste.
- « Voyager vers l’étoile » centre la caméra et rapproche la fiche ; « Ouvrir la fiche » consultable avec les droits habituels.
- « Immersion » agrandit la carte dans une couche de l'interface, pas une API de plein écran natif. Quitter avec le bouton (ou Échap sur clavier).
- « Éco » (défaut) limite la surface à environ 720 000 pixels, résolution ≤ DPR 1, animation de fond autour de 20 images/s au maximum. « HD » vise 1,1 million de pixels et DPR ≤ 1,3, environ 30 images/s maximum pour le fond. Les interactions et le voyage peuvent déclencher des images supplémentaires. Aucun FPS garanti.
- « Pause » fige le décor et les déplacements animés ; préférence système de réduction des mouvements respectée au montage. Onglet caché : animation suspendue.
- « Vue 2D » utilise le Canvas existant ; sans WebGL ou en cas de perte de contexte, repli sur Canvas. Sans Canvas, la liste reste utilisable. Actualiser pour retenter WebGL.
- Après une actualisation complète (même session), les fiches nouvelles depuis le dernier relevé complet ont une pulsation temporaire ; aucun historique permanent de ce relevé, aucun suivi de conversations.
- Filtres et suggestions distinguées, limites inchangées de 3 000 fiches et 6 000 relations. Le décor ne modifie aucun nombre, lien ou contenu.

## Architecture et confidentialité
Trois programmes GLSL ES 1.00 (fond, étoiles, liens), buffers réutilisés, projection cohérente entre la sélection CPU et le GPU. Pas de nouvelle ressource Cloudflare, dépendance, clé API, migration ou appel externe. Les données restent dans le périmètre de l'API existante, aucun upload de données vers GitHub. Les fichiers statiques sont servis par l'infrastructure actuelle.

## Vérification après fusion (iPhone)
1. Attendre la fin du déploiement Cloudflare, actualiser Safari, déverrouiller.
2. Menu Galaxie : vérifier la mention WebGL ou Canvas, le nombre de fiches et relations réelles.
3. Tourner, pincer, sélectionner une fiche ; voyager vers elle, l'ouvrir ; vérifier son identité.
4. Tester Immersion / Quitter, Pause / Animer, Éco / HD, 2D / 3D ; revenir à Accueil.
5. Avec une fiche créée volontairement, actualiser deux fois et vérifier la pulsation de la nouvelle fiche lors de la première actualisation seulement.
6. Si le téléphone chauffe ou ralentit, utiliser Éco, Pause ou Vue 2D. Le rendu photoréaliste et les performances de Safari physique ne sont pas validés localement ; le rendu est procédural et cinématique.
