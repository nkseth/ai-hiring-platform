'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ArrowRightIcon, UserIcon, TrendingUpIcon, FastForwardIcon } from 'lucide-react';
import { moveCandidateForward } from '@/lib/actions/candidate';
import { formatServerActionError } from '@/lib/error-handling';

interface MoveCandidateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateId: string;
  candidateName?: string;
  nextStage?: {
    key: string;
    label: string;
    isLevel: boolean;
  } | null;
}

export function MoveCandidateDialog(props: MoveCandidateDialogProps) {
  const { open, onOpenChange, candidateId, candidateName = 'Candidate', nextStage } = props;
  const [feedbackNotes, setFeedbackNotes] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!nextStage) return;
    
    setIsLoading(true);
    try {
      await moveCandidateForward(candidateId, feedbackNotes.trim() || undefined);
      onOpenChange(false);
      setFeedbackNotes(''); // Clear feedback notes after successful submission
      // Could add a success toast here
    } catch (error) {
      // Display actual error message instead of generic one
      const errorMessage = formatServerActionError(error);
      alert(`Error: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setFeedbackNotes('');
    onOpenChange(false);
  };

  if (!nextStage) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Move Candidate Forward
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-1.5">
            Advance this candidate to the next stage in the hiring process.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg border border-border/50">
            <Avatar className="h-10 w-10">
              <AvatarFallback className="bg-primary/10 text-primary">
                <UserIcon className="h-5 w-5" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="font-medium text-sm">{candidateName}</p>
              <p className="text-xs text-muted-foreground">Candidate ID: {candidateId}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 bg-muted/30 rounded-lg border border-border/50">
            <div className="flex items-center gap-2">
              <TrendingUpIcon className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">Current Stage</span>
            </div>
            
            <ArrowRightIcon className="h-4 w-4 text-muted-foreground/50" />
            
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-primary" />
              <span className="text-sm font-medium text-foreground">
                Next: {nextStage.label}
              </span>
            </div>
          </div>

          {/* Feedback Notes */}
          <div className="space-y-2">
            <Label htmlFor="feedback" className="text-sm font-medium">
              Feedback Notes (Optional)
            </Label>
            <Textarea
              id="feedback"
              placeholder="Add any feedback or notes about this candidate's progress..."
              value={feedbackNotes}
              onChange={(e) => setFeedbackNotes(e.target.value)}
              className="min-h-[80px] resize-none"
              maxLength={500}
            />
            <p className="text-xs text-muted-foreground">
              {feedbackNotes.length}/500 characters
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 pt-2 border-t mt-2">
          <Button 
            variant="outline" 
            onClick={handleCancel}
            disabled={isLoading}
            className="min-w-[100px]"
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={isLoading}
            className="min-w-[120px]"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-2" />
                Moving...
              </>
            ) : (
              <>
                <ArrowRightIcon className="h-4 w-4 mr-2" />
                Move Forward
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
