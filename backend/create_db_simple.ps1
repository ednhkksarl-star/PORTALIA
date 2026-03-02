# Script PowerShell pour créer la base de données IdTrack
$MYSQL_PATH = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Creation de la base de donnees IdTrack" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Créer le script SQL
$sqlContent = @"
CREATE DATABASE IF NOT EXISTS idtrack_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'espoir_bombeke'@'localhost' IDENTIFIED BY 'Toggle@2025';
GRANT ALL PRIVILEGES ON idtrack_db.* TO 'espoir_bombeke'@'localhost';
GRANT CREATE ON *.* TO 'espoir_bombeke'@'localhost';
FLUSH PRIVILEGES;
SELECT 'Base de donnees idtrack_db creee avec succes!' AS Message;
SELECT 'Utilisateur espoir_bombeke cree avec succes!' AS Message;
"@

# Sauvegarder dans un fichier temporaire
$sqlFile = Join-Path $env:TEMP "create_idtrack_db.sql"
$sqlContent | Out-File -FilePath $sqlFile -Encoding UTF8 -NoNewline

Write-Host "MySQL trouve: $MYSQL_PATH" -ForegroundColor Green
Write-Host ""
Write-Host "Le script SQL a ete cree dans: $sqlFile" -ForegroundColor Yellow
Write-Host ""
Write-Host "Execution du script SQL..." -ForegroundColor Yellow
Write-Host "Vous serez demande d'entrer le mot de passe root MySQL" -ForegroundColor Yellow
Write-Host ""

# Exécuter MySQL avec le fichier SQL
& $MYSQL_PATH -u root -p --default-character-set=utf8mb4 < $sqlFile

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "Base de donnees creee avec succes!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "IDENTIFIANTS DE CONNEXION:" -ForegroundColor Cyan
    Write-Host "  Utilisateur: espoir_bombeke" -ForegroundColor White
    Write-Host "  Mot de passe: Toggle@2025" -ForegroundColor White
    Write-Host "  Base de donnees: idtrack_db" -ForegroundColor White
    Write-Host "  Hote: localhost" -ForegroundColor White
    Write-Host "  Port: 3306" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "ERREUR: Verifiez votre mot de passe root MySQL" -ForegroundColor Red
}

# Nettoyer
Remove-Item $sqlFile -ErrorAction SilentlyContinue

Write-Host ""
Read-Host "Appuyez sur Entree pour continuer"

