import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - Récupérer toutes les sessions du bot ou une session spécifique
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const sessionId = searchParams.get('id');
    const status = searchParams.get('status');
    const active = searchParams.get('active');

    if (sessionId) {
      // Récupérer une session spécifique
      const session = await db.botSession.findUnique({
        where: {
          id: sessionId,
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

      return NextResponse.json({ session });
    }

    // Construire la clause where
    let whereClause: any = {};

    if (status) {
      whereClause.status = status;
    }

    if (active === 'true') {
      whereClause.status = {
        in: ['JOINING', 'ACTIVE'],
      };
    }

    // Récupérer toutes les sessions avec filtres
    const sessions = await db.botSession.findMany({
      where: whereClause,
      include: {
        meetingEvent: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({ sessions });
  } catch (error) {
    console.error('Erreur lors de la récupération des sessions:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// POST - Créer une nouvelle session de bot
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { meetingEventId, sessionId } = body;

    if (!meetingEventId || !sessionId) {
      return NextResponse.json(
        { error: 'Champs obligatoires manquants' },
        { status: 400 }
      );
    }

    // Vérifier si la réunion existe
    const meetingEvent = await db.meetingEvent.findUnique({
      where: {
        id: meetingEventId,
      },
    });

    if (!meetingEvent) {
      return NextResponse.json(
        { error: 'Réunion non trouvée' },
        { status: 404 }
      );
    }

    // Vérifier si une session existe déjà pour cette réunion
    const existingSession = await db.botSession.findFirst({
      where: {
        meetingEventId,
        status: {
          in: ['WAITING', 'JOINING', 'ACTIVE'],
        },
      },
    });

    if (existingSession) {
      return NextResponse.json(
        { error: 'Une session est déjà active pour cette réunion' },
        { status: 409 }
      );
    }

    // Créer la session
    const session = await db.botSession.create({
      data: {
        sessionId,
        meetingEventId,
        status: 'WAITING',
      },
    });

    // Mettre à jour le statut de la réunion
    await db.meetingEvent.update({
      where: {
        id: meetingEventId,
      },
      data: {
        status: 'JOINED',
      },
    });

    console.log(`Nouvelle session de bot créée: ${sessionId} pour la réunion ${meetingEvent.subject}`);

    return NextResponse.json({
      success: true,
      message: 'Session créée avec succès',
      session,
    });
  } catch (error) {
    console.error('Erreur lors de la création de la session:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// PUT - Mettre à jour une session
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID de session requis' },
        { status: 400 }
      );
    }

    // Convertir les dates si présentes
    if (updateData.startTime) {
      updateData.startTime = new Date(updateData.startTime);
    }
    if (updateData.endTime) {
      updateData.endTime = new Date(updateData.endTime);
    }

    const session = await db.botSession.update({
      where: {
        id,
      },
      data: updateData,
      include: {
        meetingEvent: true,
      },
    });

    // Si la session est terminée, mettre à jour le statut de la réunion
    if (updateData.status === 'COMPLETED' && session.meetingEvent) {
      await db.meetingEvent.update({
        where: {
          id: session.meetingEventId,
        },
        data: {
          status: 'COMPLETED',
        },
      });
    }

    console.log(`Session de bot mise à jour: ${session.sessionId} -> ${updateData.status}`);

    return NextResponse.json({
      success: true,
      message: 'Session mise à jour avec succès',
      session,
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de la session:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// DELETE - Supprimer/terminer une session
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'ID de session requis' },
        { status: 400 }
      );
    }

    // Marquer la session comme terminée
    const session = await db.botSession.update({
      where: {
        id,
      },
      data: {
        status: 'COMPLETED',
        endTime: new Date(),
      },
      include: {
        meetingEvent: true,
      },
    });

    // Mettre à jour le statut de la réunion associée
    if (session.meetingEvent) {
      await db.meetingEvent.update({
        where: {
          id: session.meetingEventId,
        },
        data: {
          status: 'COMPLETED',
        },
      });
    }

    console.log(`Session de bot terminée: ${session.sessionId}`);

    return NextResponse.json({
      success: true,
      message: 'Session terminée avec succès',
      session,
    });
  } catch (error) {
    console.error('Erreur lors de la terminaison de la session:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}