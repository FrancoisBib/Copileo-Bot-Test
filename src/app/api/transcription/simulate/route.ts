import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId } = body;

    if (!sessionId) {
      return NextResponse.json(
        { error: 'Session ID requis' },
        { status: 400 }
      );
    }

    // Récupérer la session du bot
    const session = await db.botSession.findUnique({
      where: {
        sessionId,
      },
      include: {
        meetingEvent: true,
      },
    });

    if (!session) {
      return NextResponse.json(
        { error: 'Session non trouvée' },
        { status: 404 }
      );
    }

    // Simuler une transcription de réunion
    const simulatedTranscript = `
Réunion: ${session.meetingEvent?.subject || 'Réunion Teams'}
Date: ${new Date().toLocaleString('fr-FR')}
Participants: ${session.participants} personnes

--- Début de la transcription ---

[10:00] Organisateur: Bonjour à tous et bienvenue à cette réunion. Merci de vous joindre à nous aujourd'hui.

[10:01] Participant 1: Bonjour ! Merci pour l'invitation.

[10:01] Participant 2: Bonjour à tous. Prêts à discuter du projet ?

[10:02] Organisateur: Oui, tout à fait. L'ordre du jour aujourd'hui comprend :
1. Revue des actions précédentes
2. Nouveaux développements du projet
3. Prochaines étapes et planning
4. Questions diverses

[10:03] Participant 1: Concernant les actions précédentes, j'ai terminé la documentation technique. Elle est disponible sur le partage.

[10:04] Participant 2: Excellent travail ! Je l'ai parcourue hier, c'est très complet. J'ai quelques suggestions mineures.

[10:05] Organisateur: Parfait. Pour les nouveaux développements, où en sommes-nous ?

[10:06] Participant 1: Nous avons avancé sur l'intégration API. 80% des fonctionnalités sont implémentées.

[10:07] Participant 2: Côté frontend, nous avons finalisé le design responsive. Les tests utilisateurs sont prévus la semaine prochaine.

[10:08] Organisateur: Super ! Quelles sont les prochaines étapes ?

[10:09] Participant 1: Il nous reste à finaliser les tests d'intégration et déployer en environnement de staging.

[10:10] Participant 2: Je propose de planifier une revue de code demain après-midi.

[10:11] Organisateur: Excellente idée. Je vais envoyer une invitation pour demain 14h.

[10:12] Participant 1: D'accord pour moi. Je préparerai la démo.

[10:13] Participant 2: Parfait. Y a-t-il d'autres points à discuter ?

[10:14] Organisateur: Non, je pense que nous avons tout couvert. Merci à tous pour votre excellent travail.

[10:15] Participant 1: Merci à vous ! À demain.

[10:15] Participant 2: Au revoir et bonne journée !

--- Fin de la transcription ---
`;

    // Envoyer la transcription au endpoint de traitement
    const response = await fetch(`${request.nextUrl.origin}/api/transcription/receive`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sessionId,
        transcript: simulatedTranscript,
      }),
    });

    const result = await response.json();

    return NextResponse.json({
      success: true,
      message: 'Transcription simulée générée et envoyée avec succès',
      data: {
        sessionId,
        transcriptLength: simulatedTranscript.length,
        wordCount: simulatedTranscript.split(/\s+/).length,
        processingResult: result,
      },
    });
  } catch (error) {
    console.error('❌ Erreur lors de la simulation de transcription:', error);
    return NextResponse.json(
      { 
        error: 'Erreur lors de la simulation de transcription',
        details: error instanceof Error ? error.message : 'Erreur inconnue'
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      // Lister toutes les sessions avec transcriptions
      const sessions = await db.botSession.findMany({
        where: {
          transcript: {
            not: null,
          },
        },
        include: {
          meetingEvent: true,
        },
        orderBy: {
          updatedAt: 'desc', // Utiliser updatedAt à la place de transcriptionReceivedAt
        },
      });

      return NextResponse.json({
        success: true,
        data: {
          sessions: sessions.map(session => ({
            sessionId: session.sessionId,
            meetingSubject: session.meetingEvent?.subject,
            // transcriptionReceivedAt: session.transcriptionReceivedAt, // Sera activé quand le schéma sera correct
            // summaryGeneratedAt: session.summaryGeneratedAt, // Sera activé quand le schéma sera correct
            hasSummary: !!session.summary,
            wordCount: session.transcript ? session.transcript.split(/\s+/).length : 0,
          })),
        },
      });
    }

    // Récupérer une session spécifique
    const session = await db.botSession.findUnique({
      where: {
        sessionId,
      },
      include: {
        meetingEvent: true,
      },
    });

    if (!session) {
      return NextResponse.json(
        { error: 'Session non trouvée' },
        { status: 404 }
      );
    }

    // Parser le résumé s'il existe
    let summaryData = null;
    if (session.summary) {
      try {
        summaryData = JSON.parse(session.summary);
      } catch (parseError) {
        summaryData = { summary: session.summary };
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        sessionId: session.sessionId,
        meeting: session.meetingEvent,
        transcript: session.transcript,
        summary: summaryData,
        // transcriptionReceivedAt: session.transcriptionReceivedAt, // Sera activé quand le schéma sera correct
        // summaryGeneratedAt: session.summaryGeneratedAt, // Sera activé quand le schéma sera correct
        wordCount: session.transcript ? session.transcript.split(/\s+/).length : 0,
        hasTranscript: !!session.transcript,
        hasSummary: !!session.summary,
      },
    });
  } catch (error) {
    console.error('❌ Erreur lors de la récupération des transcriptions:', error);
    return NextResponse.json(
      { 
        error: 'Erreur lors de la récupération des transcriptions',
        details: error instanceof Error ? error.message : 'Erreur inconnue'
      },
      { status: 500 }
    );
  }
}