'use client'

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { IconCrown, IconSparkles } from "@tabler/icons-react"
import UpgradeToPremiumModal from "@/components/upgrade-to-premium-modal"
import { useTranslation } from "@/components/providers/i18n-provider"
import { useState } from "react"

export function NoSubscriptionCard() {
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false)
  const { t } = useTranslation()

  return (
    <>
      <Card className="bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 dark:from-amber-950/20 dark:via-orange-950/20 dark:to-yellow-950/20 border-amber-200 dark:border-amber-800">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <IconCrown className="h-12 w-12 text-amber-500" />
              <IconSparkles className="h-4 w-4 text-yellow-400 absolute -top-1 -right-1 animate-pulse" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
            {t('billing.actions.upgradePlan')}
          </CardTitle>
          <CardDescription className="text-base text-muted-foreground">
            {t('billing.messages.noActiveSubscriptionMessage')}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="flex flex-col items-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center">
                <IconSparkles className="h-5 w-5 text-amber-600" />
              </div>
              <div className="font-medium">{t('billing.analytics.usageAnalytics')}</div>
              <div className="text-muted-foreground text-xs">{t('billing.analytics.historicalUsage')}</div>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center">
                <IconCrown className="h-5 w-5 text-amber-600" />
              </div>
              <div className="font-medium">{t('billing.actions.contactSupport')}</div>
              <div className="text-muted-foreground text-xs">{t('billing.subscription.premium')}</div>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/20 flex items-center justify-center">
                <IconSparkles className="h-5 w-5 text-amber-600" />
              </div>
              <div className="font-medium">{t('billing.subscription.features')}</div>
              <div className="text-muted-foreground text-xs">{t('billing.subscription.limitations')}</div>
            </div>
          </div>
          
          <div className="pt-4">
            <Button 
              onClick={() => setIsUpgradeModalOpen(true)}
              className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-semibold px-8 py-2 rounded-lg shadow-lg transition-all duration-200 transform hover:scale-105"
            >
              <IconCrown className="mr-2 h-4 w-4" />
              {t('billing.actions.upgradeNow')}
            </Button>
          </div>
        </CardContent>
      </Card>

      <UpgradeToPremiumModal 
        open={isUpgradeModalOpen} 
        onOpenChange={setIsUpgradeModalOpen} 
      />
    </>
  )
}