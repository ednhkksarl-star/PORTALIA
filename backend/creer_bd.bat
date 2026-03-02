@echo off
chcp 65001 >nul
echo ========================================
echo Création de la base de données IdTrack
echo ========================================
echo.

set "MYSQL_PATH=C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

if not exist "%MYSQL_PATH%" (
    echo ERREUR: MySQL n'a pas été trouvé!
    pause
    exit /b 1
)

echo MySQL trouvé: %MYSQL_PATH%
echo.
echo Le script va maintenant créer:
echo   - Base de données: idtrack_db
echo   - Utilisateur: espoir_bombeke
echo   - Mot de passe: Toggle@2025
echo.
echo Vous serez demandé d'entrer le mot de passe root MySQL
echo.

"%MYSQL_PATH%" -u root -p --default-character-set=utf8mb4 < "%~dp0create_database.sql"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo Base de données créée avec succès!
    echo ========================================
    echo.
    echo IDENTIFIANTS DE CONNEXION:
    echo   Utilisateur: espoir_bombeke
    echo   Mot de passe: Toggle@2025
    echo   Base de données: idtrack_db
    echo   Hôte: localhost
    echo   Port: 3306
    echo.
    echo Vous pouvez maintenant vous connecter dans DBeaver!
    echo.
) else (
    echo.
    echo ERREUR: Vérifiez votre mot de passe root MySQL
    echo.
)

pause

