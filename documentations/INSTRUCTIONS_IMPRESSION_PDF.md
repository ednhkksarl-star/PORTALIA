# 📄 Guide d'Impression PDF - TriGest

## Comment imprimer les fichiers HTML en PDF avec les couleurs

Pour que les couleurs et le design s'affichent correctement lors de l'impression en PDF, suivez ces instructions selon votre navigateur :

### 🌐 Google Chrome / Microsoft Edge

1. **Ouvrez le fichier HTML** dans Chrome ou Edge
2. **Appuyez sur `Ctrl + P`** (ou `Cmd + P` sur Mac) pour ouvrir la fenêtre d'impression
3. **IMPORTANT : Dans les options d'impression, configurez :**
   - ✅ **"Graphiques d'arrière-plan"** ou **"Background graphics"** → **COCHER**
   - ❌ **"En-têtes et pieds de page"** → **DÉCOCHER** (pour masquer l'URL du fichier)
4. **Sélectionnez "Enregistrer au format PDF"** comme destination
5. **Cliquez sur "Enregistrer"**

**⚠️ NOTE IMPORTANTE :** Pour éviter que l'URL du fichier (`file:///C:/Users/...`) apparaisse dans le PDF, assurez-vous de **DÉCOCHER** l'option "En-têtes et pieds de page" dans les paramètres d'impression.

### 🔥 Mozilla Firefox

1. **Ouvrez le fichier HTML** dans Firefox
2. **Appuyez sur `Ctrl + P`** (ou `Cmd + P` sur Mac)
3. **Dans les paramètres d'impression, configurez :**
   - ✅ **"Graphiques d'arrière-plan"** ou **"Background graphics"** → **COCHER**
   - ❌ **"En-têtes et pieds de page"** → **DÉCOCHER** (pour masquer l'URL)
4. **Sélectionnez "Enregistrer au format PDF"**
5. **Cliquez sur "Enregistrer"**

### 🍎 Safari (Mac)

1. **Ouvrez le fichier HTML** dans Safari
2. **Appuyez sur `Cmd + P`**
3. **En bas à gauche, cliquez sur "PDF"** → **"Enregistrer au format PDF"**
4. **Avant d'enregistrer, vérifiez dans "Aperçu"** que les couleurs sont visibles

### ⚙️ Paramètres Recommandés

- **Format :** PDF
- **Taille :** A4
- **Marges :** Par défaut ou normales
- **Échelle :** 100%
- **Orientation :** Portrait (pour les deux documents)
- **Graphiques d'arrière-plan :** ✅ COCHER
- **En-têtes et pieds de page :** ❌ DÉCOCHER (pour masquer l'URL)

### 🎨 Vérification

Après l'impression, vérifiez que :
- ✅ Les en-têtes colorés (vert #00A896) sont visibles
- ✅ Les tableaux avec fonds colorés sont corrects
- ✅ Les badges et encadrés colorés sont visibles
- ✅ Le texte est lisible et bien formaté
- ✅ **AUCUNE URL de fichier local n'apparaît** (comme `file:///C:/Users/...`)
- ✅ **Pas d'en-têtes ou pieds de page automatiques du navigateur**

### 💡 Astuce Pro

Pour une meilleure qualité :
- Utilisez **Google Chrome** qui gère le mieux les couleurs d'arrière-plan
- Vérifiez l'aperçu avant d'enregistrer
- Si les couleurs ne s'affichent pas, utilisez **Microsoft Edge** qui a également un excellent support

### ❌ Problème Persistant ?

Si malgré ces instructions les couleurs n'apparaissent toujours pas :

1. **Vérifiez les paramètres système d'impression**
2. **Essayez avec un autre navigateur** (Chrome ou Edge recommandés)
3. **Utilisez un outil en ligne** comme :
   - [html2pdf.com](https://html2pdf.com)
   - [weasyprint.org](https://weasyprint.org)

### 📝 Fichiers Concernés

- `TRIGEST_FICHE_DESCRIPTIVE.html` - Fiche descriptive complète
- `cotation.html` - Cotation professionnelle

Les deux fichiers ont été optimisés pour l'impression avec les règles CSS `print-color-adjust: exact` qui forcent l'affichage des couleurs.

