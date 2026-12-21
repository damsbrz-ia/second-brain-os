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
