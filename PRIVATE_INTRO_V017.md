# V0.17 — ouverture vidéo privée sur un appareil

> Historique PR #18 : remplacée par l’introduction fixe, voir INTRO_VIDEO_V017.md.

L'animation d'ouverture existante est conservée comme solution de secours.
La vidéo choisie n'est jamais chargée sur GitHub, Cloudflare, le coffre D1,
MCP ou un autre service. Le fichier est conservé comme Blob dans IndexedDB,
à l'origine du site et dans le profil du navigateur courant. Son nom n'est
pas stocké. Toute personne utilisant ce même profil peut voir l'ouverture
avant le verrouillage : ce stockage n'est pas un coffre chiffré. Il n'est
pas synchronisé entre Safari et l'application installée, ni entre appareils.

## Installation sur iPhone après fusion/déploiement du code
1. Enregistrer la vidéo MP4 privée dans Fichiers.
2. Ouvrir Second Brain OS, de préférence sous la même forme (Safari ou PWA)
   que celle utilisée au quotidien, puis se connecter en tant que propriétaire.
3. Dans Dossiers > Paramètres > Animation d'ouverture, choisir le MP4.
   Attendre la confirmation de stockage sur cet appareil.
4. Actualiser le site. La vidéo est présentée intégralement, sans recadrage,
   et l'interface s'ouvre à la fin. La lecture automatique est muette pour
   respecter les contraintes iOS ; le bouton permet d'activer le son.
5. Pour revenir à l'animation standard, utiliser Retirer la vidéo.
6. Si les données du site sont effacées ou évincées par le navigateur,
   sélectionner à nouveau le fichier.

La vidéo doit être un MP4 lisible, de 25 Mo et 60 secondes maximum. Le fichier
appartenant à l'utilisateur reste dans son stockage privé; les dimensions et
la durée originales ne sont pas modifiées à l'exécution. Aucun contenu vidéo
de référence ne fait partie du commit. Le chargement de la base locale est
borné à 450 ms, la lecture doit commencer sous 1,8 s, et toute erreur ou pause
prolongée résout l'ouverture. La préférence de réduction de mouvement,
le bouton Passer, Escape et le passage en arrière-plan restent disponibles.

## Vérification
- 60/60 tests Node réussis sur les fichiers du projet, dont 5 nouveaux tests :
  cycle de stockage simulé, lecture de la durée originale, son activable,
  arrêt/nettoyage, repli et CSP.
- La CSP autorise uniquement les médias provenant de l'origine ou de Blob
  (aucune extension des scripts, images ou connexions).
- Test réel Safari/PWA indispensable : import via Fichiers, stockage Blob
  conservé après relance, lecture inline muette et activation du son,
  fin de vidéo, passage en arrière-plan, retrait et réduction de mouvement.
- Le stockage de navigateur est persistant tant que les données du site
  ne sont pas effacées ou évincées; cette persistance n'est pas garantie par iOS.
- Aucun changement de version, de schéma, de droits, de coût ou de données.
