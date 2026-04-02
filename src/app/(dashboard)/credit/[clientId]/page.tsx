"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
  ArrowLeft,
  RefreshCw,
  Shield,
  AlertCircle,
  TrendingUp,
  TrendingDown,
} from "lucide-react"
import { ScoreGauge } from "@/components/credit/score-gauge"
import { RatingBadge } from "@/components/credit/rating-badge"
import { useCreditScore } from "@/hooks/use-credit-score"
import { format } from "date-fns"
import { fr } from "date-fns/locale"

export default function ClientCreditPage() {
  const params = useParams()
  const router = useRouter()
  const clientId = params.clientId as string

  const { data: scoreData, loading: scoreLoading, refetch } = useCreditScore(clientId);

  if (scoreLoading) {
    return (
      <div className="flex-1 space-y-6 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="h-64 bg-muted rounded" />
        </div>
      </div>
    )
  }

  if (!scoreData) {
    return (
      <div className="flex-1 space-y-6 p-6">
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">Client non trouvé</h2>
          <p className="text-muted-foreground mb-4">
            Impossible de charger les données de crédit pour ce client.
          </p>
          <Button onClick={() => router.push("/credit")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Retour au tableau de bord
          </Button>
        </div>
      </div>
    )
  }

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case 'excellent': return '#10B981'
      case 'good': return '#22C55E'
      case 'fair': return '#F59E0B'
      case 'poor': return '#EF4444'
      default: return '#6B7280'
    }
  }

  const getRatingLabel = (rating: string) => {
    switch (rating) {
      case 'excellent': return 'Excellent'
      case 'good': return 'Bon'
      case 'fair': return 'Moyen'
      case 'poor': return 'Faible'
      default: return 'Non noté'
    }
  }

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Breadcrumb */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/dashboard">Tableau de bord</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="/credit">Crédit</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Client #{clientId.slice(0, 8)}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.push("/credit")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Profil de Crédit</h1>
            <p className="text-muted-foreground">Score et analyse de risque</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={refetch} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Recalculer
          </Button>
        </div>
      </div>

      {/* Main Score Card */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Score Gauge */}
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Score de Crédit</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center py-6">
            <div className="text-6xl font-bold mb-4" style={{ color: getRatingColor(scoreData.rating) }}>
              {scoreData.score}
            </div>
            <Badge 
              variant="outline"
              style={{ 
                borderColor: getRatingColor(scoreData.rating),
                color: getRatingColor(scoreData.rating)
              }}
            >
              {getRatingLabel(scoreData.rating)}
            </Badge>
            <p className="text-sm text-muted-foreground mt-4">
              Dernière mise à jour: {format(scoreData.lastUpdated, "dd MMMM yyyy", { locale: fr })}
            </p>
          </CardContent>
        </Card>

        {/* Risk Assessment */}
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Évaluation du Risque</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Score</span>
              <span className="text-sm font-medium">{scoreData.score}/850</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Note</span>
              <Badge>{getRatingLabel(scoreData.rating)}</Badge>
            </div>
            
            <Separator />
            
            {/* Risk indicator */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Interprétation</p>
              <div className="flex items-center gap-2">
                {scoreData.score >= 700 ? (
                  <>
                    <Shield className="h-5 w-5 text-green-500" />
                    <span className="text-sm">Risque faible - Client fiable</span>
                  </>
                ) : scoreData.score >= 500 ? (
                  <>
                    <TrendingUp className="h-5 w-5 text-yellow-500" />
                    <span className="text-sm">Risque modéré - Surveillance recommandée</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="h-5 w-5 text-red-500" />
                    <span className="text-sm">Risque élevé - Prudence requise</span>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Factors */}
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Facteurs d'Influence</CardTitle>
            <CardDescription>Éléments affectant le score</CardDescription>
          </CardHeader>
          <CardContent>
            {scoreData.factors && scoreData.factors.length > 0 ? (
              <div className="space-y-3">
                {scoreData.factors.map((factor, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <span className="text-sm">{factor.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{factor.score}</span>
                      <span className="text-xs text-muted-foreground">
                        ({factor.weight}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">
                Aucun facteur disponible
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recommendations Card */}
      <Card>
        <CardHeader>
          <CardTitle>Recommandations</CardTitle>
          <CardDescription>Basées sur le score de crédit</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            {scoreData.score >= 700 && (
              <>
                <div className="p-4 rounded-lg border border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950">
                  <h4 className="font-medium text-green-800 dark:text-green-200">Accord de crédit recommandé</h4>
                  <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                    Ce client présente un profil de risque faible. Les conditions de crédit standard s'appliquent.
                  </p>
                </div>
                <div className="p-4 rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950">
                  <h4 className="font-medium text-blue-800 dark:text-blue-200">Limites de crédit suggérées</h4>
                  <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                    Plafond recommandé: 5 000 000 - 10 000 000 GNF selon l'historique.
                  </p>
                </div>
              </>
            )}
            {scoreData.score >= 500 && scoreData.score < 700 && (
              <>
                <div className="p-4 rounded-lg border border-yellow-200 bg-yellow-50 dark:border-yellow-900 dark:bg-yellow-950">
                  <h4 className="font-medium text-yellow-800 dark:text-yellow-200">Accord avec conditions</h4>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                    Demander des garanties supplémentaires ou un acompte plus élevé.
                  </p>
                </div>
                <div className="p-4 rounded-lg border border-orange-200 bg-orange-50 dark:border-orange-900 dark:bg-orange-950">
                  <h4 className="font-medium text-orange-800 dark:text-orange-200">Surveillance recommandée</h4>
                  <p className="text-sm text-orange-700 dark:text-orange-300 mt-1">
                    Suivi mensuel des paiements et réévaluation trimestrielle.
                  </p>
                </div>
              </>
            )}
            {scoreData.score < 500 && (
              <>
                <div className="p-4 rounded-lg border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950">
                  <h4 className="font-medium text-red-800 dark:text-red-200">Risque élevé</h4>
                  <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                    Accord de crédit déconseillé sans garanties substantielles.
                  </p>
                </div>
                <div className="p-4 rounded-lg border border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900">
                  <h4 className="font-medium text-gray-800 dark:text-gray-200">Actions requises</h4>
                  <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                    Exiger un garant ou un acompte de 50% minimum.
                  </p>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
