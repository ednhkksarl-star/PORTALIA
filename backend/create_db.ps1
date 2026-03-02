# Script PowerShell pour créer la base de données IdTrack
# Ce script va créer la base de données et l'utilisateur

$MYSQL_PATH = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Creation de la base de donnees IdTrack" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Vérifier que MySQL existe
if (-not (Test-Path $MYSQL_PATH)) {
    Write-Host "ERREUR: MySQL n'a pas ete trouve a: $MYSQL_PATH" -ForegroundColor Red
    exit 1
}

Write-Host "MySQL trouve: $MYSQL_PATH" -ForegroundColor Green
Write-Host ""

# Demander le mot de passe root
$securePassword = Read-Host "Entrez le mot de passe root MySQL" -AsSecureString
$password = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword))

Write-Host ""
Write-Host "Creation de la base de donnees..." -ForegroundColor Yellow

# Créer le script SQL temporaire
$sqlScript = @"
-- Créer la base de données
CREATE DATABASE IF NOT EXISTS idtrack_db 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Créer l'utilisateur
CREATE USER IF NOT EXISTS 'espoir_bombeke'@'localhost' IDENTIFIED BY 'Toggle@2025';

-- Accorder les privilèges
GRANT ALL PRIVILEGES ON idtrack_db.* TO 'espoir_bombeke'@'localhost';
GRANT CREATE ON *.* TO 'espoir_bombeke'@'localhost';

-- Appliquer les changements
FLUSH PRIVILEGES;

-- Messages de confirmation
SELECT 'Base de donnees idtrack_db creee avec succes!' AS Message;
SELECT 'Utilisateur espoir_bombeke cree avec succes!' AS Message;
SELECT 'Tous les privileges ont ete accordes!' AS Message;
"@

# Sauvegarder le script dans un fichier temporaire
$tempFile = [System.IO.Path]::GetTempFileName()
$sqlScript | Out-File -FilePath $tempFile -Encoding UTF8

try {
    # Exécuter le script SQL
    $result = & $MYSQL_PATH -u root -p$password -e "source $tempFile" 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "========================================" -ForegroundColor Green
        Write-Host "Base de donnees creee avec succes!" -ForegroundColor Green
        Write-Host "========================================" -ForegroundColor Green
        Write-Host ""
        Write-Host "Identifiants de connexion:" -ForegroundColor Cyan
        Write-Host "  - Utilisateur: espoir_bombeke" -ForegroundColor White
        Write-Host "  - Mot de passe: Toggle@2025" -ForegroundColor White
        Write-Host "  - Base de donnees: idtrack_db" -ForegroundColor White
        Write-Host "  - Hote: localhost" -ForegroundColor White
        Write-Host "  - Port: 3306" -ForegroundColor White
        Write-Host ""
        Write-Host "Vous pouvez maintenant vous connecter dans DBeaver!" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "ERREUR lors de l'execution du script SQL" -ForegroundColor Red
        Write-Host $result -ForegroundColor Red
    }
} catch {
    Write-Host ""
    Write-Host "ERREUR: $($_.Exception.Message)" -ForegroundColor Red
} finally {
    # Supprimer le fichier temporaire
    if (Test-Path $tempFile) {
        Remove-Item $tempFile -Force
    }
}

Write-Host ""
Write-Host "Appuyez sur une touche pour continuer..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

