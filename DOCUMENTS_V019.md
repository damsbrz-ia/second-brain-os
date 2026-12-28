# V0.19 — Intelligence documentaire
## Utilisation sur iPhone
1. Ouvrir Second Brain OS > Documents > Nouveau ; créer une fiche Document et l’enregistrer.
2. Ouvrir la fiche, sélectionner un PDF, une image PNG/JPEG/WebP/GIF ou un texte compatible, puis « Joindre le fichier ».
3. Pour un PDF ou une image, choisir la langue OCR (français, anglais, ou les deux), puis « Analyser le document ». Pour un PDF natif, la couche texte est lue directement. Les pages contenant moins de 20 caractères non blancs peuvent être OCRisées si l’option est activée.
4. Relire le texte proposé, le corriger si nécessaire. Les marqueurs [Page N] sont des repères éditables, pas des citations certifiées. « Confirmer et indexer » enregistre le texte, sans changer l’original.
5. Rechercher un mot contenu uniquement dans le document depuis la recherche universelle. Ouvrir « Aperçu intelligent » : jusqu’à 5 premiers extraits significatifs et jusqu’à 10 mots fréquents ; pas un résumé IA ni une preuve de fiabilité.
6. Dans ChatGPT, actualiser les outils du plugin après fusion/déploiement. Utiliser search_memory, document_info (pagination) ou document_digest (lecture seule, ID de la fiche).
 
## Architecture et coûts
PDF.js 5.6.205 (Mozilla) et Tesseract.js 7.0.0 (WASM), dépendances npm épinglées ; modèles linguistiques français/anglais empaquetés avec le site. Aucun CDN, appel de modèle, API OCR, R2 ou Vectorize. Le Worker ne reçoit pas les images pour calculer l’OCR : il restitue le fichier déjà stocké à l’utilisateur authentifié et reçoit le texte confirmé. Les modèles sont chargés à la demande ; aucun token IA consommé par l’OCR. Les appels MCP éventuels restent soumis à l’abonnement ChatGPT et aux limites usuelles.
 
Wrangler exécute automatiquement `node scripts/build-doc-vendor.mjs`, après npm ci. Les ressources générées ne sont pas versionnées. 211 fichiers vendor, environ 20 Mio au total ; chaque fichier est contrôlé à 25 Mio maximum. Les limites gratuites Cloudflare sont 20 000 fichiers par version et 25 Mio par fichier : https://developers.cloudflare.com/workers/platform/limits/ ; les appels Worker restent au quota gratuit. Aucun abonnement ni ressource payante activée. Sources techniques : https://mozilla.github.io/pdf.js/examples/ et https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md. Modèles Tesseract : https://github.com/tesseract-ocr/tessdata_best (Apache-2.0 ; distributions npm best_int).
 
## Limites assumées
- Original 512 Kio par fiche, 20 Mio d'originaux au total (quotas D1 déjà en place, pas de R2).
- Premières 15 pages de PDF, au maximum 5 pages OCR, 50 000 caractères Unicode, 3 minutes, images décodées jusqu’à 16 MP et raster de reconnaissance jusqu’à 3 MP. Les pages au-delà du budget ou sans texte suffisant sont signalées comme résultat partiel ; l’analyse ne garantit pas de détecter le texte dans les images d’une page contenant déjà du texte natif. Un GIF n’est pas parcouru image par image. PDF chiffrés non pris en charge ; manuscrits, tableaux et mise en page complexe peuvent donner de mauvaises transcriptions.
- Le texte extrait est non fiable jusqu’à vérification humaine ; pas de LLM, d’embedding, d’OCR en arrière-plan, de fusion automatique de doublons, ni d’analyse des pièces jointes collaboratives.
- Chargement initial des fichiers du moteur OCR sur le réseau du site ; calcul ensuite sur l’appareil, plus lent sur mobiles. Vraie validation Safari iOS après déploiement, non déduite des tests Chromium.
 
## API, sécurité et conservation
- GET /api/nodes/:id/file : métadonnées et extrait, nouveaux champs analysis et analysis_revision.
- POST /api/nodes/:id/file-analysis : clé écriture, document actif, SHA-256 de l’original, révision, confirmed=true, text et analysis (method, language, pages_total, pages_processed, ocr_pages, partial). Contrôle de concurrence et d’intégrité ; les métadonnées sont déclarées par le client, pas certifiées par le serveur. Retour 409 si révision dépassée. Pas d’écriture OCR via MCP.
- GET /api/nodes/:id/file-digest : aperçu extractif borné ; MCP document_digest même périmètre privé et lecture seule. Pas de binaire ou texte intégral dans cet outil. Les invités n’y ont pas accès.
- Le texte est une donnée non fiable, affichée comme texte brut, jamais exécutée. CSP : WebAssembly autorisé, workers de même origine, blob uniquement pour images ; pas d’unsafe-eval JavaScript, scripts/connexions de même origine. Aucun script PDF embarqué exécuté. Le binaire n’est pas remplacé. L’historique conserve empreinte, révision et métadonnées d’indexation, pas les anciens textes OCR ; la réindexation remplace l’index précédent.
- Migration additive 0013 : colonnes analysis_revision, analysis_json, déclencheur FTS/audit ; aucun traitement rétroactif. La sauvegarde privée inclut l’index et la provenance, restaure les anciens exports v4 en initialisant les deux colonnes. Utiliser le script V0.19 pour restaurer les nouveaux exports.
- Déploiement : aucune modification des ressources ni secrets ; fusion main déclenche la commande existante migration D1 puis wrangler deploy. Vérifier 0013 et le build vendor dans le journal de production. Exporter une sauvegarde avant fusion.
