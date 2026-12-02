'use client';

import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/components/providers/i18n-provider';
import { useState } from 'react';

interface RefreshButtonProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function RefreshButton({ onRefresh, isRefreshing: externalIsRefreshing }: RefreshButtonProps) {
  const { t } = useTranslation();
  const [internalIsRefreshing, setInternalIsRefreshing] = useState(false);
  
  // Use external isRefreshing if provided, otherwise use internal state
  const isRefreshing = externalIsRefreshing !== undefined ? externalIsRefreshing : internalIsRefreshing;

  const handleRefresh = async () => {
    if (externalIsRefreshing === undefined) {
      setInternalIsRefreshing(true);
    }
    
    try {
      if (onRefresh) {
        await onRefresh();
      } else {
        // Fallback to page reload if no onRefresh provided
        await new Promise(resolve => setTimeout(resolve, 500));
        window.location.reload();
      }
    } finally {
      if (externalIsRefreshing === undefined) {
        setInternalIsRefreshing(false);
      }
    }
  };

  return (
    <Button
      onClick={handleRefresh}
      variant='outline'
      disabled={isRefreshing}
      className='bg-transparent'
    >
      <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
      {isRefreshing ? t('verification.refreshButton.refreshing') : t('verification.refreshButton.refresh')}
    </Button>
  );
}
