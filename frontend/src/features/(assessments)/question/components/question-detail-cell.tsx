'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import {
  FileText,
  Globe,
  Lock,
  Code,
  HelpCircle,
  ClipboardList
} from 'lucide-react';
import { useState } from 'react';
import { Question } from '@/types/assessment';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

interface MCQOption {
  description: string;
  is_correct: boolean;
}

interface CodingExtraData {
  input_description: string;
  output_description: string;
  constraints: string;
  sample_test_cases: Array<{
    test_case_id: number;
    input: string;
    output: string;
    explanation: string;
  }>;
}

interface MCQExtraData {
  options: MCQOption[];
}

interface AssignmentExtraData {
  recommended_time?: string;
  skills?: string;
  instructions?: string;
  requirements?: string[];
  deliverables?: string[];
}

export function QuestionDetailsDialog({ question }: { question: Question }) {
  const [open, setOpen] = useState(false);

  const getDifficultyLabel = (level: number) => {
    switch (level) {
      case 1:
        return 'Easy';
      case 2:
        return 'Medium';
      case 3:
        return 'Hard';
      default:
        return 'Unknown';
    }
  };

  const getTypeLabel = (type: number) => {
    switch (type) {
      case 1:
        return 'Coding';
      case 2:
        return 'MCQ';
      case 4:
        return 'Assignment';
      default:
        return 'Unknown';
    }
  };

  const getDifficultyVariant = (level: number) => {
    switch (level) {
      case 1:
        return 'secondary' as const;
      case 2:
        return 'outline' as const;
      case 3:
        return 'destructive' as const;
      default:
        return 'secondary' as const;
    }
  };

  const renderCodingQuestion = () => {
    const extraData = question.extra_data as CodingExtraData;

    if (!extraData) {
      return (
        <div className='text-muted-foreground py-8 text-center'>
          <Code className='mx-auto mb-2 h-12 w-12 opacity-50' />
          <p>No coding details available for this question.</p>
        </div>
      );
    }

    return (
      <div className='space-y-6'>
        {/* Input Description */}
        {extraData.input_description && (
          <div className='space-y-2'>
            <h4 className='text-muted-foreground text-sm font-medium'>
              Input Description:
            </h4>
            <div className='bg-muted rounded-md p-3'>
              <p className='text-sm whitespace-pre-wrap'>
                {extraData.input_description}
              </p>
            </div>
          </div>
        )}

        {/* Output Description */}
        {extraData.output_description && (
          <div className='space-y-2'>
            <h4 className='text-muted-foreground text-sm font-medium'>
              Output Description:
            </h4>
            <div className='bg-muted rounded-md p-3'>
              <p className='text-sm whitespace-pre-wrap'>
                {extraData.output_description}
              </p>
            </div>
          </div>
        )}

        {/* Constraints */}
        {extraData.constraints && (
          <div className='space-y-2'>
            <h4 className='text-muted-foreground text-sm font-medium'>
              Constraints:
            </h4>
            <div className='bg-muted rounded-md p-3'>
              <p className='text-sm whitespace-pre-wrap'>
                {extraData.constraints}
              </p>
            </div>
          </div>
        )}

        {/* Sample Test Cases */}
        {extraData.sample_test_cases &&
          extraData.sample_test_cases.length > 0 && (
            <div className='space-y-4'>
              <h4 className='text-muted-foreground text-sm font-medium'>
                Sample Test Cases:
              </h4>
              {extraData.sample_test_cases.map((testCase, index) => (
                <div
                  key={testCase.test_case_id || index}
                  className='space-y-3 rounded-lg border p-4'
                >
                  <h5 className='text-sm font-medium'>Test Case {index + 1}</h5>

                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <div className='space-y-2'>
                      <Label className='text-muted-foreground text-xs font-medium'>
                        Input:
                      </Label>
                      <pre className='bg-muted overflow-x-auto rounded p-2 text-xs'>
                        {testCase.input}
                      </pre>
                    </div>

                    <div className='space-y-2'>
                      <Label className='text-muted-foreground text-xs font-medium'>
                        Output:
                      </Label>
                      <pre className='bg-muted overflow-x-auto rounded p-2 text-xs'>
                        {testCase.output}
                      </pre>
                    </div>
                  </div>

                  {testCase.explanation && (
                    <div className='space-y-2'>
                      <Label className='text-muted-foreground text-xs font-medium'>
                        Explanation:
                      </Label>
                      <div
                        className='text-muted-foreground text-sm'
                        dangerouslySetInnerHTML={{
                          __html: testCase.explanation
                        }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
      </div>
    );
  };

  const renderMCQQuestion = () => {
    const extraData = question.extra_data as MCQExtraData;

    if (!extraData || !extraData.options || extraData.options.length === 0) {
      return (
        <div className='text-muted-foreground py-8 text-center'>
          <HelpCircle className='mx-auto mb-2 h-12 w-12 opacity-50' />
          <p>No options available for this question.</p>
        </div>
      );
    }

    const correctAnswer = extraData.options.find(
      (option: MCQOption) => option.is_correct
    )?.description;

    return (
      <div className='space-y-4'>
        <h4 className='font-medium'>Answer Options:</h4>
        <RadioGroup value={correctAnswer} className='space-y-3'>
          {extraData.options.map((option: MCQOption, index: number) => (
            <div
              key={index}
              className={`flex items-center space-x-3 rounded-lg border p-4 transition-colors ${
                option.is_correct
                  ? 'border-primary bg-primary/10'
                  : 'hover:bg-muted/50'
              }`}
            >
              <RadioGroupItem
                value={option.description}
                id={`option-${index}`}
                disabled
                className={
                  option.is_correct ? 'border-primary text-primary' : ''
                }
              />
              <Label
                htmlFor={`option-${index}`}
                className='flex-1 cursor-pointer'
              >
                <div className='flex items-center justify-between'>
                  <span className='text-sm'>{option.description}</span>
                  {option.is_correct && (
                    <Badge variant='default' className='ml-2 text-xs'>
                      Correct Answer
                    </Badge>
                  )}
                </div>
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>
    );
  };

  const renderAssignmentQuestion = () => {
    const extraData = question.extra_data as AssignmentExtraData;

    if (!extraData) {
      return (
        <div className='text-muted-foreground py-8 text-center'>
          <ClipboardList className='mx-auto mb-2 h-12 w-12 opacity-50' />
          <p>No assignment details available for this question.</p>
        </div>
      );
    }

    return (
      <div className='space-y-6'>
        {/* Recommended Time */}
        {extraData.recommended_time && (
          <div className='space-y-2'>
            <h4 className='text-muted-foreground text-sm font-medium'>
              Recommended Time:
            </h4>
            <div className='bg-muted rounded-md p-3'>
              <p className='text-sm font-medium'>
                {extraData.recommended_time}
              </p>
            </div>
          </div>
        )}

        {/* Skills */}
        {extraData.skills && (
          <div className='space-y-2'>
            <h4 className='text-muted-foreground text-sm font-medium'>
              Skills Required:
            </h4>
            <div className='bg-muted rounded-md p-3'>
              <p className='text-sm'>{extraData.skills}</p>
            </div>
          </div>
        )}

        {/* Instructions */}
        {extraData.instructions && (
          <div className='space-y-2'>
            <h4 className='text-muted-foreground text-sm font-medium'>
              Instructions:
            </h4>
            <div className='bg-muted rounded-md p-3'>
              <div
                className='text-sm'
                dangerouslySetInnerHTML={{ __html: extraData.instructions }}
              />
            </div>
          </div>
        )}

        {/* Requirements */}
        {extraData.requirements && extraData.requirements.length > 0 && (
          <div className='space-y-2'>
            <h4 className='text-muted-foreground text-sm font-medium'>
              Requirements:
            </h4>
            <div className='space-y-2'>
              {extraData.requirements.map((requirement, index) => (
                <div key={index} className='flex items-start space-x-2'>
                  <span className='text-muted-foreground mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-current' />
                  <p className='text-sm'>{requirement}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Deliverables */}
        {extraData.deliverables && extraData.deliverables.length > 0 && (
          <div className='space-y-2'>
            <h4 className='text-muted-foreground text-sm font-medium'>
              Deliverables:
            </h4>
            <div className='space-y-2'>
              {extraData.deliverables.map((deliverable, index) => (
                <div key={index} className='flex items-start space-x-2'>
                  <span className='text-muted-foreground mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-current' />
                  <p className='text-sm'>{deliverable}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const getQuestionIcon = () => {
    switch (question.question_type) {
      case 1:
        return <Code className='h-5 w-5' />;
      case 2:
        return <HelpCircle className='h-5 w-5' />;
      case 4:
        return <ClipboardList className='h-5 w-5' />;
      default:
        return <FileText className='h-5 w-5' />;
    }
  };

  const renderQuestionContent = () => {
    switch (question.question_type) {
      case 1: // Coding
        return renderCodingQuestion();
      case 2: // MCQ
        return renderMCQQuestion();
      case 4: // Assignment
        return renderAssignmentQuestion();
      default:
        return (
          <div className='text-muted-foreground py-8 text-center'>
            <FileText className='mx-auto mb-2 h-12 w-12 opacity-50' />
            <p>Question type not supported.</p>
          </div>
        );
    }
  };

  const getCategoryDisplay = (category: any) => {
    if (Array.isArray(category) && category.length > 0) {
      if (typeof category[0] === 'object' && category[0]?.category_name) {
        return category.map((cat: any) => ({
          id: cat.category_id || cat.id,
          name: cat.category_name || cat.name
        }));
      } else if (typeof category[0] === 'number') {
        return category.map((catId: number) => ({
          id: catId,
          name: `Category ${catId}`
        }));
      }
    }
    return [];
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant='link'
          className='text-accent-foreground h-auto cursor-pointer justify-start p-0 hover:no-underline'
        >
          <span className='max-w-[200px] truncate text-left'>
            {question.question_name}
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className='max-h-[80vh] overflow-y-auto sm:max-w-[800px]'>
        <DialogHeader>
          <DialogTitle className='flex items-center gap-2'>
            {getQuestionIcon()}
            Question Details
          </DialogTitle>
        </DialogHeader>

        <div className='space-y-6'>
          {/* Question Info */}
          <div className='space-y-4'>
            <div>
              <h3 className='mb-2 text-lg font-semibold'>
                {question.question_name}
              </h3>
              <div
                className='text-muted-foreground'
                dangerouslySetInnerHTML={{
                  __html: question.question_description
                }}
              />
            </div>

            <div className='flex flex-wrap items-center gap-2'>
              <Badge variant='outline'>Score: {question.score}</Badge>
              <Badge variant={getDifficultyVariant(question.level)}>
                {getDifficultyLabel(question.level)}
              </Badge>
              <Badge variant='outline'>
                {getTypeLabel(question.question_type)}
              </Badge>
              <Badge
                variant={question.is_public ? 'default' : 'secondary'}
                className='flex items-center gap-1'
              >
                {question.is_public ? (
                  <Globe className='h-3 w-3' />
                ) : (
                  <Lock className='h-3 w-3' />
                )}
                {question.is_public ? 'Public' : 'Private'}
              </Badge>
              {question.is_ai_generated && (
                <Badge variant='outline' className='text-xs'>
                  AI Generated
                </Badge>
              )}
            </div>

           

          </div>

          <Separator />

          {/* Question Type Specific Content */}
          {renderQuestionContent()}

          {/* Additional Info */}
          <div className='border-t pt-4'>
            <div className='text-muted-foreground grid grid-cols-2 gap-4 text-xs'>
              <div>
                <span className='font-medium'>Use Count:</span>{' '}
                {question.use_count || 0}
              </div>
              {question.latest_assessment_date && (
                <div>
                  <span className='font-medium'>Last Used:</span>{' '}
                  {new Date(
                    question.latest_assessment_date
                  ).toLocaleDateString()}
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
