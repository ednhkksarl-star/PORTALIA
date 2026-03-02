# 🏷️ Renommer le Projet Vercel pour obtenir trigest.vercel.app

## 📋 Option 1 : Via Dashboard Vercel (Recommandé)

1. **Allez sur** : https://vercel.com/dashboard
2. **Trouvez votre projet** `frontend`
3. **Cliquez sur le projet** pour l'ouvrir
4. **Allez dans Settings** (Paramètres)
5. **Section "General"** → **Project Name**
6. **Changez le nom** de `frontend` à `trigest`
7. **Cliquez sur Save**

Après cela, votre URL sera : `https://trigest.vercel.app`

## 📋 Option 2 : Via CLI (si disponible)

```bash
cd frontend
vercel project rename frontend trigest
```

Puis redéployez :
```bash
vercel --prod --yes
```

## 📋 Option 3 : Créer un Nouveau Projet

1. **Supprimez le dossier .vercel** :
   ```bash
   cd frontend
   rmdir /s /q .vercel
   ```

2. **Déployez avec le nom souhaité** :
   ```bash
   vercel --prod --yes
   ```
   
   Quand il demande le nom du projet, répondez : `trigest`

## ✅ Après Renommage

Votre URL de production sera :
- **https://trigest.vercel.app** ✅

## 🔗 Note

- L'ancienne URL (`frontend-xxx-xxx.vercel.app`) continuera de fonctionner
- Mais l'URL principale sera `trigest.vercel.app`
- Vous pouvez configurer un domaine personnalisé plus tard dans Settings → Domains

