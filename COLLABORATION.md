# Second Brain OS · Collaboration V0.9

## Ce que tu peux partager
Ouvre **Collaboration**, connecte-toi avec ta clé propriétaire et crée un **projet partagé** ou un **dossier partagé**. Ces espaces démarrent vides : aucune donnée du coffre, aucun ancien projet, document ni historique privé n’y est copié. La collaboration porte sur des fiches texte/Markdown ; l’éditeur ne publie pas tes fichiers privés.

1. Indique un nom pour reconnaître l’invité dans l’historique.
2. Choisis **Lecture seule** ou **Lecture et écriture**, puis crée son lien. L’application n’envoie rien.
3. Transmets le lien en privé. Il expire au bout de 24 h et fonctionne une seule fois ; transmet le lien uniquement à son destinataire, car l’application n’en vérifie pas l’identité civile.
4. L’invité ouvre le lien, accepte et conserve sa propre clé. Si la clé est perdue, révoque l’accès et crée une autre invitation. Une clé ne donne accès qu’à un espace.
5. Pour son ChatGPT, l’invité configure le même serveur MCP (`/mcp`, OAuth) et saisit **sa** clé d’invité sur la page officielle du serveur. S’il dispose de l’écriture, il doit également la cocher ; en lecture seule, cocher la case n’accorde aucun droit supplémentaire. Son compte ChatGPT doit pouvoir installer une intégration MCP. N’envoie jamais ta clé propriétaire ni la clé d’un invité dans le chat.

Tu peux annuler un lien avant qu’il soit utilisé, ou révoquer une clé après acceptation. La révocation bloque les requêtes suivantes et le renouvellement des jetons. Elle ne retire pas ce que l’invité a déjà copié. L’historique identifie la clé et le nom que tu lui as attribué, pas l’identité certaine de la personne qui la détient.

Les changements sont partagés via D1. La page se recharge après une action, lors du retour au premier plan si aucune fiche n’est en cours de rédaction, ou via **Actualiser**. Pas de flux temps réel ni de synchronisation hors ligne. Les modifications concurrentes ne s’écrasent pas : l’auteur de la seconde modification doit rouvrir la fiche, et son brouillon reste affiché après le refus.

## Mise en ligne
Cette version ajoute uniquement la migration `0006_collaboration.sql` ; elle ne modifie aucune table du coffre. Si la commande de déploiement Cloudflare existante exécute déjà les migrations, conserve-la. Sinon vérifie que les migrations 0001 à 0005 sont enregistrées, puis applique la nouvelle migration avec Wrangler ou fais utiliser par Workers Builds la commande documentée dans [CLOUDFLARE.md](CLOUDFLARE.md). [Documentation officielle D1](https://developers.cloudflare.com/d1/reference/migrations/). Ne pas rejouer le SQL à la main si la migration a déjà été enregistrée. Aucun service supplémentaire requis.

Une fois la migration et le déploiement réussis, tester un espace vide avec une invitation **Lecture seule** avant de partager un contenu réel. Le parcours de connexion d’un second compte ChatGPT et Safari sur iPhone restent à vérifier en production.

## Sauvegarde et limites
L’export chiffré `.sbbackup` existant reste celui du coffre personnel et **n’inclut pas les espaces partagés**. Les espaces résident dans la même D1 et font partie de la sauvegarde technique D1 / Time Travel. Une restauration D1 globale peut rétablir d’anciens accès : revoir et révoquer les accès restaurés avant de rouvrir le service. Ne publie jamais un export SQL de la base. Pas d’import, de galaxie 3D, d’invitation envoyée ni de permission de production modifiée par cette PR.
