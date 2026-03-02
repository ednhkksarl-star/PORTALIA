@echo off
REM Script batch pour créer la base de données IdTrack
REM Ce script essaie de trouver MySQL et exécute le script SQL

echo ========================================
echo Creation de la base de donnees IdTrack
echo ========================================
echo.

REM Essayer de trouver MySQL dans les emplacements courants
set MYSQL_PATH=

REM Essayer MySQL dans Program Files
if exist "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" (
    set MYSQL_PATH=C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe
)

if exist "C:\Program Files\MySQL\MySQL Server 8.1\bin\mysql.exe" (
    set MYSQL_PATH=C:\Program Files\MySQL\MySQL Server 8.1\bin\mysql.exe
)

if exist "C:\Program Files (x86)\MySQL\MySQL Server 8.0\bin\mysql.exe" (
    set MYSQL_PATH=C:\Program Files (x86)\MySQL\MySQL Server 8.0\bin\mysql.exe
)

REM Essayer XAMPP
if exist "C:\xampp\mysql\bin\mysql.exe" (
    set MYSQL_PATH=C:\xampp\mysql\bin\mysql.exe
)

REM Essayer WAMP
if exist "C:\wamp64\bin\mysql\mysql8.0.xx\bin\mysql.exe" (
    set MYSQL_PATH=C:\wamp64\bin\mysql\mysql8.0.xx\bin\mysql.exe
)

if "%MYSQL_PATH%"=="" (
    echo ERREUR: MySQL n'a pas ete trouve dans les emplacements standards.
    echo.
    echo Veuillez executer manuellement le script SQL via DBeaver:
    echo 1. Ouvrez DBeaver
    echo 2. Connectez-vous a MySQL avec root
    echo 3. Ouvrez le fichier: backend\create_database.sql
    echo 4. Executez le script
    echo.
    pause
    exit /b 1
)

echo MySQL trouve: %MYSQL_PATH%
echo.

REM Demander les identifiants root
echo Veuillez entrer le mot de passe root MySQL:
set /p ROOT_PASSWORD=

echo.
echo Execution du script SQL...
echo.

"%MYSQL_PATH%" -u root -p%ROOT_PASSWORD% < create_database.sql

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo Base de donnees creee avec succes!
    echo ========================================
    echo.
    echo Identifiants de connexion:
    echo - Utilisateur: espoir_bombeke
    echo - Mot de passe: Toggle@2025
    echo - Base de donnees: idtrack_db
    echo.
) else (
    echo.
    echo ERREUR lors de la creation de la base de donnees.
    echo Verifiez vos identifiants root MySQL.
    echo.
)

pause

