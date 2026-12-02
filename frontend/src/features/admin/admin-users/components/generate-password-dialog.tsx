'use client';

import { useState } from 'react';
import { RefreshCw, AlertTriangle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { generatePassword } from '@/lib/actions/admin/admin-user';

interface GeneratePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: {
    id: number;
    firstName?: string;
    lastName?: string;
    email: string;
  };
  onSuccess?: () => void;
}

export function GeneratePasswordDialog({ 
  open, 
  onOpenChange, 
  user, 
  onSuccess 
}: GeneratePasswordDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const userName = user.firstName && user.lastName 
    ? `${user.firstName} ${user.lastName}` 
    : user.email;

  const handleGeneratePassword = async () => {
    try {
      setIsLoading(true);
      const result = await generatePassword(user.id);
      
      if (result.success) {
        setIsSuccess(true);
        toast.success('New password generated and sent to user');
        onSuccess?.();
        
        // Auto close after 2 seconds
        setTimeout(() => {
          handleClose();
        }, 2000);
      } else {
        toast.error(result.error || 'Failed to generate password');
      }
    } catch (error: any) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setIsSuccess(false);
    setIsLoading(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Generate New Password
          </DialogTitle>
          <DialogDescription>
            Generate a new password for{' '}
            <span className="font-medium">{userName}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {isSuccess ? (
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center">
                <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Password Generated Successfully!</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  The new password has been sent to {user.email}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
             
                <div className="text-sm">
                  <p className="font-medium text-foreground">What this action will do:</p>
                  <ul className="mt-1 text-muted-foreground space-y-1">
                    <li>• Generate a secure random password</li>
                    <li>• Update the user&apos;s password in the system</li>
                    <li>• Send the new password to <span className="font-medium text-foreground">{user.email}</span> via email</li>
                    <li>• The user will need to use this new password to log in</li>
                  </ul>
                </div>
              </div>

              <div className="">
                <p className="text-sm text-muted-foreground">
                  This action cannot be undone. The old password will be replaced immediately.
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter >
          {!isSuccess && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleGeneratePassword}
                disabled={isLoading}
                className="min-w-[120px]"
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  'Generate Password'
                )}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}