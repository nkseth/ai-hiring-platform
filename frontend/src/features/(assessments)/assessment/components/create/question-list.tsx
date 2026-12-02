'use client';

import type React from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { useTranslation } from '@/components/providers/i18n-provider';
import { Plus, Minus, Calendar, BarChart3, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Question } from '@/types/assessment';
import { QuestionDetailDialog } from './question-details-dialog';

interface QuestionListProps {
  questions: Question[];
  onQuestionSelect: (questionId: number) => void;
  onQuestionRemove: (questionId: number) => void;
  mode?: 'create' | 'edit';
  pendingOperations?: Set<number>;
}

export function QuestionList({
  questions,
  onQuestionSelect,
  onQuestionRemove,
  mode = 'create',
  pendingOperations = new Set()
}: QuestionListProps) {
  const { t } = useTranslation();
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(
    null
  );
  const [dialogOpen, setDialogOpen] = useState(false);

  const isEditMode = mode === 'edit';

  const getDifficultyColor = (difficulty: string) => {
    const lowerDifficulty = difficulty.toLowerCase();
    switch (lowerDifficulty) {
      case 'easy':
        return 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400';
      case 'medium':
        return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'hard':
        return 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400';
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  const getQuestionTypeLabel = (questionType: number) => {
    switch (questionType) {
      case 1:
        return t('assessments.questions.list.types.coding');
      case 2:
        return t('assessments.questions.list.types.mcq');
      case 3:
        return t('assessments.questions.list.types.descriptive');
      case 4:
        return t('assessments.questions.list.types.assignment');
      default:
        return t('assessments.questions.list.types.assignment');
    }
  };

  const getDifficultyLabel = (difficulty: string) => {
    const lowerDifficulty = difficulty.toLowerCase();
    switch (lowerDifficulty) {
      case 'easy':
        return t('assessments.questions.filters.easy');
      case 'medium':
        return t('assessments.questions.filters.medium');
      case 'hard':
        return t('assessments.questions.filters.hard');
      default:
        return difficulty;
    }
  };

  const handleQuestionClick = (question: Question) => {
    setSelectedQuestion(question);
    setDialogOpen(true);
  };

  const handleQuestionAction = async (
    question: Question,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();

    if (question.is_in_assessment) {
      await onQuestionRemove(question.question_id);
    } else {
      await onQuestionSelect(question.question_id);
    }
  };

  if (questions.length === 0) {
    return (
      <div className='py-12 text-center'>
        <div className='space-y-3'>
          <div className='bg-muted mx-auto flex h-12 w-12 items-center justify-center rounded-full'>
            <BarChart3 className='text-muted-foreground h-6 w-6' />
          </div>
          <h4 className='font-medium'>{t('assessments.questions.list.noResults')}</h4>
          <p className='text-muted-foreground text-sm'>
            {t('assessments.questions.list.noResultsDescription')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className='space-y-3'>
        {questions.map((question) => {
          const isInAssessment = question.is_in_assessment;
          const isQuestionLoading = pendingOperations.has(question.question_id);

          return (
            <Card
              key={question.question_id}
              className={cn(
                'cursor-pointer transition-all duration-200 hover:shadow-md'
              )}
              onClick={() => handleQuestionClick(question)}
            >
              <CardContent className='p-4'>
                <div className='flex items-center gap-4'>
                  <div className='min-w-0 flex-1'>
                    <div className='flex items-center justify-between gap-4'>
                      <div className='min-w-0 flex-1'>
                        <h4 className='hover:text-primary truncate text-sm font-medium transition-colors'>
                          {question.question_name}
                        </h4>
                        <p className='text-muted-foreground mt-1 line-clamp-2 text-xs'>
                          {question.question_description}
                        </p>
                        <div className='mt-2 flex items-center gap-3'>
                          <Badge
                            className={getDifficultyColor(question.difficulty)}
                            variant='secondary'
                          >
                            {getDifficultyLabel(question.difficulty)}
                          </Badge>
                          <span className='text-muted-foreground text-xs'>
                            {question.category}
                          </span>
                          <Badge variant='outline' className='text-xs'>
                            {getQuestionTypeLabel(question.question_type)}
                          </Badge>
                        </div>
                      </div>
                      <div className='text-muted-foreground flex items-center gap-4 text-xs'>
                        <div className='flex items-center gap-1'>
                          <BarChart3 className='h-3 w-3' />
                          <span>{question.number_of_uses} {t('assessments.questions.list.uses')}</span>
                        </div>
                        <div className='flex items-center gap-1'>
                          <Calendar className='h-3 w-3' />
                          <span>{question.last_used}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className='flex items-center gap-2'>
                    {isInAssessment ? (
                      <Button
                        variant='destructive'
                        size='sm'
                        onClick={(e) => handleQuestionAction(question, e)}
                        disabled={isQuestionLoading || isEditMode}
                        className='h-8 px-3'
                      >
                        {isQuestionLoading ? (
                          <>
                            <Loader2 className='mr-1 h-3 w-3 animate-spin' />
                            {t('assessments.questions.list.removing')}
                          </>
                        ) : (
                          <>
                            <Minus className='mr-1 h-3 w-3' />
                            {t('assessments.questions.list.removeButton')}
                          </>
                        )}
                      </Button>
                    ) : (
                      <Button
                        variant='default'
                        size='sm'
                        onClick={(e) => handleQuestionAction(question, e)}
                        disabled={isQuestionLoading || isEditMode}
                        className='h-8 px-3'
                      >
                        {isQuestionLoading ? (
                          <>
                            <Loader2 className='mr-1 h-3 w-3 animate-spin' />
                            {t('assessments.questions.list.adding')}
                          </>
                        ) : (
                          <>
                            <Plus className='mr-1 h-3 w-3' />
                            {t('assessments.questions.list.addButton')}
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      <QuestionDetailDialog
        question={selectedQuestion}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </>
  );
}
