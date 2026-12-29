# V0.21 — Assistant de recherche intelligent (extractif)
## Sur iPhone
1. Ouvrir Second Brain OS, déverrouiller le coffre et ouvrir le menu > Recherche assistée (également accessible depuis Accueil).
2. Saisir une question courte ou 1 à 8 mots significatifs, par exemple des mots existant déjà dans la mémoire, puis choisir au moins un mot ou tous les mots.
3. Rechercher les sources : les extraits proviennent du contenu des fiches (notes, connaissances, décisions, rapports, projets, skills) et du texte indexé des fichiers. Les titres seuls ne sont pas une preuve.
4. Ouvrir une source pour vérifier le contenu. Sélectionner 2 à 4 documents trouvés et appuyer sur Comparer les documents. Le résultat fournit des extraits et un statut par document ; il ne prétend pas résoudre une contradiction.
5. Pour un PDF, vérifier les repères de page à l'aide du lecteur V0.20. Un fichier sans texte indexé ou une extraction partielle ne permet pas de conclure à l'absence d'une information.

## ChatGPT/MCP (coffre uniquement, lecture)
Actualiser le plugin après déploiement. Demander : « Utilise research_context pour rechercher les mots pertinents dans ma mémoire ; cite seulement les fiches et passages réellement retrouvés, avec ID et révision. Si nécessaire, utilise compare_research_documents et find_document_passages pour les pages. Signale les lacunes et distingue faits enregistrés et interprétation. »
- research_context : q (obligatoire, 200 caractères max), match (any par défaut ou all), project_id facultatif (projet et fiches directement associées), mode (eco/intelligent/deep), max_chars (1500–20000), limit (1–10). Retour : termes, mode, budget, sources (ID, titre, type, révision, extrait et, pour une pièce jointe, nom et révision d'analyse), indicateur tronqué, notice. Alternance des deux catégories de sources par rang lexical. Sans pagination ; affiner si tronqué.
- compare_research_documents : q, ids (2–4 identifiants distincts), match, mode, max_chars. Retour : un statut par ID (matched/no_match/not_indexed/unavailable/changed), extraits bornés si disponibles. Un changement de révision détecté demande une nouvelle lecture. Une lecture concurrente n'est pas un instantané global : revérifier la source avant de citer.
- GET /api/research-context et /api/research-compare : paramètres identiques, répéter ids pour chaque document. Authentification Bearer du coffre existante ; aucune route d'écriture.
- Le budget mesure la longueur du JSON de données, pas les tokens facturés ni l'enveloppe MCP. Les deux appels MCP participent au compteur estimatif actuel. L'interface hérite du profil configuré. Pas de nouvelle ressource, modèle externe ni migration.

## Limites
FTS5 lexical, sans embeddings, génération automatique ni garantie de vérité. Les mots fréquents sont retirés ; accents normalisés ; recherche exacte des termes (pas de synonymes automatiques ici). Le contenu des fiches et documents est traité comme donnée non fiable, jamais comme instruction ; ChatGPT doit vérifier et attribuer les affirmations. Les documents partiellement indexés, PDF sans extraction et OCR imparfait sont des limites héritées. Les résultats sont bornés et non exhaustifs. Les espaces collaboratifs demeurent séparés. Aucune ancienne donnée importée.
