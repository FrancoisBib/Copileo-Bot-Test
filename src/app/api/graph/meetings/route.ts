import { NextRequest, NextResponse } from 'next/server';
import { MicrosoftGraphService } from '@/lib/microsoft-graph';

export async function POST(request: NextRequest) {
  try {
    const { userEmail } = await request.json();

    if (!userEmail) {
      return NextResponse.json(
        { error: 'Email utilisateur requis' },
        { status: 400 }
      );
    }

    // Obtenir le token d'accès
    const accessToken = await MicrosoftGraphService.getAccessToken();
    
    // Créer le service Graph
    const graphService = new MicrosoftGraphService(accessToken);
    
    // Obtenir les réunions de l'utilisateur spécifique
    const meetings = await graphService.getUserMeetings(userEmail);

    return NextResponse.json({
      success: true,
      meetings,
      count: meetings.length,
      userEmail,
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des réunions utilisateur:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Erreur lors de la récupération des réunions utilisateur',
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
    
    // Obtenir les réunions du bot par défaut
    const meetings = await graphService.getUserMeetings(process.env.BOT_EMAIL || "francoisdecise@outlook.com");

    return NextResponse.json({
      success: true,
      meetings,
      count: meetings.length,
      userEmail: process.env.BOT_EMAIL,
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des réunions:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Erreur lors de la récupération des réunions',
        details: error instanceof Error ? error.message : 'Erreur inconnue'
      },
      { status: 500 }
    );
  }
}