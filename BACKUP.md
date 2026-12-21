# V0.7 — sauvegardes et récupération

## Deux protections différentes
D1 Time Travel (backend production) crée automatiquement les points de récupération, gratuitement pendant 7 jours sur Free. Cette protection ne constitue pas une copie indépendante ; aucun R2, nouveau service, abonnement ni cron facturable n'a été activé. Vérifier le backend et les quotas dans Cloudflare. Documentation officielle : https://developers.cloudflare.com/d1/reference/time-travel/ et https://developers.cloudflare.com/d1/platform/limits/.
La copie indépendante chiffrée est déclenchée manuellement depuis Safari. Le serveur ne peut pas écrire dans Fichiers iOS sans action de l'utilisateur. Aucune prétention de sauvegarde hors site automatique ; demander une autorisation séparée avant une intégration de stockage.

## iPhone : sauvegarder et vérifier
1. Ouvrir Second Brain OS > menu > Paramètres ; se connecter avec OWNER_TOKEN (pas READ_TOKEN/WRITE_TOKEN).
2. Sous Accès et sauvegarde, vérifier le quota documentaire d'originaux (20 Mio). Ce chiffre n'est pas le stockage D1 total ; consulter les métriques du compte dans Cloudflare > Storage & databases > D1 > second-brain-os-db.
3. Choisir une phrase secrète longue, unique et distincte de la clé propriétaire, au minimum 16 caractères. La conserver hors de la sauvegarde. La saisir deux fois.
4. Appuyer sur Télécharger une sauvegarde chiffrée. Attendre la préparation puis vérifier le fichier .sbbackup dans Fichiers > Téléchargements. Copier dans un emplacement privé indépendant si disponible. Aucun fichier ne doit être commité dans GitHub.
5. Dans Vérifier une sauvegarde, sélectionner le fichier et saisir sa phrase. Le navigateur déchiffre, vérifie les comptes, références et SHA-256 des fichiers. Le résultat indique le nombre d'éléments et documents. Le fichier et la phrase ne sont pas envoyés au serveur. Tester également une phrase erronée : refus attendu. Aucun écrasement.
6. Refaire une copie après des changements importants et régulièrement. Si un autre client ou le Cron écrit entre les pages, le collecteur refuse la copie ; recommencer à un moment calme. Plafond applicatif navigateur : 50 Mio et 100 000 lignes par table ; au-delà, utiliser l'export D1 documenté.

## Récupération isolée depuis la copie indépendante (terminal Node 22.19+)
La V0.7 n'offre pas de bouton de restauration globale distante. Le script local crée une nouvelle SQLite exclusivement, refuse tout chemin déjà existant, vérifie l'authenticité AES-GCM, le SHA-256 des fichiers et les références. Il rétablit les identifiants, historique, corbeille, relations et fichiers, reconstruit FTS et contrôle l'intégrité SQLite. Les autorisations OAuth et secrets ne sont pas sauvegardés ; ils doivent être reconfigurés séparément. La copie SQLite restaurée est en clair ; garder le fichier privé.
Commande dans un environnement local de récupération de confiance (pas un dépôt distant ni un workflow CI) :
```sh
node scripts/restore-backup.mjs /chemin/prive/copie.sbbackup nouvelle-base.sqlite
```
Remplacer /chemin/prive/copie.sbbackup par le fichier .sbbackup réel ; choisir un nom de sortie inexistant. La phrase est saisie hors écho, jamais en argument. Ne pas téléverser le résultat vers GitHub. Le transfert de cette base vers un nouvel environnement D1 n'est pas automatisé ni testé ; l'iPhone peut vérifier et conserver la copie mais ce script requiert un terminal Node.

## Restauration Cloudflare Time Travel
Cette opération remplace la base distante : ne jamais l'exécuter automatiquement. Vérifier le plan et le backend, conserver une sauvegarde chiffrée et un bookmark actuel, arrêter les écritures et demander autorisation explicite. Les commandes Wrangler officielles (depuis un terminal authentifié) :
```sh
npx wrangler d1 info second-brain-os-db
npx wrangler d1 time-travel info second-brain-os-db
npx wrangler d1 time-travel info second-brain-os-db --timestamp=DATE_ISO
# uniquement après validation explicite du bookmark et arrêt des écritures :
npx wrangler d1 time-travel restore second-brain-os-db --bookmark=BOOKMARK_VALIDE
```
Si le bookmark est antérieur à une migration, réappliquer les migrations compatibles avant de remettre le Worker en ligne. Contrôler les comptes, recherches et fichiers après récupération ; revalider OAuth si nécessaire. Procédure documentée, pas de test destructif de production ni accès à Cloudflare depuis l'assistant.

## Format et permissions
SBOS4 : en-tête fixe, sel 16 octets, IV 12 octets, AES-256-GCM et PBKDF2-SHA256 600 000 itérations. En-tête authentifié. Données version 4, manifeste de révision, sept tables métier, pas de secrets ni de tables OAuth. Les exports complets exigent la clé propriétaire (même les jetons d'écriture/lecture sont refusés). Les routes /api/backup/manifest et /api/security-status retournent seulement état/compteurs au propriétaire. L'index FTS dérivé est reconstruit. Les anciennes copies JSON v3 ne sont pas acceptées par ce script. Ne pas supprimer les anciennes sauvegardes avant d'avoir vérifié la nouvelle.
