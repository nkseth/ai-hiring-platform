'use client';

import { useEffect, useState, createContext, useContext } from 'react';
import { useRouter } from 'next/navigation';
import { getCandidates } from '@/lib/actions/candidate';
import { useQuestionnaireFilters } from '@/hooks/use-questionnaire-filters';
import { parseAsInteger, parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';

interface CandidatesDataContextType {
    candidates: any[];
    totalItems: number;
    isLoading: boolean;
}

const CandidatesDataContext = createContext<CandidatesDataContextType | undefined>(undefined);

export function useCandidatesData() {
    const context = useContext(CandidatesDataContext);
    if (!context) {
        throw new Error('useCandidatesData must be used within CandidatesDataProvider');
    }
    return context;
}

interface CandidatesDataProviderProps {
    jobId: string;
    children: React.ReactNode;
}

const candidatesQueryConfig = {
    page: parseAsInteger.withDefault(1),
    perPage: parseAsInteger.withDefault(10),
    search: parseAsString,
    stageStatus: parseAsString,
    riskStatus: parseAsString,
    hiringStage: parseAsString,
    sortBy: parseAsString.withDefault('createdAt'),
    sortOrder: parseAsStringEnum(['asc', 'desc'] as const).withDefault('desc'),
    appliedDate: parseAsString
};

export function CandidatesDataProvider({
    jobId,
    children
}: CandidatesDataProviderProps) {
    const [queryParams] = useQueryStates(candidatesQueryConfig);
    const { filters: questionnaireFilters } = useQuestionnaireFilters(jobId);
    const [candidates, setCandidates] = useState<any[]>([]);
    const [totalItems, setTotalItems] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchCandidates = async () => {
            setIsLoading(true);

            const filters: any = {
                ...queryParams,
                pageSize: queryParams.perPage
            };

            // Add questionnaire filters if they exist
            if (questionnaireFilters.answerFilters && questionnaireFilters.answerFilters.length > 0) {
                filters.questionnaireFilters = questionnaireFilters;
            }

            const data = await getCandidates(Number.parseInt(jobId), filters);

            if (data.success) {
                setCandidates(data.data?.candidates || []);
                setTotalItems(data.data?.total || 0);
            }

            setIsLoading(false);
        };

        fetchCandidates();
    }, [jobId, queryParams, questionnaireFilters]);

    const value = {
        candidates,
        totalItems,
        isLoading
    };

    return (
        <CandidatesDataContext.Provider value={value}>
            {children}
        </CandidatesDataContext.Provider>
    );
}
