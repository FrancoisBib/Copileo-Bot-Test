# Bot Microsoft Teams

Un bot complet pour Microsoft Teams capable de rejoindre automatiquement des réunions, gérer plusieurs sessions simultanées, et fournir une interface de gestion complète.

## 🚀 Fonctionnalités

### ✅ Fonctionnalités implémentées

- **🤖 Gestion multi-sessions** : Le bot peut rejoindre plusieurs réunions simultanément
- **📅 Intégration calendrier** : Reçoit les événements Teams via webhook
- **⏰ Cron job automatique** : Vérifie les réunions à venir toutes les 2 minutes
- **💾 Base de données SQLite** : Stockage persistant des réunions et sessions
- **🎯 Interface web complète** : Tableau de bord avec statistiques en temps réel
- **📊 Statistiques détaillées** : Suivi des réunions, sessions actives, etc.
- **🔄 Mises à jour en temps réel** : L'interface se rafraîchit automatiquement

### 📋 Architecture

```
├── src/app/api/                    # API Routes
│   ├── teams/
│   │   ├── webhook/               # Webhook Teams
│   │   └── meetings/              # Gestion réunions
│   ├── bot/
│   │   └── sessions/              # Gestion sessions bot
│   └── cron/
│       └── check-meetings/        # Cron job manuel
├── mini-services/
│   └── cron-service/              # Service cron autonome
├── prisma/
│   └── schema.prisma              # Schéma base de données
└── src/app/page.tsx               # Interface web
```

## 🛠️ Installation et démarrage

### 1. Configuration de la base de données

```bash
# Pousser le schéma Prisma vers SQLite
npm run db:push
```

### 2. Démarrage du service principal

```bash
# Le service Next.js démarre automatiquement
# L'interface est disponible sur http://localhost:3000
```

### 3. Démarrage du service cron (arrière-plan)

```bash
# Dans un terminal séparé
cd mini-services/cron-service
npm run dev
```

## 📡 Configuration Microsoft Teams

### Webhook Teams

Pour que le bot reçoive les événements de calendrier Teams, configurez un webhook :

1. **Endpoint webhook** : `https://votre-domaine.com/api/teams/webhook`
2. **Méthode** : POST
3. **Événements** : 
   - `created` : Nouvelle réunion créée
   - `updated` : Réunion modifiée
   - `deleted` : Réunion supprimée

### Format des données webhook

```json
{
  "eventType": "created",
  "meeting": {
    "id": "teams-meeting-id",
    "subject": "Sujet de la réunion",
    "organizer": {
      "emailAddress": {
        "name": "Nom Organisateur",
        "address": "email@exemple.com"
      }
    },
    "start": {
      "dateTime": "2024-01-01T10:00:00",
      "timeZone": "Europe/Paris"
    },
    "end": {
      "dateTime": "2024-01-01T11:00:00",
      "timeZone": "Europe/Paris"
    },
    "joinUrl": "https://teams.microsoft.com/..."
  }
}
```

## 🎯 Utilisation

### Interface web

1. **Tableau de bord** : Vue d'ensemble des statistiques et sessions actives
2. **Réunions** : Liste des réunions programmées et à venir
3. **Sessions** : Historique des sessions du bot
4. **Configuration** : Paramètres du cron job

### API endpoints

#### Réunions
- `GET /api/teams/meetings` : Lister les réunions
- `POST /api/teams/meetings` : Créer une réunion
- `PUT /api/teams/meetings` : Mettre à jour une réunion
- `DELETE /api/teams/meetings` : Supprimer une réunion

#### Sessions bot
- `GET /api/bot/sessions` : Lister les sessions
- `POST /api/bot/sessions` : Créer une session
- `PUT /api/bot/sessions` : Mettre à jour une session
- `DELETE /api/bot/sessions` : Terminer une session

#### Cron job
- `GET /api/cron/check-meetings` : Statut du cron
- `POST /api/cron/check-meetings` : Exécuter manuellement

## 🔧 Configuration

### Variables d'environnement

```env
DATABASE_URL="file:./db/custom.db"
```

### Personnalisation

Dans `mini-services/cron-service/index.ts` :

```typescript
const CRON_INTERVAL_MINUTES = 2; // Modifier l'intervalle de vérification
```

## 📊 Modèles de données

### MeetingEvent
- `teamsMeetingId` : ID unique Teams
- `subject` : Sujet de la réunion
- `organizerEmail` : Email de l'organisateur
- `startTime` / `endTime` : Horaires
- `joinUrl` : URL de jointure
- `status` : État (SCHEDULED, JOINED, COMPLETED, CANCELLED, ERROR)

### BotSession
- `sessionId` : ID unique de session
- `meetingEventId` : Réunion associée
- `status` : État (WAITING, JOINING, ACTIVE, LEAVING, COMPLETED, ERROR)
- `participants` : Nombre de participants
- `recordingUrl` : URL d'enregistrement
- `transcript` : Transcription

## 🚀 Déploiement

### Production

1. **Base de données** : Configurer Prisma avec PostgreSQL/MySQL
2. **Webhook** : Configurer HTTPS et domaine valide
3. **Service cron** : Utiliser systemd ou PM2 pour la production
4. **Monitoring** : Ajouter des logs et métriques

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 🔍 Monitoring

### Logs

Le service cron génère des logs structurés :
- `🤖` : Bot rejoint une réunion
- `✅` : Session active
- `📹` : Enregistrement généré
- `❌` : Erreurs

### Statistiques en temps réel

L'interface affiche :
- Réunions à venir (dans 2 minutes)
- Sessions actives
- Total des réunions
- Réunions terminées avec succès

## 🤝 Contribuer

1. Fork le projet
2. Créer une branche feature
3. Commit les changements
4. Push vers la branche
5. Ouvrir une Pull Request

## 📝 License

MIT License - voir le fichier LICENSE

---

**Note** : Ce projet utilise une simulation pour la connexion à Teams. Pour une utilisation en production, intégrez avec le SDK Microsoft Teams ou Graph API.