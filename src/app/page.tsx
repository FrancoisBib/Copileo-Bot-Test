'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Calendar, Clock, Users, Video, Bot, Activity, CheckCircle, XCircle, AlertCircle, FileText, Brain, Play, Eye } from 'lucide-react';

interface MeetingEvent {
  id: string;
  teamsMeetingId: string;
  subject: string;
  organizerEmail: string;
  startTime: string;
  endTime: string;
  joinUrl: string;
  status: 'SCHEDULED' | 'JOINED' | 'COMPLETED' | 'CANCELLED' | 'ERROR';
  createdAt: string;
  botSessions?: BotSession[];
}

interface BotSession {
  id: string;
  sessionId: string;
  meetingEventId?: string;
  status: 'WAITING' | 'JOINING' | 'ACTIVE' | 'LEAVING' | 'COMPLETED' | 'ERROR';
  startTime?: string;
  endTime?: string;
  participants: number;
  recordingUrl?: string;
  transcript?: string;
  summary?: string;
  transcriptionReceivedAt?: string;
  summaryGeneratedAt?: string;
  createdAt: string;
  meetingEvent?: MeetingEvent;
}

interface CronStatus {
  status: string;
  cronInterval: string;
  statistics: {
    upcomingMeetings: number;
    activeSessions: number;
    totalMeetings: number;
    completedMeetings: number;
  };
  timestamp: string;
}

export default function Home() {
  const [meetings, setMeetings] = useState<MeetingEvent[]>([]);
  const [sessions, setSessions] = useState<BotSession[]>([]);
  const [transcriptions, setTranscriptions] = useState<any[]>([]);
  const [selectedTranscription, setSelectedTranscription] = useState<any>(null);
  const [cronStatus, setCronStatus] = useState<CronStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  // Charger les données depuis l'API
  const fetchData = async () => {
    try {
      const [meetingsRes, sessionsRes, cronRes, transcriptionsRes] = await Promise.all([
        fetch('/api/teams/meetings?upcoming=true'),
        fetch('/api/bot/sessions?active=true'),
        fetch('/api/cron/check-meetings'),
        fetch('/api/transcription/simulate')
      ]);

      const meetingsData = await meetingsRes.json();
      const sessionsData = await sessionsRes.json();
      const cronData = await cronRes.json();
      const transcriptionsData = await transcriptionsRes.json();

      setMeetings(meetingsData.meetings || []);
      setSessions(sessionsData.sessions || []);
      setCronStatus(cronData);
      setTranscriptions(transcriptionsData.data?.sessions || []);
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
    } finally {
      setLoading(false);
    }
  };

  // Rafraîchir les données
  const refreshData = () => {
    setLoading(true);
    fetchData();
  };

  // Exécuter manuellement le cron job
  const runCronJob = async () => {
    try {
      const response = await fetch('/api/cron/check-meetings', {
        method: 'POST',
      });
      const result = await response.json();
      
      if (result.success) {
        console.log('Cron job exécuté manuellement avec succès');
        refreshData();
      } else {
        console.error('Erreur lors de l\'exécution du cron job:', result.error);
      }
    } catch (error) {
      console.error('Erreur lors de l\'exécution du cron job:', error);
    }
  };

  // Tester la connexion à Microsoft Graph API
  const testGraphConnection = async () => {
    try {
      const response = await fetch('/api/graph/test');
      const result = await response.json();
      
      if (result.success) {
        console.log('Connexion à Graph API réussie:', result.data);
        alert(`✅ Connexion réussie!\n\nUtilisateur: ${result.data.user.displayName}\nEmail: ${result.data.user.email}\nRéunions à venir: ${result.data.upcomingMeetings.count}`);
      } else {
        console.error('Erreur de connexion à Graph API:', result.error);
        alert(`❌ Erreur de connexion: ${result.error}\n\nDétails: ${result.details}`);
      }
    } catch (error) {
      console.error('Erreur lors du test de connexion:', error);
      alert('❌ Erreur lors du test de connexion');
    }
  };

  // Simuler une transcription pour une session
  const simulateTranscription = async (sessionId: string) => {
    try {
      const response = await fetch('/api/transcription/simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId,
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        console.log('Transcription simulée avec succès:', result.data);
        alert(`✅ Transcription simulée!\n\nSession: ${sessionId}\nMots: ${result.data.wordCount}\nLongueur: ${result.data.transcriptLength} caractères`);
        refreshData(); // Rafraîchir les données
      } else {
        console.error('Erreur lors de la simulation de transcription:', result.error);
        alert(`❌ Erreur: ${result.error}`);
      }
    } catch (error) {
      console.error('Erreur lors de la simulation de transcription:', error);
      alert('❌ Erreur lors de la simulation de transcription');
    }
  };

  // Voir les détails d'une transcription
  const viewTranscriptionDetails = async (sessionId: string) => {
    try {
      const response = await fetch(`/api/transcription/simulate?sessionId=${sessionId}`);
      const result = await response.json();
      
      if (result.success) {
        setSelectedTranscription(result.data);
      } else {
        console.error('Erreur lors de la récupération de la transcription:', result.error);
        alert(`❌ Erreur: ${result.error}`);
      }
    } catch (error) {
      console.error('Erreur lors de la récupération de la transcription:', error);
      alert('❌ Erreur lors de la récupération de la transcription');
    }
  };

  useEffect(() => {
    fetchData();
    
    // Rafraîchir les données toutes les 30 secondes
    const interval = setInterval(fetchData, 30000);
    
    return () => clearInterval(interval);
  }, []);

  // Fonction pour obtenir la couleur du statut
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SCHEDULED':
      case 'WAITING':
        return 'bg-yellow-100 text-yellow-800';
      case 'JOINED':
      case 'JOINING':
        return 'bg-blue-100 text-blue-800';
      case 'ACTIVE':
        return 'bg-green-100 text-green-800';
      case 'COMPLETED':
        return 'bg-gray-100 text-gray-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      case 'ERROR':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Fonction pour formater la date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('fr-FR');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* En-tête */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Bot Microsoft Teams</h1>
          <p className="text-muted-foreground">
            Gestion automatique des réunions Teams
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={testGraphConnection} variant="outline">
            Test Graph API
          </Button>
          <Button onClick={refreshData} variant="outline">
            Rafraîchir
          </Button>
          <Button onClick={runCronJob}>
            Exécuter Cron Job
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="dashboard">Tableau de bord</TabsTrigger>
          <TabsTrigger value="meetings">Réunions</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="transcriptions">Transcriptions</TabsTrigger>
          <TabsTrigger value="settings">Configuration</TabsTrigger>
        </TabsList>

        {/* Tableau de bord */}
        <TabsContent value="dashboard" className="space-y-6">
          {/* Statistiques */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Réunions à venir</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{cronStatus?.statistics.upcomingMeetings || 0}</div>
                <p className="text-xs text-muted-foreground">
                  Dans les 2 prochaines minutes
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Sessions actives</CardTitle>
                <Bot className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{cronStatus?.statistics.activeSessions || 0}</div>
                <p className="text-xs text-muted-foreground">
                  Bots actuellement en réunion
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total réunions</CardTitle>
                <Video className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{cronStatus?.statistics.totalMeetings || 0}</div>
                <p className="text-xs text-muted-foreground">
                  Depuis le début
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Réunions terminées</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{cronStatus?.statistics.completedMeetings || 0}</div>
                <p className="text-xs text-muted-foreground">
                  Avec succès
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Sessions actives */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Sessions actives
              </CardTitle>
              <CardDescription>
                Bots actuellement dans des réunions Teams
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sessions.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Aucune session active actuellement
                </p>
              ) : (
                <div className="space-y-4">
                  {sessions.map((session) => (
                    <div key={session.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Bot className="h-8 w-8 text-primary" />
                        <div>
                          <p className="font-medium">{session.sessionId}</p>
                          <p className="text-sm text-muted-foreground">
                            {session.meetingEvent?.subject || 'Réunion inconnue'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusColor(session.status)}>
                          {session.status}
                        </Badge>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Users className="h-4 w-4" />
                          {session.participants}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Réunions */}
        <TabsContent value="meetings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Réunions à venir</CardTitle>
              <CardDescription>
                Réunions programmées que le bot rejoindra automatiquement
              </CardDescription>
            </CardHeader>
            <CardContent>
              {meetings.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  Aucune réunion à venir
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sujet</TableHead>
                      <TableHead>Organisateur</TableHead>
                      <TableHead>Début</TableHead>
                      <TableHead>Fin</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {meetings.map((meeting) => (
                      <TableRow key={meeting.id}>
                        <TableCell className="font-medium">{meeting.subject}</TableCell>
                        <TableCell>{meeting.organizerEmail}</TableCell>
                        <TableCell>{formatDate(meeting.startTime)}</TableCell>
                        <TableCell>{formatDate(meeting.endTime)}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(meeting.status)}>
                            {meeting.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm">
                            Voir détails
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sessions */}
        <TabsContent value="sessions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Historique des sessions</CardTitle>
              <CardDescription>
                Toutes les sessions du bot, actives et terminées
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-center text-muted-foreground py-8">
                Fonctionnalité bientôt disponible
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Transcriptions */}
        <TabsContent value="transcriptions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Transcriptions et Résumés IA
              </CardTitle>
              <CardDescription>
                Historique des transcriptions avec résumés générés par intelligence artificielle
              </CardDescription>
            </CardHeader>
            <CardContent>
              {transcriptions.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">
                    Aucune transcription disponible
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Les transcriptions apparaîtront ici après la fin des réunions
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {transcriptions.map((transcription) => (
                    <div key={transcription.sessionId} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <h4 className="font-medium">{transcription.meetingSubject}</h4>
                          <p className="text-sm text-muted-foreground">
                            Session: {transcription.sessionId}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={transcription.hasSummary ? "default" : "secondary"}>
                            {transcription.hasSummary ? "Résumé IA" : "Transcription"}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {transcription.wordCount} mots
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                        <span>📅 {formatDate(transcription.updatedAt)}</span>
                        {transcription.hasSummary && (
                          <span>🤖 Résumé IA disponible</span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => viewTranscriptionDetails(transcription.sessionId)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              Voir détails
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl max-h-[80vh]">
                            <DialogHeader>
                              <DialogTitle className="flex items-center gap-2">
                                <FileText className="h-5 w-5" />
                                Détails de la transcription
                              </DialogTitle>
                              <DialogDescription>
                                {selectedTranscription?.meetingSubject}
                              </DialogDescription>
                            </DialogHeader>
                            
                            {selectedTranscription && (
                              <div className="space-y-6">
                                {/* Transcription */}
                                <div>
                                  <h4 className="font-medium mb-2 flex items-center gap-2">
                                    <FileText className="h-4 w-4" />
                                    Transcription
                                  </h4>
                                  <ScrollArea className="h-40 w-full border rounded-md p-3">
                                    <pre className="text-sm whitespace-pre-wrap">
                                      {selectedTranscription.transcript}
                                    </pre>
                                  </ScrollArea>
                                </div>

                                {/* Résumé IA */}
                                {selectedTranscription.summary && (
                                  <div>
                                    <h4 className="font-medium mb-2 flex items-center gap-2">
                                      <Brain className="h-4 w-4" />
                                      Résumé généré par l'IA
                                    </h4>
                                    <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                                      {selectedTranscription.summary.summary && (
                                        <div>
                                          <h5 className="font-medium text-sm mb-1">Résumé</h5>
                                          <p className="text-sm">{selectedTranscription.summary.summary}</p>
                                        </div>
                                      )}
                                      
                                      {selectedTranscription.summary.keyPoints && selectedTranscription.summary.keyPoints.length > 0 && (
                                        <div>
                                          <h5 className="font-medium text-sm mb-1">Points clés</h5>
                                          <ul className="text-sm list-disc list-inside space-y-1">
                                            {selectedTranscription.summary.keyPoints.map((point: string, index: number) => (
                                              <li key={index}>{point}</li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}

                                      {selectedTranscription.summary.actionItems && selectedTranscription.summary.actionItems.length > 0 && (
                                        <div>
                                          <h5 className="font-medium text-sm mb-1">Actions à entreprendre</h5>
                                          <ul className="text-sm list-disc list-inside space-y-1">
                                            {selectedTranscription.summary.actionItems.map((action: string, index: number) => (
                                              <li key={index}>{action}</li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}

                                      {selectedTranscription.summary.decisions && selectedTranscription.summary.decisions.length > 0 && (
                                        <div>
                                          <h5 className="font-medium text-sm mb-1">Décisions prises</h5>
                                          <ul className="text-sm list-disc list-inside space-y-1">
                                            {selectedTranscription.summary.decisions.map((decision: string, index: number) => (
                                              <li key={index}>{decision}</li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}

                                      {selectedTranscription.summary.nextSteps && selectedTranscription.summary.nextSteps.length > 0 && (
                                        <div>
                                          <h5 className="font-medium text-sm mb-1">Prochaines étapes</h5>
                                          <ul className="text-sm list-disc list-inside space-y-1">
                                            {selectedTranscription.summary.nextSteps.map((step: string, index: number) => (
                                              <li key={index}>{step}</li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}

                                      <div className="text-xs text-muted-foreground pt-2 border-t">
                                        Temps de traitement: {selectedTranscription.summary.processingTime}ms
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>

                        {!transcription.hasTranscript && sessions.find(s => s.sessionId === transcription.sessionId) && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => simulateTranscription(transcription.sessionId)}
                          >
                            <Play className="h-4 w-4 mr-1" />
                            Simuler transcription
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Configuration */}
        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Configuration du bot</CardTitle>
              <CardDescription>
                Paramètres du cron job et du bot Teams
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Intervalle du cron job</p>
                  <p className="text-sm text-muted-foreground">
                    Vérification des réunions toutes les {cronStatus?.cronInterval || '2 minutes'}
                  </p>
                </div>
                <Badge variant="outline">Actif</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Dernière exécution</p>
                  <p className="text-sm text-muted-foreground">
                    {cronStatus ? formatDate(cronStatus.timestamp) : 'Jamais'}
                  </p>
                </div>
                <Button onClick={runCronJob} size="sm">
                  Exécuter maintenant
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}