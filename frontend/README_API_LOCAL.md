# 🔧 Tester les API Localement

## Problème

Les routes `/api/*` ne sont disponibles que :
- En production sur Vercel
- En développement local avec `vercel dev`

## Solution

### Option 1 : Utiliser Vercel Dev (Recommandé)

Pour tester localement avec les Serverless Functions :

```bash
cd frontend
npm install -g vercel
vercel dev
```

Cela démarre un serveur qui simule Vercel localement et toutes les routes `/api/*` fonctionneront.

### Option 2 : Modifier les URLs en développement

Si vous voulez tester sans `vercel dev`, modifiez temporairement les URLs dans le code pour pointer vers votre backend Express local (si vous en avez un).

### Option 3 : Déployer sur Vercel Preview

Déployez sur Vercel et testez avec l'URL de preview :
```bash
cd frontend
vercel
```

## En Production

Une fois déployé sur Vercel, toutes les routes `/api/*` fonctionnent automatiquement.

## Vérification

Pour vérifier que les routes API fonctionnent :
- Production : `https://trigest.vercel.app/api/health`
- Local avec vercel dev : `http://localhost:3000/api/health`

