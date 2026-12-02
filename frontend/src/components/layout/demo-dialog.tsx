'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogLargeContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle } from 'lucide-react';
import { useTranslation } from '@/components/providers/i18n-provider';
import { useSession } from 'next-auth/react';
import { completeFirstDemo } from '@/lib/actions/user';


interface DemoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFinish: () => void;
}

export function DemoDialog({ open, onOpenChange, onFinish }: DemoDialogProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const { t } = useTranslation();
  const { data: session, update } = useSession();
  // Handle iframe load
  const handleIframeLoad = () => {
    setIsLoading(false);
  };

  // Handle demo completion
  const handleDemoComplete = async () => {
    const user = session?.user as any;
    
    // Only call API if firstDemoDone is false
    if (user && !user.firstDemoDone) {
      setIsUpdating(true);
      try {
        await completeFirstDemo({});
        
        // Update the session to reflect the change
        await update({
          ...session,
          user: {
            ...user,
            firstDemoDone: true
          }
        });
      } catch (error) {
        // Handle error silently for better UX
      } finally {
        setIsUpdating(false);
      }
    }
    
    // Always close the dialog
    onFinish();
  };

  // Handle dialog close (X button or escape)
  const handleDialogClose = async () => {
    const user = session?.user as any;
    
    // Only call API if firstDemoDone is false
    if (user && !user.firstDemoDone) {
      setIsUpdating(true);
      try {
        await completeFirstDemo({});
        
        // Update the session to reflect the change
        await update({
          ...session,
          user: {
            ...user,
            firstDemoDone: true
          }
        });
      } catch (error) {
        // Handle error silently for better UX
      } finally {
        setIsUpdating(false);
      }
    }
    
    // Always close the dialog
    onFinish();
  };

  // Prevent closing by clicking outside or ESC key during demo
  const handleOpenChange = (newOpen: boolean) => {
    // Only allow closing if explicitly closed via buttons
    if (!newOpen) {
      handleDialogClose();
      return;
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog 
      open={open} 
      onOpenChange={handleOpenChange}
    >
      <DialogLargeContent
        className="max-w-[95dvw] max-h-[90dvh] m-auto"
        onEscapeKeyDown={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="flex-shrink-0 space-y-4 p-4">
          <div className="flex items-center gap-3">
            <div className="text-left">
              <DialogTitle className="text-xl font-semibold">
                {t('demo.title')}
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {t('demo.subtitle')}
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 relative min-h-[450px] rounded-lg overflow-hidden">
          {/* Loading indicator */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm z-10">
              <div className="flex flex-col items-center gap-3">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <p className="text-sm text-muted-foreground">{t('demo.loading')}</p>
              </div>
            </div>
          )}

          {/* Storylane iframe */}
          <iframe
            src="https://app.storylane.io/share/q0bufl6djxow"
            className="w-[85dvw] h-full min-h-[450px] border-0 rounded-lg mx-auto"
            title="HireFlow Platform Demo"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            onLoad={handleIframeLoad}
          />
        </div>

        <DialogFooter className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-center gap-4 p-4 ">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            {t('demo.interactiveMessage')}
          </div>
          
          <Button
            onClick={handleDemoComplete}
            disabled={isUpdating}
            className="gap-2 px-6 py-2"
          >
            <CheckCircle className="w-4 h-4" />
            {isUpdating ? 'Updating...' : t('demo.finishButton')}
          </Button>
        </DialogFooter>
      </DialogLargeContent>
    </Dialog>
  );
}