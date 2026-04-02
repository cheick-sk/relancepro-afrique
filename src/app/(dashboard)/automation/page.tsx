"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Activity,
  Bell,
  FileText,
  CreditCard,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Play,
  Pause,
  RefreshCw,
  ChevronRight,
  Zap,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

// =====================================================
// TYPES
// =====================================================

interface AutomationJob {
  id: string;
  name: string;
  description: string;
  status: "active" | "inactive" | "running";
  lastRun?: Date;
  nextRun?: Date;
  lastResult?: {
    success: boolean;
    processed: number;
    failed: number;
    duration: number;
  };
  schedule: string;
  icon: React.ReactNode;
}

interface AutomationLog {
  id: string;
  jobType: string;
  status: "success" | "failed" | "running";
  message: string;
  timestamp: Date;
  duration?: number;
  details?: Record<string, unknown>;
}

// =====================================================
// MOCK DATA (Replace with API calls in production)
// =====================================================

const mockJobs: AutomationJob[] = [
  {
    id: "auto_reminder",
    name: "Relances automatiques",
    description: "Envoie automatique des relances pour les créances en retard",
    status: "active",
    lastRun: new Date(Date.now() - 1000 * 60 * 30),
    nextRun: new Date(Date.now() + 1000 * 60 * 30),
    lastResult: { success: true, processed: 45, failed: 2, duration: 1234 },
    schedule: "Toutes les 30 minutes",
    icon: <Bell className="h-5 w-5" />,
  },
  {
    id: "daily_health_check",
    name: "Vérification santé système",
    description: "Vérification quotidienne de l'état du système",
    status: "active",
    lastRun: new Date(Date.now() - 1000 * 60 * 60 * 6),
    nextRun: new Date(Date.now() + 1000 * 60 * 60 * 18),
    lastResult: { success: true, processed: 5, failed: 0, duration: 500 },
    schedule: "Quotidien à 06:00",
    icon: <Activity className="h-5 w-5" />,
  },
  {
    id: "weekly_reports",
    name: "Rapports hebdomadaires",
    description: "Envoi des rapports hebdomadaires aux utilisateurs",
    status: "active",
    lastRun: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3),
    nextRun: new Date(Date.now() + 1000 * 60 * 60 * 24 * 4),
    lastResult: { success: true, processed: 125, failed: 3, duration: 45000 },
    schedule: "Lundi à 08:00",
    icon: <FileText className="h-5 w-5" />,
  },
  {
    id: "subscription_renewals",
    name: "Renouvellements d'abonnement",
    description: "Traitement des renouvellements et échecs de paiement",
    status: "active",
    lastRun: new Date(Date.now() - 1000 * 60 * 60 * 12),
    nextRun: new Date(Date.now() + 1000 * 60 * 60 * 12),
    lastResult: { success: true, processed: 50, failed: 5, duration: 8000 },
    schedule: "Quotidien à 00:00",
    icon: <CreditCard className="h-5 w-5" />,
  },
  {
    id: "onboarding",
    name: "Onboarding utilisateur",
    description: "Séquence d'emails d'onboarding pour les nouveaux utilisateurs",
    status: "active",
    lastRun: new Date(Date.now() - 1000 * 60 * 60 * 24),
    nextRun: new Date(Date.now() + 1000 * 60 * 60),
    lastResult: { success: true, processed: 15, failed: 0, duration: 3500 },
    schedule: "Quotidien à 09:00",
    icon: <Users className="h-5 w-5" />,
  },
  {
    id: "cleanup_sessions",
    name: "Nettoyage sessions",
    description: "Suppression des sessions expirées et anciennes notifications",
    status: "active",
    lastRun: new Date(Date.now() - 1000 * 60 * 60 * 24),
    nextRun: new Date(Date.now() + 1000 * 60 * 60 * 24),
    lastResult: { success: true, processed: 3, failed: 0, duration: 1200 },
    schedule: "Quotidien à 03:00",
    icon: <RefreshCw className="h-5 w-5" />,
  },
];

const mockLogs: AutomationLog[] = [
  {
    id: "1",
    jobType: "auto_reminder",
    status: "success",
    message: "45 relances envoyées avec succès",
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
    duration: 1234,
    details: { email: 30, whatsapp: 15 },
  },
  {
    id: "2",
    jobType: "daily_health_check",
    status: "success",
    message: "Système en bonne santé",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6),
    duration: 500,
  },
  {
    id: "3",
    jobType: "subscription_renewals",
    status: "failed",
    message: "5 tentatives de paiement échouées",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 12),
    duration: 8000,
  },
  {
    id: "4",
    jobType: "weekly_reports",
    status: "success",
    message: "125 rapports envoyés",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3),
    duration: 45000,
  },
];

// =====================================================
// COMPONENT
// =====================================================

export default function AutomationPage() {
  const [jobs, setJobs] = useState<AutomationJob[]>(mockJobs);
  const [logs, setLogs] = useState<AutomationLog[]>(mockLogs);
  const [loading, setLoading] = useState(false);
  const [selectedJob, setSelectedJob] = useState<string | null>(null);

  const toggleJobStatus = (jobId: string) => {
    setJobs(jobs.map(job => 
      job.id === jobId 
        ? { ...job, status: job.status === "active" ? "inactive" : "active" }
        : job
    ));
  };

  const runJobNow = async (jobId: string) => {
    setLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Update job status
    setJobs(jobs.map(job => 
      job.id === jobId 
        ? { ...job, status: "running" as const }
        : job
    ));
    
    // Simulate completion
    setTimeout(() => {
      setJobs(jobs.map(job => 
        job.id === jobId 
          ? { 
              ...job, 
              status: "active" as const,
              lastRun: new Date(),
              lastResult: { success: true, processed: Math.floor(Math.random() * 50), failed: 0, duration: Math.floor(Math.random() * 5000) }
            }
          : job
      ));
      setLoading(false);
    }, 3000);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-500">Actif</Badge>;
      case "inactive":
        return <Badge variant="secondary">Inactif</Badge>;
      case "running":
        return <Badge className="bg-blue-500">En cours...</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getLogStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "failed":
        return <XCircle className="h-4 w-4 text-red-500" />;
      case "running":
        return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Zap className="h-8 w-8 text-orange-500" />
            Automatisation
          </h1>
          <p className="text-muted-foreground">
            Gérez les tâches automatisées et surveillez leur exécution
          </p>
        </div>
        <Button variant="outline" onClick={() => window.location.reload()}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Actualiser
        </Button>
      </div>

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Jobs Actifs</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {jobs.filter(j => j.status === "active").length}
            </div>
            <p className="text-xs text-muted-foreground">
              sur {jobs.length} jobs configurés
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Dernières 24h</CardTitle>
            <Activity className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {logs.filter(l => Date.now() - l.timestamp.getTime() < 24 * 60 * 60 * 1000).length}
            </div>
            <p className="text-xs text-muted-foreground">
              exécutions
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taux de succès</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.round((logs.filter(l => l.status === "success").length / logs.length) * 100)}%
            </div>
            <p className="text-xs text-muted-foreground">
              cette semaine
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Erreurs</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">
              {logs.filter(l => l.status === "failed").length}
            </div>
            <p className="text-xs text-muted-foreground">
              depuis 7 jours
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="jobs" className="space-y-4">
        <TabsList>
          <TabsTrigger value="jobs">Jobs configurés</TabsTrigger>
          <TabsTrigger value="logs">Journaux d'exécution</TabsTrigger>
          <TabsTrigger value="settings">Configuration</TabsTrigger>
        </TabsList>

        <TabsContent value="jobs" className="space-y-4">
          <div className="grid gap-4">
            {jobs.map((job) => (
              <Card key={job.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-orange-100 rounded-lg text-orange-600">
                        {job.icon}
                      </div>
                      <div>
                        <CardTitle className="text-lg">{job.name}</CardTitle>
                        <CardDescription>{job.description}</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      {getStatusBadge(job.status)}
                      <Switch
                        checked={job.status === "active"}
                        onCheckedChange={() => toggleJobStatus(job.id)}
                        disabled={job.status === "running"}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-6 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>{job.schedule}</span>
                      </div>
                      {job.lastRun && (
                        <div>
                          Dernière exécution: {formatDistanceToNow(job.lastRun, { locale: fr, addSuffix: true })}
                        </div>
                      )}
                      {job.lastResult && (
                        <div className="flex items-center gap-2">
                          {job.lastResult.success ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500" />
                          )}
                          <span>
                            {job.lastResult.processed} traités, {job.lastResult.failed} échoués
                          </span>
                        </div>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => runJobNow(job.id)}
                      disabled={job.status !== "active" || loading}
                    >
                      {job.status === "running" ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          En cours...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-2" />
                          Exécuter maintenant
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Historique des exécutions</CardTitle>
              <CardDescription>
                Consultez les logs détaillés de chaque exécution
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px]">
                <div className="space-y-4">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-4 p-4 rounded-lg border hover:bg-muted/50 cursor-pointer"
                    >
                      <div className="mt-0.5">
                        {getLogStatusIcon(log.status)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium">{log.jobType}</p>
                          <span className="text-sm text-muted-foreground">
                            {formatDistanceToNow(log.timestamp, { locale: fr, addSuffix: true })}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {log.message}
                        </p>
                        {log.duration && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Durée: {(log.duration / 1000).toFixed(2)}s
                          </p>
                        )}
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuration globale</CardTitle>
              <CardDescription>
                Paramètres généraux pour les automatisations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="font-medium">Notifications d'erreur</p>
                  <p className="text-sm text-muted-foreground">
                    Recevoir une alerte quand un job échoue
                  </p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="font-medium">Rapport journalier</p>
                  <p className="text-sm text-muted-foreground">
                    Recevoir un résumé quotidien des exécutions
                  </p>
                </div>
                <Switch />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="font-medium">Mode maintenance</p>
                  <p className="text-sm text-muted-foreground">
                    Suspendre temporairement tous les jobs
                  </p>
                </div>
                <Switch />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="font-medium">Retry automatique</p>
                  <p className="text-sm text-muted-foreground">
                    Réessayer automatiquement les jobs échoués
                  </p>
                </div>
                <Switch defaultChecked />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Limites et seuils</CardTitle>
              <CardDescription>
                Configurez les seuils d'alerte pour les automatisations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nombre max de tentatives</label>
                  <input
                    type="number"
                    className="w-full p-2 border rounded-md"
                    defaultValue={3}
                    min={1}
                    max={10}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Délai entre tentatives (min)</label>
                  <input
                    type="number"
                    className="w-full p-2 border rounded-md"
                    defaultValue={5}
                    min={1}
                    max={60}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Jobs max simultanés</label>
                  <input
                    type="number"
                    className="w-full p-2 border rounded-md"
                    defaultValue={5}
                    min={1}
                    max={20}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Timeout (secondes)</label>
                  <input
                    type="number"
                    className="w-full p-2 border rounded-md"
                    defaultValue={300}
                    min={60}
                    max={3600}
                  />
                </div>
              </div>
              <Button className="mt-4">
                Enregistrer les modifications
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
