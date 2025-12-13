import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { z } from 'zod';

// Schéma de validation pour les événements Teams
const TeamsEventSchema = z.object({
  eventType: z.enum(['created', 'updated', 'deleted']),
  meeting: z.object({
    id: z.string(),
    subject: z.string(),
    organizer: z.object({
      emailAddress: z.object({
        name: z.string().optional(),
        address: z.string().email(),
      }),
    }),
    start: z.object({
      dateTime: z.string(),
      timeZone: z.string(),
    }),
    end: z.object({
      dateTime: z.string(),
      timeZone: z.string(),
    }),
    joinUrl: z.string().url().optional(),
  }),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validation des données reçues
    const validatedData = TeamsEventSchema.parse(body);
    const { eventType, meeting } = validatedData;

    // Conversion des dates
    const startTime = new Date(meeting.start.dateTime);
    const endTime = new Date(meeting.end.dateTime);

    switch (eventType) {
      case 'created':
      case 'updated':
        // Upsert de l'événement de réunion
        const meetingEvent = await db.meetingEvent.upsert({
          where: {
            teamsMeetingId: meeting.id,
          },
          update: {
            subject: meeting.subject,
            organizerEmail: meeting.organizer.emailAddress.address,
            startTime,
            endTime,
            joinUrl: meeting.joinUrl || '',
            status: 'SCHEDULED',
          },
          create: {
            teamsMeetingId: meeting.id,
            subject: meeting.subject,
            organizerEmail: meeting.organizer.emailAddress.address,
            startTime,
            endTime,
            joinUrl: meeting.joinUrl || '',
            status: 'SCHEDULED',
          },
        });

        console.log(`Réunion ${eventType}: ${meeting.subject} (${meeting.id})`);
        
        return NextResponse.json({
          success: true,
          message: `Réunion ${eventType} avec succès`,
          meetingEvent,
        });

      case 'deleted':
        // Marquer la réunion comme annulée
        const deletedEvent = await db.meetingEvent.update({
          where: {
            teamsMeetingId: meeting.id,
          },
          data: {
            status: 'CANCELLED',
          },
        });

        console.log(`Réunion supprimée: ${meeting.subject} (${meeting.id})`);

        return NextResponse.json({
          success: true,
          message: 'Réunion marquée comme annulée',
          meetingEvent: deletedEvent,
        });

      default:
        return NextResponse.json(
          { error: 'Type d\'événement non supporté' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Erreur lors du traitement du webhook Teams:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Données invalides', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Erreur interne du serveur' },
      { status: 500 }
    );
  }
}

// Endpoint pour la validation du webhook (Microsoft Graph)
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const validationToken = searchParams.get('validationtoken');

  if (validationToken) {
    // Microsoft Graph envoie un token de validation
    return new NextResponse(validationToken, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain',
      },
    });
  }

  return NextResponse.json(
    { error: 'Token de validation manquant' },
    { status: 400 }
  );
}