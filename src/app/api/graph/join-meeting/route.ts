import { NextRequest, NextResponse } from 'next/server';
import { MicrosoftGraphService } from '@/lib/microsoft-graph';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { meetingId } = await request.json();

    if (!meetingId) {
      return NextResponse.json(
        { error: 'ID de réunion requis' },
        { status: 400 }
      );
    }

    // Obtenir le token d'accès
    const accessToken = await MicrosoftGraphService.getAccessToken();
    
    // Créer le service Graph
    const graphService = new MicrosoftGraphService(accessToken);
    
    // Rejoindre la réunion
    const result = await graphService.joinTeamsMeeting(meetingId);

    if (result.success) {
      // Créer une session de bot
      const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const session = await db.botSession.create({
        data: {
          sessionId,
          meetingEventId: meetingId,
          status: 'JOINING',
          startTime: new Date(),
        },
      });

      // Mettre à jour le statut de la réunion
      await db.meetingEvent.update({
        where: {
          id: meetingId,
        },
        data: {
          status: 'JOINED',
        },
      });

      return NextResponse.json({
        success: true,
        message: 'Bot ajouté à la réunion avec succès',
        session,
        joinUrl: result.joinUrl,
      });
    } else {
      throw new Error('Échec de la jonction de la réunion');
    }
  } catch (error) {
    console.error('Erreur lors de l\'ajout du bot à la réunion:', error);
    return NextResponse.json(
      { 
        error: 'Erreur lors de l\'ajout du bot à la réunion',
        details: error instanceof Error ? error.message : 'Erreur inconnue'
      },
      { status: 500 }
    );
  }
}