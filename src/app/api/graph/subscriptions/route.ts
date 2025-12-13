import { NextRequest, NextResponse } from 'next/server';
import { MicrosoftGraphService } from '@/lib/microsoft-graph';

export async function POST(request: NextRequest) {
  try {
    const { webhookUrl } = await request.json();

    if (!webhookUrl) {
      return NextResponse.json(
        { error: 'URL du webhook requise' },
        { status: 400 }
      );
    }

    // Obtenir le token d'accès
    const accessToken = await MicrosoftGraphService.getAccessToken();
    
    // Créer le service Graph
    const graphService = new MicrosoftGraphService(accessToken);
    
    // S'abonner aux événements de calendrier
    const subscription = await graphService.subscribeToCalendarEvents(webhookUrl);

    return NextResponse.json({
      success: true,
      message: 'Abonnement créé avec succès',
      subscription,
    });
  } catch (error) {
    console.error('Erreur lors de la création de l\'abonnement:', error);
    return NextResponse.json(
      { 
        error: 'Erreur lors de la création de l\'abonnement',
        details: error instanceof Error ? error.message : 'Erreur inconnue'
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Obtenir le token d'accès
    const accessToken = await MicrosoftGraphService.getAccessToken();
    
    // Créer le service Graph
    const graphService = new MicrosoftGraphService(accessToken);
    
    // Obtenir les réunions à venir
    const meetings = await graphService.getUpcomingMeetings();

    return NextResponse.json({
      success: true,
      meetings,
      count: meetings.length,
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des réunions:', error);
    return NextResponse.json(
      { 
        error: 'Erreur lors de la récupération des réunions',
        details: error instanceof Error ? error.message : 'Erreur inconnue'
      },
      { status: 500 }
    );
  }
}