'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Check, Loader2, AlertTriangle } from 'lucide-react';
import { MetadataCombobox } from '@/components/ui/combobox/metadata-combobox';

interface Currency {
  currencyId: number;
  currency: string;
  defaultRate: number;
}

interface VerificationRequest {
  id: number;
  organization: {
    name: string;
  };
}

interface VerificationApprovalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  verificationRequest: VerificationRequest;
  availableCurrencies: Currency[];
  onConfirm: (currencyId: number, rejectionReason?: string) => Promise<void>;
  loading: boolean;
}

export function VerificationApprovalDialog({
  open,
  onOpenChange,
  verificationRequest,
  availableCurrencies,
  onConfirm,
  loading
}: VerificationApprovalDialogProps) {
  const [selectedCurrency, setSelectedCurrency] = useState('');

  const handleConfirm = async () => {
    const currency = availableCurrencies.find(
      (c) => c.currency === selectedCurrency
    );
    if (!currency) return;

    await onConfirm(currency.currencyId);
  };

  const handleClose = () => {
    if (!loading) {
      setSelectedCurrency('');
      onOpenChange(false);
    }
  };

  const fetchCurrencyOptions = async () => {
    return {
      data: availableCurrencies.map((currency) => ({
        id: currency.currencyId,
        name: currency.currency,
        isActive: true
      }))
    };
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            <Check className='text-primary h-5 w-5' />
            Approve Verification Request
          </DialogTitle>
          <DialogDescription>
            Approve the verification request for &quot;
            {verificationRequest.organization.name}&quot;.
          </DialogDescription>
        </DialogHeader>

        <div className='space-y-4'>
          <div className='border-primary bg-primary/10 rounded-lg border'>
            <div className='flex items-center gap-2 p-2'>
              <p className='text-sm'>
                All documents have been approved. You can now approve the
                verification request.
              </p>
            </div>
          </div>

          <div className='space-y-2'>
            <Label htmlFor='currency'>
              Default Currency <span className='text-red-500'>*</span>
            </Label>
            <MetadataCombobox
              value={selectedCurrency}
              onValueChange={setSelectedCurrency}
              placeholder='Select a currency'
              searchPlaceholder='Search currencies...'
              fetchOptions={fetchCurrencyOptions}
              disabled={loading}
            />
            {!selectedCurrency && (
              <p className='text-xs text-rose-500 dark:text-rose-400'>
                Please select a default currency
              </p>
            )}
          </div>

          <div className='bg-muted/50 rounded-lg border p-3'>
            <p className='text-sm font-medium'>
              Organization: {verificationRequest.organization.name}
            </p>
            <p className='text-muted-foreground text-xs'>
              Request ID: #{verificationRequest.id}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant='outline' onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={loading || !selectedCurrency}
            className=''
          >
            {loading ? (
              <Loader2 className='mr-2 h-4 w-4 animate-spin' />
            ) : (
              <Check className='mr-2 h-4 w-4' />
            )}
            Approve Verification
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
