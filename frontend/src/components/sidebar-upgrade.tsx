'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { ArrowRight, Crown, Sparkles } from 'lucide-react';
import { useState, memo } from 'react';
import UpgradeToPremiumModal from './upgrade-to-premium-modal';
import { SidebarMenu, SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar';
import { useTranslation } from '@/components/providers/i18n-provider';

interface SidebarUpgradeProps {
  className?: string;
}

export const SidebarUpgrade = memo(function SidebarUpgrade({ className }: SidebarUpgradeProps) {
  const [showModal, setShowModal] = useState(false);
  const { t } = useTranslation();

  return (
    <>
      {/* Normal expanded state - full card */}
      <Card className={cn(
        "border-2 border-amber-200 dark:border-amber-800/50 bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-950/20 dark:to-amber-900/30 transition-all duration-200 mb-2 group-data-[collapsible=icon]:hidden",
        className
      )}>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-center">
            <div className="p-2 bg-gradient-to-br from-amber-400 to-amber-600 rounded-full">
              <Crown className="h-5 w-5 text-white" />
            </div>
          </div>
          
          <div className="text-center space-y-1">
            <h3 className="font-semibold text-sm">{t('billing.plans.sidebar.upgradeTitle')}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t('billing.plans.sidebar.upgradeSubtitle')}
            </p>
          </div>

          <Button 
            onClick={() => setShowModal(true)}
            className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border-0 shadow-md hover:shadow-lg transition-all duration-200 group"
            size="sm"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 group-hover:animate-pulse" />
              <span>{t('billing.plans.sidebar.upgradeButton')}</span>
              <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Button>
        </CardContent>
      </Card>

      {/* Collapsed state - just crown icon using same structure as user menu */}
      <SidebarMenu className="hidden group-data-[collapsible=icon]:flex">
        <SidebarMenuItem>
          <SidebarMenuButton
            onClick={() => setShowModal(true)}
            className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white border-0 shadow-md hover:shadow-lg"
            title={t('billing.plans.sidebar.upgradeTooltip')}
          >
            <Crown className="h-4 w-4" />
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>

      <UpgradeToPremiumModal 
        open={showModal} 
        onOpenChange={setShowModal} 
      />
    </>
  );
});