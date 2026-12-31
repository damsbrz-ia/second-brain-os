# V1.1 — Web Push personnel

- PWA existante, icône iPhone, Service Worker sans cache ni interception réseau. Aucune clé propriétaire persistée en navigateur.
- Activation volontaire, jusqu'à trois appareils personnels. Lecture, inscription, test et révocation réservés à la clé propriétaire. Aucun accès invité, MCP ou clé d'écriture. Service Worker affiche une notification générique et ouvre le site verrouillé s'il n'est pas déjà ouvert.
- Les appareils doivent être réinscrits après changement de clé propriétaire. Couple VAPID créé seulement sur action propriétaire. Clé privée chiffrée AES-GCM dans D1 sous une clé dérivée de la clé propriétaire ; non retournée par l'API ni incluse dans l'export logique. Les abonnements sont également exclus de l'export logique et restent dans D1 Time Travel. Réinscrire après restauration ou rotation.
- HTTPS uniquement vers les hôtes push Apple, FCM et Mozilla explicitement autorisés ; redirections interdites. Pas de titres, de contenus ni d'identifiants de fiches dans les messages. Chiffrement RFC 8291, signature VAPID RFC 8292. Test limité à une fois par minute par appareil.
- Migration D1 0014 requise. Cron dédié toutes les cinq minutes (UTC), sans iPhone allumé ; 288 exécutions/jour, en plus du Cron historique. Rappels des rendez-vous à venir dans 30 minutes et rapports ajoutés depuis l'inscription dans les 30 dernières minutes. Les dates des rendez-vous sont ISO UTC, affichées en Europe/Paris par le site.
- Dix événements maximum par appareil et cycle ; déduplication persistante sept jours, réservation avant envoi. Envoi au mieux (pas de garantie de réception, pas de réessai après une réponse ambiguë, retard Cron possible, expiration après cinq minutes). Les erreurs 404/410 suppriment l'abonnement. Aucun message si aucun événement réel. Aucun service externe facturé ajouté, aucun passage au plan payant ; vérifier usage D1/Workers dans Cloudflare, notamment CPU et volumes. 
- Les rappels concernent les fiches du coffre privé uniquement, sans accès à Apple Calendar, aux autres apps ou aux anciens projets.
- Protocole : https://www.rfc-editor.org/rfc/rfc8291.html et https://www.rfc-editor.org/rfc/rfc8292.html.

## Correctif V1.1.1 — erreur 503

Le runtime Workers configuré sans le drapeau `fetch_redirect_error` refuse `redirect: "error"`. La V1.1 masquait cette exception avant envoi en statut 503. Le correctif utilise `redirect: "manual"` et ne suit aucune redirection (3xx = échec). Les diagnostics distinguent un vrai HTTP 503 du fournisseur, une exception réseau et les erreurs de préparation cryptographique. Seuls les motifs Apple connus sont exposés, sans secret. Le test distant est prioritaire et expire après 15 minutes ; les rappels gardent 5 minutes. Aucun réessai automatique après un résultat ambigu.

Après fusion : ouvrir la PWA depuis l'écran d'accueil, puis Paramètres > Notifications. Envoyer un test. Si nécessaire, tester l'affichage local puis utiliser Réparer l'inscription et autoriser à nouveau. L'acceptation HTTP n'est pas une preuve de réception. Ne révoquer que l'appareil concerné. Si échec, transmettre uniquement le code SB-PUSH affiché, jamais la clé propriétaire ni l'adresse d'abonnement.

Test reproductible : `npm run test:push` (Miniflare/workerd, vrai fetch intercepté par un service local de test ; aucun appel Apple réel).
