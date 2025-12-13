import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Configuration du cron job (exécuté toutes les 2 minutes)
const CRON_INTERVAL_MINUTES = 2;

// Simuler la connexion à une réunion Teams
async function joinTeamsMeeting(meeting: any) {
  try {
    // Simuler l'ID de session unique
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Créer une nouvelle session de bot
    const session = await db.botSession.create({
      data: {
        sessionId,
        meetingEventId: meeting.id,
        status: 'JOINING',
        startTime: new Date(),
      },
    });

    // Mettre à jour le statut de la réunion
    await db.meetingEvent.update({
      where: {
        id: meeting.id,
      },
      data: {
        status: 'JOINED',
      },
    });

    console.log(`Bot rejoint la réunion: ${meeting.subject} (Session: ${sessionId})`);

    // Simuler la connexion réussie après 2 secondes
    setTimeout(async () => {
      try {
        await db.botSession.update({
          where: {
            id: session.id,
          },
          data: {
            status: 'ACTIVE',
            participants: Math.floor(Math.random() * 20) + 1, // Simuler le nombre de participants
          },
        });

        console.log(`Bot actif dans la réunion: ${meeting.subject} (Session: ${sessionId})`);

        // Simuler l'enregistrement et la transcription
        setTimeout(async () => {
          const recordingUrl = `https://example.com/recordings/${sessionId}.mp4`;
          
          // Simuler la réception de la transcription après l'enregistrement
          setTimeout(async () => {
            try {
              console.log(`📝 Simulation de la transcription pour: ${sessionId}`);
              
              const transcriptionResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/transcription/simulate`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  sessionId,
                }),
              });

              if (transcriptionResponse.ok) {
                console.log(`✅ Transcription simulée avec succès pour: ${sessionId}`);
              } else {
                console.error(`❌ Erreur lors de la simulation de transcription pour: ${sessionId}`);
              }
            } catch (transcriptionError) {
              console.error(`❌ Erreur lors de la simulation de transcription:`, transcriptionError);
            }
          }, 5000); // 5 secondes après l'enregistrement

          await db.botSession.update({
            where: {
              id: session.id,
            },
            data: {
              recordingUrl,
            },
          });

          console.log(`📹 Enregistrement généré pour: ${sessionId}`);
        }, 30000); // Après 30 secondes

      } catch (error) {
        console.error(`Erreur lors de l'activation de la session ${sessionId}:`, error);
        
        // Marquer la session comme erreur
        await db.botSession.update({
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
    console.error(`Erreur lors de la connexion à la réunion ${meeting.subject}:`, error);
    throw error;
  }
}

// Fonction principale du cron job
export async function POST(request: NextRequest) {
  try {
    console.log('🤖 Démarrage du cron job pour vérifier les réunions à venir...');

    // Calculer l'heure limite (maintenant + 2 minutes)
    const now = new Date();
    const timeLimit = new Date(now.getTime() + CRON_INTERVAL_MINUTES * 60 * 1000);

    // Rechercher les réunions qui commencent dans les 2 prochaines minutes
    const upcomingMeetings = await db.meetingEvent.findMany({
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

    console.log(`📅 ${upcomingMeetings.length} réunion(s) à venir trouvée(s)`);

    const sessionsCreated = [];

    // Traiter chaque réunion à venir
    for (const meeting of upcomingMeetings) {
      // Vérifier si une session est déjà active pour cette réunion
      if (meeting.botSessions.length === 0) {
        try {
          console.log(`🚀 Lancement du bot pour la réunion: ${meeting.subject}`);
          const session = await joinTeamsMeeting(meeting);
          sessionsCreated.push(session);
        } catch (error) {
          console.error(`❌ Erreur lors du lancement du bot pour ${meeting.subject}:`, error);
          
          // Marquer la réunion comme en erreur
          await db.meetingEvent.update({
            where: {
              id: meeting.id,
            },
            data: {
              status: 'ERROR',
            },
          });
        }
      } else {
        console.log(`⏭️  Session déjà active pour: ${meeting.subject}`);
      }
    }

    // Vérifier les sessions actives qui doivent se terminer
    const activeSessions = await db.botSession.findMany({
      where: {
        status: 'ACTIVE',
      },
      include: {
        meetingEvent: true,
      },
    });

    console.log(`🔄 ${activeSessions.length} session(s) active(s) vérifiée(s)`);

    // Terminer les sessions dont les réunions sont terminées
    for (const session of activeSessions) {
      if (session.meetingEvent && session.meetingEvent.endTime < now) {
        try {
          await db.botSession.update({
            where: {
              id: session.id,
            },
            data: {
              status: 'COMPLETED',
              endTime: new Date(),
            },
          });

          await db.meetingEvent.update({
            where: {
              id: session.meetingEventId,
            },
            data: {
              status: 'COMPLETED',
            },
          });

          console.log(`✅ Session terminée: ${session.sessionId}`);
        } catch (error) {
          console.error(`❌ Erreur lors de la terminaison de la session ${session.sessionId}:`, error);
        }
      }
    }

    const response = {
      success: true,
      message: 'Cron job exécuté avec succès',
      data: {
        upcomingMeetingsFound: upcomingMeetings.length,
        sessionsCreated: sessionsCreated.length,
        activeSessionsChecked: activeSessions.length,
        timestamp: new Date().toISOString(),
      },
    };

    console.log('✅ Cron job terminé avec succès');
    return NextResponse.json(response);

  } catch (error) {
    console.error('❌ Erreur lors de l\'exécution du cron job:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Erreur lors de l\'exécution du cron job',
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

// GET - Endpoint pour vérifier le statut du cron job
export async function GET(request: NextRequest) {
  try {
    const now = new Date();
    const timeLimit = new Date(now.getTime() + CRON_INTERVAL_MINUTES * 60 * 1000);

    // Statistiques des réunions
    const upcomingMeetings = await db.meetingEvent.count({
      where: {
        startTime: {
          gte: now,
          lte: timeLimit,
        },
        status: 'SCHEDULED',
      },
    });

    const activeSessions = await db.botSession.count({
      where: {
        status: {
          in: ['JOINING', 'ACTIVE'],
        },
      },
    });

    const totalMeetings = await db.meetingEvent.count();
    const completedMeetings = await db.meetingEvent.count({
      where: {
        status: 'COMPLETED',
      },
    });

    return NextResponse.json({
      status: 'OK',
      cronInterval: `${CRON_INTERVAL_MINUTES} minutes`,
      statistics: {
        upcomingMeetings,
        activeSessions,
        totalMeetings,
        completedMeetings,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Erreur lors de la récupération du statut du cron job:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}