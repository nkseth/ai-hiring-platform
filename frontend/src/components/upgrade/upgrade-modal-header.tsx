import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Crown } from 'lucide-react';

interface UpgradeModalHeaderProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

export function UpgradeModalHeader({ open, onOpenChange, children }: UpgradeModalHeaderProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] w-full max-h-[95vh] overflow-y-auto p-0 sm:max-w-5xl lg:max-w-7xl">
  
        {/* Content */}
        <div className="p-6 sm:p-8">
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}