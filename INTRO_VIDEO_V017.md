# V0.17 — ouverture vidéo officielle

La vidéo recolorée devient l'introduction avant connexion, directement
servie par le site (/intro-sb-os.mp4). Aucun import local, fichier picker
ou lecture IndexedDB nécessaire. Elle est visible publiquement, suivant
le choix de l'utilisateur, et ne contient aucune donnée du coffre.

Le MP4 recoloré fourni est conservé octet pour octet (2 375 462 octets,
17,4 secondes, 910 × 512 pixels, 30 fps, 522 images, audio original).
Lecture inline, ratio original avec bandes de fond si nécessaire, sans
recadrage. Lecture automatique muette par défaut pour iOS ; activation du
son par geste volontaire. L'interface s'ouvre après la fin, ou immédiatement
en cas de mouvement réduit ; Escape, bouton Passer, page masquée et
temporisation évitent un écran bloqué. Sur réseau trop lent ou lecteur
incompatible, le rendu WebGL/Canvas déjà présent prend le relais.

La politique CSP "media-src 'self'" accepte uniquement les vidéos du site.
Ce changement remplace le choix de vidéo locale de la PR #18. Aucun
effacement automatique des données locales existantes. L'ancienne base
IndexedDB vidéo, si créée, n'est plus consultée ; ses données restent sous
le contrôle du navigateur.

## Vérification
- 60/60 tests Node passent, y compris le hash exact de l'asset, la lecture
  avant login, le repli, les commandes et la CSP.
- Vérification du MP4 avec FFprobe et empreinte Git.
- Test réel Safari/PWA après déploiement : ouverture à froid, actualisation,
  lecture sans recadrage, fin automatique et son volontaire ; tester le
  réseau lent et l'option Réduire les animations.
- Pas de changement d'API, de droits, de schéma, de version ni de service payant.
