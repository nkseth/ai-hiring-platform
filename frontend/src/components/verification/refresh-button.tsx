import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RefreshButtonProps } from './types';

export const RefreshButton = ({ onRefresh, isLoading = false }: RefreshButtonProps) => {
  return (
    <Button 
      onClick={onRefresh} 
      variant="outline" 
      size="sm" 
      disabled={isLoading}
      className="gap-2 text-foreground/80 dark:text-foreground"
    >
      <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
      Refresh
    </Button>
  );
};
