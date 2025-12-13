import cron from 'node-cron';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

// Charger les variables d'environnement
dotenv.config({ path: '../.env' });

const prisma = new PrismaClient();
const CRON_INTERVAL_MINUTES = 2;

// Simuler la connexion à une réunion Teams
async function joinTeamsMeeting(meeting: any) {
  try {
    // Simuler l'ID de session unique
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Créer une nouvelle session de bot
    const session = await prisma.botSession.create({
      data: {
        sessionId,
        meetingEventId: meeting.id,
        status: 'JOINING',
        startTime: new Date(),
      },
    });

    // Mettre à jour le statut de la réunion
    await prisma.meetingEvent.update({
      where: {
        id: meeting.id,
      },
      data: {
        status: 'JOINED',
      },
    });

    console.log(`[${new Date().toISOString()}] 🤖 Bot rejoint la réunion: ${meeting.subject} (Session: ${sessionId})`);

    // Simuler la connexion réussie après 2 secondes
    setTimeout(async () => {
      try {
        await prisma.botSession.update({
          where: {
            id: session.id,
          },
          data: {
            status: 'ACTIVE',
            participants: Math.floor(Math.random() * 20) + 1, // Simuler le nombre de participants
          },
        });

        console.log(`[${new Date().toISOString()}] ✅ Bot actif dans la réunion: ${meeting.subject} (Session: ${sessionId})`);

        // Simuler l'enregistrement et la transcription
        setTimeout(async () => {
          const recordingUrl = `https://example.com/recordings/${sessionId}.mp4`;
          const transcript = `Transcription de la réunion ${meeting.subject}...`;

          await prisma.botSession.update({
            where: {
              id: session.id,
            },
            data: {
              recordingUrl,
              transcript,
            },
          });

          console.log(`[${new Date().toISOString()}] 📹 Enregistrement et transcription générés pour: ${sessionId}`);
        }, 30000); // Après 30 secondes

      } catch (error) {
        console.error(`[${new Date().toISOString()}] ❌ Erreur lors de l'activation de la session ${sessionId}:`, error);
        
        // Marquer la session comme erreur
        await prisma.botSession.update({
          where: {
            id: session.id,
          },
          data: {
            status: 'ERROR',
          },
        });
      }
    }, 2000);

    return session;
  } catch (error) {
    console.error(`[${new Date().toISOString()}] ❌ Erreur lors de la connexion à la réunion ${meeting.subject}:`, error);
    throw error;
  }
}

// Fonction principale du cron job
async function checkUpcomingMeetings() {
  try {
    console.log(`[${new Date().toISOString()}] 🚀 Démarrage du cron job pour vérifier les réunions à venir...`);

    // Calculer l'heure limite (maintenant + 2 minutes)
    const now = new Date();
    const timeLimit = new Date(now.getTime() + CRON_INTERVAL_MINUTES * 60 * 1000);

    // Rechercher les réunions qui commencent dans les 2 prochaines minutes
    const upcomingMeetings = await prisma.meetingEvent.findMany({
      where: {
        startTime: {
          gte: now,
          lte: timeLimit,
        },
        status: 'SCHEDULED',
      },
      include: {
        botSessions: {
          where: {
            status: {
              in: ['WAITING', 'JOINING', 'ACTIVE'],
            },
          },
        },
      },
    });

    console.log(`[${new Date().toISOString()}] 📅 ${upcomingMeetings.length} réunion(s) à venir trouvée(s)`);

    const sessionsCreated = [];

    // Traiter chaque réunion à venir
    for (const meeting of upcomingMeetings) {
      // Vérifier si une session est déjà active pour cette réunion
      if (meeting.botSessions.length === 0) {
        try {
          console.log(`[${new Date().toISOString()}] 🎯 Lancement du bot pour la réunion: ${meeting.subject}`);
          const session = await joinTeamsMeeting(meeting);
          sessionsCreated.push(session);
        } catch (error) {
          console.error(`[${new Date().toISOString()}] ❌ Erreur lors du lancement du bot pour ${meeting.subject}:`, error);
          
          // Marquer la réunion comme en erreur
          await prisma.meetingEvent.update({
            where: {
              id: meeting.id,
            },
            data: {
              status: 'ERROR',
            },
          });
        }
      } else {
        console.log(`[${new Date().toISOString()}] ⏭️  Session déjà active pour: ${meeting.subject}`);
      }
    }

    // Vérifier les sessions actives qui doivent se terminer
    const activeSessions = await prisma.botSession.findMany({
      where: {
        status: 'ACTIVE',
      },
      include: {
        meetingEvent: true,
      },
    });

    console.log(`[${new Date().toISOString()}] 🔄 ${activeSessions.length} session(s) active(s) vérifiée(s)`);

    // Terminer les sessions dont les réunions sont terminées
    for (const session of activeSessions) {
      if (session.meetingEvent && session.meetingEvent.endTime < now) {
        try {
          await prisma.botSession.update({
            where: {
              id: session.id,
            },
            data: {
              status: 'COMPLETED',
              endTime: new Date(),
            },
          });

          await prisma.meetingEvent.update({
            where: {
              id: session.meetingEventId,
            },
            data: {
              status: 'COMPLETED',
            },
          });

          console.log(`[${new Date().toISOString()}] ✅ Session terminée: ${session.sessionId}`);
        } catch (error) {
          console.error(`[${new Date().toISOString()}] ❌ Erreur lors de la terminaison de la session ${session.sessionId}:`, error);
        }
      }
    }

    console.log(`[${new Date().toISOString()}] 🎉 Cron job terminé avec succès - ${sessionsCreated.length} session(s) créée(s)`);

  } catch (error) {
    console.error(`[${new Date().toISOString()}] ❌ Erreur lors de l'exécution du cron job:`, error);
  }
}

// Fonction pour afficher les statistiques
async function displayStatistics() {
  try {
    const now = new Date();
    const timeLimit = new Date(now.getTime() + CRON_INTERVAL_MINUTES * 60 * 1000);

    // Statistiques des réunions
    const upcomingMeetings = await prisma.meetingEvent.count({
      where: {
        startTime: {
          gte: now,
          lte: timeLimit,
        },
        status: 'SCHEDULED',
      },
    });

    const activeSessions = await prisma.botSession.count({
      where: {
        status: {
          in: ['JOINING', 'ACTIVE'],
        },
      },
    });

    const totalMeetings = await prisma.meetingEvent.count();
    const completedMeetings = await prisma.meetingEvent.count({
      where: {
        status: 'COMPLETED',
      },
    });

    console.log(`[${new Date().toISOString()}] 📊 Statistiques:`);
    console.log(`   - Réunions à venir (2 min): ${upcomingMeetings}`);
    console.log(`   - Sessions actives: ${activeSessions}`);
    console.log(`   - Total réunions: ${totalMeetings}`);
    console.log(`   - Réunions terminées: ${completedMeetings}`);
  } catch (error) {
    console.error(`[${new Date().toISOString()}] ❌ Erreur lors de la récupération des statistiques:`, error);
  }
}

// Démarrage du service
async function startCronService() {
  console.log(`[${new Date().toISOString()}] 🚀 Démarrage du service cron pour le bot Microsoft Teams...`);
  console.log(`[${new Date().toISOString()}) ⏰ Vérification toutes les ${CRON_INTERVAL_MINUTES} minute(s)`);

  // Exécuter immédiatement au démarrage
  await checkUpcomingMeetings();

  // Afficher les statistiques toutes les 5 minutes
  cron.schedule('*/5 * * * *', displayStatistics);

  // Exécuter le cron job toutes les 2 minutes
  cron.schedule(`*/${CRON_INTERVAL_MINUTES} * * * *`, checkUpcomingMeetings);

  console.log(`[${new Date().toISOString()}] ✅ Service cron démarré avec succès`);
}

// Gestion de l'arrêt propre
process.on('SIGINT', async () => {
  console.log(`[${new Date().toISOString()}] 🛑 Arrêt du service cron...`);
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log(`[${new Date().toISOString()}] 🛑 Arrêt du service cron...`);
  await prisma.$disconnect();
  process.exit(0);
});

// Démarrer le service
startCronService().catch((error) => {
  console.error(`[${new Date().toISOString()}] ❌ Erreur lors du démarrage du service cron:`, error);
  process.exit(1);
});