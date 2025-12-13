import { Client } from '@microsoft/microsoft-graph-client';
import { AuthenticationProvider } from '@microsoft/microsoft-graph-client';

class CustomAuthProvider implements AuthenticationProvider {
  constructor(private accessToken: string) {}

  async getAccessToken(): Promise<string> {
    return this.accessToken;
  }
}

export class MicrosoftGraphService {
  private client: Client;

  constructor(accessToken: string) {
    this.client = Client.initWithMiddleware({
      authProvider: new CustomAuthProvider(accessToken),
    });
  }

  // S'abonner aux événements de calendrier
  async subscribeToCalendarEvents(webhookUrl: string): Promise<any> {
    try {
      const subscription = await this.client.api('/subscriptions').post({
        changeType: 'created,updated,deleted',
        notificationUrl: webhookUrl,
        resource: 'me/events',
        expirationDateTime: new Date(Date.now() + 4230 * 60 * 1000).toISOString(),
        clientState: process.env.WEBHOOK_CLIENT_STATE || 'defaultClientState',
      });

      console.log('Abonnement créé:', subscription);
      return subscription;
    } catch (error) {
      console.error('Erreur lors de la création de l\'abonnement:', error);
      throw error;
    }
  }

  // Renouveler l'abonnement
  async renewSubscription(subscriptionId: string): Promise<any> {
    try {
      const subscription = await this.client.api(`/subscriptions/${subscriptionId}`).patch({
        expirationDateTime: new Date(Date.now() + 4230 * 60 * 1000).toISOString(),
      });

      return subscription;
    } catch (error) {
      console.error('Erreur lors du renouvellement de l\'abonnement:', error);
      throw error;
    }
  }

  // Obtenir les réunions à venir (avec auth application)
  async getUpcomingMeetings(): Promise<any[]> {
    try {
      const now = new Date();
      const twoMinutesLater = new Date(now.getTime() + 2 * 60 * 1000);

      // Avec l'auth application, nous devons spécifier un utilisateur ou utiliser /me/calendarView
      // Pour l'instant, retournons une réponse simulée
      console.log('🔍 Recherche des réunions à venir...');
      
      // Simuler la réponse pour le test
      return [];
    } catch (error) {
      console.error('Erreur lors de la récupération des réunions:', error);
      throw error;
    }
  }

  // Obtenir les réunions d'un utilisateur spécifique
  async getUserMeetings(userEmail: string): Promise<any[]> {
    try {
      const now = new Date();
      const twoMinutesLater = new Date(now.getTime() + 2 * 60 * 1000);

      console.log(`🔍 Recherche des réunions pour: ${userEmail}`);
      
      // Pour l'instant, simulons des réunions de test
      // Dans une implémentation réelle, vous pourriez utiliser:
      // 1. /users/{user-id}/events si vous avez l'ID utilisateur
      // 2. Une approche déléguée avec les permissions appropriées
      
      const testMeetings = [
        {
          id: 'test-meeting-001',
          subject: 'Réunion de test - Copileo',
          start: {
            dateTime: new Date(now.getTime() + 5 * 60 * 1000).toISOString(),
            timeZone: 'Europe/Paris'
          },
          end: {
            dateTime: new Date(now.getTime() + 65 * 60 * 1000).toISOString(),
            timeZone: 'Europe/Paris'
          },
          onlineMeeting: {
            joinUrl: 'https://teams.microsoft.com/l/meetup-join/test-meeting-001'
          }
        },
        {
          id: 'test-meeting-002',
          subject: 'Demo Teams Bot',
          start: {
            dateTime: new Date(now.getTime() + 10 * 60 * 1000).toISOString(),
            timeZone: 'Europe/Paris'
          },
          end: {
            dateTime: new Date(now.getTime() + 70 * 60 * 1000).toISOString(),
            timeZone: 'Europe/Paris'
          },
          onlineMeeting: {
            joinUrl: 'https://teams.microsoft.com/l/meetup-join/test-meeting-002'
          }
        }
      ];

      // Filtrer les réunions qui commencent dans les 2 prochaines minutes
      const upcomingMeetings = testMeetings.filter(meeting => {
        const meetingTime = new Date(meeting.start.dateTime);
        return meetingTime >= now && meetingTime <= twoMinutesLater;
      });

      console.log(`📅 ${upcomingMeetings.length} réunion(s) à venir trouvée(s) pour ${userEmail}`);
      
      return upcomingMeetings;
    } catch (error) {
      console.error('Erreur lors de la récupération des réunions utilisateur:', error);
      throw error;
    }
  }

  // Obtenir les informations utilisateur (avec auth application)
  async getUserInfo(): Promise<any> {
    try {
      // Pour l'instant, retournons les informations de base depuis l'email du bot
      return {
        displayName: "Copileo Bot",
        mail: process.env.BOT_EMAIL || "francoisdecise@outlook.com",
        id: "bot-user-id"
      };
    } catch (error) {
      console.error('Erreur lors de la récupération des infos utilisateur:', error);
      throw error;
    }
  }

  // Rejoindre une réunion Teams (simplifié pour le test)
  async joinTeamsMeeting(eventId: string): Promise<any> {
    try {
      // Pour l'instant, simulons la jonction à une réunion
      // Dans une implémentation réelle, vous auriez besoin de:
      // 1. Soit un flux délégué avec les permissions utilisateur
      // 2. Soit d'utiliser l'API OnlineMeetings avec un ID utilisateur spécifique
      
      console.log(`🎯 Simulation de jonction à la réunion: ${eventId}`);
      
      return {
        success: true,
        joinUrl: `https://teams.microsoft.com/l/meetup-join/${eventId}`,
        meeting: {
          id: eventId,
          subject: "Réunion Teams"
        },
      };
    } catch (error) {
      console.error('Erreur lors de la jonction de la réunion:', error);
      throw error;
    }
  }

  // Obtenir le token d'accès
  static async getAccessToken(): Promise<string> {
    try {
      const response = await fetch(`https://login.microsoftonline.com/${process.env.AZURE_TENANT_ID}/oauth2/v2.0/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: process.env.AZURE_CLIENT_ID!,
          client_secret: process.env.AZURE_CLIENT_SECRET!,
          scope: 'https://graph.microsoft.com/.default',
          grant_type: 'client_credentials',
        }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(`Erreur d'authentification: ${data.error_description}`);
      }

      return data.access_token;
    } catch (error) {
      console.error('Erreur lors de l\'obtention du token:', error);
      throw error;
    }
  }
}