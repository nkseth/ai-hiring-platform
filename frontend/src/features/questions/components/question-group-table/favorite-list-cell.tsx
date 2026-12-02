'use client';

import type React from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Plus, Minus, Loader, ListPlus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { FavoriteQuestionList } from '@/types/assessment';
import {
  addQuestionToFavoriteList,
  removeQuestionFromFavoriteList
} from '@/lib/actions/assessment';
import { useRouter } from 'next/navigation';

interface FavoriteListCellProps {
  data: FavoriteQuestionList;
}

export const FavoriteListCell: React.FC<FavoriteListCellProps> = ({ data }) => {
  const [open, setOpen] = useState(false);
  const [assessmentId, setAssessmentId] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [questionList, setQuestionList] = useState<number[]>(
    data.question_list || []
  );
  const router = useRouter();

  const handleAdd = async () => {
    const id = parseInt(assessmentId);
    if (isNaN(id)) {
      toast.error('Please enter a valid assessment ID');
      return;
    }

    if (questionList.includes(id)) {
      toast.error('This question is already in the list');
      return;
    }

    setIsAdding(true);
    const result = await addQuestionToFavoriteList({
      question_list_id: data.id,
      assessment_id: id
    });

    if (result.success) {
      toast.success('Question added to list');
      setQuestionList((prev) => [...prev, id]);
      setAssessmentId('');
      router.refresh();
    } else {
      toast.error(result.error || 'Failed to add question');
    }
    setIsAdding(false);
  };

  const handleRemove = async (assessmentId: number) => {
    setRemovingId(assessmentId);
    const result = await removeQuestionFromFavoriteList({
      question_list_id: data.id,
      assessment_id: assessmentId
    });

    if (result.success) {
      toast.success('Question removed from list');
      setQuestionList((prev) => prev.filter((id) => id !== assessmentId));
      router.refresh();
    } else {
      toast.error(result.error || 'Failed to remove question');
    }
    setRemovingId(null);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant='ghost' size='sm' className='h-8 gap-1'>
          <ListPlus className='h-4 w-4' />
          Manage
        </Button>
      </DialogTrigger>
      <DialogContent className='flex max-h-[80vh] max-w-md flex-col'>
        <DialogHeader>
          <DialogTitle>{data.question_list_name}</DialogTitle>
          <DialogDescription>
            Add or remove questions from this list.
          </DialogDescription>
        </DialogHeader>

        <div className='flex gap-2'>
          <Input
            placeholder='Enter assessment ID'
            type='number'
            value={assessmentId}
            onChange={(e) => setAssessmentId(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
            className='text-sm'
          />
          <Button
            size='sm'
            onClick={handleAdd}
            disabled={isAdding || !assessmentId}
            className='shrink-0'
          >
            {isAdding ? (
              <Loader className='h-4 w-4 animate-spin' />
            ) : (
              <Plus className='h-4 w-4' />
            )}
            Add
          </Button>
        </div>

        <div className='min-h-0 flex-1 space-y-2 overflow-y-auto'>
          {questionList.length === 0 ? (
            <div className='bg-muted/20 rounded-lg border-2 border-dashed py-8 text-center'>
              <p className='text-muted-foreground text-sm'>
                No questions in this list yet
              </p>
            </div>
          ) : (
            questionList.map((qId) => (
              <div
                key={qId}
                className='flex items-center justify-between rounded-md border px-3 py-2'
              >
                <Badge variant='outline' className='font-mono'>
                  Assessment #{qId}
                </Badge>
                <Button
                  variant='ghost'
                  size='sm'
                  className='text-destructive hover:text-destructive h-7 w-7 p-0'
                  onClick={() => handleRemove(qId)}
                  disabled={removingId === qId}
                >
                  {removingId === qId ? (
                    <Loader className='h-3 w-3 animate-spin' />
                  ) : (
                    <Minus className='h-3 w-3' />
                  )}
                </Button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
