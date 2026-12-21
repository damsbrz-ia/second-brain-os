# Cloudflare — infrastructure dédiée
Nom Worker second-brain-os ; base second-brain-os-db ; binding DB ; interface ASSETS. V0.2 : namespace KV second-brain-os-oauth, binding OAUTH_KV, origine MCP_ISSUER. KV Free (sans offre payante). Configurer l'ID réel dans wrangler.toml avant déploiement ; garder la date de compatibilité. Ne jamais pointer sur une autre base.
Guide dashboard : https://developers.cloudflare.com/d1/get-started/ ; https://developers.cloudflare.com/workers/ci-cd/builds/ ; https://developers.cloudflare.com/workers/configuration/secrets/
## Migrations
La première migration crée tables, index, triggers et 30 dossiers. Les données restent vides hors structure. Déploiement recommandé avec migrations Wrangler et registre de migration :
```sh
npx wrangler d1 migrations apply second-brain-os-db --remote
npx wrangler deploy
```
Dans Workers Builds, utiliser ces deux commandes chaînées dans Deploy command. Si le build ne peut pas migrer D1, obtenir un token de build dédié avec permissions Workers Scripts Edit et D1 Edit limitées au compte concerné (vérifier le périmètre réellement disponible avant d'autoriser). Ne jamais utiliser un Global API Key, ni mettre le token dans GitHub. Si le compte contient d'autres ressources et que le token ne peut pas être limité davantage, demander consentement avant de l'utiliser. Le mode CLI n'est pas nécessaire sur l'iPhone si Builds fonctionne. La première migration n'a pas été exécutée sur D1 distant.
## Sauvegarde/restauration
D1 Time Travel automatisé pour les bases modernes : 7 jours sur Free. Préférer un export SQL périodique hors de la base (sur stockage privé) pour la conservation long terme. Application > Paramètres > Exporter mes données génère un JSON de toutes les tables, y compris historique et corbeille, paginé. Attention : pas de snapshot cohérent en cas d'écritures simultanées ; verrouiller l'usage pendant l'export. Le JSON n'a pas encore d'import automatique. Un export SQL D1 est la voie de restauration technique :
```sh
npx wrangler d1 export second-brain-os-db --remote --output=second-brain-backup.sql
# La restauration se teste dans UNE NOUVELLE base dédiée :
npx wrangler d1 execute second-brain-restore-test --remote --file=second-brain-backup.sql
```
Ne commite jamais ce fichier ni ne l'envoie à un workflow qui en ferait un artefact partagé. Pour Time Travel, vérifier le bookmark et la fenêtre de rétention avant toute restauration de production. Une restauration remplace les changements plus récents ; sauvegarder l'état courant, arrêter les écritures et demander autorisation. Voir https://developers.cloudflare.com/d1/reference/time-travel/.
## Facturation
Aucune souscription initiée. Choisir Free et surveiller Compute > Workers > Metrics, D1 > Metrics. Pas de R2, Vectorize, Workers AI, domaine personnalisé ou API OpenAI activés.

## Diagnostic d’un déploiement GitHub non déclenché (V0.2)
Le code OAuth est sur main ; la production peut encore servir une ancienne version. Vérifier la branche main et que Disable builds est désactivé dans Settings > Builds, ainsi que Build watch paths (inclure les fichiers nécessaires). Vérifier Deployments et View Build History lorsqu’il est disponible ; consulter le journal si le build échoue. Une fusion de PR sur main doit normalement déclencher le build, mais ne répare pas une intégration Git défaillante. Alternative officielle : Settings > Builds > Deploy Hooks, créer un hook main, puis envoyer un POST depuis Raccourcis iOS (action Obtenir le contenu de l’URL, méthode POST). Conserver l’URL du hook hors de GitHub et de ChatGPT, supprimer le hook après usage s’il n’est plus nécessaire. Ne pas modifier le secret OWNER_TOKEN ni la base D1.
Après déploiement, vérifier que `GET /.well-known/oauth-authorization-server` renvoie 200 et le document OAuth attendu ; vérifier `GET /mcp` sans authentification (401), puis établir et tester la connexion depuis ChatGPT. Un HTTP 404 sur le document OAuth signifie que le connecteur n’est pas encore accessible ; ne pas annoncer une connexion réussie. Référence : https://developers.cloudflare.com/workers/ci-cd/builds/deploy-hooks/.

## V0.7 — sauvegarde chiffrée
La procédure V0.7 dans BACKUP.md remplace l'ancien export JSON de l'interface : migration additive 0005, manifeste révisé, export exclusivement propriétaire, fichier .sbbackup chiffré sur l'appareil et vérification locale. D1 Time Travel Free reste automatique 7 jours pour le backend production ; copie indépendante manuelle, pas de R2. La restauration distante est destructive et nécessite accord explicite ; la restauration isolée par script est testée localement uniquement. Les quotas documentaires affichés ne sont pas les métriques du compte.

### V0.9
Migration additive 0006 pour des espaces vides et partagés. Voir [COLLABORATION.md](COLLABORATION.md) pour le déploiement et les limites de sauvegarde. Aucun nouveau secret ni binding.

V0.10 : migration additive 0007_shared_permissions.sql (trigger d'historique). Conserver la commande existante migrations puis deploy, ne pas recréer D1/KV. Aucun ajout de service. La restauration utilise D1 batch et reste soumise aux quotas existants.
