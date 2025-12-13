# 🚀 Guide de Test - Bot Microsoft Teams "Copileo"

## ✅ Configuration terminée !

Vos identifiants Microsoft Graph API ont été configurés avec succès :
- **Bot Email**: francoisdecise@outlook.com
- **Bot Name**: Copileo
- **Client ID**: aca15750-1014-494a-a0c3-bb2d619a564c

## 🧪 Tests immédiats

### 1. **Tester la connexion à Microsoft Graph API**

Ouvrez votre navigateur ou utilisez curl :

```bash
curl http://localhost:3000/api/graph/test
```

Ou visitez : http://localhost:3000/api/graph/test

**Résultat attendu :**
```json
{
  "success": true,
  "message": "Connexion à Microsoft Graph API réussie",
  "data": {
    "user": {
      "displayName": "François Decise",
      "email": "francoisdecise@outlook.com"
    },
    "upcomingMeetings": {
      "count": 0,
      "meetings": []
    }
  }
}
```

### 2. **Interface web**

Visitez : http://localhost:3000

- Tableau de bord avec statistiques
- Bouton "Exécuter Cron Job" pour tester manuellement
- Visualisation des sessions actives

### 3. **API de création de réunion (test)**

```bash
curl -X POST http://localhost:3000/api/teams/meetings \
  -H "Content-Type: application/json" \
  -d '{
    "teamsMeetingId": "test-meeting-001",
    "subject": "Réunion de test - Copileo",
    "organizerEmail": "francoisdecise@outlook.com",
    "startTime": "2024-01-01T10:00:00",
    "endTime": "2024-01-01T11:00:00",
    "joinUrl": "https://teams.microsoft.com/l/meetup-join/test"
  }'
```

## 🌐 Configuration pour webhooks (Production)

Pour que Microsoft Teams puisse envoyer des événements, vous avez besoin d'une URL HTTPS.

### Option 1 : ngrok (Tests locaux)

1. **Installer ngrok** :
   ```bash
   npm install -g ngrok
   # Ou télécharger depuis https://ngrok.com/download
   ```

2. **Démarrer ngrok** :
   ```bash
   ngrok http 3000
   ```

3. **Copier l'URL HTTPS** fournie par ngrok (ex: `https://abc123.ngrok.io`)

4. **Mettre à jour le webhook** :
   ```bash
   curl -X POST http://localhost:3000/api/graph/subscriptions \
     -H "Content-Type: application/json" \
     -d '{
       "webhookUrl": "https://votre-url-ngrok.io/api/teams/webhook"
     }'
   ```

### Option 2 : Domaine personnalisé

Si vous avez un domaine, configurez :
```env
WEBHOOK_URL="https://votre-domaine.com/api/teams/webhook"
```

## 📋 Étapes suivantes

### 1. **Vérifier la connexion**
```bash
curl http://localhost:3000/api/graph/test
```

### 2. **Démarrer le service cron** (arrière-plan)
```bash
cd mini-services/cron-service
npm run dev
```

### 3. **Tester l'interface**
- Visitez http://localhost:3000
- Cliquez sur "Exécuter Cron Job"
- Vérifiez les logs dans le terminal

### 4. **Créer un abonnement webhook** (avec ngrok)
```bash
# Remplacer avec votre URL ngrok
curl -X POST http://localhost:3000/api/graph/subscriptions \
  -H "Content-Type: application/json" \
  -d '{
    "webhookUrl": "https://votre-url-ngrok.io/api/teams/webhook"
  }'
```

## 🔍 Logs à surveiller

Dans le terminal Next.js, cherchez :
- `✅ Token d'accès obtenu avec succès`
- `🤖 Bot rejoint la réunion`
- `📅 X réunion(s) à venir trouvée(s)`
- `🔄 X session(s) active(s) vérifiée(s)`

## ❓ Problèmes courants

### "Token d'accès invalide"
- Vérifiez que les identifiants sont corrects
- Assurez-vous que le client secret n'a pas expiré

### "Permission refusée"
- Vérifiez que l'application Azure a les permissions requises :
  - `Calendars.Read`
  - `Calendars.ReadWrite`
  - `OnlineMeetings.ReadWrite`

### "Webhook invalide"
- L'URL doit être HTTPS
- L'URL doit être accessible publiquement

## 🎯 Objectif de test

1. ✅ Connexion à Graph API
2. ✅ Création de réunions de test
3. ✅ Exécution du cron job
4. ✅ Interface web fonctionnelle
5. 🔄 Configuration webhook (ngrok)

**Commencez par le test de connexion Graph API !** 🚀