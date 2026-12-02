'use client';

import * as React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface AnalyticsErrorStateProps {
  title: string;
  description?: string;
  onRetry?: () => void | Promise<void>;
}

export function AnalyticsErrorState({ title, description, onRetry }: AnalyticsErrorStateProps) {
  const [retrying, setRetrying] = React.useState(false);

  const handleRetry = async () => {
    if (!onRetry) return;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <Card className="border-border/60 shadow-sm">
      <CardContent className="flex flex-col items-center justify-center text-center gap-3 py-10">
        <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center">
          <AlertCircle className="h-6 w-6 text-muted-foreground" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground max-w-[260px]">
            {description || 'Unable to load this section right now.'}
          </p>
        </div>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={handleRetry} disabled={retrying} className="gap-2">
            <RefreshCw className="h-4 w-4" />
            {retrying ? 'Retrying...' : 'Retry'}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
