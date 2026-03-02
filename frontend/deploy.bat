@echo off
echo ========================================
echo   Deploiement Vercel - TriGest
echo ========================================
echo.

REM Supprimer l'ancienne configuration si elle existe
if exist .vercel (
    echo Suppression de l'ancienne configuration...
    rmdir /s /q .vercel
)

echo.
echo Etape 1: Deploiement Preview (creation du projet)
echo ----------------------------------------
echo.
echo Repondez aux questions suivantes:
echo - Set up and deploy? Y
echo - Which scope? (selectionnez votre compte)
echo - Link to existing project? N (premiere fois)
echo - Project name? trigest
echo - Directory? ./
echo.
pause
vercel

echo.
echo ========================================
echo.
echo Etape 2: Configuration des variables d'environnement
echo ----------------------------------------
echo.
echo Vous devez maintenant configurer les variables d'environnement.
echo.
echo Option 1: Via le Dashboard Vercel (recommandé)
echo   1. Allez sur https://vercel.com/dashboard
echo   2. Selectionnez votre projet
echo   3. Settings ^> Environment Variables
echo   4. Ajoutez les variables suivantes:
echo      - SUPABASE_URL
echo      - SUPABASE_ANON_KEY
echo      - SUPABASE_SERVICE_ROLE_KEY
echo      - ADMIN_PASSWORD
echo      - DB_ENCRYPTION_KEY
echo.
echo Option 2: Via CLI (interactif)
echo   vercel env add SUPABASE_URL
echo   vercel env add SUPABASE_ANON_KEY
echo   vercel env add SUPABASE_SERVICE_ROLE_KEY
echo   vercel env add ADMIN_PASSWORD
echo   vercel env add DB_ENCRYPTION_KEY
echo.
pause

echo.
echo Etape 3: Deploiement en Production
echo ----------------------------------------
echo.
pause
vercel --prod

echo.
echo ========================================
echo Deploiement termine!
echo ========================================
pause

