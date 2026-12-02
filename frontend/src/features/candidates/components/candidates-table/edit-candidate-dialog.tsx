'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import type { Candidate } from '@/types/candidate';
import { updateCandidate } from '@/lib/actions/candidate';
import { useTranslation } from '@/components/providers/i18n-provider';

interface EditCandidateDialogProps {
  candidate: Candidate;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate?: () => void;
}

export function EditCandidateDialog({
  candidate,
  open,
  onOpenChange,
  onUpdate
}: EditCandidateDialogProps) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [originalEmail, setOriginalEmail] = useState('');
  const [originalPhone, setOriginalPhone] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Reset form values when dialog opens or candidate changes
  useEffect(() => {
    if (open && candidate) {
      const candidateEmail = candidate.email || '';
      const candidatePhone = candidate.phone || '';
      
      setEmail(candidateEmail);
      setPhone(candidatePhone);
      setOriginalEmail(candidateEmail);
      setOriginalPhone(candidatePhone);
    }
  }, [open, candidate]);

  // Handle dialog close - reset to original values
  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      // Reset to original values when closing
      setEmail(originalEmail);
      setPhone(originalPhone);
    }
    onOpenChange(newOpen);
  };

  const handleSave = async () => {
    try {
      setIsLoading(true);
      
      // Basic validation
      if (!email.trim()) {
        toast.error(t('candidateReports.editCandidate.emailRequired'));
        return;
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        toast.error(t('candidateReports.editCandidate.invalidEmail'));
        return;
      }

      // Use server action to update candidate
      const result = await updateCandidate(candidate.id, {
        email: email.trim(),
        phone: phone.trim(),
        jobId: candidate.jobId,
      });

      if (result.success) {
        toast.success(result.message || t('candidateReports.editCandidate.updateSuccess'));
        onOpenChange(false);
        onUpdate?.();
      } else {
        // Handle specific backend error messages
        debugger
        const errorMessage = result.error || t('candidateReports.editCandidate.updateError');
        toast.error(errorMessage);
      }
    } catch (error) {
      debugger
      toast.error(t('candidateReports.editCandidate.updateError'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    // Reset to original values
    setEmail(originalEmail);
    setPhone(originalPhone);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('candidateReports.editCandidate.title')}</DialogTitle>
          <DialogDescription>
            {t('candidateReports.editCandidate.description').replace('{{candidateName}}', candidate.name || candidate.firstName || 'this candidate')}
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="email" className="text-right">
              {t('candidateReports.editCandidate.emailLabel')}
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="col-span-3"
              placeholder={t('candidateReports.editCandidate.emailPlaceholder')}
              disabled={isLoading}
            />
          </div>
          
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="phone" className="text-right">
              {t('candidateReports.editCandidate.phoneLabel')}
            </Label>
            <Input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="col-span-3"
              placeholder={t('candidateReports.editCandidate.phonePlaceholder')}
              disabled={isLoading}
            />
          </div>
        </div>
        
        <DialogFooter>
          <Button 
            type="button" 
            variant="outline" 
            onClick={handleCancel}
            disabled={isLoading}
          >
            {t('candidateReports.editCandidate.cancelButton')}
          </Button>
          <Button 
            type="submit" 
            onClick={handleSave}
            disabled={isLoading}
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isLoading ? t('candidateReports.editCandidate.savingButton') : t('candidateReports.editCandidate.saveButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}