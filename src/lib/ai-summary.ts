import ZAI from 'z-ai-web-dev-sdk';

export interface SummaryRequest {
  transcript: string;
  meetingSubject: string;
  participants: number;
  duration?: number; // en minutes
}

export interface SummaryResponse {
  summary: string;
  keyPoints: string[];
  actionItems: string[];
  decisions: string[];
  nextSteps: string[];
  processingTime: number;
}

export class AISummaryService {
  private zai: ZAI | null = null;

  private async initializeZAI(): Promise<ZAI> {
    if (!this.zai) {
      this.zai = await ZAI.create();
    }
    return this.zai;
  }

  async generateSummary(request: SummaryRequest): Promise<SummaryResponse> {
    try {
      const startTime = Date.now();
      const zai = await this.initializeZAI();

      console.log(`🤖 Génération du résumé IA pour: ${request.meetingSubject}`);

      const prompt = `En tant qu'assistant IA expert en analyse de réunions, veuillez analyser la transcription suivante et générer un résumé structuré.

**Sujet de la réunion:** ${request.meetingSubject}
**Nombre de participants:** ${request.participants}
${request.duration ? `**Durée:** ${request.duration} minutes` : ''}

**Transcription:**
${request.transcript}

Veuillez générer une réponse au format JSON avec la structure suivante:
{
  "summary": "Résumé concis de la réunion en 3-4 phrases",
  "keyPoints": ["Point clé 1", "Point clé 2", "Point clé 3"],
  "actionItems": ["Action 1 avec responsable si possible", "Action 2 avec responsable si possible"],
  "decisions": ["Décision 1", "Décision 2"],
  "nextSteps": ["Prochaine étape 1", "Prochaine étape 2"]
}

Le résumé doit être:
- Professionnel et clair
- En français
- Axé sur les résultats et décisions
- Inclure les actions concrètes à entreprendre
- Mettre en évidence les points importants`;

      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Vous êtes un assistant IA expert en analyse de réunions professionnelles. Vous générez des résumés structurés et exploitables.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1500,
      });

      const processingTime = Date.now() - startTime;
      const responseText = completion.choices[0]?.message?.content || '';

      console.log(`✅ Résumé IA généré en ${processingTime}ms`);

      // Essayer de parser la réponse JSON
      try {
        const parsedResponse = JSON.parse(responseText);
        return {
          ...parsedResponse,
          processingTime
        };
      } catch (parseError) {
        console.warn('⚠️ La réponse de l\'IA n\'est pas au format JSON, utilisation du texte brut');
        
        // Si le parsing échoue, créer une réponse structurée à partir du texte
        return {
          summary: responseText.substring(0, 500),
          keyPoints: [],
          actionItems: [],
          decisions: [],
          nextSteps: [],
          processingTime
        };
      }

    } catch (error) {
      console.error('❌ Erreur lors de la génération du résumé IA:', error);
      
      // Retourner une réponse par défaut en cas d'erreur
      return {
        summary: 'Résumé non disponible - erreur lors du traitement',
        keyPoints: [],
        actionItems: [],
        decisions: [],
        nextSteps: [],
        processingTime: 0
      };
    }
  }

  async generateQuickSummary(transcript: string): Promise<string> {
    try {
      const zai = await this.initializeZAI();

      const prompt = `Générez un résumé concis (maximum 200 mots) de la transcription de réunion suivante:

${transcript.substring(0, 4000)}${transcript.length > 4000 ? '...' : ''}

Le résumé doit être en français et capturer les points essentiels de la discussion.`;

      const completion = await zai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Vous êtes un assistant IA spécialisé dans la création de résumés de réunions.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.3,
        max_tokens: 300,
      });

      return completion.choices[0]?.message?.content || 'Résumé non disponible';
    } catch (error) {
      console.error('❌ Erreur lors de la génération du résumé rapide:', error);
      return 'Résumé non disponible - erreur lors du traitement';
    }
  }

  // Méthode pour valider la qualité de la transcription
  validateTranscription(transcript: string): {
    isValid: boolean;
    issues: string[];
    wordCount: number;
  } {
    const issues: string[] = [];
    const wordCount = transcript.split(/\s+/).length;

    if (wordCount < 50) {
      issues.push('Transcription trop courte (moins de 50 mots)');
    }

    if (wordCount > 10000) {
      issues.push('Transcription très longue (plus de 10 000 mots)');
    }

    // Vérifier si la transcription contient des caractères inhabituels
    const unusualChars = /[^\w\s\.,\?\!;\:\-\(\)\[\]\{\}"'\/\\@#$%^&*+=<>~`|]/g;
    const matches = transcript.match(unusualChars);
    if (matches && matches.length > transcript.length * 0.1) {
      issues.push('La transcription contient de nombreux caractères inhabituels');
    }

    return {
      isValid: issues.length === 0,
      issues,
      wordCount
    };
  }
}