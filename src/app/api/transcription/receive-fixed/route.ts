import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { AISummaryService } from '@/lib/ai-summary';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, transcript } = body;

    if (!sessionId || !transcript) {
      return NextResponse.json(
        { error: 'Session ID et transcript requis' },
        { status: 400 }
      );
    }

    console.log(`📝 Réception de la transcription pour la session: ${sessionId}`);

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

    // Valider la transcription
    const aiService = new AISummaryService();
    const validation = aiService.validateTranscription(transcript);

    if (!validation.isValid) {
      console.warn(`⚠️ Validation de la transcription échouée:`, validation.issues);
    }

    // Mettre à jour la session avec la transcription
    const updatedSession = await db.botSession.update({
      where: {
        id: session.id,
      },
      data: {
        transcript,
      },
    });

    console.log(`✅ Transcription stockée pour la session: ${sessionId}`);
    console.log(`📊 Mots: ${validation.wordCount}, Validité: ${validation.isValid}`);

    // Lancer la génération du résumé en arrière-plan (non bloquant)
    generateSummaryInBackground(session.id, transcript, session.meetingEvent?.subject || 'Réunion', session.participants);

    return NextResponse.json({
      success: true,
      message: 'Transcription reçue et stockée avec succès',
      data: {
        sessionId,
        wordCount: validation.wordCount,
        isValid: validation.isValid,
        issues: validation.issues,
        updatedAt: updatedSession.updatedAt,
      },
    });
  } catch (error) {
    console.error('❌ Erreur lors du traitement de la transcription:', error);
    return NextResponse.json(
      { 
        error: 'Erreur lors du traitement de la transcription',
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
      return NextResponse.json(
        { error: 'Session ID requis' },
        { status: 400 }
      );
    }

    // Récupérer la session avec transcription et résumé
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

    // Parser le résumé s'il existe (stocké dans le champ transcript séparé par un délimiteur)
    let summaryData = null;
    let transcriptText = session.transcript || '';
    
    if (transcriptText.includes('===SUMMARY_START===') && transcriptText.includes('===SUMMARY_END===')) {
      try {
        const summaryJson = transcriptText.split('===SUMMARY_START===')[1].split('===SUMMARY_END===')[0];
        summaryData = JSON.parse(summaryJson);
        transcriptText = transcriptText.split('===SUMMARY_START===')[0];
      } catch (parseError) {
        console.warn('⚠️ Erreur lors du parsing du résumé:', parseError);
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        sessionId: session.sessionId,
        transcript: transcriptText,
        summary: summaryData,
        updatedAt: session.updatedAt,
        meeting: session.meetingEvent,
      },
    });
  } catch (error) {
    console.error('❌ Erreur lors de la récupération de la transcription:', error);
    return NextResponse.json(
      { 
        error: 'Erreur lors de la récupération de la transcription',
        details: error instanceof Error ? error.message : 'Erreur inconnue'
      },
      { status: 500 }
    );
  }
}

// Fonction asynchrone pour générer le résumé en arrière-plan
async function generateSummaryInBackground(
  sessionId: string, 
  transcript: string, 
  meetingSubject: string, 
  participants: number
) {
  try {
    console.log(`🤖 Démarrage de la génération du résumé pour: ${sessionId}`);
    
    const aiService = new AISummaryService();
    const summaryResult = await aiService.generateSummary({
      transcript,
      meetingSubject,
      participants,
    });

    // Stocker le résumé dans le champ transcript avec un délimiteur
    const updatedTranscript = transcript + '\n===SUMMARY_START===\n' + JSON.stringify(summaryResult) + '\n===SUMMARY_END===\n';

    // Mettre à jour la session avec le résumé généré
    await db.botSession.update({
      where: {
        sessionId,
      },
      data: {
        transcript: updatedTranscript,
      },
    });

    console.log(`✅ Résumé généré et stocké pour: ${sessionId}`);
    console.log(`⏱️ Temps de traitement: ${summaryResult.processingTime}ms`);
    console.log(`📋 Points clés: ${summaryResult.keyPoints.length}`);
    console.log(`🎯 Actions: ${summaryResult.actionItems.length}`);
    
  } catch (error) {
    console.error(`❌ Erreur lors de la génération du résumé pour ${sessionId}:`, error);
    
    // Marquer l'erreur dans la base de données
    try {
      const errorSummary = {
        summary: 'Erreur lors de la génération du résumé',
        keyPoints: [],
        actionItems: [],
        decisions: [],
        nextSteps: [],
        processingTime: 0,
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      };

      const updatedTranscript = transcript + '\n===SUMMARY_START===\n' + JSON.stringify(errorSummary) + '\n===SUMMARY_END===\n';

      await db.botSession.update({
        where: {
          sessionId,
        },
        data: {
          transcript: updatedTranscript,
        },
      });
    } catch (dbError) {
      console.error('❌ Erreur lors de la mise à jour de la base de données:', dbError);
    }
  }
}