'use client';

import { useState } from 'react';
import { useTranslation } from '@/components/providers/i18n-provider';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { 
  ArrowRight, 
  TrendingUp, 
  Mail, 
  AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';
import type { Candidate } from '@/types/candidate';
import { moveCandidateForward } from '@/lib/actions/candidate';
import { formatServerActionError } from '@/lib/error-handling';

interface MoveForwardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: Candidate;
  nextStageName?: string;
}

export function MoveForwardDialog(props: MoveForwardDialogProps) {
  const { open, onOpenChange, candidate, nextStageName } = props;
  const { t } = useTranslation();
  const [score, setScore] = useState<string>('0');
  const [selectedReason, setSelectedReason] = useState<string>('');
  const [customReason, setCustomReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const MOVE_FORWARD_REASONS = [
    { key: 'qualifications', label: t('candidates.moveForward.reasons.qualifications') },
    { key: 'communication', label: t('candidates.moveForward.reasons.communication') },
    { key: 'technicalSkills', label: t('candidates.moveForward.reasons.technicalSkills') },
    { key: 'interviewFeedback', label: t('candidates.moveForward.reasons.interviewFeedback') },
    { key: 'culturalFit', label: t('candidates.moveForward.reasons.culturalFit') },
    { key: 'joiningConfirmed', label: t('candidates.moveForward.reasons.joiningConfirmed') },
    { key: 'internalReference', label: t('candidates.moveForward.reasons.internalReference') },
    { key: 'other', label: t('candidates.moveForward.reasons.other') }
  ];

  const isOtherSelected = selectedReason === t('candidates.moveForward.reasons.other');
  const finalReason = isOtherSelected ? customReason : selectedReason;

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      
      // Validate score is a number between 0-100
      const scoreNum = parseInt(score);
      if (isNaN(scoreNum) || scoreNum < 0 || scoreNum > 100) {
        toast.error(t('candidates.moveForward.scoreError'));
        return;
      }

      // Move candidate forward with score and reason
      const feedback = finalReason.trim() 
        ? `Score: ${score} | Reason: ${finalReason.trim()}`
        : `Score: ${score}`;

      await moveCandidateForward(candidate.id.toString(), feedback, scoreNum);

      toast.success(t('candidates.moveForward.successMessage'));
      onOpenChange(false);
      setScore('0'); // Reset score
      setSelectedReason(''); // Reset selected reason
      setCustomReason(''); // Reset custom reason
      
    } catch (error) {
      const errorMessage = formatServerActionError(error);
      toast.error(`${t('candidates.moveForward.errorMessage')}: ${errorMessage}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setScore('0'); // Reset score when canceling
    setSelectedReason(''); // Reset selected reason when canceling
    setCustomReason(''); // Reset custom reason when canceling
    onOpenChange(false);
  };

  const candidateName = candidate.name || 
    `${candidate.firstName || ''} ${candidate.lastName || ''}`.trim() || 
    'Unknown Candidate';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader className="space-y-3">
          <DialogTitle className="text-xl font-semibold">
            {t('candidates.moveForward.title')}
          </DialogTitle>
          <DialogDescription className="text-base text-muted-foreground">
            {t('candidates.moveForward.description')}
          </DialogDescription>
        </DialogHeader>

        {/* Simple Candidate Info */}
        <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg border border-border/50">
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-primary/10 text-primary font-medium text-sm">
              {candidateName
                .split(' ')
                .map(n => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase() || 'CN'}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1">
            <h3 className="font-medium text-sm text-foreground">
              {candidateName}
            </h3>
            <div className="flex items-center gap-2 text-muted-foreground mt-0.5">
              <Mail className="h-3 w-3" />
              <span className="text-xs">{candidate.email}</span>
            </div>
          </div>
        </div>



        {/* Score Input */}
        <div className="space-y-3">
          <Label htmlFor="score" className="text-base font-semibold">
            {t('candidates.moveForward.scoreLabel')}
          </Label>
          <Input
            id="score"
            type="number"
            min="0"
            max="100"
            value={score}
            onChange={(e) => setScore(e.target.value)}
            placeholder={t('candidates.moveForward.scorePlaceholder')}
            className="text-center text-xl font-bold h-14 border-2 focus:border-emerald-500"
          />
          <Progress 
            value={Math.min(100, Math.max(0, parseInt(score) || 0))} 
            className="h-2"
          />
        </div>

        {/* Reason Input */}
        <div className="space-y-3">
          <Label htmlFor="reason" className="text-base font-semibold">
            {t('candidates.moveForward.reasonLabel')} <span className="text-sm text-muted-foreground font-normal">{t('candidates.moveForward.reasonOptional')}</span>
          </Label>
          <Select value={selectedReason} onValueChange={setSelectedReason}>
            <SelectTrigger className="border-2 focus:border-emerald-500">
              <SelectValue placeholder={t('candidates.moveForward.reasonPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              {MOVE_FORWARD_REASONS.map((reason) => (
                <SelectItem key={reason.key} value={reason.label}>
                  {reason.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {isOtherSelected && (
            <div className="space-y-2">
              <Label htmlFor="customReason" className="text-base font-semibold">
                {t('candidates.moveForward.customReasonLabel')} <span className="text-red-500">{t('candidates.moveForward.customReasonRequired')}</span>
              </Label>
              <Textarea
                id="customReason"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder={t('candidates.moveForward.customReasonPlaceholder')}
                className="min-h-[80px] resize-none border-2 focus:border-emerald-500"
                maxLength={300}
              />
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">
                  {t('candidates.moveForward.customReasonHelpText')}
                </span>
                <span className="text-xs text-muted-foreground">
                  {customReason.length}/300
                </span>
              </div>
            </div>
          )}
          
          {!isOtherSelected && selectedReason && (
            <div className="text-xs text-muted-foreground mt-2">
              {t('candidates.moveForward.reasonHelpText')}
            </div>
          )}
        </div>

        {/* Simple Warning */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 dark:bg-amber-950/20 dark:border-amber-800">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span className="text-sm text-amber-700 dark:text-amber-300 font-medium">
              {t('candidates.moveForward.warning')}
            </span>
          </div>
        </div>

        <DialogFooter className="gap-3 pt-2 border-t mt-2">
          <Button 
            variant="outline" 
            onClick={handleCancel}
            disabled={isSubmitting}
            className="px-6"
          >
            {t('candidates.moveForward.cancelButton')}
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-6"
          >
            {isSubmitting ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground mr-2" />
                {t('candidates.moveForward.movingText')}
              </>
            ) : (
              <>
                {t('candidates.moveForward.confirmButton')}
                <ArrowRight className="h-4 w-4 ml-2" />
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
