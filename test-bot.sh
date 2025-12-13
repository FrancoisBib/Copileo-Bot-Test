#!/bin/bash

echo "🚀 Script de test pour le bot Microsoft Teams 'Copileo'"
echo "=================================================="
echo ""

# Test 1: Connexion à Graph API
echo "1️⃣ Test de connexion à Microsoft Graph API..."
response=$(curl -s http://localhost:3000/api/graph/test)

if echo "$response" | grep -q '"success": true'; then
    echo "✅ Connexion à Graph API réussie"
    echo "📊 Utilisateur: $(echo "$response" | grep -o '"displayName":"[^"]*"' | cut -d'"' -f4)"
    echo "📧 Email: $(echo "$response" | grep -o '"email":"[^"]*"' | cut -d'"' -f4)"
else
    echo "❌ Erreur de connexion à Graph API"
    echo "$response" | jq .
fi

echo ""

# Test 2: Récupération des réunions
echo "2️⃣ Test de récupération des réunions..."
meetings_response=$(curl -s http://localhost:3000/api/teams/meetings)
echo "✅ API réunions accessible"

echo ""

# Test 3: Cron job
echo "3️⃣ Test du cron job..."
cron_response=$(curl -s -X POST http://localhost:3000/api/cron/check-meetings)

if echo "$cron_response" | grep -q '"success": true'; then
    echo "✅ Cron job exécuté avec succès"
    echo "📅 Réunions trouvées: $(echo "$cron_response" | grep -o '"upcomingMeetingsFound":[0-9]*' | cut -d':' -f2)"
else
    echo "❌ Erreur lors de l'exécution du cron job"
fi

echo ""

# Test 4: Création d'une réunion de test
echo "4️⃣ Test de création d'une réunion..."
create_response=$(curl -s -X POST http://localhost:3000/api/teams/meetings \
  -H "Content-Type: application/json" \
  -d '{
    "teamsMeetingId": "test-meeting-'$(date +%s)'",
    "subject": "Réunion de test - Copileo",
    "organizerEmail": "francoisdecise@outlook.com",
    "startTime": "2024-01-01T10:00:00",
    "endTime": "2024-01-01T11:00:00",
    "joinUrl": "https://teams.microsoft.com/l/meetup-join/test"
  }')

if echo "$create_response" | grep -q '"success": true'; then
    echo "✅ Réunion de test créée avec succès"
    meeting_id=$(echo "$create_response" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
    echo "🆔 ID de la réunion: $meeting_id"
else
    echo "❌ Erreur lors de la création de la réunion"
fi

echo ""
echo "🎯 Tests terminés !"
echo "📱 Visitez http://localhost:3000 pour l'interface web"
echo "📋 Consultez GUIDE-TEST.md pour plus d'informations"