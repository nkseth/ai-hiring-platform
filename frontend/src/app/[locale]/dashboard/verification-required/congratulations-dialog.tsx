'use client';

import { useState, useEffect } from 'react';
import { useSession, signOut } from 'next-auth/react';
import confetti from 'canvas-confetti';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, RefreshCw, LogOut, Sparkles } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';
import { toast } from 'sonner';

interface CongratulationsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CongratulationsDialog({ open, onOpenChange }: CongratulationsDialogProps) {
  const { t } = useTranslation();
  const { update, data: session } = useSession();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogout = async () => {
    await signOut({ callbackUrl: '/auth/sign-in' });
  };

  const handleContinue = async () => {
    setIsLoading(true);
    
    try {

        // Update session with verified organization status
        await update({
          user: { ...session?.user, currentOrgVerified: true },
          accessToken: session ? ((session as any).accessToken || (session.user as any)?.accessToken) : undefined,
          tokenType: session ? ((session as any).tokenType || (session.user as any)?.tokenType) : undefined
        });
        
        toast.success(t('verification.congratulations.messages.organizationVerified'));
        onOpenChange(false);
        
        // Force a hard reload to ensure all app state (sidebar, permissions, etc.) is completely refreshed
        setTimeout(() => {
          window.location.href = '/dashboard/overview';
        }, 500);
        
      
    } catch (error) {
      toast.error(t('verification.congratulations.messages.sessionUpdateError'));
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger confetti when dialog opens
  useEffect(() => {
    if (open) {
      const triggerConfetti = () => {
        const end = Date.now() + 2000;
        const colors = ['#0EA5E9', '#10B981', '#F59E0B', '#EF4444'];

        const frame = () => {
          confetti({
            particleCount: 2,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: colors
          });
          confetti({
            particleCount: 2,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: colors
          });

          if (Date.now() < end) {
            requestAnimationFrame(frame);
          }
        };
        frame();
      };

      // Start confetti after a short delay
      setTimeout(triggerConfetti, 300);
    }
  }, [open]);

  return (
    <Dialog 
      open={open} 
      onOpenChange={(newOpen) => {
        // Only allow closing if not loading
        if (!isLoading) {
          onOpenChange(newOpen);
        }
      }}
    >
      <DialogContent 
        className="sm:max-w-lg max-w-[calc(100vw-2rem)] mx-4 max-h-[calc(100vh-2rem)] overflow-y-auto" 
        onEscapeKeyDown={(e) => {
          // Prevent ESC key closing during loading
          if (isLoading) {
            e.preventDefault();
          }
        }}
        onPointerDownOutside={(e) => {
          // Prevent clicking outside to close during loading
          if (isLoading) {
            e.preventDefault();
          }
        }}
      >
        <DialogHeader className="text-center space-y-6 pb-2">
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-full flex items-center justify-center shadow-lg">
                <CheckCircle className="w-10 h-10 text-white" />
              </div>
              <div className="absolute -top-2 -right-2">
                <Sparkles className="w-6 h-6 text-yellow-500 animate-pulse" />
              </div>
            </div>
          </div>
          
          <div className="space-y-3 px-2">
            <DialogTitle className="text-xl sm:text-2xl font-bold text-center leading-tight">
              {t('verification.congratulations.title')}
            </DialogTitle>
            <DialogDescription className="text-center text-sm sm:text-base text-muted-foreground leading-relaxed max-w-md mx-auto">
              {t('verification.congratulations.description')}
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="bg-gradient-to-r from-emerald-50 to-blue-50 p-4 rounded-lg mx-2 my-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
              <CheckCircle className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-emerald-900 break-words">{t('verification.congratulations.verificationComplete')}</p>
              <p className="text-xs text-emerald-700 mt-1 break-words">{t('verification.congratulations.allFeaturesAvailable')}</p>
            </div>
          </div>
        </div>

        <DialogFooter className="flex flex-col gap-3 sm:flex-row sm:justify-center sm:gap-4 pt-6 px-2">
          <Button
            onClick={handleContinue}
            disabled={isLoading}
            className="w-full sm:w-auto sm:min-w-32 sm:max-w-48 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-sm sm:text-base"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin flex-shrink-0" />
                <span className="truncate">{t('verification.congratulations.buttons.updating')}</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                <span className="truncate">{t('verification.congratulations.buttons.continue')}</span>
              </>
            )}
          </Button>
          <Button
            variant="outline"
            onClick={handleLogout}
            disabled={isLoading}
            className="w-full sm:w-auto sm:min-w-32 sm:max-w-48 text-sm sm:text-base"
          >
            <LogOut className="w-4 h-4 mr-2 flex-shrink-0" />
            <span className="truncate">{t('verification.congratulations.buttons.logout')}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}