# PROGRESS — 2026-12-20
## Travail effectué
- Documentation officielle GitHub, Cloudflare et OpenAI consultée ; Worker + D1 retenus pour V1.
- Nouveau dossier de code indépendant ; aucun ancien projet consulté ou importé.
- Migration SQLite avec 30 dossiers, 4 tables, index et triggers.
- Worker API REST, permissions bearer distinctes, édition versionnée, corbeille, historique, export, relations déterministes et suggestions.
- Interface responsive noire/orange, manifeste PWA, notes Markdown source, filtres, favoris, agenda en liste, formulaires génériques et modèles JSON par type.
- Transport MCP JSON-RPC avec outils typés de lecture et écriture. OAuth non implémenté.
- 7 tests Node/SQLite en mémoire, réussis. Aucune fixture enregistrée en production.
## Blocages
GitHub CLI non authentifié, connecteur sans action de création de dépôt, formulaire GitHub demande connexion. Aucun Worker/D1 créé sur le compte utilisateur ; aucune connexion externe ou dépense. Attendre URL du nouveau dépôt privé et ID D1. D1 réel, iPhone, OAuth ChatGPT et restauration non testés.
## Prochaine étape
Créer le dépôt privé et D1 Free selon SETUP_IPHONE.md ; transférer le code ; déployer, configurer les secrets, test de staging et audit avant données réelles. Puis OAuth officiel pour plugin ChatGPT.

## Mise à jour — accès GitHub
- Dépôt neuf damsbrz-ia/second-brain-os vérifié privé avec permission d’écriture. Le README initial seul a été constaté.
- Les 7 suites de tests locales ont été réexécutées et réussies.
- Import du code préparé dans un commit Git préservant le commit initial. La présence distante doit être vérifiée après mise à jour de main.
- D1 distant, déploiement, OAuth et tests iPhone toujours en attente. Aucun coût ni connexion Cloudflare initiés.

## Mise à jour — configuration D1
- Le transfert des 24 fichiers sur la branche main a été vérifié (commit 55aa5cc6ca6423ae2669ec75bfd2a0d137c34c24).
- Identifiant D1 fourni par le propriétaire, renseigné dans wrangler.toml. Le lien vers le compte Cloudflare et le nom de la base restent à confirmer par le déploiement réel.
- Aucun secret dans GitHub. Le Worker, les migrations D1 distantes et les accès applicatifs restent à configurer et à tester.
- Prochaines étapes : créer le Worker depuis ce dépôt privé, exécuter la migration et déployer, définir OWNER_TOKEN dans Variables and Secrets, tester sans données personnelles. Ne pas activer d'offre payante.

## Mise à jour — premier déploiement Cloudflare
- Capture du journal Cloudflare fournie par le propriétaire : build et déploiement réussis, bindings DB (second-brain-os-db) et ASSETS présents.
- URL de production transmise : https://second-brain-os.d-bidalliersou.workers.dev.
- Tests HTTP distants effectués : page, script, CSS et manifeste renvoient 200 ; /api/nodes, /api/session, /api/folders, /api/export?table=nodes et /mcp renvoient 401 sans clé ; un jeton volontairement invalide est également refusé (401). CSP, X-Content-Type-Options et Referrer-Policy observés.
- Aucune donnée personnelle créée ni récupérée. Connexion authentifiée par OWNER_TOKEN, opérations D1 réelles sur iPhone, OAuth ChatGPT et restauration restent à valider. Aucun secret transmis dans GitHub ou ChatGPT.

## V0.2 — connecteur ChatGPT OAuth
- Capture iPhone : authentification propriétaire réussie et base initiale vide. Le formulaire de création MCP personnalisé est disponible sur le compte.
- Namespace KV dédié créé par le propriétaire ; identifiant intégré au Worker. Bibliothèque officielle Cloudflare OAuth Provider 1.5.0, DCR restreinte au callback ChatGPT, PKCE S256, scopes brain:read et brain:write, consentement et refresh. L'API REST reste indépendante.
- 7 tests Node/SQLite réussis, dry-run Wrangler réussi, 4 groupes de contrôles bout en bout OAuth Miniflare réussis, création et lecture D1 locale. Les données de test restent isolées.
- Déploiement V0.2 demandé par le commit et à vérifier ; connexion ChatGPT effective et rotation distante non validées. Aucun secret utilisateur dans le dépôt. Aucun abonnement supplémentaire souscrit.

## 2026-12-21 — diagnostic du déploiement OAuth
- Le commit V0.2 est présent sur main ; la modification README du propriétaire a été vérifiée sur GitHub.
- Les captures Cloudflare montrent la version précédente active, branche main et builds activés. Les contrôles HTTP distants sur le document de découverte OAuth renvoient toujours 404 au dernier test.
- PR de documentation et clarification du binding KV préparée pour déclencher un nouveau build après fusion. Aucun changement de comportement ni de données ; la PR ne prouve pas que le build fonctionnera. Déploiement et connexion ChatGPT toujours à valider.

## 2026-12-21 — OAuth V0.2 en production
- PR #1 fusionnée ; déploiement automatique non observé. Le propriétaire a déclenché un Deploy Hook sur main depuis iOS.
- Contrôles HTTP distants réussis : /.well-known/oauth-authorization-server (200, issuer et endpoints OAuth), /.well-known/oauth-protected-resource/mcp (200, audience et scopes), /mcp sans jeton (401 et challenge WWW-Authenticate avec URL de découverte).
- Aucune opération authentifiée ni écriture de données personnelles à ce stade. Installation dans ChatGPT, consentement et tests de lecture/écriture en attente. Le déclenchement GitHub automatique reste à diagnostiquer.

## 2026-12-21 — diagnostic du consentement réel
- Le plugin apparaît dans ChatGPT. Le propriétaire signale un refus après saisie de la clé : le message générique ne permet pas de confirmer la cause.
- Ajout de codes de diagnostic non sensibles pour cookie absent, transaction expirée/consommée, session différente, client et callback. Aucun contrôle supprimé.
- Dry-run Wrangler, tests OAuth Miniflare (dont nouveau contrôle du cookie absent et du rejeu), 7 tests Node/SQLite : réussis. Déploiement de ce diagnostic et test ChatGPT toujours à effectuer.

## 2026-12-21 — parcours Safari et diagnostic clé
- Le code SB-OAUTH-COOKIE confirme un cookie de session manquant sur iPhone ; le propriétaire signale ensuite « clé incorrecte » après recréation du plugin.
- Ajout d'une navigation volontaire sur la même origine avant d'émettre le cookie de consentement. Les attributs Secure, HttpOnly, SameSite=Lax et les contrôles PKCE, session, callback et clé restent inchangés. Séparation des erreurs de clé et décision de formulaire.
- Dry-run Wrangler, tests OAuth Miniflare (étape locale, état préservé, cookie sécurisé, refus de clé et décision absente, consentement et rejeu) et les 7 tests Node/SQLite réussis. Safari réel et connexion ChatGPT non validés ; déploiement nécessaire.

## 2026-12-21 — consentement sans cookies
- Le propriétaire confirme que l’erreur SB-OAUTH-COOKIE persiste après le parcours Safari en deux étapes. La cause exacte du blocage navigateur n’est pas identifiée.
- Remplacement du cookie de consentement par un secret de formulaire aléatoire 256 bits à usage unique, envoyé uniquement dans le HTML de même origine ; D1 conserve uniquement son hash et la demande OAuth chiffrée AES-GCM pendant cinq minutes, consommés atomiquement. Expiration nettoyée lors des nouvelles demandes. Origin exact obligatoire, Sec-Fetch-Site vérifié si présent, clé propriétaire et consentement explicite requis. PKCE, callback, scopes, séparation REST, library Cloudflare pour issuance/refresh inchangés.
- Migration 0002 à appliquer avant déploiement. Tests HTTP/oauth Miniflare : refus origine externe, clé, preuve fausse, expiration, rejeu, lecture/écriture et refresh sans cookie ; dry-run Wrangler et 7 tests Node/SQLite réussis. Tentative de test Chromium impossible : exécutable navigateur absent dans environnement. Safari et ChatGPT réels en attente, aucun coût initié.

## 2026-12-21 — connexion ChatGPT établie
- Le propriétaire confirme la connexion du plugin Second Brain OS après le correctif sans cookie.
- Contrôle effectué via la gestion des plugins ChatGPT : connexion trouvée et scopes brain:read et brain:write accordés. Autorisation OAuth confirmée.
- Les outils MCP de Second Brain OS ne sont pas exposés à la conversation courante au moment du contrôle. Tests d’invocation lecture/écriture depuis une conversation où le plugin est sélectionné à réaliser ; aucune donnée personnelle écrite ni lue par MCP à ce stade. Réutilisation multi-conversations et iOS natif restent à vérifier.

## 2026-12-21 — tests ChatGPT réussis
- Le plugin est exposé dans la conversation initiale après confirmation du propriétaire. Appels réels list_folders (30 dossiers), search, create_project (projet dédié), save_report (rapport factuel associé), get_node, update_node (revision 2) puis relecture et project_context réussis. La modification persistée et la présence du rapport dans le contexte du projet sont confirmées. Aucun projet ancien ni fixture fictive ajouté.
- Aucun identifiant de données ni contenu privé dans GitHub : conserver le rapport en D1. Test de récupération du rapport depuis une nouvelle conversation distincte, sauvegarde/restauration, audit et déploiement Git automatique restent à valider.

## 2026-12-21 — récupération entre conversations
- Le propriétaire confirme qu’une nouvelle conversation a retrouvé le rapport précédemment enregistré. Réutilisation inter-conversations validée selon son retour. Rapport D1 actualisé et relu via MCP (revision 3). L'accès systématique dans tous les espaces et conversations n'est pas garanti ; automatisations, sauvegarde/restauration et audit restent à faire.

## 2026-12-21 — première évolution mémoire intelligente V0.3
- Protocole de mission créé comme skill dans Second Brain OS ; 15 tâches réelles de feuille de route enregistrées (6 terminées, 3 en attente de déploiement/validation, 6 prévues), hors galaxie 3D. Relations explicites projet/skill/rapport observées via MCP.
- Ajout des outils MCP mission_context et duplicate_candidates, ainsi que routes REST lecture ; extrait borné, recherche lexicale, liens confirmés, rendez-vous non terminés, progression basée sur tâches, suggestions de tags obsolètes masquées sans suppression. Aucun nouveau service ni coût activé.
- Tests : 9 suites Node/SQLite réussies (contexte, doublons, relations), dry-run Wrangler et tests OAuth Miniflare réussis, y compris les deux nouveaux outils avec un jeton de lecture. Production et rafraîchissement du plugin à valider. Cron, import GitHub métier, recherche sémantique, restauration, audit et améliorations interface encore nécessaires.

## 2026-12-21 — V0.3 validée en production
Le propriétaire a déployé puis actualisé le plugin ; mission_context et duplicate_candidates ont répondu sur le vrai projet, par titre et external_id. Protocole de mission V1.1 et rapport mis à jour en D1, puis progression relue : 8/15 (53 % arrondi). Masquage des relations obsolètes testé localement seulement.

## 2026-12-21 — V0.4 automatisations
- Migration 0003, scheduled handler, maintenance horaire 25 nœuds par lot, curseur et journal atomiques, réparations explicites uniquement. Journal visible dans Paramètres, REST et outil MCP lecture. Export étendu aux journaux.
- Webhook GitHub opt-in pour un futur dépôt numérique autorisé, signature HMAC, déduplication et projet permanent. Désactivé sans les deux paramètres runtime ; aucun nouveau dépôt ni ancien projet connecté/importé.
- Time Travel D1 Free documenté (7 jours, automatique). Copie indépendante périodique et restauration non réalisées ; pas d'activation R2, API payante, Vectorize.
- 12 tests applicatifs réussis ; dry-run Wrangler et test OAuth/Miniflare avec exécution du scheduled handler et journal réel D1 local réussis. Aucune fixture en production. En attente de fusion/déploiement et d'observation du premier Cron réel ; test iPhone et webhook réel nécessaires.

## 2026-12-21 — V0.4 Cron confirmé
Capture iPhone de Paramètres > Automatisations : premier lot le 21 décembre 2026 à 01 h 07 (Europe/Paris), 20 éléments analysés, 0 signalé, 0 lien rétabli. Rapport et tâche actualisés en D1, progression relue : 9/15 (60 %). L'outil MCP automation_status n'était pas exposé dans la conversation ; webhook réel et restauration indépendante restent non testés.

## 2026-12-21 — V0.5 Interface et connaissances
- Nouvelle navigation mobile (accueil, projets, savoir, agenda), tableau d'accueil alimenté par des agrégats réels, fiches projets avec compte des tâches et filtres, actions de clôture/réouverture versionnées. Dossiers parents parcourus récursivement et sous-dossiers accessibles ; recherche par texte, type, tag et statut.
- Calendrier mensuel avec chevauchements, dates locales Europe/Paris, vérification des heures ambiguës lors du changement d'heure ; événements sur plusieurs jours. Pagination des rendez-vous chargés (100 par page).
- Formulaires structurés selon type, édition de connaissances (source, catégorie, fiabilité), éditeur Markdown avec aperçu limité et barre de mise en forme, sans HTML actif ni images distantes. JSON avancé conservé, relations navigables, sélection par titre et justification.
- Nouvelle identité noire/orange, surfaces translucides, navigation au pouce, aucune ressource externe ajoutée.
- API REST GET /api/overview et /api/project-summary?id ; /api/nodes supporte folder_tree et période from/to pour rendez-vous. Aucune migration D1, aucun nouveau secret ni compte, aucune fonctionnalité payante.
- Tests locaux : 19/19 Node (dont harnais DOM minimal connecté au Worker réel local, dates, rendu lexical Markdown, progression, calendrier) ; dry-run Wrangler et OAuth/Miniflare réussis. Pas de rendu navigateur réel (Chromium absent dans l'environnement), test sur iPhone et production restant ; aucune fixture en production. Pas de changement des intégrations MCP ni des Cron.

## 21 décembre 2026 — V0.6 : documents et mémoire indexée
- Migration additive 0004 : pièce jointe immuable par fiche Document, quota atomique 20 Mio de fichiers originaux (512 Kio/fichier), historique et SHA-256, sauvegarde JSON paginée. Aucun R2, IA payante, secret ou compte supplémentaire.
- Formats PDF, PNG, JPEG, GIF, WebP et textes UTF-8 TXT/MD/CSV/JSON. Contrôle de signature basique, téléchargement explicite ; pas d'aperçu actif ni d'OCR. Texte UTF-8 indexé sur 50 000 caractères, extrait MCP 12 000 caractères.
- Recherche FTS5 insensible aux accents, préfixes et mots multiples, classement lexical ; index rétroactif des données existantes du projet et synchronisé par triggers. Suggestions lexicales non persistées jusqu'à confirmation humaine, doublons binaires par SHA-256. Maintenance V0.4 sur l'obsolescence inchangée.
- Tests locaux : 22/22 (SQLite et harnais DOM), bundle Wrangler dry-run, OAuth et D1 Miniflare : import, recherche et outils MCP réels. Aucun fichier de test chargé en production. Pas de validation Safari ou CPU/quota Cloudflare réel à ce stade. PR à fusionner puis lancer le déploiement avec migration 0004 et vérifier l'interface et les outils MCP. Progression globale inchangée avant validation.

## 21 décembre 2026 — V0.7 : protection et récupération
- Migration additive 0005 : marqueur de révision changé à chaque mutation des sept tables métier ; manifeste cohérent et export paginé refusé si changement concurrent. Accès propriétaire uniquement (lecture/écriture déléguées refusées), aucune table OAuth ou secret exposé.
- Export chiffré local sur iPhone AES-256-GCM/PBKDF2-SHA256 (600 000 itérations), vérification locale de fichier/phrase, SHA-256 des pièces jointes, quota documentaire réel et état des clés configurées sans afficher leurs valeurs. Limite navigateur 50 Mio. Aucune restauration globale distante automatique.
- Script de restauration locale vers une SQLite neuve exclusivement, contrôle de comptes, contraintes, références et intégrité, reconstruction FTS, conservation des fichiers et historique. Tests d'échec sur fichier altéré, mauvaise phrase, fichier de destination existant, contrainte violée, export concurrent et permissions.
- D1 Time Travel natif (7 jours Free, backend production) = sauvegarde automatique interne ; copie indépendante manuelle. Aucune intégration ni dépense activée. La restauration distante reste une opération à autoriser et n'a pas été testée. Voir BACKUP.md pour iPhone et récupération.
- 25 tests locaux réussis (dont harnais DOM export/vérification), Wrangler dry-run + OAuth/D1 Miniflare réussis. En attente de fusion, déploiement et test Safari. Aucun secret ni donnée personnelle de production manipulés ; aucun ancien projet connecté. Progression 10/15 avant validation.

## V0.8 · 21/12/2026
- Correctifs de consentement MCP, validation des paramètres, extraits bornés et navigation plus robuste.
- Validation locale documentée dans [AUDIT_V08.md](AUDIT_V08.md). Pas de fusion ni déploiement dans cette étape.

## V0.9 · 21/12/2026
- Invitations de 24 h à usage unique ; droits par espace, révocation, révisions et journal. REST et OAuth MCP invités n’accèdent pas au coffre.
- Migration 0006 vérifiée localement. Pas de fusion ni migration distante exécutée.

## 21 décembre 2026 — V0.10 Collaboration protégée
Travail : format de copie chiffrée .sbspace par espace (coffre exclu), snapshot SQL cohérent, restauration atomique sous nouvel identifiant sans membres, limitation explicite à 512 Kio, historique d'origine archivé dans le fichier (100 événements maximum), réduction de droits explicite auditée (migration 0007), protection contre la collision des clés propriétaire/déléguées et préfixes réservés aux invitations/invités, verrouillage de la session sur retour historique Safari. Pas de nouvel outil MCP privilégié ; les droits courants sont revérifiés. Aucun ancien projet, dépense ou déploiement. Tests locaux et procédure iPhone dans TEST_REPORT.md et COLLABORATION.md.

## V0.11 — 21 décembre 2026
Mémoire FTS contextuelle et budget d’extraits, variantes et historique des connaissances/skills/décisions/rapports, suggestions titre/tags, compteur MCP privé estimé par jour/semaine/mois/all time. Migration additive 0008 et guide MEMORY_V011.md ; aucun service payant ni import de projets. Tests locaux et validation production distingués dans TEST_REPORT.md.

## V0.12 — 21 décembre 2026
Ajout de l'ouverture cinématique Canvas 2D (pictogrammes génériques, cinq secondes, passage et réduction des animations), registre de missions sur tâches, workflows sur skills, rapports structurés, propositions de connaissances à approuver, tableau de suivi et statistiques MCP par type de mission. Migration additive 0009. Aucun ancien projet importé, aucune dépense engagée, aucune galaxie 3D. Voir MISSIONS_V012.md et TEST_REPORT.md. Déploiement production et vérification iPhone restent à réaliser après fusion.

## V0.13 — 21 décembre 2026
Sur demande explicite, ajout de la galaxie spatiale : projection 3D en Canvas, navigation tactile, zoom, vue 2D, sélection et filtres, liens confirmés/suggestions séparés, 3000 nœuds/6000 relations maximum et lecture paginée cohérente. Aucune donnée fictive. Intelligence : contexte lexical borné, priorités, divergences de mémoire, bilan quotidien SQL idempotent sur Cron existant (migration 0010), quatre outils MCP de lecture. 43 tests locaux réussis et scénario OAuth Miniflare réel local réussi. Pas de dépense ni d'import d'ancien projet. Voir TEST_REPORT.md ; test visuel réel et production après fusion.

## V0.14 — 21 décembre 2026
Moteur WebGL de galaxie immersive, environnement cosmique procédural, étoiles typées et liens réels, immersion, voyage caméra, pulse des nouvelles fiches observées en session, mode Éco/HD, pause, repli Canvas et liste. Aucun changement de schéma ni nouvelles ressources. 45/45 tests Node réussis ; compilation et lien des trois programmes GLSL sur EGL/GLES2 et rendu de pixels du fond vérifiés ; scénario OAuth/D1 local réussi. Vérification Safari/iPhone et déploiement après fusion. Aucun ancien projet importé, aucune dépense.

## V0.15 — Mémoire autonome
Extension du Cron existant : contrôles de qualité structurelle par lot de 25, revue paginée en direct et cartographie des skills, instantanés quotidiens agrégés (migration 0011), filtre de dates de création de la galaxie et couverture du contexte de mission. 48 tests locaux et scénario OAuth/Miniflare D1/KV réussis. Aucun ancien projet importé, aucune nouvelle dépense engagée. Vérification du déploiement, Cron distant et iPhone après fusion. Voir MEMORY_V015.md et TEST_REPORT.md.

## V0.16 — Obsidian
Refonte visuelle de l'espace privé et collaboratif, navigation mobile flottante, hiérarchie, formulaires, contraste et styles cohérents, introduction WebGL en perspective (maillages volumétriques, disque lumineux, étoiles et distorsion procédurale). Repli 2D, arrêt automatique et réduction des animations préservés. 51 tests Node et rendu EGL/GLES2 des deux programmes réussis ; scénario OAuth/D1 local réussi. Aucun ancien projet importé, aucune dépense, aucune migration. Fusion, déploiement et vérification Safari/iPhone en attente. Voir DESIGN_V016.md.

## V0.17 — Feuille de route et progression attestée
Ajout du suivi des versions dans les fiches Projet : un identifiant par version, validations développement/tests/déploiement avec référence et révision de rapport, historique et réouverture. Clôture explicite des anciennes tâches avec justificatif. Recalcul global fondé sur les tâches ; historique reconstitué à partir du journal. 54 tests Node et scénario Wrangler dry-run/OAuth local réussis. Aucun ancien projet importé, aucune dépense ni migration. Fusion, déploiement, actualisation MCP et reprise des versions historiques avec preuves restent à réaliser. Voir RELEASES_V017.md.

## 22 décembre 2026 — V0.17 : refonte visuelle et animations
Refonte indépendante de la V0.18 fonctionnelle, application des skills de design retrouvés via MCP dans Second Brain OS. Matériaux graphite, navigation et recherche, carte d'accès à la galaxie avec agrégats réels, collaboration cohérente, nouveau disque d'accrétion WebGL, matériaux des volumes et ciel galactique. Inertie tactile interrompable, budget de rendu, états accessibles et repli Canvas maintenus. 55 tests Node, compilation/lien et rendu des deux scènes GPU EGL/GLES2, Wrangler dry-run et OAuth local réussis. Aucun changement de données, droits, API, migration, nouvelle dépense ou import de projet. Safari/iPhone physique à tester après fusion ; pas de certification de FPS ou photoréalisme. Voir DESIGN_REFINEMENT_V017.md.

## 22 décembre 2026 — V0.17 : correctif de défilement du menu
Après fusion de la PR #16, Damien signale que le menu des dossiers ne défile plus sur iPhone. Correctif ciblé : tiroir mobile dimensionné à la hauteur dynamique disponible sous l'en-tête (mesure lors de l'ouverture et du redimensionnement), en-tête du menu fixe, liste interne flex scrollable avec pan vertical natif et marge pour la zone sûre. État aria-expanded synchronisé, fermeture à la navigation et pas de mise à l'échelle des lignes pendant le balayage. 55 tests Node réussis ; harnais UI enrichi pour ouverture, fermeture, mesure et navigation. Pas de rendu Safari local (binaire Chromium absent). Vérifier sur l'appareil après fusion. Aucun changement de données, API, MCP, coût ni version.


## 22 décembre 2026 — V0.17 : vidéo d’ouverture locale
Intégration optionnelle d'un MP4 privé fourni par l'utilisateur via sélection
locale dans Paramètres. Blob enregistré dans IndexedDB, aucun contenu vidéo
dans GitHub ou envoyé au serveur. Lecteur inline à ratio préservé, durée
originale, son désactivé par défaut avec activation volontaire, repli vers
l'animation actuelle et arrêt accessible. CSP médias locale uniquement.
60/60 tests Node réussis, dont cinq nouveaux tests de stockage simulé,
lecture, nettoyage et politique CSP. Test réel Safari/PWA à effectuer.
Pas de V0.18, dépense, changement de modèle ou publication de vidéo.

## 22 décembre 2026 — V0.17 : introduction vidéo officielle
L'utilisateur choisit l'intro publique avant connexion, sans choix/import de
fichier. La vidéo recolorée (17,4 s, empreinte Git vérifiée) est proposée en
asset statique du site ; lecture immédiate inline avec ratio intact et son
activable, contrôle de passage, repli WebGL/Canvas, mouvement réduit et sortie
en cas de panne. Retrait du sélecteur local désormais inutile, CSP médias
resserrée à l'origine. 60/60 tests Node passent ; Safari/PWA réel à vérifier.
Pas de V0.18, modification de données ou dépense. Voir INTRO_VIDEO_V017.md.

## 22 décembre 2026 — V0.17 : optimiseur de contexte MCP
Mode propriétaire Éco (défaut), Intelligent, Approfondi ; budgets et
pagination pour les recherches, extraits FTS ciblés (pièces jointes incluses),
contexte projet/mission, rendez-vous et liens ; lecture conditionnelle par
révision et accès complet par ID maintenu. Migration additive 0012 pour le
réglage et les agrégats privés par outil/mode (octets réellement observés,
économies conditionnelles, estimation de tokens uniquement). Interface
Paramètres adaptée au mobile. 63/63 tests Node réussis ; exemple synthétique
de recherche, 78 % de sortie en moins en Éco face à Approfondi avec moins
de résultats. Aucun ancien projet importé, aucune nouvelle dépense engagée,
aucune V0.18. Migration, déploiement, OAuth distant et Safari/iPhone réel à
vérifier après fusion. Voir TOKEN_OPTIMIZER_V017.md.

## 24 décembre 2026 — V0.17 : carte neuronale et intro de croissance
Affichage par défaut en carte 2D, inspirée de la référence visuelle : groupes
par projet ou type, vrais nœuds de mémoire, tailles et couleurs par importance
et catégorie, liens confirmés et suggestions distinctes. Zoom, déplacement,
centrage, filtres, détails et ouverture conservés ; ancienne vue 3D accessible.
Introduction automatique avant connexion : dessin procédural de branches
successives pendant 3,8 s, sans donnée privée, son ni téléchargement vidéo.
L’ancien MP4 est inchangé ; l’intro peut être passée et respecte la réduction
des mouvements. Pas de modification serveur, de migration ni de V0.18.
Tests locaux Node : 68/68 réussis ; test navigateur visuel non exécuté
(exécutable Chromium absent de l’environnement). Safari iPhone et fluidité
réelle à vérifier après fusion. Pas de dépense.

## 28 décembre 2026 — V0.18 : mémoire intelligente avancée
- Base de travail : main, commit 475f312c5cf09a6dae9b5acb4c83768f0bf46e83.
- Recherche FTS avec 20 familles de synonymes locaux français/anglais, priorité aux correspondances directes, choix lexical, intégration au contexte existant et exclusion par défaut des archives dans la recherche indexée.
- Tableau Intelligence : ancienneté et doublons stricts. Fiche : relecture déclarée, variantes avec sources et nombres différents dans les extraits, et archivage explicite du doublon (révisions des deux fiches, données conservées, aucune suppression).
- Nouveaux outils MCP et routes REST avec contrôle d'écriture, périmètre privé et tests de permissions. Aucun import, dépense, modèle externe ni modification 3D.
- Développement et tests locaux ; le déploiement reste à valider après fusion. Pas de vraie recherche vectorielle ni de contradiction établie automatiquement. Guide : MEMORY_V018.md.
- Preuves : 70/70 tests `npm test`, suite OAuth/D1 Miniflare complète réussie, bundle Wrangler dry-run réussi. Voir TEST_REPORT.md. Aucun déploiement de cette version effectué.

## 28 décembre 2026 — V0.19 : intelligence documentaire
- Développement sur main V0.18 (dfaf93ed51767c22197660d9c209c8c2b388eba2).
- PDF.js et Tesseract.js auto-hébergés ; extraction locale, limites mobiles, aperçu/correction/confirmation, FTS, aperçu extractif, sauvegarde et audit de réindexation.
- Migration additive 0013, droits écriture/lecture et révision contrôlés ; aucun import, dépense ou nouvelle ressource Cloudflare. Guide DOCUMENTS_V019.md.
- Tests locaux : 71/71 Node, Chromium sur PDF natif, PNG OCR, PDF scanné, aucune requête externe ; dry-run Wrangler et OAuth/D1 local. Production et Safari iPhone restent à vérifier.

## 28 décembre 2026 — V0.20 : exploration documentaire
- Base main V0.19 fusionnée (747eac8644bce4a88f0b466ab8bf3d2dfb045e19).
- FTS dédiée aux pièces jointes, filtres, lecteur de sections/page déclarée, recherche dans une fiche, pagination Unicode, révision, trois nouveaux outils MCP lecture seule.
- Pas de migration, dépendance, ancienne donnée importée, dépense ou changement 3D. V0.19 et ses limites restent intactes.
- Tests locaux : 73/73 Node avec client DOM et fixtures synthétiques, dry-run Wrangler et suite OAuth/D1 Miniflare complète. Déploiement et Safari iPhone restent à valider après fusion.

## 29 décembre 2026 — V0.21 : assistant de recherche
- Base : main V0.20, commit 41c8ed0df422fa430d8a1a4e0e2e3f86737bb2cb.
- Nouvel écran Recherche assistée, résultats de contenu et fichiers indexés, sélection/comparaison de 2–4 documents, références révisées et limites explicites.
- Deux outils MCP et routes REST lecture seule, coffre privé, contexte borné selon profil. Aucune migration, nouvelle dépendance, dépense, import ou modification 3D.
- Tests Node : 75/75 réussis, comprenant le parcours DOM. Premier passage : attente de version MCP obsolète corrigée. Déploiement et test iPhone à effectuer après fusion.
- Wrangler dry-run réussi, test OAuth/D1 Miniflare complet réussi (nouveaux outils, budget, isolation). Voir TEST_REPORT.md.

## 29 décembre 2026 — V0.22 : centre de pilotage
- Base V0.21 main fusionnée (5b4dcfe29d4571ba53016ba0b954cdb0bc338113).
- Nouvel écran Pilotage : briefing vivant, horizon 1/7/30 jours, compteur des retards et échéances, projets et progression réelle, objectifs et agenda, couverture des liens confirmés et préparation de mission avec formulaire prérempli explicite.
- GET /api/pilot et MCP pilot_briefing lecture seule, coffre privé, contexte borné. Aucun ancien projet importé, aucune dépense, migration, dépendance, nouvelle ressource ou modification 3D.
- Tests locaux npm test : 77/77 réussis, avec extension du harnais DOM. Production et Safari iPhone restent à vérifier après fusion.
- Wrangler dry-run et suite OAuth/D1 Miniflare complets réussis ; voir TEST_REPORT.md. Aucun déploiement de cette version effectué.

## 29 décembre 2026 — V0.23 : workflows structurés
- Base V0.22 main fusionnée (fefbfbddce4da8f5cf3d7f537da0532fb37035ab).
- Moteur séquentiel persistant, modèles et instantanés, conditions, étapes de lecture internes, étapes manuelles, validation propriétaire, erreurs/reprise, historique, déclencheur quotidien opt-in borné. Écran Workflows et sept outils MCP.
- Aucune migration, nouvelle dépendance, ressource Cloudflare, dépense, import de projets ou modification 3D. Aucune action externe automatique.
- Tests locaux : 79/79 réussis, parcours DOM inclus. Dry-run Wrangler et test intégral OAuth/D1 Miniflare réussis. Fusion, déploiement, plugin et Safari iPhone restent à valider.

## 30 décembre 2026 — V0.24 : orchestrateur d'agents
- Base V0.23 main fusionnée (74079209475c3bc4e2e76bbc15d2fc4dd4844927).
- Registre de profils et skills, recommandations déterministes par catégorie, attribution idempotente et dépendances, lien workflow de la mission, budget estimé déclaré, soumission de rapport révisée, validation propriétaire et historique. Écran Agents, huit outils MCP privés.
- Pas de migration, dépendance, ressource Cloudflare, dépense, import de projets ou modification 3D. Pas d'exécution de modèle à distance.
- Tests locaux : 81/81 réussis (Worker, SQLite et parcours DOM). Voir TEST_REPORT.md. Production et Safari iPhone restent à valider après fusion.

## 30 décembre 2026 · V1.0 visuelle
- Refonte des surfaces, navigation groupée, icône PWA, connexion et Collaboration. Raccourci Galaxie avec illustration calculée localement.
- Accueil avec quatre compteurs, anneau par type et sept mesures disponibles. Les erreurs de relevé sont isolées. Titre de la vue Tâches corrigé.
- 81 tests locaux réussis et scénario OAuth local réussi. Contrôle visuel, fusion et déploiement à confirmer. Aucune nouvelle dépendance ni migration.

## 30 décembre 2026 — V1.0, finition visuelle LARP sur les données existantes
- Base V1 main fusionnée (8cb9b4ecc130a1946e14ccd56a63b7cd4d98f462). Design graphite, accents violet/cyan/orange, accueil et graphiques réels, surfaces, navigation, collaboration et deux visualisations existantes de la galaxie.
- Raccourci galaxie connecté au total réel des fiches ; suppression de la constellation décorative de 850 points et des étoiles artificielles du fond WebGL. Couleurs des types communes à l'anneau et au graphe. Les suggestions restent distinctes des liens confirmés et masquées par défaut. Les halos et anneaux sont des effets visuels, pas des données.
- Aucun nouveau mode fictif, donnée privée, import, nouvelle dépendance, migration, dépense ou modification d'API/MCP. Aucun changement de l'animation d'introduction existante.
- Tests locaux : 82/82 ; dry-run Wrangler et test intégral OAuth/D1 Miniflare réussis. Vérification visuelle Safari/iPhone et rendu WebGL réel à faire après fusion. PR uniquement, pas de déploiement.

## 30 décembre 2026 — V1, correctif de refonte Command Center
- Retour sur la PR 30 : fichiers servis par Cloudflare identiques aux blobs GitHub, mais disposition constatée trop proche de l'ancienne. Refonte structurelle, et non simple recoloration.
- Accueil : atlas neuronal réel en premier, total des fiches, quatre compteurs regroupés, accès directs aux deux vues existantes, graphiques et projets/agenda avant consommation MCP. Sur grand écran, atlas et compteurs côte à côte ; sur iPhone, barre de navigation compacte. Aucun mode ni donnée de démonstration ajouté.
- Atlas statique et local au navigateur : lecture authentifiée déjà existante, au maximum 180 fiches et 300 relations, liens confirmés uniquement, aperçu partiel signalé. Aucune animation ou requête périodique nouvelle. Vue Galaxie : commandes d'affichage en haut, carte avant les filtres détaillés.
- Feuille de style dédiée et URL d'actifs versionnée. Régression : 83/83 npm test, dry-run Wrangler et scenario complet OAuth/D1 Miniflare réussis. Aucun changement backend, migration, dépendance, dépense ou import. PR uniquement ; rendu visuel Safari iPhone à vérifier.

## 31 décembre 2026 — V1, Observatoire fidèle à la maquette LARP
- Base : PR 31 fusionnée. Reprise directe de la mise en page de la maquette : fond graphite, accents lavande/cyan/ambre, quatre cartes de compteurs, grande scène immersive dans l'accueil, sélection des vues et panneaux des relevés/dernières fiches.
- L'accueil monte le moteur Galaxy 3D/Neural déjà existant, avec rotation lente à la demande (mode Éco et pause initiale), zoom, recentrage, immersion, sélection et accès aux fiches. Lecture authentifiée bornée à 300 fiches et 600 relations, liens confirmés visibles uniquement ; limites signalées. Les compteurs et dernières fiches reposent sur les réponses de l'API existante, sans exporter la mémoire dans le dépôt. La galaxie complète conserve ses filtres et suggestions optionnelles.
- Les modes non implémentés de la maquette et ses étoiles synthétiques ne sont pas repris. Aucun changement de données, de modèle, d'API, d'OAuth, de migration ou de dépendance. Aucune dépense ni import.
- npm test : 83/83 réussis, notamment montage DOM, Canvas de test, deux modes, immersion et accès à la fiche. Dry-run Wrangler et parcours OAuth/D1 Miniflare réussis. Script de test navigateur adapté ; Chromium indisponible sur l'environnement (binaire absent), donc rendu réel sur Safari/iPhone à confirmer. PR uniquement.

## 31 décembre 2026 — V1, refonte LARP intégrale
- Extension de la direction artistique de l'Observatoire à toutes les vues : navigation desktop et mobile, bibliothèque, recherche, favoris, projets, tâches, agenda, pilotage, workflows, agents, intelligence, paramètres, éditeur et collaboration.
- Catalogue réel grille/liste, extraits des fiches, états, tags, dates et progression issue de l'API ; tâches modifiables conservées, aucune donnée ou fonction fictive. Correction du renommage des dossiers (PATCH authentifié).
- Aucun changement serveur, schéma, intégration MCP, animation 3D existante, dépendance, ressource Cloudflare, import ou dépense. Fichiers statiques versionnés pour lever les ambiguïtés de cache.
- 83/83 tests locaux, dry-run Wrangler et scénario OAuth/D1 Miniflare réussis. Test navigateur préparé mais Chromium absent : validation visuelle Safari/iPhone à effectuer après fusion. PR uniquement.

## 31 décembre 2026 — V1, galaxie LARP Studio multi-affichages
- Base PR 33 fusionnée. Référence : maquette Second Brain OS — LARP Studio, version publiée 2 (637cf4d3f83e6587b39bd91ac220a85d6d29b8b0). Reprise des neuf modes dans l'Observatoire et la page Galaxie : Galaxy 3D, Neural, Sphere, Orbit, Matrix, Command Center, Timeline, Focus et Cinematic.
- Formes calculées localement à partir des fiches authentifiées : sphère, orbites par types, grille, domaines/projets, dates, voisinage filtré. Cinematic parcourt les sept projections générales (6,5 s chacune), activable/pause ; transitions 3D interpolées sur GPU en mode animé, repli Canvas, respect de la réduction de mouvement. Sélection et ouverture réelles, maintien de la distinction entre liens confirmés et suggestions. Aucune des 9200 particules illustratives de la maquette n'est importée ; seules les fiches sont des points de données.
- Commandes accessibles en grille sur iPhone, zoom et Éco/HD séparés. Mêmes bornes de chargement (300/600 à l'accueil, 3000/6000 dans Galaxie), aucun appel réseau supplémentaire lors du changement de projection. Pas de modification serveur, API/MCP, données, permissions, migration, dépendance ou dépense.
- 84/84 tests locaux ; dry-run Wrangler et test intégral OAuth/D1 Miniflare réussis. Script navigateur étendu, Chromium absent : rendu Safari/WebGL réel et fluidité à vérifier après fusion. PR uniquement.

## 31 décembre 2026 — Mouvement LARP Studio
- Adaptation des mouvements de la maquette à l’accueil et à la galaxie. Transition de 1,25 s entre projections 3D, caméra interpolée et reprise depuis la forme courante. Neural en volume et carte plane accessible séparément.
- Suppression du champ décoratif sur Canvas et WebGL. Un point par identifiant de fiche visible. Les regroupements et la chronologie utilisent les fiches visibles. Aucun ajout aux données par le moteur graphique.
- Animation automatique sauf préférence de réduction des mouvements. Pause, suspension hors champ et rendu Canvas allégé. Validation Safari physique et production à faire après fusion.

## V1.1 — Intégration iPhone
PWA installable, icône dédiée, Service Worker, notifications chiffrées, inscriptions et révocations propriétaire, rappel des rendez-vous et alertes de rapports sur Cron. Migration 0014. Pas de nouveau compte, pas de coût déclenché. Validation sur iPhone et production en attente.

## V1.1.1 — Correction du push 503
- Cause reproduite localement dans workerd : `redirect: "error"` est rejeté sans le drapeau de compatibilité correspondant. L'ancienne gestion des exceptions convertissait cette erreur interne en 503.
- Transport corrigé avec redirection manuelle non suivie ; diagnostic par étape et statut fournisseur, test local iOS, réparation de l'inscription, test distant prioritaire (TTL 15 min). Aucun changement de données, schéma ou permissions.
- 87 tests unitaires réussis ; test workerd avec vrai fetch intercepté localement : 201, 403, 503 fournisseur, 307 non suivie et exception réseau. Réception Apple réelle à valider après fusion.

- Dry-run Wrangler et OAuth/D1 local : réussis.

## V1.2 — Widgets iPhone
- API de lecture opt-in avec clé widget distincte, renouvelable/révocable, hash lié au propriétaire (migration 0015). Projection anonyme limitée à 240 nœuds réels et 360 liens confirmés, compteurs globaux. Aucune particule décorative, aucun titre ni contenu transmis.
- Scriptable : mode dashboard ou galaxie et grand widget combiné. Liens vers les vues authentifiées, pas de WebGL sur l'écran d'accueil. Configuration via Paramètres. Aucun coût engagé, installation iPhone à effectuer par le propriétaire.

- Validation locale : 89/89, dry-run Wrangler et OAuth/D1 réussis. Rendu et actualisation sur iPhone à vérifier.

## V1.2.1 — Widget LARP
- Fond pleine surface adapté de la spirale à quatre bras de la maquette ; palette LARP, projection inclinée et halos attachés exclusivement aux points de la réponse authentifiée. Compteurs globaux du coffre superposés et liens vers les vues existantes conservés.
- Aucun changement serveur, donnée, clé, migration, dépendance, dépense ou import. Mise à jour du script existant sur iPhone requise, sans renouvellement de clé. Rendu iPhone et production à confirmer après fusion.
- Validation locale : 89/89 tests, dry-run Wrangler et OAuth/D1 réussis. PR uniquement ; aucune validation physique iPhone.

## V1.3 — Optical LARP
- Connaissance LARP et skills du coffre relus via MCP. Refonte visuelle commune à l'ensemble des écrans, galaxie prioritaire, six compteurs existants, navigation et surfaces analytiques reconfigurées, collaboration et formulaires cohérents.
- Introduction procédurale optique en perspective, 4,2 s, aucune particule ni donnée privée avant connexion, sortie/réduction mouvement, plafond d'un mégapixel et 30 Hz.
- Aucun changement de serveur, schéma, permissions, widget existant ou coût. Validation iPhone réelle après fusion.
- 91/91 tests locaux, dry-run Wrangler et OAuth/D1 réussis. Test Chromium bloqué par absence de binaire ; rendu visuel réel à vérifier sur iPhone.

## V1.4 — Capture LARP
- Mode Capture dans les deux studios, trois formats, gestes, pause et export PNG local. Titres et légendes masqués, aucun nouveau point. Aucun changement de données, serveur, droits, dépendances ou facturation.
- Tests locaux et limites dans TEST_REPORT.md. Fusion, déploiement et recette Safari restent à confirmer.

## V1.5 — Lecture chronologique
- Ajout du lecteur cumulatif à la galaxie et à la capture. Dates de Paris, trois vitesses, filtrage local et suspension hors écran. Pas de nouvelle ressource Cloudflare, de migration ou de dépendance.
- Correction du minuteur après les premiers tests. Recette sur appareil et déploiement à confirmer.

## V1.6 — Exploration des connexions
- Sélection des extrémités, recherche du chemin minimal confirmé, visualisation 3D isolée, liste des étapes orientées, export via Capture. Calcul local, aucune écriture du graphe ni nouveau service.
- 95/95 tests locaux réussis. Fusion, déploiement et recette Safari à confirmer.
