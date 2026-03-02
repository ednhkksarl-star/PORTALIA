# Script PowerShell pour créer la base de données IdTrack
$ErrorActionPreference = "Stop"

$MYSQL_PATH = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Creation de la base de donnees IdTrack" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path $MYSQL_PATH)) {
    Write-Host "ERREUR: MySQL n'a pas ete trouve!" -ForegroundColor Red
    exit 1
}

Write-Host "MySQL trouve: $MYSQL_PATH" -ForegroundColor Green
Write-Host ""

# Demander le mot de passe root
$rootPassword = Read-Host "Entrez le mot de passe root MySQL" -AsSecureString
$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($rootPassword)
$plainPassword = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)

Write-Host ""
Write-Host "Creation de la base de donnees..." -ForegroundColor Yellow

# Commandes SQL
$commands = @"
CREATE DATABASE IF NOT EXISTS idtrack_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'espoir_bombeke'@'localhost' IDENTIFIED BY 'Toggle@2025';
GRANT ALL PRIVILEGES ON idtrack_db.* TO 'espoir_bombeke'@'localhost';
GRANT CREATE ON *.* TO 'espoir_bombeke'@'localhost';
FLUSH PRIVILEGES;
SELECT 'Base de donnees idtrack_db creee avec succes!' AS Message;
SELECT 'Utilisateur espoir_bombeke cree avec succes!' AS Message;
"@

# Créer un fichier temporaire
$tempFile = [System.IO.Path]::GetTempFileName() + ".sql"
$commands | Out-File -FilePath $tempFile -Encoding UTF8 -NoNewline

try {
    # Exécuter MySQL
    $process = Start-Process -FilePath $MYSQL_PATH -ArgumentList "-u","root","--password=$plainPassword","--default-character-set=utf8mb4" -RedirectStandardInput $tempFile -RedirectStandardOutput "output.txt" -RedirectStandardError "error.txt" -Wait -NoNewWindow -PassThru
    
    # Nettoyer le mot de passe de la mémoire
    $plainPassword = $null
    [System.GC]::Collect()
    
    if ($process.ExitCode -eq 0) {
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
        
        if (Test-Path "output.txt") {
            Get-Content "output.txt" | Write-Host -ForegroundColor Green
        }
    } else {
        Write-Host ""
        Write-Host "ERREUR lors de la creation!" -ForegroundColor Red
        if (Test-Path "error.txt") {
            Get-Content "error.txt" | Write-Host -ForegroundColor Red
        }
    }
} catch {
    Write-Host ""
    Write-Host "ERREUR: $($_.Exception.Message)" -ForegroundColor Red
} finally {
    # Nettoyer
    Remove-Item $tempFile -ErrorAction SilentlyContinue
    Remove-Item "output.txt" -ErrorAction SilentlyContinue
    Remove-Item "error.txt" -ErrorAction SilentlyContinue
}

Write-Host ""
Read-Host "Appuyez sur Entree pour continuer"

