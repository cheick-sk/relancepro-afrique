"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  CreditCard,
  Users,
  RefreshCw,
  ArrowRight,
  BarChart3,
  AlertTriangle,
} from "lucide-react"
import { useCreditSummary } from "@/hooks/use-credit-score"
import { CREDIT_RATINGS, type CreditRating } from "@/lib/credit/factors"

export default function CreditDashboardPage() {
  const router = useRouter()
  const { summary, loading } = useCreditSummary()

  if (loading) {
    return (
      <div className="flex-1 space-y-6 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-muted rounded" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Crédit Scoring</h1>
          <p className="text-muted-foreground">
            Gérez et suivez les scores de crédit de vos clients
          </p>
        </div>
        <Button variant="outline" onClick={() => router.refresh()}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Actualiser
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.totalClients || 0}</div>
            <p className="text-xs text-muted-foreground">
              Clients évalués
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Score Moyen</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {summary?.averageScore || "---"}
            </div>
            <p className="text-xs text-muted-foreground">
              Sur 850 points
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Note Moyenne</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">B</div>
            <p className="text-xs text-muted-foreground">
              Risque modéré
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Actions</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <Button 
              className="w-full bg-orange-500 hover:bg-orange-600"
              onClick={() => router.push("/clients")}
            >
              Voir les clients
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Rating Distribution */}
      <Card>
        <CardHeader>
          <CardTitle>Distribution des Notes</CardTitle>
          <CardDescription>
            Répartition des clients par note de crédit
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-5">
            {Object.entries(CREDIT_RATINGS).slice(0, 5).map(([rating, info]) => (
              <div 
                key={rating}
                className="flex flex-col items-center p-4 rounded-lg border"
              >
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold text-white mb-2"
                  style={{ backgroundColor: info.color }}
                >
                  {rating}
                </div>
                <span className="text-sm font-medium">{info.label}</span>
                <span className="text-xs text-muted-foreground">{info.min}-{info.max}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Actions Rapides</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => router.push("/clients")}
            >
              <Users className="mr-2 h-4 w-4" />
              Gérer les clients
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => router.push("/debts")}
            >
              <CreditCard className="mr-2 h-4 w-4" />
              Voir les créances
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Information</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Le score de crédit est calculé automatiquement en fonction de l'historique 
              de paiement, du comportement financier et d'autres facteurs. Un score plus 
              élevé indique un risque de crédit plus faible.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
