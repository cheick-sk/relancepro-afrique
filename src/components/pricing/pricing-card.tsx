'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Check, Sparkles, Zap, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { PricingPlan, formatPrice, calculateSavings } from '@/lib/pricing-plans';

interface PricingCardProps {
  plan: PricingPlan;
  isYearly: boolean;
  onSelect?: (planId: string, interval: 'monthly' | 'yearly') => void;
}

const planIcons = {
  starter: Zap,
  business: Sparkles,
  enterprise: Building2,
};

const planGradients = {
  starter: 'from-slate-600 to-slate-700',
  business: 'from-emerald-500 to-teal-600',
  enterprise: 'from-violet-600 to-purple-700',
};

export function PricingCard({ plan, isYearly, onSelect }: PricingCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const Icon = planIcons[plan.id as keyof typeof planIcons] || Zap;
  const gradient = planGradients[plan.id as keyof typeof planGradients] || planGradients.starter;
  
  const price = isYearly ? plan.price.yearly : plan.price.monthly;
  const savings = calculateSavings(plan.price.monthly, plan.price.yearly);

  const handleClick = () => {
    if (onSelect) {
      onSelect(plan.id, isYearly ? 'yearly' : 'monthly');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      whileHover={{ scale: 1.02 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className="relative"
    >
      {/* Popular Badge */}
      {plan.popular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-10">
          <Badge className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-4 py-1 text-sm font-semibold shadow-lg">
            Populaire
          </Badge>
        </div>
      )}

      <Card
        className={`
          relative overflow-hidden h-full transition-all duration-300
          ${plan.popular 
            ? 'border-2 border-emerald-500 shadow-xl shadow-emerald-500/10' 
            : 'border border-gray-200 dark:border-gray-800'
          }
          ${isHovered ? 'shadow-2xl' : 'shadow-lg'}
        `}
      >
        {/* Gradient Header */}
        <div className={`h-2 bg-gradient-to-r ${gradient}`} />
        
        <CardHeader className="pb-4 pt-6">
          <div className="flex items-center gap-3 mb-2">
            <div className={`
              w-12 h-12 rounded-xl flex items-center justify-center
              bg-gradient-to-br ${gradient} text-white shadow-lg
            `}>
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold">{plan.name}</h3>
              <p className="text-sm text-muted-foreground">{plan.description}</p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Price */}
          <div className="space-y-1">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold">
                {formatPrice(price / (isYearly ? 12 : 1))}
              </span>
              <span className="text-muted-foreground">/mois</span>
            </div>
            {isYearly && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground line-through">
                  {formatPrice(plan.price.monthly)}/mois
                </span>
                <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
                  -{savings.percentage}%
                </Badge>
              </div>
            )}
            {isYearly && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400">
                Facturé {formatPrice(price)}/an • {savings.monthsFree} mois gratuits
              </p>
            )}
          </div>

          {/* Features */}
          <ul className="space-y-3">
            {plan.features.map((feature, index) => (
              <motion.li
                key={index}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-start gap-3"
              >
                <Check className="h-5 w-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm">{feature}</span>
              </motion.li>
            ))}
          </ul>

          {/* Limits Summary */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <span className="font-medium">Clients:</span>
                <span>{plan.limits.clients === -1 ? 'Illimité' : plan.limits.clients}</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-medium">Relances:</span>
                <span>{plan.limits.reminders === -1 ? 'Illimité' : plan.limits.reminders}/mois</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-medium">Équipe:</span>
                <span>{plan.limits.teamMembers === -1 ? 'Illimité' : plan.limits.teamMembers}</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-medium">Support:</span>
                <span>{plan.support}</span>
              </div>
            </div>
          </div>
        </CardContent>

        <CardFooter className="pt-4">
          {plan.id === 'enterprise' ? (
            <Link href={plan.ctaLink} className="w-full">
              <Button
                variant="outline"
                className="w-full h-12 text-base font-semibold bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-950 dark:to-purple-950 border-violet-200 dark:border-violet-800 hover:from-violet-100 hover:to-purple-100 dark:hover:from-violet-900 dark:hover:to-purple-900"
              >
                {plan.cta}
              </Button>
            </Link>
          ) : (
            <Button
              onClick={handleClick}
              className={`
                w-full h-12 text-base font-semibold transition-all
                ${plan.popular
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/25'
                  : 'bg-gradient-to-r from-slate-700 to-slate-800 hover:from-slate-800 hover:to-slate-900 text-white'
                }
              `}
              asChild
            >
              <Link href={plan.ctaLink}>
                {plan.cta}
              </Link>
            </Button>
          )}
        </CardFooter>
      </Card>
    </motion.div>
  );
}

// Toggle pour basculer entre mensuel et annuel
interface PricingToggleProps {
  isYearly: boolean;
  onToggle: (value: boolean) => void;
}

export function PricingToggle({ isYearly, onToggle }: PricingToggleProps) {
  return (
    <div className="flex items-center justify-center gap-3 p-4 bg-gray-50 dark:bg-gray-900 rounded-xl">
      <Label 
        htmlFor="pricing-toggle" 
        className={`text-sm font-medium cursor-pointer ${!isYearly ? 'text-gray-900 dark:text-gray-100' : 'text-gray-500'}`}
      >
        Mensuel
      </Label>
      <Switch
        id="pricing-toggle"
        checked={isYearly}
        onCheckedChange={onToggle}
        className="data-[state=checked]:bg-emerald-500"
      />
      <Label 
        htmlFor="pricing-toggle" 
        className={`text-sm font-medium cursor-pointer ${isYearly ? 'text-gray-900 dark:text-gray-100' : 'text-gray-500'}`}
      >
        Annuel
      </Label>
      <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 ml-2">
        -17%
      </Badge>
    </div>
  );
}
