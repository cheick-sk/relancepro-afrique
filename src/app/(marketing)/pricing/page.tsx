'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  X,
  ChevronDown,
  HelpCircle,
  Shield,
  CreditCard,
  Clock,
  MessageSquare,
  Users,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { PricingCard, PricingToggle } from '@/components/pricing/pricing-card';
import { PRICING_PLANS, COMPARISON_FEATURES, PRICING_FAQ } from '@/lib/pricing-plans';

export default function PricingPage() {
  const [isYearly, setIsYearly] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 dark:from-gray-950 dark:via-gray-900 dark:to-orange-950/20">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-md dark:bg-gray-900/80">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center">
              <span className="text-white font-bold text-lg">R</span>
            </div>
            <div>
              <h1 className="font-bold text-lg">RelancePro</h1>
              <p className="text-xs text-muted-foreground">Africa</p>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost">Connexion</Button>
            </Link>
            <Link href="/register">
              <Button className="bg-orange-500 hover:bg-orange-600">
                Essai gratuit
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 text-center">
        <Badge className="mb-4 bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300">
          Tarifs transparents
        </Badge>
        <h1 className="text-4xl md:text-5xl font-bold mb-4">
          Choisissez le plan{' '}
          <span className="bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
            adapté à votre entreprise
          </span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          Des tarifs pensés pour le marché africain, en FCFA ou GNF. 
          Commencez gratuitement, évoluez selon vos besoins.
        </p>

        {/* Pricing Toggle */}
        <div className="max-w-sm mx-auto mb-12">
          <PricingToggle isYearly={isYearly} onToggle={setIsYearly} />
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="container mx-auto px-4 pb-16">
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {Object.values(PRICING_PLANS).map((plan) => (
            <PricingCard
              key={plan.id}
              plan={plan}
              isYearly={isYearly}
            />
          ))}
        </div>

        {/* Trust Badges */}
        <div className="flex flex-wrap items-center justify-center gap-8 mt-12 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-500" />
            <span>Paiement sécurisé</span>
          </div>
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-500" />
            <span>Sans engagement</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-emerald-500" />
            <span>Annulation à tout moment</span>
          </div>
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-emerald-500" />
            <span>Support réactif</span>
          </div>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="container mx-auto px-4 py-16 bg-white dark:bg-gray-900/50 rounded-3xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">Comparez les plans</h2>
          <p className="text-muted-foreground">
            Trouvez le plan qui correspond parfaitement à vos besoins
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full max-w-5xl mx-auto">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800">
                <th className="text-left py-4 px-4 font-medium text-muted-foreground">
                  Fonctionnalités
                </th>
                <th className="text-center py-4 px-4">
                  <div className="font-semibold">Starter</div>
                  <div className="text-sm text-muted-foreground">15 000 FCFA/mois</div>
                </th>
                <th className="text-center py-4 px-4 relative">
                  <Badge className="absolute -top-2 left-1/2 -translate-x-1/2 bg-emerald-500 text-xs">
                    Populaire
                  </Badge>
                  <div className="font-semibold">Business</div>
                  <div className="text-sm text-muted-foreground">45 000 FCFA/mois</div>
                </th>
                <th className="text-center py-4 px-4">
                  <div className="font-semibold">Enterprise</div>
                  <div className="text-sm text-muted-foreground">150 000 FCFA/mois</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_FEATURES.map((category, catIndex) => (
                <>
                  <tr key={`cat-${catIndex}`}>
                    <td 
                      colSpan={4} 
                      className="bg-gray-50 dark:bg-gray-800/50 font-semibold py-3 px-4 text-sm"
                    >
                      {category.category}
                    </td>
                  </tr>
                  {category.features.map((feature, featIndex) => (
                    <tr 
                      key={`feat-${catIndex}-${featIndex}`}
                      className="border-b border-gray-100 dark:border-gray-800"
                    >
                      <td className="py-4 px-4 text-sm">{feature.name}</td>
                      <td className="py-4 px-4 text-center">
                        {typeof feature.starter === 'boolean' ? (
                          feature.starter ? (
                            <Check className="h-5 w-5 text-emerald-500 mx-auto" />
                          ) : (
                            <X className="h-5 w-5 text-gray-300 mx-auto" />
                          )
                        ) : (
                          <span className="text-sm">{feature.starter}</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center bg-emerald-50/50 dark:bg-emerald-950/20">
                        {typeof feature.business === 'boolean' ? (
                          feature.business ? (
                            <Check className="h-5 w-5 text-emerald-500 mx-auto" />
                          ) : (
                            <X className="h-5 w-5 text-gray-300 mx-auto" />
                          )
                        ) : (
                          <span className="text-sm font-medium">{feature.business}</span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-center">
                        {typeof feature.enterprise === 'boolean' ? (
                          feature.enterprise ? (
                            <Check className="h-5 w-5 text-emerald-500 mx-auto" />
                          ) : (
                            <X className="h-5 w-5 text-gray-300 mx-auto" />
                          )
                        ) : (
                          <span className="text-sm">{feature.enterprise}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Questions fréquentes</h2>
            <p className="text-muted-foreground">
              Tout ce que vous devez savoir sur nos abonnements
            </p>
          </div>

          <Accordion type="single" collapsible className="space-y-4">
            {PRICING_FAQ.map((faq, index) => (
              <AccordionItem 
                key={index} 
                value={`item-${index}`}
                className="bg-white dark:bg-gray-900 rounded-xl px-6 border border-gray-200 dark:border-gray-800"
              >
                <AccordionTrigger className="text-left font-semibold hover:no-underline">
                  <div className="flex items-center gap-3">
                    <HelpCircle className="h-5 w-5 text-orange-500 flex-shrink-0" />
                    {faq.question}
                  </div>
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-4">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16">
        <Card className="bg-gradient-to-r from-orange-500 to-amber-500 text-white border-0 overflow-hidden relative">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0zNiAxOGMtOS45NDEgMC0xOCA4LjA1OS0xOCAxOHM4LjA1OSAxOCAxOCAxOGM5Ljk0MSAwIDE4LTguMDU5IDE4LTE4cy04LjA1OS0xOC0xOC0xOHptMCAzMmMtNy43MzIgMC0xNC02LjI2OC0xNC0xNHM2LjI2OC0xNCAxNC0xNHMxNCA2LjI2OCAxNCAxNC02LjI2OCAxNC0xNCAxNHoiIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iLjA1Ii8+PC9nPjwvc3ZnPg==')] opacity-30" />
          <CardContent className="p-12 text-center relative z-10">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Prêt à récupérer vos impayés ?
            </h2>
            <p className="text-lg mb-8 text-white/90">
              Commencez votre essai gratuit de 14 jours, sans carte bancaire.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/register">
                <Button size="lg" variant="secondary" className="text-lg px-8">
                  Démarrer gratuitement
                </Button>
              </Link>
              <Link href="/contact">
                <Button size="lg" variant="outline" className="text-lg px-8 bg-white/10 border-white/30 text-white hover:bg-white/20">
                  Nous contacter
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Payment Methods */}
      <section className="container mx-auto px-4 py-8 pb-16">
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-4">Méthodes de paiement acceptées</p>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <div className="px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border shadow-sm">
              <span className="font-semibold text-sm">Orange Money</span>
            </div>
            <div className="px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border shadow-sm">
              <span className="font-semibold text-sm">MTN MoMo</span>
            </div>
            <div className="px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border shadow-sm">
              <span className="font-semibold text-sm">Wave</span>
            </div>
            <div className="px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border shadow-sm">
              <span className="font-semibold text-sm">Visa</span>
            </div>
            <div className="px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border shadow-sm">
              <span className="font-semibold text-sm">Mastercard</span>
            </div>
            <div className="px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border shadow-sm">
              <span className="font-semibold text-sm">Virement bancaire</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-4">
            Paiements sécurisés par Paystack
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center">
                <span className="text-white font-bold">R</span>
              </div>
              <span className="font-bold">RelancePro Africa</span>
            </Link>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <Link href="/mentions-legales">Mentions légales</Link>
              <Link href="/cgv">CGV</Link>
              <Link href="/confidentialite">Confidentialité</Link>
            </div>
            <div className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} RelancePro Africa
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
