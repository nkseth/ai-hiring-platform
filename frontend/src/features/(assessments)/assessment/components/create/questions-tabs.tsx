import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { HelpCircle } from 'lucide-react';
import { QuestionFilters } from './question-filters';
import { QuestionList } from './question-list';
import { Pagination } from './pagination';
import type { Question } from '@/types/assessment';
import {
  addQuestionsToAssessment,
  getAssessmentQuestions,
  removeQuestionsFromAssessment
} from '@/lib/actions/assessment';
import { useDebounce } from '@/hooks/use-debounce';
import { toast } from 'sonner';
import { useTranslation } from '@/components/providers/i18n-provider';

interface QuestionsTabProps {
  assessmentId: number;
  assessmentType: number;
  refreshAssessmentData: () => Promise<void>;
  mode?: 'create' | 'edit';
}

interface FilterState {
  search: string;
  difficulty: string;
  visibility: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

interface PaginationState {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  nextCursor: number | null;
  previousCursor: number | null;
}

interface QuestionsData {
  questions: Question[];
  pagination: PaginationState;
  isLoading: boolean;
}

export default function QuestionsTab({
  assessmentId,
  assessmentType,
  refreshAssessmentData,
  mode = 'create'
}: QuestionsTabProps) {
  const { t } = useTranslation();
  // State management - simplified to single questions list
  const [questionsData, setQuestionsData] = useState<QuestionsData>({
    questions: [],
    pagination: {
      currentPage: 1,
      totalPages: 1,
      totalItems: 0,
      pageSize: 10,
      nextCursor: null,
      previousCursor: null
    },
    isLoading: false
  });

  // Track questions being added/removed to prevent double-clicks
  const [pendingOperations, setPendingOperations] = useState<Set<number>>(new Set());

  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    difficulty: 'all',
    visibility: 'all',
    sortBy: '',
    sortOrder: 'asc'
  });

  const debouncedSearch = useDebounce(filters.search, 500);

  // Memoized question transformation
  const transformQuestions = useCallback((questions: any[]): Question[] => {
    return questions.map((q: any) => {
      const extractString = (value: any, defaultValue = 'General'): string => {
        if (!value) return defaultValue;
        if (typeof value === 'string') return value;
        if (Array.isArray(value) && value.length > 0) {
          return (
            value[0]?.category_name || value[0]?.sub_category_name || value[0]
          );
        }
        if (typeof value === 'object' && value.category_name) {
          return value.category_name;
        }
        if (typeof value === 'object' && value.sub_category_name) {
          return value.sub_category_name;
        }
        return defaultValue;
      };

      return {
        id: q.question_id,
        question_id: q.question_id,
        question_name: q.question_name || '',
        question_description: q.question_description || '',
        score: q.score || 0,
        level: q.level || 1,
        question_type: q.question_type || 1,
        category: extractString(q.category, 'General'),
        sub_category: extractString(q.sub_category, ''),
        difficulty: q.level === 1 ? 'Easy' : q.level === 2 ? 'Medium' : 'Hard',
        number_of_uses: q.use_count || 0,
        last_used: q.latest_assessment_date
          ? new Date(q.latest_assessment_date).toLocaleDateString()
          : 'Never',
        is_public: q.is_public || false,
        stimulus: q.stimulus || '',
        is_in_assessment: q.is_in_assessment || false,
        extra_data: q.extra_data,
        created_by: q.created_by,
        use_count: q.use_count || 0,
        latest_assessment_id: q.latest_assessment_id,
        is_ai_generated: q.is_ai_generated || false,
        latest_assessment_date: q.latest_assessment_date
      };
    });
  }, []);

  // Memoized filter building - simplified for single list
  const buildFilters = useMemo(() => {
    return {
      page: questionsData.pagination.currentPage,
      pageSize: questionsData.pagination.pageSize,
      assessment_id: assessmentId,
      search: debouncedSearch,
      question_type: assessmentType,
      level:
        filters.difficulty !== 'all'
          ? Number.parseInt(filters.difficulty)
          : undefined,
      is_public:
        filters.visibility !== 'all'
          ? filters.visibility === 'true'
          : undefined,
      sortBy: filters.sortBy || undefined,
      sortOrder: filters.sortOrder
    };
  }, [assessmentId, assessmentType, debouncedSearch, filters, questionsData.pagination.currentPage, questionsData.pagination.pageSize]);

  // Optimized fetch function with loading states - simplified for single list
  const fetchQuestions = useCallback(
    async () => {
      // Set loading state
      setQuestionsData((prev) => ({
        ...prev,
        isLoading: true
      }));

      try {
        const filterParams = buildFilters;
        // Fetch all questions for the current filters
        const allQuestionsResponse = await getAssessmentQuestions(filterParams);
        if (allQuestionsResponse?.success) {
          const allQuestions = allQuestionsResponse.questions || [];
          const transformedQuestions = transformQuestions(allQuestions);
          
          // Mark questions that are already in the assessment
          const questionsWithStatus = transformedQuestions.map(question => ({
            ...question,
            is_in_assessment: question.is_in_assessment || false
          }));

          setQuestionsData({
            questions: questionsWithStatus,
            pagination: {
              currentPage: allQuestionsResponse.pagination?.page || 1,
              totalPages: allQuestionsResponse.pagination?.totalPages || 1,
              totalItems: allQuestionsResponse.pagination?.total || 0,
              pageSize: filterParams.pageSize,
              nextCursor: null,
              previousCursor: null
            },
            isLoading: false
          });
        } else {
          // Debug information when API call fails
          toast.error(`Failed to fetch questions: ${allQuestionsResponse?.message || 'Unknown error'}`);
          setQuestionsData((prev) => ({
            ...prev,
            isLoading: false
          }));
        }
      } catch (error) {
        toast.error('Failed to fetch questions');
        setQuestionsData((prev) => ({
          ...prev,
          isLoading: false
        }));
      }
    },
    [buildFilters, transformQuestions]
  );

  // Load questions on component mount and when filters change
  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  // Event handlers - simplified for single list
  const handlePageChange = (page: number) => {
    setQuestionsData((prev) => ({
      ...prev,
      pagination: { ...prev.pagination, currentPage: page }
    }));
  };

  const handleFilterChange = (filterName: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [filterName]: value }));
    // Reset pagination when filters change
    setQuestionsData((prev) => ({
      ...prev,
      pagination: { ...prev.pagination, currentPage: 1 }
    }));
  };

  // Question selection handlers
  const handleAddQuestion = async (questionId: number) => {
    // Prevent multiple simultaneous operations on the same question
    if (pendingOperations.has(questionId)) return;
    
    setPendingOperations(prev => new Set(prev).add(questionId));
    
    try {
      const payload = { assessment_id: assessmentId, question_ids: [questionId] };
      const response = await addQuestionsToAssessment(payload);
      if (response?.status === true) {
        // Update the local state to reflect the change only after successful API call
        setQuestionsData(prev => ({
          ...prev,
          questions: prev.questions.map(q => 
            q.question_id === questionId 
              ? { ...q, is_in_assessment: true }
              : q
          )
        }));
        
        // Refresh assessment data in background without blocking UI
        refreshAssessmentData().catch(() => {
          // Silently handle refresh errors to not interfere with success toast
        });
        
        // toast.success(t('assessments.questions.messages.addSuccess'));
      } else {
        toast.error(response?.message || t('assessments.questions.messages.addError'));
      }
    } catch (error) {
      toast.error(t('assessments.questions.messages.addError'));
    } finally {
      setPendingOperations(prev => {
        const newSet = new Set(prev);
        newSet.delete(questionId);
        return newSet;
      });
    }
  };

  const handleRemoveQuestion = async (questionId: number) => {
    // Prevent multiple simultaneous operations on the same question
    if (pendingOperations.has(questionId)) return;
    
    setPendingOperations(prev => new Set(prev).add(questionId));
    
    try {
      const payload = { assessment_id: assessmentId, question_ids: [questionId] };
      const response = await removeQuestionsFromAssessment(payload);
      
      if (response?.status === true) {
        // Update the local state to reflect the change only after successful API call
        setQuestionsData(prev => ({
          ...prev,
          questions: prev.questions.map(q => 
            q.question_id === questionId 
              ? { ...q, is_in_assessment: false }
              : q
          )
        }));
        
        // Refresh assessment data in background without blocking UI
        refreshAssessmentData().catch(() => {
          // Silently handle refresh errors to not interfere with success toast
        });
        
        // toast.success(t('assessments.questions.messages.removeSuccess'));
      } else {
        toast.error(response?.message || t('assessments.questions.messages.removeError'));
      }
    } catch (error) {
      toast.error(t('assessments.questions.messages.removeError'));
    } finally {
      setPendingOperations(prev => {
        const newSet = new Set(prev);
        newSet.delete(questionId);
        return newSet;
      });
    }
  };

  // Calculate selected questions count directly from questions data
  const selectedQuestionsCount = questionsData.questions.filter(q => q.is_in_assessment).length;

  return (
    <Card className='shadow-sm'>
      <CardHeader className='pb-4'>
        <CardTitle className='flex items-center gap-2'>
          <HelpCircle className='h-5 w-5' />
          {t('assessments.questions.title')}
        </CardTitle>
        <CardDescription>
          {t('assessments.questions.description')}
          {selectedQuestionsCount > 0 && (
            <span className='ml-2 text-primary font-medium'>
              {t('assessments.questions.selectedCount').replace('{count}', selectedQuestionsCount.toString())}
            </span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-6'>
        <QuestionFilters
          searchTerm={filters.search}
          onSearchChange={(value) => handleFilterChange('search', value)}
          difficultyFilter={filters.difficulty}
          onDifficultyChange={(value) =>
            handleFilterChange('difficulty', value)
          }
          visibilityFilter={filters.visibility}
          onVisibilityChange={(value) =>
            handleFilterChange('visibility', value)
          }
          totalQuestions={questionsData.pagination.totalItems}
          filteredCount={questionsData.questions.length}
        />

        <div className='space-y-4'>
          {questionsData.isLoading ? (
            <div className='py-12 text-center'>
              <div className='space-y-3'>
                <div className='bg-muted mx-auto flex h-12 w-12 items-center justify-center rounded-full'>
                  <HelpCircle className='text-muted-foreground h-6 w-6' />
                </div>
                <h4 className='font-medium'>Loading questions...</h4>
                <p className='text-muted-foreground text-sm'>
                  Please wait while we fetch the available questions.
                </p>
              </div>
            </div>
          ) : (
            <QuestionList
              questions={questionsData.questions}
              onQuestionSelect={handleAddQuestion}
              onQuestionRemove={handleRemoveQuestion}
              mode={mode}
              pendingOperations={pendingOperations}
            />
          )}
          <div className='flex justify-center'>
            {questionsData.pagination.totalPages > 1 && (
              <Pagination
                currentPage={questionsData.pagination.currentPage}
                totalPages={questionsData.pagination.totalPages}
                onPageChange={handlePageChange}
                totalItems={questionsData.pagination.totalItems}
                itemsPerPage={questionsData.pagination.pageSize}
                hasNextPage={questionsData.pagination.nextCursor !== null}
                hasPreviousPage={questionsData.pagination.previousCursor !== null}
              />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}