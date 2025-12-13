@echo off
echo 🚀 Script de test pour le bot Microsoft Teams 'Copileo'
echo ==================================================
echo.

REM Test 1: Connexion à Graph API
echo 1️⃣ Test de connexion à Microsoft Graph API...
curl -s http://localhost:3000/api/graph/test > temp_response.json

findstr "\"success\": true" temp_response.json >nul
if %errorlevel% equ 0 (
    echo ✅ Connexion à Graph API réussie
    for /f "tokens=2 delims=:," %%a in ('findstr "\"displayName\"" temp_response.json') do echo 📊 Utilisateur: %%~a
    for /f "tokens=2 delims=:," %%a in ('findstr "\"email\"" temp_response.json') do echo 📧 Email: %%~a
) else (
    echo ❌ Erreur de connexion à Graph API
    type temp_response.json
)

echo.

REM Test 2: Récupération des réunions
echo 2️⃣ Test de récupération des réunions...
curl -s http://localhost:3000/api/teams/meetings >nul
if %errorlevel% equ 0 (
    echo ✅ API réunions accessible
) else (
    echo ❌ API réunions inaccessible
)

echo.

REM Test 3: Cron job
echo 3️⃣ Test du cron job...
curl -s -X POST http://localhost:3000/api/cron/check-meetings > temp_cron.json

findstr "\"success\": true" temp_cron.json >nul
if %errorlevel% equ 0 (
    echo ✅ Cron job exécuté avec succès
    for /f "tokens=2 delims=:," %%a in ('findstr "\"upcomingMeetingsFound\"" temp_cron.json') do echo 📅 Réunions trouvées: %%~a
) else (
    echo ❌ Erreur lors de l'exécution du cron job
)

echo.

REM Test 4: Création d'une réunion de test
echo 4️⃣ Test de création d'une réunion...
curl -s -X POST http://localhost:3000/api/teams/meetings ^
  -H "Content-Type: application/json" ^
  -d "{\"teamsMeetingId\":\"test-meeting-%random%\",\"subject\":\"Réunion de test - Copileo\",\"organizerEmail\":\"francoisdecise@outlook.com\",\"startTime\":\"2024-01-01T10:00:00\",\"endTime\":\"2024-01-01T11:00:00\",\"joinUrl\":\"https://teams.microsoft.com/l/meetup-join/test\"}" > temp_create.json

findstr "\"success\": true" temp_create.json >nul
if %errorlevel% equ 0 (
    echo ✅ Réunion de test créée avec succès
    for /f "tokens=2 delims=:," %%a in ('findstr "\"id\"" temp_create.json') do echo 🆔 ID de la réunion: %%~a
) else (
    echo ❌ Erreur lors de la création de la réunion
)

REM Nettoyage
del temp_response.json temp_cron.json temp_create.json 2>nul

echo.
echo 🎯 Tests terminés !
echo 📱 Visitez http://localhost:3000 pour l'interface web
echo 📋 Consultez GUIDE-TEST.md pour plus d'informations

pause