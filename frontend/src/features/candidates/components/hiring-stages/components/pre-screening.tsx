'use client';

import { useState, useEffect } from 'react';
import { FileQuestion, Loader2, AlertCircle, ChevronDown, CheckCircle2, Calendar, Hash, Type, List, ToggleLeft, ClipboardX } from 'lucide-react';
import { getCandidateResponses } from '@/lib/actions/candidate';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/components/providers/i18n-provider';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface PreScreeningProps {
    jobId: string;
    candidateId: string;
}

interface AnswerMetadata {
    question: string;
    questionType: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TEXT' | 'NUMBER' | 'DATE' | 'BOOLEAN';
    options?: string[] | null;
    category: string;
    weightage?: number;
    expectedAnswer?: string;
    rawAnswer: string;
}

interface ApiResponse {
    success: boolean;
    data: {
        candidateId: number;
        answerMetadata: AnswerMetadata[];
    };
}

export function PreScreening({ jobId, candidateId }: PreScreeningProps) {
    const { t } = useTranslation();
    const [responses, setResponses] = useState<AnswerMetadata[] | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [openItems, setOpenItems] = useState<Set<number>>(new Set());

    useEffect(() => {
        const fetchResponses = async () => {
            setIsLoading(true);
            setError(null);

            try {
                const response = await getCandidateResponses(jobId, candidateId);

                // Handle error response
                if (response.error || !response.success) {
                    setError(typeof response.error === 'string' ? response.error : t('questionnaire.candidateResponse.error'));
                    return;
                }

                // Parse the nested data structure
                let answerMetadata = null;

                if (response.data?.data?.answerMetadata) {
                    answerMetadata = response.data.data.answerMetadata;
                } else if (response.data?.answerMetadata) {
                    answerMetadata = response.data.answerMetadata;
                } else if (Array.isArray(response.data)) {
                    answerMetadata = response.data;
                }

                if (answerMetadata && Array.isArray(answerMetadata)) {
                    setResponses(answerMetadata);
                } else {
                    setError(t('questionnaire.candidateResponse.error'));
                }
            } catch (err) {
                setError(t('questionnaire.candidateResponse.error'));
            } finally {
                setIsLoading(false);
            }
        };

        if (jobId && candidateId) {
            fetchResponses();
        }
    }, [jobId, candidateId]);

    const toggleItem = (index: number) => {
        setOpenItems(prev => {
            const newSet = new Set(prev);
            if (newSet.has(index)) {
                newSet.delete(index);
            } else {
                newSet.add(index);
            }
            return newSet;
        });
    };

    const getQuestionTypeIcon = (type: string) => {
        switch (type) {
            case 'SINGLE_CHOICE':
                return <CheckCircle2 className="h-3.5 w-3.5" />;
            case 'MULTIPLE_CHOICE':
                return <List className="h-3.5 w-3.5" />;
            case 'TEXT':
                return <Type className="h-3.5 w-3.5" />;
            case 'NUMBER':
                return <Hash className="h-3.5 w-3.5" />;
            case 'DATE':
                return <Calendar className="h-3.5 w-3.5" />;
            case 'BOOLEAN':
                return <ToggleLeft className="h-3.5 w-3.5" />;
            default:
                return <FileQuestion className="h-3.5 w-3.5" />;
        }
    };

    const formatCategoryName = (category: string) => {
        // Try to translate category if available in questionnaire.categories
        const key = `questionnaire.categories.${category}`;
        const translated = t(key);

        // If translation returns key (meaning not found), format manually
        if (translated === key) {
            return category
                .split('_')
                .map(word => word.charAt(0) + word.slice(1).toLowerCase())
                .join(' ');
        }

        return translated;
    };

    const isAnswerCorrect = (answer: string, expected?: string) => {
        if (!expected) return null;
        return answer.trim().toLowerCase() === expected.trim().toLowerCase();
    };

    const renderAnswer = (metadata: AnswerMetadata) => {
        const { questionType, rawAnswer, options, expectedAnswer } = metadata;
        const isCorrect = isAnswerCorrect(rawAnswer, expectedAnswer);

        return (
            <div className="space-y-4 pt-2">
                {/* Options for choice-based questions */}
                {(questionType === 'SINGLE_CHOICE' || questionType === 'MULTIPLE_CHOICE') && options && options.length > 0 && (
                    <div>
                        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                            {t('questionnaire.candidateResponse.options')}
                        </p>
                        <div className="grid gap-2">
                            {options.map((option, optIndex) => {
                                const isSelected = rawAnswer.includes(option);

                                return (
                                    <div
                                        key={optIndex}
                                        className={cn(
                                            "flex items-center gap-3 p-2.5 rounded-md text-sm transition-colors",
                                            isSelected
                                                ? "bg-primary/5 text-primary font-medium"
                                                : "bg-muted/30 text-muted-foreground"
                                        )}
                                    >
                                        <div className={cn(
                                            "w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0",
                                            isSelected
                                                ? "border-primary bg-primary"
                                                : "border-muted-foreground/30"
                                        )}>
                                            {isSelected && <div className="w-1.5 h-1.5 bg-primary-foreground rounded-full" />}
                                        </div>
                                        <span>{option}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Answer display */}
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                            {t('questionnaire.candidateResponse.answer')}
                        </p>
                        {isCorrect === true && (
                            <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full font-medium">
                                <CheckCircle2 className="h-3 w-3" />
                                <span>{t('questionnaire.candidateResponse.correct')}</span>
                            </div>
                        )}
                    </div>
                    <div className="text-sm text-foreground leading-relaxed bg-muted/20 p-3 rounded-md border border-border/50">
                        {rawAnswer || t('questionnaire.candidateResponse.noAnswer')}
                    </div>
                </div>
            </div>
        );
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary/60 mb-3" />
                <p className="text-sm text-muted-foreground">
                    {t('questionnaire.candidateResponse.loading')}
                </p>
            </div>
        );
    }

    if (error) {
        const isNotEnabled = error === 'Pre-screening questions are not enabled for this job.' || error.toLowerCase().includes('not enabled');

        if (isNotEnabled) {
            return (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-3">
                        <ClipboardX className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <p className="font-medium text-foreground mb-1">
                        {t('questionnaire.candidateResponse.notEnabledTitle')}
                    </p>
                    <p className="text-sm text-muted-foreground max-w-xs">
                        {t('questionnaire.candidateResponse.notEnabledDesc')}
                    </p>
                </div>
            );
        }

        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center mb-3">
                    <AlertCircle className="h-6 w-6 text-destructive" />
                </div>
                <p className="font-medium text-foreground mb-1">
                    {t('questionnaire.candidateResponse.error')}
                </p>
                <p className="text-sm text-muted-foreground max-w-xs">
                    {error}
                </p>
            </div>
        );
    }

    if (!responses || responses.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-3">
            
                </div>
                <p className="font-medium text-foreground mb-1">
                    {t('questionnaire.candidateResponse.noData')}
                </p>
                <p className="text-sm text-muted-foreground max-w-xs">
                    {t('questionnaire.candidateResponse.noDataDesc')}
                </p>
            </div>
        );
    }

    return (
        <Card className="border-none shadow-none bg-transparent">
            <CardHeader className="px-0 pt-0 pb-6">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        {t('questionnaire.candidateResponse.title')}
                    </CardTitle>
                    <Badge variant="secondary" className="font-normal text-xs">
                        {t('questionnaire.candidateResponse.answered')
                            .replace('{count}', responses.length.toString())
                            .replace('{label}', responses.length === 1
                                ? t('questionnaire.candidateResponse.question')
                                : t('questionnaire.candidateResponse.questions')
                            )
                        }
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="px-0 space-y-3">
                {responses.map((metadata, index) => {
                    const isOpen = openItems.has(index);

                    return (
                        <Collapsible
                            key={index}
                            open={isOpen}
                            onOpenChange={() => toggleItem(index)}
                            className="group"
                        >
                            <div className={cn(
                                "border rounded-lg bg-card transition-all duration-200",
                                isOpen ? "border-primary/20 shadow-sm" : "border-border hover:border-primary/20"
                            )}>
                                <CollapsibleTrigger className="w-full">
                                    <div className="flex items-start p-4 text-left gap-4">
                                        <span className="flex items-center justify-center w-6 h-6 rounded-md bg-muted text-xs font-medium text-muted-foreground mt-0.5 flex-shrink-0 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                            {index + 1}
                                        </span>

                                        <div className="flex-1 min-w-0 space-y-1.5">
                                            <h3 className="text-sm font-medium text-foreground leading-snug">
                                                {metadata.question}
                                            </h3>

                                            <div className="flex flex-wrap gap-2 items-center">
                                                <span className="text-[10px] text-muted-foreground flex items-center gap-1 bg-muted/50 px-1.5 py-0.5 rounded">
                                                    {getQuestionTypeIcon(metadata.questionType)}
                                                    {t(`questionnaire.questionTypes.${metadata.questionType}`) || metadata.questionType.replace('_', ' ')}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground px-1.5 py-0.5 rounded">
                                                    {formatCategoryName(metadata.category)}
                                                </span>
                                            </div>
                                        </div>

                                        <ChevronDown
                                            className={cn(
                                                "h-4 w-4 text-muted-foreground/50 transition-transform duration-200 flex-shrink-0 mt-1",
                                                isOpen && "transform rotate-180 text-foreground"
                                            )}
                                        />
                                    </div>
                                </CollapsibleTrigger>
                                <CollapsibleContent>
                                    <div className="px-4 pb-4 pt-0 pl-[3.25rem]">
                                        {renderAnswer(metadata)}
                                    </div>
                                </CollapsibleContent>
                            </div>
                        </Collapsible>
                    );
                })}
            </CardContent>
        </Card>
    );
}
