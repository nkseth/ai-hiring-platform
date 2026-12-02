'use client';

import { useState, useEffect } from 'react';

export interface QuestionnaireFilter {
    questionId: number;
    filterType: 'CORRECT_ANSWER' | 'SPECIFIC_VALUE' | 'MIN_SCORE' | 'MAX_SCORE';
    value: any;
}

export interface QuestionnaireFilters {
    questionIds?: string;
    answerFilters?: QuestionnaireFilter[];
}

const STORAGE_KEY_PREFIX = 'candidate_questionnaire_filters_';

/**
 * Hook to manage questionnaire filters with localStorage persistence
 * @param jobId - The job ID to scope the filters to
 */
export function useQuestionnaireFilters(jobId: string) {
    const storageKey = `${STORAGE_KEY_PREFIX}${jobId}`;

    const [filters, setFilters] = useState<QuestionnaireFilters>(() => {
        // Initialize from localStorage if available
        if (typeof window !== 'undefined') {
            try {
                const stored = localStorage.getItem(storageKey);
                if (stored) {
                    return JSON.parse(stored);
                }
            } catch (error) {
                console.error('Failed to parse questionnaire filters from localStorage:', error);
            }
        }
        return {};
    });

    // Save to localStorage whenever filters change
    useEffect(() => {
        if (typeof window !== 'undefined') {
            try {
                if (filters.answerFilters && filters.answerFilters.length > 0) {
                    localStorage.setItem(storageKey, JSON.stringify(filters));
                } else {
                    // Clear storage if no filters
                    localStorage.removeItem(storageKey);
                }
            } catch (error) {
                console.error('Failed to save questionnaire filters to localStorage:', error);
            }
        }
    }, [filters, storageKey]);

    const updateFilters = (newFilters: QuestionnaireFilters) => {
        setFilters(newFilters);
    };

    const addFilter = (filter: QuestionnaireFilter) => {
        setFilters(prev => {
            const existingFilters = prev.answerFilters || [];
            // Remove existing filter for the same question if any
            const filteredAnswers = existingFilters.filter(f => f.questionId !== filter.questionId);
            const newAnswerFilters = [...filteredAnswers, filter];

            // Update questionIds
            const questionIds = newAnswerFilters.map(f => f.questionId).join(',');

            return {
                questionIds,
                answerFilters: newAnswerFilters
            };
        });
    };

    const removeFilter = (questionId: number) => {
        setFilters(prev => {
            const existingFilters = prev.answerFilters || [];
            const newAnswerFilters = existingFilters.filter(f => f.questionId !== questionId);

            if (newAnswerFilters.length === 0) {
                return {};
            }

            // Update questionIds
            const questionIds = newAnswerFilters.map(f => f.questionId).join(',');

            return {
                questionIds,
                answerFilters: newAnswerFilters
            };
        });
    };

    const clearFilters = () => {
        setFilters({});
    };

    const hasFilters = () => {
        return filters.answerFilters && filters.answerFilters.length > 0;
    };

    return {
        filters,
        updateFilters,
        addFilter,
        removeFilter,
        clearFilters,
        hasFilters: hasFilters()
    };
}
