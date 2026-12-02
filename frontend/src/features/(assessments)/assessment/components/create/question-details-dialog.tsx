'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Calendar,
  Trophy,
  Tag,
  CheckCircle,
  Code,
  HelpCircle,
  Globe,
  Lock,
  FileText,
  User,
  BarChart3,
  MessageSquare
} from 'lucide-react';
import type { Question } from '@/types/assessment';
import { useTranslation } from '@/components/providers/i18n-provider';

interface MCQOption {
  description: string;
  is_correct: boolean;
}

interface CodingExtraData {
  input_description?: string;
  output_description?: string;
  constraints?: string;
  sample_test_cases?: Array<{
    test_case_id: number;
    input: string;
    output: string;
    explanation?: string;
  }>;
}

interface MCQExtraData {
  options: MCQOption[];
}

interface QuestionDetailDialogProps {
  question: Question | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuestionDetailDialog({
  question,
  open,
  onOpenChange
}: QuestionDetailDialogProps) {
  const { t } = useTranslation();
  
  if (!question) return null;

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Easy':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800';
      case 'Hard':
        return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-950 dark:text-gray-300 dark:border-gray-800';
    }
  };

  const getTypeIcon = (questionType: number) => {
    switch (questionType) {
      case 1:
        return <Code className='h-4 w-4' />;
      case 2:
        return <HelpCircle className='h-4 w-4' />;
      case 3:
        return <MessageSquare className='h-4 w-4' />;
      default:
        return <FileText className='h-4 w-4' />;
    }
  };

  const getTypeLabel = (questionType: number) => {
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

  const renderCodingQuestion = () => {
    const extraData = question.extra_data as CodingExtraData;
    if (!extraData) return null;

    return (
      <div className='space-y-6'>
        {extraData.input_description && (
          <div className='space-y-3'>
            <h4 className='text-foreground text-sm font-semibold'>
              {t('assessments.questions.details.inputDescription')}
            </h4>
            <div className='bg-muted/50 rounded-lg border p-4'>
              <p className='text-sm leading-relaxed whitespace-pre-wrap'>
                {extraData.input_description}
              </p>
            </div>
          </div>
        )}

        {extraData.output_description && (
          <div className='space-y-3'>
            <h4 className='text-foreground text-sm font-semibold'>
              {t('assessments.questions.details.outputDescription')}
            </h4>
            <div className='bg-muted/50 rounded-lg border p-4'>
              <p className='text-sm leading-relaxed whitespace-pre-wrap'>
                {extraData.output_description}
              </p>
            </div>
          </div>
        )}

        {extraData.constraints && (
          <div className='space-y-3'>
            <h4 className='text-foreground text-sm font-semibold'>
              {t('assessments.questions.details.constraints')}
            </h4>
            <div className='bg-muted/50 rounded-lg border p-4'>
              <p className='text-sm leading-relaxed whitespace-pre-wrap'>
                {extraData.constraints}
              </p>
            </div>
          </div>
        )}

        {extraData.sample_test_cases &&
          extraData.sample_test_cases.length > 0 && (
            <div className='space-y-4'>
              <h4 className='text-foreground text-sm font-semibold'>
                {t('assessments.questions.details.sampleTestCases')}
              </h4>
              <div className='space-y-4'>
                {extraData.sample_test_cases.map((testCase, index) => (
                  <div
                    key={testCase.test_case_id}
                    className='space-y-4 rounded-lg border p-4'
                  >
                    <h5 className='text-foreground text-sm font-medium'>
                      {t('assessments.questions.details.testCase')} {index + 1}
                    </h5>
                    <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                      <div className='space-y-2'>
                        <span className='text-muted-foreground text-xs font-medium tracking-wide uppercase'>
                          Input
                        </span>
                        <pre className='bg-muted overflow-x-auto rounded-md border p-3 font-mono text-xs'>
                          {testCase.input}
                        </pre>
                      </div>
                      <div className='space-y-2'>
                        <span className='text-muted-foreground text-xs font-medium tracking-wide uppercase'>
                          Output
                        </span>
                        <pre className='bg-muted overflow-x-auto rounded-md border p-3 font-mono text-xs'>
                          {testCase.output}
                        </pre>
                      </div>
                    </div>
                    {testCase.explanation && (
                      <div className='space-y-2'>
                        <span className='text-muted-foreground text-xs font-medium tracking-wide uppercase'>
                          Explanation
                        </span>
                        <p className='text-muted-foreground text-sm leading-relaxed'>
                          {testCase.explanation}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
      </div>
    );
  };

  const renderMCQQuestion = () => {
    const extraData = question.extra_data as MCQExtraData;
    if (!extraData?.options || extraData.options.length === 0) {
      return (
        <div className='py-8 text-center'>
          <HelpCircle className='text-muted-foreground/50 mx-auto mb-3 h-8 w-8' />
          <p className='text-muted-foreground text-sm'>
            {t('assessments.questions.details.noOptions')}
          </p>
        </div>
      );
    }

    return (
      <div className='space-y-4'>
        <h4 className='text-foreground text-sm font-semibold'>
          {t('assessments.questions.details.answerOptions')}
        </h4>
        <div className='space-y-3'>
          {extraData.options.map((option, index) => (
            <div
              key={index}
              className={`flex items-start gap-3 rounded-lg border p-4 transition-colors ${
                option.is_correct
                  ? 'border-primary bg-primary/10'
                  : 'border-border bg-muted/30'
              }`}
            >
              <div className='min-w-0 flex-1'>
                <p
                  className={`text-sm leading-relaxed ${
                    option.is_correct ? 'font-medium' : 'text-foreground'
                  }`}
                >
                  {option.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderDescriptiveQuestion = () => {
    return (
      <div className='space-y-4'>
        <h4 className='text-foreground text-sm font-semibold'>{t('assessments.questions.details.type')}</h4>
        <div className='bg-muted/50 rounded-lg border p-4'>
          <p className='text-muted-foreground text-sm leading-relaxed'>
            {t('assessments.questions.details.descriptiveType')}
          </p>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='flex h-[90vh] w-[95vw] max-w-[90vw] flex-col overflow-hidden lg:max-w-4xl xl:max-w-[60vw]'>
        <DialogHeader className='bg-background flex-shrink-0 border-b px-6 pt-6 pb-4'>
          <DialogTitle className='flex items-center gap-3 text-lg'>
            <div className='flex items-center gap-2'>
              {getTypeIcon(question.question_type)}
              <span className='flex-1 truncate font-semibold'>
                {question.question_name}
              </span>
            </div>
            <Badge
              className={`${getDifficultyColor(question.difficulty)} font-medium`}
            >
              {getDifficultyLabel(question.difficulty)}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className='flex-1 overflow-hidden'>
          <ScrollArea className='h-full'>
            <div className='space-y-8 px-6 py-6'>
              {/* All the existing content remains the same */}
              {/* Question Stats */}
              <div className='grid grid-cols-2 gap-6 md:grid-cols-4'>
                <div className='space-y-2'>
                  <div className='text-muted-foreground flex items-center gap-2 text-xs font-medium tracking-wide uppercase'>
                    <Trophy className='h-3 w-3' />
                    Score
                  </div>
                  <div className='text-foreground font-semibold'>
                    {question.score || 'N/A'}
                  </div>
                </div>
                <div className='space-y-2'>
                  <div className='text-muted-foreground flex items-center gap-2 text-xs font-medium tracking-wide uppercase'>
                    <BarChart3 className='h-3 w-3' />
                    Uses
                  </div>
                  <div className='text-foreground font-semibold'>
                    {question.number_of_uses}
                  </div>
                </div>
                <div className='space-y-2'>
                  <div className='text-muted-foreground flex items-center gap-2 text-xs font-medium tracking-wide uppercase'>
                    <Calendar className='h-3 w-3' />
                    Last Used
                  </div>
                  <div className='text-foreground text-sm font-medium'>
                    {question.last_used}
                  </div>
                </div>
              </div>

              {/* Question Info Badges */}
              <div className='flex flex-wrap items-center gap-2'>
                <Badge
                  variant='outline'
                  className='flex items-center gap-1.5 font-medium'
                >
                  {getTypeIcon(question.question_type)}
                  {getTypeLabel(question.question_type)}
                </Badge>
                <Badge
                  variant={question.is_public ? 'default' : 'secondary'}
                  className='flex items-center gap-1.5 font-medium'
                >
                  {question.is_public ? (
                    <Globe className='h-3 w-3' />
                  ) : (
                    <Lock className='h-3 w-3' />
                  )}
                  {question.is_public ? 'Public' : 'Private'}
                </Badge>
                {question.is_ai_generated && (
                  <Badge variant='outline' className='font-medium'>
                    AI Generated
                  </Badge>
                )}
                {question.is_in_assessment && (
                  <Badge variant='default' className='font-medium'>
                    In Assessment
                  </Badge>
                )}
              </div>

              {/* Sub Category */}
              {question.sub_category && (
                <div className='space-y-3'>
                  <h4 className='text-muted-foreground text-xs font-medium tracking-wide uppercase'>
                    Sub Category
                  </h4>
                  <Badge variant='outline' className='font-medium'>
                    {question.sub_category}
                  </Badge>
                </div>
              )}

              {/* Question Description */}
              <div className='space-y-4'>
                <div className='flex items-center gap-2'>
                  <FileText className='text-muted-foreground h-4 w-4' />
                  <h4 className='text-foreground font-semibold'>
                    Question Description
                  </h4>
                </div>
                <div className='bg-muted/50 rounded-lg border p-4'>
                  <p className='text-foreground text-sm leading-relaxed whitespace-pre-wrap'>
                    {question.question_description}
                  </p>
                </div>
              </div>

              <Separator />

              {/* Question Type Specific Content */}
              {question.question_type === 1 && renderCodingQuestion()}
              {question.question_type === 2 && renderMCQQuestion()}
              {question.question_type === 3 && renderDescriptiveQuestion()}

              {/* Additional Info */}
              <div className='space-y-4'>
                <h4 className='text-foreground font-semibold'>
                  Additional Information
                </h4>
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                  <div className='flex items-center gap-3 text-sm'>
                    <BarChart3 className='text-muted-foreground h-4 w-4 flex-shrink-0' />
                    <span className='text-muted-foreground'>Use count:</span>
                    <span className='text-foreground font-medium'>
                      {question.use_count || 0}
                    </span>
                  </div>
                  {question.latest_assessment_date && (
                    <div className='flex items-center gap-3 text-sm'>
                      <Calendar className='text-muted-foreground h-4 w-4 flex-shrink-0' />
                      <span className='text-muted-foreground'>
                        Latest assessment:
                      </span>
                      <span className='text-foreground font-medium'>
                        {new Date(
                          question.latest_assessment_date
                        ).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                  {question.stimulus && (
                    <div className='flex items-center gap-3 text-sm'>
                      <FileText className='text-muted-foreground h-4 w-4 flex-shrink-0' />
                      <span className='text-foreground font-medium'>
                        Has stimulus
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
