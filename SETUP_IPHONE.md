# Installation de A à Z sur iPhone
Les labels anglais peuvent varier selon la langue. Utilise Safari (si besoin bouton aA / AA → Demander le site web pour ordinateur). Aucun ordinateur requis pour les opérations de tableau de bord. N'envoie jamais une clé dans ChatGPT.
## 1. Crée le dépôt privé
1. Ouvre https://github.com/new et connecte-toi à ton compte GitHub toi-même.
2. Owner : ton compte personnel. Repository name : second-brain-os. Description : Second Brain OS – mémoire personnelle. Visibility : Private.
3. Active Add a README pour initialiser main. Ne sélectionne pas d'autre dépôt ni template.
4. Appuie Create repository. Résultat : URL github.com/TON_COMPTE/second-brain-os, mention Private et branche main.
5. Copie uniquement cette URL (pas ton jeton) dans la conversation. Autorise si nécessaire l'application GitHub uniquement pour ce nouveau dépôt. L'assistant pourra alors ajouter les fichiers via le connecteur GitHub si les droits d'écriture sont disponibles. Sans connecteur, télécharge et décompresse l'archive dans Fichiers ; dans GitHub > Add file > Upload files, sélectionne les fichiers racine, puis crée les chemins imbriqués via Add file > Create new file en copiant chaque contenu. Les dossiers doivent conserver exactement les chemins du ZIP. Remplace le README initial. Ne publie aucune donnée privée.
## 2. Crée la base D1
1. Safari → https://dash.cloudflare.com → connecte-toi à ton compte.
2. Vérifie que le compte est en offre Workers Free. Si une étape demande une carte, une souscription ou une dépense, arrête.
3. Développe Storage & databases (ou Compute & AI selon interface) → D1 SQL database → Create database.
4. Nom : second-brain-os-db. Choisis l'option européenne si disponible ; une indication de localisation n'est pas une garantie de résidence des données. Create.
5. Ouvre la base créée ; copie son Database ID (identifiant non secret, pas le token). Transmets-le dans la conversation avec l'URL GitHub. Vérifie qu'il s'agit bien d'une base nouvelle, sans tables personnelles.
6. Le fichier wrangler.toml doit remplacer seulement REPLACE_WITH_YOUR_D1_DATABASE_ID par l'identifiant exact. Ne mets pas de clé dans ce fichier.
## 3. Autoriser Cloudflare à lire le nouveau dépôt
Cloudflare → Workers & Pages → Create application → GitHub. Si une autorisation est demandée, vérifie les permissions ; sélectionne Only select repositories, uniquement second-brain-os. N'accorde pas accès à tous les dépôts. Si tu ne veux pas cette connexion, arrête à cette étape et demande une autre méthode de déploiement.
## 4. Déployer
Sélectionne le nouveau dépôt, branche main, racine du dépôt, Worker name second-brain-os. Si requis, configure version Node >=22, commande build npm test. Commande de déploiement initial recommandée : npx wrangler d1 migrations apply second-brain-os-db --remote && npx wrangler deploy. Le token de build doit pouvoir migrer la base D1 dédiée et déployer ce Worker ; si défaut de droits, arrête et configure les permissions minimales (voir CLOUDFLARE.md). N'active pas de build previews avant d'isoler une base de test. Utilise Save and Deploy seulement avec le plan Free confirmé. Au premier déploiement aucun secret n'est défini : les données restent interdites par défaut.
## 5. Secrets
Worker > Settings > Variables and Secrets > Add > type Secret. Crée OWNER_TOKEN (clé aléatoire privée de 48 caractères ou plus), READ_TOKEN et WRITE_TOKEN (clés indépendantes, facultatives ; ne crée que si nécessaire). Utilise le gestionnaire de mots de passe iPhone ou un générateur de mot de passe de confiance local. Ne réutilise aucune clé. Deploy. Ne les copie jamais dans GitHub ou une URL.
## 6. Vérification
Ouvre l'URL HTTPS workers.dev fournie par Cloudflare. Sans clé, /api/nodes doit renvoyer 401 et aucune donnée. Connecte-toi avec OWNER_TOKEN. Accueil vide, 30 dossiers initiaux. Crée un dossier de test, une note temporaire, modifie-la, cherche-la, ajoute un favori. Vérifie l'historique, la corbeille/restauration et l'export JSON. Pour conserver la production vierge, fais ces tests dans une base de staging dédiée ou accepte qu'ils restent dans l'historique. Teste ensuite la clé READ_TOKEN : consultation possible mais pas d'écriture. Teste portrait/paysage. Aucune donnée réelle avant audit.
## 7. Écran d'accueil
Safari → bouton Partager → Sur l'écran d'accueil → Ajouter. À chaque rechargement, la clé doit être saisie à nouveau. L'accès hors ligne n'est pas inclus.
## 8. ChatGPT (après OAuth)
Voir MCP_SETUP.md pour le déploiement V0.2, après création KV dédiée. Le formulaire de création de plugin est disponible sur le compte. L’installation et les tests réels depuis ChatGPT restent à effectuer. Ne sélectionne pas « sans authentification ».

## Depuis V0.7 : sauvegarde
Après déploiement incluant migration 0005, ouvrir Paramètres > Accès et sauvegarde en clé propriétaire ; saisir deux fois une phrase distincte de 16 caractères minimum, télécharger .sbbackup, contrôler sa présence dans Fichiers, puis Vérifier une sauvegarde avec cette phrase. Ne pas utiliser l'ancien export JSON en clair. Tester une phrase incorrecte : refus attendu. Ne jamais transmettre la phrase dans ChatGPT. Voir BACKUP.md pour sauvegarde et récupération isolée ; la restauration globale nécessite un terminal de confiance et autorisation explicite, pas de bouton iPhone fictif.

## V1.1 — Notifications iPhone
1. Ouvrir le site HTTPS dans Safari. Partager → Sur l'écran d'accueil → Ajouter (activer « Ouvrir comme app web » si proposé).
2. Ouvrir l'icône Second Brain, se connecter avec la clé propriétaire, ouvrir Paramètres → Notifications iPhone.
3. Appuyer sur Préparer les notifications, puis choisir les alertes et appuyer sur Autoriser les notifications. Autoriser la demande système iOS.
4. Appuyer sur Envoyer un test. Le serveur indique uniquement l'acceptation par le service push. Vérifier la notification iOS, y compris avec l'application fermée.
5. Pour supprimer un appareil, utiliser Désactiver cet appareil ou, dans Safari, Révoquer. Les réglages système iOS permettent aussi de retirer la permission.
iOS 16.4 ou ultérieur ; aucune installation App Store. Aucun accès automatique aux apps, contacts, calendriers Apple ou autres conversations. Sources : https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ et https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers.
