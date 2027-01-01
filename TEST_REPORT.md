# Rapport de tests — V0.1.0 — 20/12/2026
Commande exécutée : npm test (Node 24.24.0, node:sqlite, base éphémère en mémoire, adaptation des primitives bind/all/first/run de D1). Résultat : 7 suites de test passées, 0 échec. Les données de test sont uniquement en mémoire et distinctes du futur environnement personnel.
1. Base vide, 30 dossiers, historique vide, authentification refusée, lecture seule et origine inter-site refusées, CSP.
2. Création et renommage de dossier, note, recherche tags/favoris, modification, conflit revision, corbeille/restauration, historique.
3. Projets, déduplication external_id, tâches, avancement 50 %, rapport et contexte.
4. Relations par tags incertaines, confirmation, retrait, lien manuel, graphe.
5. Rendez-vous invalides refusés, conversion UTC, export paginé et table arbitraire interdite.
6. MCP initialize/list/call local, lecture/écriture, écriture refusée en lecture seule et accès anonyme refusé.
7. Type invalide, métadonnées invalides, contenu trop long, chaînes SQL/HTML conservées comme données.
Contrôle de syntaxe : node --check src/worker.mjs et public/app.mjs.
## Non exécuté
Wrangler/Miniflare, Cloudflare Workers et D1 distant, connecteur GitHub, Safari iOS et PWA réelle, MCP Inspector et ChatGPT, OAuth, temps CPU en charge, quotas, tests visuels et restauration D1. Node SQLite n'est pas l'environnement D1 : exécuter les migrations dans une base de staging avant production. Les fonctionnalités UI sont codées, mais l'interaction réelle n'est pas validée ici. Pas de livraison considérée stable de production.
## Plan de validation distante
Isoler un environnement de test, lancer tests CI et migrations, vérifier 401 sans clé et 403 en écriture lecture seule, ajouter/éditer/rechercher note avec UI Safari iPhone, tester conflits (deux onglets), création tâches/rapports et progression, relations, restauration corbeille et export, aperçu PWA et rotation de clé. Vérifier les logs sans clé, quotas et Time Travel. Tester restauration sur nouvelle base D1, puis protocole MCP réel et OAuth une fois implémenté. Conserver les preuves sans données privées dans le rapport.

## V0.2 — OAuth
- 7 suites Node/SQLite réexécutées.
- Wrangler 4.176.0 dry-run réussi : bundling de la bibliothèque officielle OAuth Provider 1.5.0, bindings DB, KV et ASSETS reconnus.
- Miniflare/workerd local isolé, tests de découverte OAuth/MCP, challenge sans token, DCR et restriction du callback, refus audience étrangère, mauvais secret, absence du cookie et refus explicite, scopes lecture/écriture, isolation API REST, création et lecture d'un nœud D1 local, refresh. Les fixtures sont isolées, pas de données de test en production.
- Un premier lancement Wrangler dev via CLI était bloqué par uv_interface_addresses dans l'environnement ; le test a été exécuté via Miniflare directement, avec le même bundle Worker.
- À vérifier après déploiement V0.2 : endpoints publics, conservation OWNER_TOKEN, installation plugin, OAuth complet ChatGPT, réutilisation et rotation sur l'infrastructure réelle. Aucune déclaration de connexion ChatGPT effective avant ces preuves.

## V0.3 — mémoire ciblée
9 tests Node/SQLite réussis ; nouveaux contrôles des extraits bornés, filtrage, progression, doublons, accès lecture seule, masquage des relations obsolètes et préservation de décisions manuelles. Tests OAuth Miniflare réussis (deux outils de lecture V0.3, authentification, refus, refresh). Dry-run Wrangler réussi. Pas de test authentifié de la V0.3 en production ni validation Safari à ce stade.

## V0.4 — automatisations, tests locaux (21/12/2026)
- `npm test`: 12/12. Nouveaux tests : maintenance idempotente et hors ordre (même créneau non rejoué), doublons, vieillissement, lien explicite absent restauré, suggestion obsolète, lecture et export authentifiés, pagination 25/2/25 ; webhook désactivé, HMAC invalide, dépôt non autorisé, ping sans import, push signé local, déduplication UUID et SHA/ref, mise à jour du projet, aucune progression inventée, refus après corbeille.
- `npm run test:oauth`: dry-run Wrangler puis scénario OAuth Miniflare réussi ; migrations 0001/0002/0003 appliquées sur D1 locale ; journal vide en lecture OAuth, invocation du handler scheduled avec cron configuré, journal réel 1 nœud, lecture via OAuth renouvelé, webhook désactivé. Test de contrôle initial avait utilisé un jeton de lecture invalidé par la création d'une seconde autorisation ; test corrigé pour lire avec le jeton renouvelé et vérifier lecture seule avant la seconde autorisation. Pas de changement de la sécurité OAuth.
- Aucun test de quotas CPU Cloudflare réel, vrai webhook GitHub, UI Safari, premier Cron production ou restauration Time Travel. Export JSON étendu mais non testé en navigateur. Ne pas marquer les tâches comme terminées avant les tests distants correspondants.

## V0.5 — interface et organisation
- `npm test`: 19/19. 12 tests existants préservés ; 2 tests API pour agrégats authentifiés et progression après modification/suppression, sous-dossiers récursifs, plage mensuelle avec chevauchement et rejet de dates invalides ; 4 tests d'utilitaires sur heure d'été/hiver, choix ambigu/non existant, calendrier bissextile et changement de mois, Markdown limité et rejet de liens javascript, statut et compte ; 1 test de fumée client avec DOM minimal et Worker/SQLite réel isolé (connexion, accueil, projet, tâche terminée, création, aperçu et calendrier).
- Vérification statique HTML/JS : identifiants référencés existants, pas d'identifiant dupliqué, modules JavaScript analysables. Aucun HTML utilisateur injecté via innerHTML.
- `npm run test:oauth`: dry-run Wrangler et scénario OAuth/Miniflare (Cron et journal V0.4 inclus) réussis. Aucun changement de secret, migration, abonnement ni connexion externe.
- Chromium installé sous forme de lien vers binaire absent ; Playwright n'a pas de navigateur exécutable. Le harnais DOM n'est pas Safari et ne vérifie ni pixel ni interactions tactiles réelles. Restent validation visuelle responsive, formulaires/dates sur iPhone, navigation, aperçu, relations, vérification après déploiement. Aucun résultat de production revendiqué pour V0.5.

## V0.6 — tests du 21 décembre 2026
- npm test : 22/22 réussis ; contrôles de droits, MIME/signature, taille, UTF-8, SHA-256, téléchargement, export, corbeille/restauration, index accent-insensible, injection FTS, conservation des doublons, suggestions sans écriture, quota SQL et historique. Harnais DOM : création de fiche, sélection simulée de fichier, vrai upload REST local et recherche.
- npm run test:oauth : dry-run Wrangler réussi ; migration 0004 appliquée dans Miniflare D1 ; upload réel local, recherche FTS et lecture via jeton OAuth, tests OAuth et Cron existants réussis.
- Non testés : Safari/iPhone réel, exécution production, latence et limite CPU Free pour fichiers au plafond, restauration complète depuis export, visibilité des nouveaux outils dans ChatGPT. PDF/image : stockage seulement, contrôle de signature non équivalent à analyse antivirus.
- Test iPhone après fusion/déploiement : Documents > Nouveau > Document > titre > Enregistrer > rouvrir > sélectionner un petit TXT personnel non sensible contenant un mot distinctif > Joindre > rechercher le mot sans accent > télécharger et comparer l'original. Corbeille/restaurer si souhaité. Vérifier export JSON table document_files ; garder l'export privé. Réactualiser les outils MCP puis appeler document_info et search_memory. Tester PDF/image avec un petit fichier non sensible si souhaité. Pas de données de démo en production.

## V0.7 — 21 décembre 2026
25/25 tests Node/SQLite : tests V0.6 préservés, manifeste et révision, export propriétaire (401 sans clé/403 lecture ou écriture), rejet concurrent, chiffrement et déchiffrement, falsification et mauvaise phrase rejetées, contrôle SHA-256/références, reconstruction réelle de SQLite neuve avec corbeille, historique et index FTS ; refus d'écraser une base et suppression de l'artefact partiel en cas d'erreur. Harnais DOM relié au Worker local : export .sbbackup via Blob simulé, vérification locale et effacement des champs de phrase. Ce n'est pas un test de téléchargement Safari réel. Dry-run Wrangler et test OAuth/D1 Miniflare : migration 0005, manifeste et export réels, jeton OAuth refusé pour export REST, autres tests réussis. Tests de production requis : export/présence Fichiers iOS, vérification locale avec bonne/mauvaise phrase, quotas compte, accès distant, compatibilité Safari/PWA. Restauration Time Travel distante non testée ni déclenchée ; la restauration isolée est locale seulement.

## V0.8 · 21 décembre 2026
- 27/27 avec npm test : suite précédente préservée, nouveaux contrôles des formats MCP et des résultats bornés. Le harnais DOM vérifie le double envoi de connexion et l’annulation de la lecture lors d’un changement de vue.
- Build à blanc et scénario Miniflare/D1/KV réussis. Vérification du consentement lecture seule et du refus d’origine non autorisée, en plus de la suite intégration existante.
- Safari sur iPhone et ChatGPT sur la V0.8 déployée ne sont pas testés ici. Voir AUDIT_V08.md.

## V0.10 — 21 décembre 2026
31/31 tests Node/SQLite et harnais DOM : chiffrement .sbspace, mauvais mot de passe, falsification, exclusion coffre et clés, permissions, format strict et refus de volume excessif, collisions de clés, boutons téléchargement et restauration avec la vraie API locale. Le harnais DOM n'est pas Safari. Wrangler dry-run et Miniflare D1/KV : migration 0007, snapshot, restauration atomique, refus de rejeu, absence d'anciens membres et isolation de l'espace copié, rollback sur erreur forcée, réduction des droits sur un jeton OAuth déjà émis, révocation, régressions du coffre et sauvegarde. Pas de données production créées pour les tests. À vérifier : migration 0007 déployée, test réel Safari avec espace vide/non sensible, fichier dans Fichiers, phrase incorrecte, copie distincte et aucun accès, réduction des droits depuis un second ChatGPT, quotas réels. Pas de restauration globale D1.

## V0.11 — 21 décembre 2026
33/33 tests Node/SQLite (dont harnais DOM relié au Worker) : métriques MCP à zéro puis incrément, octets exacts et formule estimative, rejet des clés non propriétaires, exclusions des appels échoués, dates Europe/Paris été/hiver et bascule semaine/mois, FTS accent-insensible et pièces jointes, budget JSON, versions et refus de lecture d’une version d’une autre fiche, variantes de titre et ancienneté, tableau de bord et reprise de texte dans brouillon sans écriture implicite. Dry-run Wrangler et scénario Miniflare D1/KV OAuth réussis, migration 0008 et agrégat réel, absence d’incrément invité ; régressions V0.10 préservées. Non testés : Safari physique, déploiement distant et quotas du compte, compteur exact ChatGPT (indisponible au serveur). Aucune donnée de test production.

## V0.12 — 21 décembre 2026
36/36 tests locaux Node/SQLite : services de missions, identifiants stables, refus des collisions et de l'écriture en lecture seule, workflow et contexte, rapport sans clôture implicite, validation et révision des propositions, agrégats par catégorie et export propriétaire ; harnais DOM du tableau Missions avec API réelle locale ; convergence de la trajectoire et préférence de réduction des mouvements. Les tests de non-régression des versions précédentes passent. Wrangler dry-run et scénario Miniflare D1/KV OAuth réussis (migration 0009, mission via OAuth, contexte en lecture seule, refus d'écriture, séparation des invités et agrégat catégorisé D1). Le premier scénario OAuth V0.12 utilisait un ancien jeton expiré dans le test ; correction du harnais avec une autorisation de lecture locale fraîche, puis scénario complet réussi. Aucun déploiement distant ni test physique iPhone, pas de test visuel Canvas sur appareil ; vérifier animation, bouton Passer, création de mission, rapport et validation après fusion et actualisation des outils. Aucun contenu de test ajouté à la production.

## V0.13 — 21 décembre 2026
43/43 tests locaux réussis : coordonnées 3D déterministes, rotation et projection 2D, filtres, séparation des suggestions, pagination de 3000 fixtures locales et détection de changement de révision, harnais Canvas (dessin, bascule 2D/3D, ouverture d'une fiche, nettoyage), harnais DOM avec API locale et liste de secours. Vérification du graphe D1 privé, nœuds supprimés et relations rejetées exclus, projection minimale, limite des pages et permissions. Préparation de mission avec budget global, priorités, divergences sans affirmation et agrégat catégorisé ; instantanés quotidiens idempotents à partir des chiffres réels, sans création de faux rapports. Wrangler dry-run et scénario local Miniflare D1/KV réussis (migration 0010, Cron, projection, smart_prepare_mission sur OAuth lecture seule et isolation invités). Une erreur de syntaxe locale a été corrigée avant validation ; aucun code de ce test n'a été déployé. Tentative d'un test réel Chromium format iPhone non réalisable : l'exécutable système est un wrapper vers un binaire absent. Le harnais Canvas ne mesure ni le FPS ni le rendu Safari ; vérifier visuellement, rotation, pincement, ouverture et repli 2D sur iPhone après déploiement. Aucun contenu de test en production.

## V0.14 — 21 décembre 2026
45/45 tests Node réussis : ciblage caméra, buffers de géométrie uniquement pour nœuds/liens réels des fixtures, liens manquants exclus, sélection, limites de pixels, harnais WebGL (passes séparées et nettoyage), non-régression des 43 tests antérieurs. Trois programmes GLSL compilés et liés via EGL/GLES2 local (Mesa), rendu du fond 430 × 640 pixels calculé, glGetError = 0, variation de pixels vérifiée et aperçu visuel inspecté. Ce dernier test ne mesure pas Safari ni le débit d'images et ne constitue pas un test de bout en bout de l'interface WebGL. Wrangler dry-run et scénario local OAuth/Miniflare D1/KV réussis, avec droits et isolation. Aucun déploiement distant, test physique iPhone ou donnée de démonstration en production. Rendu procédural, pas de garantie de photoréalisme ; voir GALAXY_V014.md.

## V0.15 — Mémoire autonome
48/48 tests Node réussis : les 45 tests précédents, qualité structurelle, divergences de titre (pas certitude de contradiction), couverture des projets, liens confirmés seuls, archive/corbeille exclues de la revue, pagination et conflit de révision, droits de lecture, Cron et non-écriture des fiches, instantanés réels, rejeu, rétention, rejet des liens et filtre de dates de création en Europe/Paris. Harnais DOM existant enrichi (interface Intelligence, historique de galaxie, source manquante). Une erreur de sélection des paramètres URL (u.has au lieu de u.searchParams.has) a été détectée par les tests spécifiques puis corrigée ; suite complète passée. Wrangler dry-run et scénario local OAuth/Miniflare D1/KV réussis : migration 0011, contrôle du Cron, outils en lecture seule et isolation invités. Aucune donnée de test dans le coffre de production. Pas de test physique Safari ni mesure de consommation de quota ou de CPU du Cron distant ; à vérifier après fusion.

## V0.16 — Obsidian
51/51 tests Node : non-régression des 48 tests V0.15 ; maillages et normales, trajectoire volumétrique, disparition, repli simulé et libération des contrôles à la fermeture. Test local EGL/GLES2 : compilation/lien des deux programmes, rendu fond et livre à 430 × 640, variation de pixels réelle, absence d'erreur GL, aperçu inspecté ; artefacts de précision du hash shader corrigés puis rendu réexécuté. Wrangler dry-run et scénario local OAuth/Miniflare D1/KV réussis. Tentative Chromium bloquée par le binaire absent derrière le wrapper système ; scénario navigateur optionnel fourni mais non validé. Pas de test physique iPhone, mesure FPS ou validation visuelle exhaustive de toutes les pages. Aucun test de production, aucun changement de données ou permissions, aucune ressource payante.

## V0.17 — Feuille de route et progression attestée
54/54 tests Node : non-régression V0.16, idempotence, étapes ordonnées, preuves du même projet, révision, droits de lecture/écriture, refus modification générique d'une version, réouverture, recalcul réel, historique de mouvement et corbeille, limite explicite, clôture de tâche ordinaire et retrait de preuve active ; harnais DOM avec création de version, validation et lecture de l'historique. Wrangler dry-run et OAuth/D1/KV Miniflare : réussite, nouveau suivi réellement testé avec jetons de lecture et écriture et isolement invité. Deux essais OAuth ont échoué sur un jeton propriétaire invalidé par une nouvelle autorisation dans le harnais ; correction de l'ordre des autorisations, scénario complet réussi. Aucun test physique iPhone, mesure de quota distante ni donnée de démonstration en production. Aucun changement de schéma.

## V0.17 — refonte visuelle (22 décembre 2026)
- `npm test` : 55/55 réussis, dont test supplémentaire de freinage inertiel et bornes caméra, harnais Canvas et WebGL, grille DOM et tests données historiques.
- `python scripts/test-boot-egl.py` : deux programmes compilés/liés par GLES2, pixels calculés et volume du livre réellement dessiné ; image locale inspectée.
- `python scripts/test-galaxy-egl.py` : trois programmes compilés/liés, fond rendu et pixels contrôlés ; image locale inspectée. Les données réelles ne sont pas téléchargées pour cette inspection.
- `npm run test:oauth` : build Wrangler à blanc et scénario Miniflare réel local OAuth/D1/KV réussis, permissions et versions inchangées.
- Chromium local non exécutable (binaire absent). Aucun test visuel complet de l'interface, aucune mesure FPS ni test tactile Safari physique. À vérifier sur iPhone après fusion. Pas de test ni mutation de production lors de la refonte.

## V0.17 — correctif menu mobile (22 décembre 2026)
55/55 Node réussis ; le harnais UI contrôle le bouton, aria-expanded, la mesure de l'en-tête et la fermeture du menu lors de la navigation. Vérification syntaxique JS OK. CSS : hauteur dynamique bornée, liste interne overflow-y:auto et min-height:0, toucher vertical natif, styles limités à 700 px. Ce contrôle n'est pas une simulation de défilement Safari. Chromium absent, test iPhone réel restant : ouvrir le menu, glisser jusqu'aux Paramètres, remonter puis ouvrir un dossier ; répéter avec la barre Safari visible/masquée. Aucune manipulation de production.

## V0.18 — 28 décembre 2026
`npm test` : 70/70 réussis, avec Worker + SQLite de test, dont les cas synonymes, expressions, priorité exacte, archives, budget MCP, injection, droits lecture/écriture, confirmation, révisions, conservation des liens, relecture, réactivation et parcours UI DOM simulé. Les 68 tests précédents restent couverts.
Le test OAuth local utilise Miniflare et le bundle Wrangler dry-run ; statut détaillé ci-dessous. Le test UI est un DOM simulé et non Safari. Aucun test sur données personnelles ni mutation de la production.
- `npm run test:oauth` : réussi (suite bout en bout locale, y compris D1 réel local, recherche par concepts, relecture, archivage, isolation invitée et refus écriture OAuth lecture seule). Premier essai de l'extension : jeton de test révoqué par l'autorisation suivante ; scénario corrigé en renouvelant les grants, puis suite intégrale réussie.
- Bundle Wrangler dry-run : 412,01 Kio environ avant compression ; aucun déploiement.
- À confirmer : quotas Cloudflare, déploiement distant, actualisation des outils ChatGPT et Safari iPhone réels.

## V0.19 — 28 décembre 2026
- npm test : 71/71, FTS accentué, réindexation, refus lecture et absence de clé, empreinte/révision/confirmation, digest MCP, sauvegarde et restauration v4 ancienne/nouvelle.
- Browser : scripts/test-documents-browser.py, Chromium headless (viewport 390×844) : PDF natif, PNG OCR français et PDF scanné OCR français, aucun appel réseau externe. Fixtures synthétiques créées uniquement en mémoire. Ce n'est pas Safari iOS.
- npm run test:oauth : Wrangler dry-run, migration et D1 local, scénario OAuth local. Production non testée.
- Revoir le journal Cloudflare 0013 et actualiser les outils ChatGPT ; tester un vrai PDF et scan sur iPhone, puis recherche MCP. Pas de test des documents personnels, des manuscrits ou du plafond de performance iOS.

## V0.20 — 28 décembre 2026
- npm test : 73/73 ; recherche accentuée dans le fichier seulement, phrase, filtre, pagination, sections, révision obsolète, refus sans clé, suppression, repères invalides, mots répartis sur pages distinctes. Harness DOM existant : recherche dans la bibliothèque, ouverture du lecteur, recherche dans la fiche et passage. Pas un navigateur Safari réel.
- npm run test:oauth : dry-run Wrangler, D1/OAuth Miniflare, nouveaux outils lecture et isolation invités. Pas de test production.
- Aucun document personnel utilisé. Tester la recherche et lecture d'un fichier indexé depuis l'iPhone après fusion/déploiement et actualiser les outils.

## V0.21 — 29 décembre 2026
- npm test : 75/75 réussis, dont 2 nouveaux tests Worker/SQLite (accents, contenu vs titre, filtrage projet, archives/corbeille, budget 1500, injection, droits, comparaison des statuts, MCP) et extension du parcours UI en DOM simulé (recherche, sélection de 2 fichiers, comparaison).
- Premier passage : 74/75, ancienne assertion de version MCP ; corrigée puis suite entière réussie.
- npm run test:oauth : dry-run Wrangler (434,10 Kio / gzip 105,30 Kio) et suite OAuth/D1 Miniflare entièrement réussis ; nouveaux appels read-only, budget et isolation invités. Aucune ressource distante modifiée.
- Restent fusion, Cloudflare Production, actualisation du plugin et test Safari iPhone. Pas de test production ni de benchmark à grande échelle. Aucune donnée personnelle utilisée.

## V0.22 — 29 décembre 2026
- npm test : 77/77 réussis, deux nouveaux tests Worker/SQLite (date Paris autour du changement d'heure, dates invalides, ordre, exactitude des comptes, corbeille/archive, liens confirmés vs suggestions, progression cohérente, budget, compteurs sur mémoire vide et bornage, refus sans clé). Parcours UI DOM étendu : Pilotage, horizon, projets, formulaire de mission prérempli. Le DOM simulé n'est pas Safari et ne démontre pas le rendu iOS.
- npm run test:oauth : dry-run Wrangler et suite OAuth/D1 Miniflare entièrement réussis ; briefing depuis OAuth lecture seule, limite 1500/8000 et exclusion du client invité. Aucun déploiement.
- Restent fusion PR, Cloudflare Production, actualisation du plugin, vérification Safari sur iPhone et test MCP distant. Pas de test de charge à grande échelle. Fixtures locales uniquement.

## V0.23 — 29 décembre 2026
- npm test : 79/79 réussis (2 nouveaux tests Worker/SQLite, plus parcours DOM existant étendu : modèle, lancement, résultat et historique). Conditions, skill réel, idempotence, permissions, protection des métadonnées, conflit de révision, erreur/reprise, approbation propriétaire, opt-in et rejeu quotidien Paris, progression inchangée. Un premier test Cron utilisait à tort un instant après minuit Paris comme même jour : fixture corrigée, suite entière réussie.
- npm run test:oauth : dry-run Wrangler et OAuth/D1 Miniflare complets réussis ; création/transition via OAuth, refus approbation MCP, validation REST propriétaire, lecture OAuth, exclusion invités. Aucun accès de production par ces tests.
- Restent fusion de la PR, déploiement Cloudflare, actualisation des outils, vérification Safari iPhone et MCP distant. Aucun test de charge ou de quotas réels. Fixtures isolées.

## V0.24 — 30 décembre 2026
- npm test : 81/81 réussis. Deux nouveaux tests Worker/SQLite (profil et idempotence, correspondance, dépendances du même projet et validation, workflow lié, rapport révisé, conflit, budget déclaré cumulé, dépassement et reprise, droits propriétaire, lecture seule et progression projet inchangée). Parcours DOM étendu : création de profil, recommandation, attribution et démarrage. DOM simulé, pas Safari.
- npm run test:oauth : dry-run Wrangler et test complet OAuth/D1 Miniflare réussis. Création profil et mission, attribution, démarrage, rapport/estimation, refus d'approbation via MCP, validation par REST propriétaire, lecture OAuth, exclusion invités. Fixtures isolées.
- Restent fusion PR, Cloudflare Production, actualisation du plugin, vérification Safari et MCP distant. Pas de test de charge, aucune consommation réelle de modèle mesurée. Aucun service supplémentaire.

## V1.0 · 30 décembre 2026
- npm test, Node 24, 81/81. Le test UI avec Worker et SQLite en mémoire vérifie les quatre cartes, le total, l’ordre des dates non consécutives, le minimum partiel et les proportions zéro et maximum. Ce DOM minimal ne calcule pas le rendu CSS.
- npm run test:oauth réussi en local avec compilation Wrangler sans publication et scénarios OAuth dont accès invité.
- Contrôle visuel non validé. Le lanceur Chromium local pointe vers un binaire absent et le navigateur distant ne peut pas accéder au serveur local. Pour rejouer avec Chromium installé dans /usr/bin/chromium et Playwright Python, lancer python -m http.server 8558 --bind 127.0.0.1 --directory public puis python scripts/test-v1-browser.py dans un autre terminal. Les réponses API du test navigateur sont synthétiques et isolées.
- Safari sur iPhone, PWA et production Cloudflare à vérifier après fusion.

## V1.0 — finition LARP · 30 décembre 2026
- npm test (Node 24) : 82/82 réussis. Le parcours DOM avec Worker/SQLite vérifie que le raccourci galaxie reprend le total et ne crée plus de canevas décoratif, que la couleur de la légende correspond au type, en plus des contrôles existants (navigation, recherche, projets, tâches, agents, workflows, dossiers, menu mobile).
- Nouveau test : la géométrie WebGL ne dessine aucun point ou lien hors de l'ensemble visible ; zéro étoile/lien pour un coffre vide ; retrait des étoiles synthétiques du shader. Harnais Canvas/WebGL existants et tests de filtrage, navigation, taille et libération des ressources réussis.
- npm run test:oauth : dry-run Wrangler et scénario local OAuth/D1 Miniflare intégral réussis. Vérification des opérations et de l'isolation, aucun accès de production.
- Contrôle visuel réel non effectué : le lanceur Chromium est présent mais son exécutable /usr/lib/chromium/chromium est absent. Le harnais DOM et WebGL simulé ne garantissent pas la compilation du shader sur iPhone ni la qualité visuelle. Tester l'accueil à 320/390 px et sur bureau, le menu déroulant, la carte neuronale, la vue 3D, l'immersion, pause/Éco et le retour aux fiches sur Safari après fusion. Pas de test de charge réel.
- Données synthétiques uniquement dans les tests isolés ; aucune donnée personnelle ajoutée. Aucune publication Cloudflare ni dépense.

## V1 — correctif de refonte Command Center · 30 décembre 2026
- npm test (Node 24) : 83/83. Harnais DOM + Worker/SQLite : bloc atlas premier, total exact, compteurs dans un groupe, lecture du véritable graphe et absence de fausse animation d'activité. Tests Canvas : un point par fiche, un tracé par lien confirmé, aucun tracé de suggestion ou lien absent, vide sans points, repli sans Canvas ; test d'ouverture initiale de la 3D et nettoyage. Parcours de navigation, projet, tâches, workflows, agents et sécurité inchangés.
- npm run test:oauth : dry-run Wrangler et suite OAuth/D1 Miniflare réussis (aucun déploiement, tests isolés). Pas d'appel au coffre de production pour ces tests.
- Script scripts/test-v1-browser.py adapté aux nouvelles vues et fixtures isolées ; syntaxe Python contrôlée. Le binaire Chromium reste absent de /usr/lib/chromium, donc le test navigateur n'a pas pu être exécuté. Les vérifications locales ne constituent pas une validation visuelle CSS/WebGL sur iPhone.
- Après fusion : vérifier la nouvelle feuille de style, atlas en premier, quatre compteurs sur une rangée, ouverture directe des deux affichages depuis l'accueil, défilement des dossiers, navigation basse et lisibilité à 320/390 px et au bureau. Les données restent en production et ne sont ni copiées dans GitHub, ni remplacées.

## V1 — Observatoire LARP · 31 décembre 2026
- npm test : 83/83. Harnais de l'application avec Worker/SQLite : quatre cartes, compte réel, graphe borné, mode de secours sans navigateur, dernières fiches, menus, tâches et autres parcours. Harnais Canvas : deux modes studio, sélection active, pause initiale, immersion/retour, accès à la fiche et libération des frames. Tests géométrie/WebGL simulé conservés.
- npm run test:oauth : dry-run Wrangler et scénario local complet OAuth/D1 Miniflare réussis. Aucune production modifiée.
- scripts/test-v1-browser.py : vérifie scène à 320/390/1440 px, vrai graphe avec fixtures isolées, mode actif, immersion, statistiques et page vide. Tentative d'exécution : Chromium ne démarre pas, /usr/lib/chromium/chromium absent. Aucun résultat visuel navigateur ni Safari annoncé comme réussi.
- Après fusion et déploiement : ouvrir la page Observatoire, activer Animer, basculer Galaxy 3D/Neural, zoomer et ouvrir une fiche réelle, tester immersion et retour, faire défiler le menu sur iPhone. Vérifier également l'absence de débordement à 320 px et le rendu sur bureau. Pas de test de charge ou de consommation réelle.

## V1 — refonte LARP intégrale · 31 décembre 2026
- npm test : 83/83. Le parcours DOM avec Worker local et SQLite vérifie les cartes de connaissances (titre et extrait réels de la fixture), le basculement grille/liste, l'ouverture et la gestion des versions ainsi que le renommage persistant via le PATCH existant. Parcours projets, tâches, calendrier, sauvegarde, workflows, agents, sécurité et graphes conservés.
- npm run test:oauth : dry-run Wrangler et scénario OAuth/D1 Miniflare de bout en bout réussis. Aucun déploiement.
- scripts/test-v1-browser.py : vérifications de grille/liste, coffre vide, galerie et absence de débordement prévues à 320/390/1440 px, syntaxe Python validée. Exécution bloquée avant ouverture de page : exécutable Chromium absent de /usr/lib/chromium. Le rendu CSS/WebGL réel n'est pas validé.
- Après fusion : vérifier la nouvelle mise en page, parcourir les dossiers et les vues opérationnelles, basculer grille/liste, ouvrir et modifier une fiche autorisée, vérifier le menu et l'agenda sur Safari/iPhone, et la collaboration depuis un espace autorisé. Aucun contrôle de charge ni modification du coffre de production.

## V1 — neuf modes LARP Studio · 31 décembre 2026
- npm test : 84/84. Vérification des projections déterministes, une position par fiche, coffre vide, rayons de la sphère, chronologie réelle et traitement des dates inconnues, séparation des suggestions dans Focus et interpolation des positions. Harnais Canvas : sélection des neuf modes, états aria-pressed, voisinage réduit (dont fiche isolée), retour au graphe complet, cycle Cinematic, pause, immersion et accès à la fiche. Harnais WebGL simulé : données de départ/arrivée, uniformes de mélange, décomptes de points/lignes et libération des ressources ; ce harnais ne compile pas les shaders sur un GPU réel.
- npm run test:oauth : dry-run Wrangler et scénario local complet OAuth/D1 Miniflare réussis, aucune publication.
- scripts/test-v1-browser.py : vérifications des neuf modes dans l'Observatoire à 320/390/1440 px, coffre vide et absence de débordements ; syntaxe Python validée. Exécution bloquée avant ouverture de page : exécutable Chromium absent de /usr/lib/chromium. Aucune validation visuelle CSS/WebGL ou mesure de fluidité sur iPhone.
- Après fusion : ouvrir l'Observatoire puis Galaxie, parcourir les neuf modes, sélectionner une fiche dans Focus, vérifier dates et liens dans Timeline, lancer/pause Cinematic, zoom/pincement, Éco/HD, immersion et retour. Vérifier la lisibilité et la fluidité sur Safari. Aucun ajout de données réelles ou de fixtures en production.

## 31 décembre 2026 — Animations de la galaxie
- Local — npm test, 86 tests réussis. Interpolation interrompue, caméra, géométries, graphe vide, pause, suspension hors écran, retour 2D et sélection. Harnais Canvas et appels WebGL instrumentés.
- Compilation et liaison des trois programmes GLSL sur Mesa EGL / OpenGL ES 2 en local. npm run test:oauth réussi avec Miniflare et Wrangler en mode dry-run.
- À vérifier après déploiement sur Safari iPhone — passer rapidement de Neural à Sphere puis Orbit, pincer, interrompre et reprendre, ouvrir une fiche, vérifier Matrix, Command Center, Timeline, Focus et Cinematic. Tester Réduire les animations. Aucun relevé de fluidité sur appareil physique.

### Correctif du 31 décembre — Un point par fiche
Après retrait des 9 200 particules, npm test a réussi (86/86), ainsi que npm run test:oauth en local. Vérification des identifiants uniques, des fiches sans identifiant écartées, du filtrage, du voisinage Focus, des positions à 0, 50 et 100 % de transition et de l’absence de points WebGL à vide. Le rendu WebGL revient au module antérieur à la PR 35. Pas de validation sur iPhone physique à ce stade.

## V1.1 — Notifications iPhone
- npm test : 87/87 réussis. Vérification des droits propriétaire, VAPID vérifiée par Node crypto, déchiffrement indépendant AES-GCM/HKDF du payload Web Push, inscription idempotente, hôtes interdits, limitation du test, sélection de vrais rendez-vous et rapports, répétition Cron sans doublon et rotation de clé. Transport push simulé localement avec réponse HTTP 201 ; aucun envoi Apple réel.
- npm run test:oauth : dry-run Wrangler et scénarios Miniflare OAuth/D1 réussis avec migration 0014.
- À vérifier en production après fusion : migration, présence des deux Cron, installation iPhone, permission système, réception du test sur écran verrouillé, rappels, révocation, usage CPU/D1. Ne pas considérer la livraison iOS comme validée avant réception.

## V1.1.1 — Correction du push 503
- Reproduction workerd avant correction : TypeError « Invalid redirect value » ; aucun appel au service sortant. Le 503 générique de la V1.1 masquait cette exception.
- Après remplacement par `redirect: "manual"`, le test runtime atteint le service de test et obtient HTTP 201. Vérification du corps binaire aes128gcm, de la non-redirection (307), des réponses 403/503 et de la distinction d'une exception réseau. `npm test` : 87/87. `npm run test:push` : réussi.
- Service sortant local contrôlé : ni réception iPhone physique ni disponibilité Apple en production ne sont vérifiées. Tester après déploiement.

- Dry-run Wrangler et test intégral OAuth/D1 Miniflare : réussis.

## V1.2 — Widgets iPhone
- npm test : 89/89 (API désactivée initialement, ACL/propriétaire, jeton hashé, révocation, rotation, lecture seule, exclusion des titres/identifiants et corbeille, carte vide, limites 240 nœuds, compteur global, absence du jeton des exports, script widget sur doubles des API Scriptable pour dashboard/galaxie/grand combiné et données indisponibles).
- npm run test:oauth : dry-run Wrangler et scénarios OAuth/D1 Miniflare réussis, avec migration 0015. Aucun appel de production. Les interfaces Scriptable sont simulées dans les tests de logique et ne valident pas leur rendu sur iOS.
- À vérifier après déploiement : migration 0015, génération de clé, installation et aperçu Scriptable, liens vers les vues authentifiées, actualisation réelle sur écran d'accueil, révocation. Aucun coût déclenché.

## V1.2.1 — Widget LARP
- npm test : 89/89 (dont les doubles Scriptable : fond image pour les deux modes et trois tailles, quatre halos/noyau concentriques par point réel, absence de points supplémentaires ou de liens à vide, positions bornées et reproductibles, compteurs globaux non remplacés par la taille de l'échantillon, indication partielle, credentials inchangés, état verrouillé sans image).
- npm run test:oauth : dry-run Wrangler et parcours OAuth/D1 Miniflare réussis. Aucun déploiement ni requête vers le coffre de production pendant ces tests.
- La vérification physique de la composition et des interactions sur iPhone reste nécessaire après fusion et remplacement du script Scriptable. L'image n'est pas une animation temps réel.

## V1.3 — Optical LARP
- npm test : 91/91. Tests du Worker et de l'interface DOM avec SQLite isolée, compteurs réels et navigation, édition et opérations existantes, neuf modes conservés, géométrie déterministe de l'intro et absence de particules, annulation et restauration des contrôles, réduction des mouvements et plafond de pixels.
- npm run test:oauth : dry-run Wrangler et parcours OAuth/D1 Miniflare réussis. Aucun déploiement, accès de production ou dépense.
- Test navigateur mis à jour pour les six cartes et la scène prioritaire : tentative bloquée avant ouverture, binaire Chromium absent. Aucun rendu visuel ou performance physique prétendument validé ; Safari/iPhone/PWA à vérifier après fusion.

## V1.4 — Capture LARP
npm test réussi (92/92) et npm run test:oauth réussi (Wrangler dry-run, OAuth et D1 locaux). Harnais DOM/Canvas avec sélection, masquage du texte, format portrait, toucher, glissement, demande de PNG simulée, annulation et démontage. Aucun test visuel Chromium (exécutable absent), aucun test sur appareil physique. Le harnais ne valide ni le contenu binaire du PNG ni le téléchargement Safari.
Après déploiement, ouvrir Accueil puis Galaxie sur iPhone, tester les trois cadrages sur carte et WebGL, pincer, mettre en pause, masquer puis retrouver les commandes, enregistrer le PNG et contrôler son contenu dans Fichiers. Vérifier le retour au studio, les titres et le verrouillage.

## V1.5 — Lecture chronologique
Après correction du minuteur et du simulateur de temporisation, npm test réussit (94/94). npm run test:oauth réussit avec Wrangler dry-run et D1 local. Les deux tests supplémentaires vérifient les jours actifs à Paris, les valeurs absentes, les filtres et les liens, le curseur, la vitesse, la suspension, le retour au présent et le nettoyage du minuteur dans un harnais simulé.
Aucune validation visuelle sur appareil. Après déploiement, vérifier les deux lecteurs dans Safari et la PWA, changer de vitesse, revenir après verrouillage, masquer les commandes de Capture et contrôler le PNG. Les totaux ne décrivent que les fiches chargées.

## V1.6 — Exploration des connexions
npm test : 95/95 ; npm run test:oauth : dry-run Wrangler et scénarios OAuth/D1 locaux réussis. Test unitaire du chemin minimal, sens des liens, cycles, suggestions exclues, extrémités manquantes, filtre, 3 000 fiches. Harnais Canvas : sélection des extrémités, chemin isolé, retour au graphe et absence de chemin signalée sur données partielles. Aucun test visuel ni téléchargement sur iPhone physique.
Recette après déploiement : sélectionner deux fiches liées directement ou indirectement, vérifier les types et sens dans la liste, centrer une étape, passer en Capture, revenir puis effacer le chemin. Changer de projection, de filtre et de date ; vérifier la remise à zéro. Tester un couple sans chemin et le verrouillage.
