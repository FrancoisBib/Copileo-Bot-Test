import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET - Récupérer toutes les réunions ou une réunion spécifique
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const meetingId = searchParams.get('id');
    const status = searchParams.get('status');
    const upcoming = searchParams.get('upcoming');

    if (meetingId) {
      // Récupérer une réunion spécifique
      const meeting = await db.meetingEvent.findUnique({
        where: {
          id: meetingId,
        },
        include: {
          botSessions: true,
          user: true,
        },
      });

      if (!meeting) {
        return NextResponse.json(
          { error: 'Réunion non trouvée' },
          { status: 404 }
        );
      }

      return NextResponse.json({ meeting });
    }

    // Construire la clause where
    let whereClause: any = {};

    if (status) {
      whereClause.status = status;
    }

    if (upcoming === 'true') {
      whereClause.startTime = {
        gte: new Date(),
      };
      whereClause.status = 'SCHEDULED';
    }

    // Récupérer toutes les réunions avec filtres
    const meetings = await db.meetingEvent.findMany({
      where: whereClause,
      include: {
        botSessions: true,
        user: true,
      },
      orderBy: {
        startTime: 'asc',
      },
    });

    return NextResponse.json({ meetings });
  } catch (error) {
    console.error('Erreur lors de la récupération des réunions:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// POST - Créer une nouvelle réunion manuellement
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      teamsMeetingId,
      subject,
      organizerEmail,
      startTime,
      endTime,
      joinUrl,
    } = body;

    // Validation basique
    if (!teamsMeetingId || !subject || !organizerEmail || !startTime || !endTime) {
      return NextResponse.json(
        { error: 'Champs obligatoires manquants' },
        { status: 400 }
      );
    }

    // Vérifier si la réunion existe déjà
    const existingMeeting = await db.meetingEvent.findUnique({
      where: {
        teamsMeetingId,
      },
    });

    if (existingMeeting) {
      return NextResponse.json(
        { error: 'Cette réunion existe déjà' },
        { status: 409 }
      );
    }

    // Créer la réunion
    const meeting = await db.meetingEvent.create({
      data: {
        teamsMeetingId,
        subject,
        organizerEmail,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        joinUrl: joinUrl || '',
        status: 'SCHEDULED',
      },
    });

    console.log(`Nouvelle réunion créée: ${subject} (${teamsMeetingId})`);

    return NextResponse.json({
      success: true,
      message: 'Réunion créée avec succès',
      meeting,
    });
  } catch (error) {
    console.error('Erreur lors de la création de la réunion:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// PUT - Mettre à jour une réunion
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'ID de réunion requis' },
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

    const meeting = await db.meetingEvent.update({
      where: {
        id,
      },
      data: updateData,
    });

    console.log(`Réunion mise à jour: ${meeting.subject} (${meeting.id})`);

    return NextResponse.json({
      success: true,
      message: 'Réunion mise à jour avec succès',
      meeting,
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour de la réunion:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// DELETE - Supprimer une réunion
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'ID de réunion requis' },
        { status: 400 }
      );
    }

    // Marquer la réunion comme annulée au lieu de la supprimer
    const meeting = await db.meetingEvent.update({
      where: {
        id,
      },
      data: {
        status: 'CANCELLED',
      },
    });

    console.log(`Réunion annulée: ${meeting.subject} (${meeting.id})`);

    return NextResponse.json({
      success: true,
      message: 'Réunion annulée avec succès',
      meeting,
    });
  } catch (error) {
    console.error('Erreur lors de l\'annulation de la réunion:', error);
    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}