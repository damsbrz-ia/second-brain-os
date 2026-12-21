# Refonte visuelle V0.17 — 22 décembre 2026

Périmètre : conception originale graphite, noir, blanc et orange ; aucune V0.18, aucun changement de schéma, OAuth, modèle de données, droits ni API. Pas de service graphique externe, aucune donnée de démonstration en production.

## Skills réellement consultés dans Second Brain OS
Instructions originales sauvegardées des skills d'Emil Kowalski, licence MIT : apple-design, emil-design-eng, mobile-native, animate, animation-performance, choreograph, gestures, interrupt-ui et fix-layout-shift. Référence : https://github.com/emilkowalski/skills. Application des principes (pas de réutilisation de leur code) : hiérarchie des matériaux, typographie système, targets 44 px, retour sur pression 100 ms / relâche 160 ms, animation hors layout, inertie interruptible et geste direct, moins de mouvement sur les surfaces fréquentes. Pas d'installation de bibliothèque.

## Choregraphie
| Élément | Début | Durée | Intention |
|---|---:|---:|---|
| Disque et ciel | 0 ms | 780 ms pour révélation | donner l'échelle |
| Livres, bulles, pages en volume | 0–2860 ms | 3250 ms par vague | absorption hélicoïdale, rotation et profondeur |
| Titre | 450 ms | 850 ms | ancrer la scène |
| Exposition finale du disque | 5720 ms | 780 ms | retour à l'interface |
La séquence reste limitée à 6500 ms, interruptible par le bouton, Escape ou en arrière-plan ; mouvement réduit : ouverture directe. Le texte du titre, les objets et le fond sont génériques ; aucune conversation réelle n'est envoyée au renderer. Aucun mouvement ajouté aux listes, aux comptes ou à la recherche. Rendu stylisé inspiré de phénomènes physiques, pas une simulation relativiste ni photoréalisme certifié.

## Galaxie
Entrée visible à l'accueil avec compteurs existants ; les étoiles interactives restent exclusivement les fiches chargées et les liens gardent leur provenance. Le fond WebGL procédural est distinct des données (poussières, nuages, petites sources décoratives). Aucun nouveau nœud ou lien synthétique. Rotation directe après seuil de 8 px, pincement, freinage exponentiel sur relâchement, annulé au prochain contact, au recentrage, au zoom, à la pause ou au changement de visibilité. Aucune inertie en pause. Eco : rendu ambiant plafonné à environ 15 fps, inertie à 30 fps ; HD : environ 30 fps hors interaction. Ce sont des budgets, pas une mesure de FPS sur iPhone. Les limites de pixels, la vue Canvas 2D et la liste sont conservées.

## Contrôles sur iPhone après fusion
1. Ouvrir puis verrouiller ; vérifier lancement, bouton Passer, lisibilité du secret et navigation à largeur réduite.
2. Ouvrir Galaxie depuis le bouton de l'accueil : rotation, pincement, arrêt en touchant à nouveau, sélection d'une fiche réelle, vue 2D, pause, immersion et retour.
3. Vérifier les écrans projets, recherche, rapports, calendrier et collaboration, y compris au clavier et en taille de texte agrandie.
4. Activer Réduire les animations dans iOS et rouvrir ; confirmer absence de séquence et d'inertie par défaut.
5. Contrôler fluidité et lisibilité sur appareil réel. Aucun test visuel Safari ni FPS physique garanti par les tests locaux.
