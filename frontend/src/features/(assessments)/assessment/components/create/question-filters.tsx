'use client';

import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/components/providers/i18n-provider';
import { Search, Filter } from 'lucide-react';

interface QuestionFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  difficultyFilter: string;
  onDifficultyChange: (value: string) => void;
  visibilityFilter: string;
  onVisibilityChange: (value: string) => void;
  totalQuestions: number;
  filteredCount: number;
}

export function QuestionFilters({
  searchTerm,
  onSearchChange,
  difficultyFilter,
  onDifficultyChange,
  visibilityFilter,
  onVisibilityChange,
  totalQuestions,
  filteredCount
}: QuestionFiltersProps) {
  const { t } = useTranslation();

  return (
    <div className='space-y-4'>
      <div className='flex items-center gap-3'>
        <Filter className='text-muted-foreground h-5 w-5' />
        <h3 className='font-semibold'>{t('assessments.questions.filters.title')}</h3>
        <Badge variant='secondary' className='ml-auto'>
          {t('assessments.questions.filters.resultsCount')
            .replace('{filtered}', filteredCount.toString())
            .replace('{total}', totalQuestions.toString())}
        </Badge>
      </div>
      <div className='flex flex-wrap gap-4'>
        {/* Search */}
        <div className='relative min-w-[300px] flex-1'>
          <Search className='text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2' />
          <Input
            placeholder={t('assessments.questions.filters.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className='pl-10'
          />
        </div>

        {/* Difficulty Filter */}
        <Select value={difficultyFilter} onValueChange={onDifficultyChange}>
          <SelectTrigger className='w-[180px]'>
            <SelectValue placeholder={t('assessments.questions.filters.allDifficulties')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>{t('assessments.questions.filters.allDifficulties')}</SelectItem>
            <SelectItem value='1'>{t('assessments.questions.filters.easy')}</SelectItem>
            <SelectItem value='2'>{t('assessments.questions.filters.medium')}</SelectItem>
            <SelectItem value='3'>{t('assessments.questions.filters.hard')}</SelectItem>
          </SelectContent>
        </Select>

        {/* Visibility Filter */}
        <Select value={visibilityFilter} onValueChange={onVisibilityChange}>
          <SelectTrigger className='w-[150px]'>
            <SelectValue placeholder={t('assessments.questions.filters.allQuestions')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>{t('assessments.questions.filters.allQuestions')}</SelectItem>
            <SelectItem value='true'>{t('assessments.questions.filters.public')}</SelectItem>
            <SelectItem value='false'>{t('assessments.questions.filters.private')}</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
