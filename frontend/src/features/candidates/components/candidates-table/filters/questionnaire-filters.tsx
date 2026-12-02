'use client';

import * as React from 'react';
import { Plus, Trash2, CheckIcon, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { cn } from '@/lib/utils';
import { fetchQuestionnairesByjobId } from '@/lib/actions/metadata';
import type { QuestionType } from '@/types/questionnaire';

export interface PreScreeningFilter {
  questionId: number;
  expectedAnswer: string | string[];
}

export interface PreScreeningFiltersState {
  questionnaireFilters: PreScreeningFilter[];
}

interface PreScreeningFiltersProps {
  filters: PreScreeningFiltersState;
  onFiltersChange: (filters: PreScreeningFiltersState) => void;
  jobId: string;
}

interface QuestionOption {
  id: number;
  question: string;
  questionType: QuestionType;
  options?: string[];
}

const ALLOWED_QUESTION_TYPES: QuestionType[] = [
  'SINGLE_CHOICE',
  'MULTIPLE_CHOICE',
  'BOOLEAN',
  'NUMBER',
  'DATE'
];

export function PreScreeningFilters({
  filters,
  onFiltersChange,
  jobId
}: PreScreeningFiltersProps) {
  const [questions, setQuestions] = React.useState<QuestionOption[]>([]);
  const [loading, setLoading] = React.useState(false);

  // Fetch questions on mount
  React.useEffect(() => {
    if (jobId) {
      setLoading(true);
      fetchQuestionnairesByjobId(jobId)
        .then((result) => {
          const questionnaires = result.data || [];
          // Filter only allowed question types
          const filteredQuestions = questionnaires.filter(
            (q: any) => ALLOWED_QUESTION_TYPES.includes(q.questionType)
          );
          setQuestions(
            filteredQuestions.map((q: any) => ({
              id: q.id,
              question: q.question || q.name,
              questionType: q.questionType,
              options: q.options
            }))
          );
          setLoading(false);
        })
        .catch(() => {
          setQuestions([]);
          setLoading(false);
        });
    }
  }, [jobId]);

  const addPreScreeningFilter = () => {
    onFiltersChange({
      questionnaireFilters: [
        ...filters.questionnaireFilters,
        { questionId: 0, expectedAnswer: '' }
      ]
    });
  };

  const removePreScreeningFilter = (index: number) => {
    onFiltersChange({
      questionnaireFilters: filters.questionnaireFilters.filter((_, i) => i !== index)
    });
  };

  const updatePreScreeningFilter = (
    index: number,
    key: keyof PreScreeningFilter,
    value: any
  ) => {
    const newFilters = [...filters.questionnaireFilters];
    newFilters[index] = { ...newFilters[index], [key]: value };
    
    // Reset expected answer when question changes
    if (key === 'questionId') {
      newFilters[index].expectedAnswer = '';
    }
    
    onFiltersChange({ questionnaireFilters: newFilters });
  };

  return (
    <div className="space-y-4">
      {loading ? (
        <div className="flex flex-col items-center justify-center py-6 px-4 border border-dashed rounded-lg">
          <Loader2 className="h-5 w-5 text-muted-foreground mb-2 animate-spin" />
          <p className="text-sm text-muted-foreground">Loading questions...</p>
        </div>
      ) : questions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 px-4 border border-dashed rounded-lg">
          <p className="text-sm text-muted-foreground mb-1">No filterable questions</p>
          <p className="text-xs text-muted-foreground text-center">
            Only choice, boolean, number, and date questions can be filtered
          </p>
        </div>
      ) : filters.questionnaireFilters.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-6 px-4 border border-dashed rounded-lg">
          <p className="text-sm text-muted-foreground mb-1">No pre screening filters added</p>
          <p className="text-xs text-muted-foreground text-center mb-3">
            Filter candidates by their pre screening responses
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addPreScreeningFilter}
            className="h-8"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add Question Filter
          </Button>
        </div>
      ) : (
        <>
          <div className="space-y-2 max-h-[260px] overflow-y-auto">
            {filters.questionnaireFilters.map((filter, index) => {
              const selectedQuestion = questions.find((q) => q.id === filter.questionId);
              return (
                <div
                  key={index}
                  className="rounded-md border p-3"
                >
                  {/* Question Selection */}
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <div className="flex-1 space-y-1.5">
                        <label className="text-xs text-muted-foreground">
                          Question
                        </label>
                        <QuestionSelect
                          value={filter.questionId}
                          onChange={(value) => updatePreScreeningFilter(index, 'questionId', value)}
                          questions={questions}
                        />
                      </div>
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removePreScreeningFilter(index)}
                          className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Expected Answer - rendered based on question type */}
                    {selectedQuestion && (
                      <div className="space-y-1.5">
                        <label className="text-xs text-muted-foreground">
                          Expected Answer
                        </label>
                        <AnswerInput
                          questionType={selectedQuestion.questionType}
                          options={selectedQuestion.options}
                          value={filter.expectedAnswer}
                          onChange={(value) =>
                            updatePreScreeningFilter(index, 'expectedAnswer', value)
                          }
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addPreScreeningFilter}
            className="w-full h-9 border-dashed"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            Add Another Question
          </Button>
        </>
      )}
    </div>
  );
}

function QuestionSelect({
  value,
  onChange,
  questions
}: {
  value: number;
  onChange: (value: number) => void;
  questions: QuestionOption[];
}) {
  const [open, setOpen] = React.useState(false);
  const selectedQuestion = questions.find((q) => q.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-between h-9 font-normal">
          <span className="truncate text-left flex-1">
            {selectedQuestion ? (
              <span className="block truncate">{selectedQuestion.question}</span>
            ) : (
              <span className="text-muted-foreground">Select question...</span>
            )}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[350px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search questions..." />
          <CommandList>
            <CommandEmpty>No questions found.</CommandEmpty>
            <CommandGroup>
              {questions.map((question) => {
                const isSelected = value === question.id;
                return (
                  <CommandItem
                    key={question.id}
                    onSelect={() => {
                      onChange(question.id);
                      setOpen(false);
                    }}
                    className="flex items-start gap-2"
                  >
                    <div
                      className={cn(
                        'border-primary flex size-4 items-center justify-center rounded-sm border mt-0.5 shrink-0',
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'opacity-50'
                      )}
                    >
                      {isSelected && <CheckIcon className="size-3" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="truncate">{question.question}</div>
                      <div className="text-xs text-muted-foreground">
                        {question.questionType.replace('_', ' ')}
                      </div>
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function AnswerInput({
  questionType,
  options,
  value,
  onChange
}: {
  questionType: QuestionType;
  options?: string[];
  value: string | string[];
  onChange: (value: string | string[]) => void;
}) {
  switch (questionType) {
    case 'SINGLE_CHOICE':
      return (
        <SingleChoiceInput
          options={options || []}
          value={typeof value === 'string' ? value : ''}
          onChange={onChange}
        />
      );

    case 'MULTIPLE_CHOICE':
      return (
        <MultipleChoiceInput
          options={options || []}
          value={Array.isArray(value) ? value : []}
          onChange={onChange}
        />
      );

    case 'BOOLEAN':
      return (
        <BooleanInput
          value={typeof value === 'string' ? value : ''}
          onChange={onChange}
        />
      );

    case 'NUMBER':
      return (
        <Input
          type="number"
          inputMode="numeric"
          placeholder="Enter expected number..."
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          className="h-9"
        />
      );

    case 'DATE':
      return (
        <Input
          type="date"
          placeholder="Select expected date..."
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          className="h-9"
        />
      );

    default:
      return (
        <Input
          placeholder="Enter expected answer..."
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          className="h-9"
        />
      );
  }
}

function SingleChoiceInput({
  options,
  value,
  onChange
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-between h-9 font-normal">
          <span className="truncate">
            {value || <span className="text-muted-foreground">Select answer...</span>}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search options..." />
          <CommandList>
            <CommandEmpty>No options found.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = value === option;
                return (
                  <CommandItem
                    key={option}
                    onSelect={() => {
                      onChange(option);
                      setOpen(false);
                    }}
                  >
                    <div
                      className={cn(
                        'border-primary flex size-4 items-center justify-center rounded-sm border mr-2',
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'opacity-50'
                      )}
                    >
                      {isSelected && <CheckIcon className="size-4" />}
                    </div>
                    {option}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function MultipleChoiceInput({
  options,
  value,
  onChange
}: {
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const [open, setOpen] = React.useState(false);

  const toggleOption = (option: string) => {
    const newValue = value.includes(option)
      ? value.filter((v) => v !== option)
      : [...value, option];
    onChange(newValue);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-between h-9 font-normal">
          <span className="truncate">
            {value.length > 0 ? (
              `${value.length} option${value.length > 1 ? 's' : ''} selected`
            ) : (
              <span className="text-muted-foreground">Select answers...</span>
            )}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search options..." />
          <CommandList>
            <CommandEmpty>No options found.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = value.includes(option);
                return (
                  <CommandItem
                    key={option}
                    onSelect={() => toggleOption(option)}
                  >
                    <div
                      className={cn(
                        'border-primary flex size-4 items-center justify-center rounded-sm border mr-2',
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'opacity-50'
                      )}
                    >
                      {isSelected && <CheckIcon className="size-4" />}
                    </div>
                    {option}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function BooleanInput({
  value,
  onChange
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const options = [
    { label: 'Yes', value: 'true' },
    { label: 'No', value: 'false' }
  ];

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="w-full justify-between h-9 font-normal">
          <span className="truncate">
            {selectedOption ? (
              selectedOption.label
            ) : (
              <span className="text-muted-foreground">Select answer...</span>
            )}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[150px] p-0" align="start">
        <Command>
          <CommandList>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = value === option.value;
                return (
                  <CommandItem
                    key={option.value}
                    onSelect={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                  >
                    <div
                      className={cn(
                        'border-primary flex size-4 items-center justify-center rounded-sm border mr-2',
                        isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'opacity-50'
                      )}
                    >
                      {isSelected && <CheckIcon className="size-4" />}
                    </div>
                    {option.label}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
