'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Filter, X } from 'lucide-react';
import { useQuestionnaireFilters, QuestionnaireFilter } from '@/hooks/use-questionnaire-filters';
import { getQuestionnaires } from '@/lib/actions/questionare';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

interface QuestionnaireFilterDialogProps {
    jobId: string;
}

interface Question {
    id: number;
    question: string;
    questionType: string;
    options?: string[];
    expectedAnswer?: string;
    category?: string;
}

export function QuestionnaireFilterDialog({ jobId }: QuestionnaireFilterDialogProps) {
    const [open, setOpen] = useState(false);
    const [questions, setQuestions] = useState<Question[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedQuestion, setSelectedQuestion] = useState<number | null>(null);
    const [filterType, setFilterType] = useState<'CORRECT_ANSWER' | 'SPECIFIC_VALUE'>('CORRECT_ANSWER');
    const [filterValue, setFilterValue] = useState<any>(true);

    const { filters, addFilter, removeFilter, clearFilters, hasFilters } = useQuestionnaireFilters(jobId);

    // Load questions when dialog opens
    useEffect(() => {
        if (open && questions.length === 0) {
            loadQuestions();
        }
    }, [open]);

    const loadQuestions = async () => {
        setLoading(true);
        try {
            const result = await getQuestionnaires({
                jobId: Number(jobId),
                showOnlyLinked: true,
                isActive: true
            });
            if (result.success && result.data) {
                setQuestions(result.data);
            }
        } catch (error) {
            console.error('Failed to load questions:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddFilter = () => {
        if (selectedQuestion) {
            const filter: QuestionnaireFilter = {
                questionId: selectedQuestion,
                filterType,
                value: filterValue
            };
            addFilter(filter);
            setSelectedQuestion(null);
            setFilterValue(true);
        }
    };

    const getQuestionText = (questionId: number) => {
        const question = questions.find(q => q.id === questionId);
        return question?.question || `Question ${questionId}`;
    };

    const getFilterTypeLabel = (type: string) => {
        switch (type) {
            case 'CORRECT_ANSWER':
                return 'Correct Answer';
            case 'SPECIFIC_VALUE':
                return 'Specific Value';
            default:
                return type;
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 relative">
                    <Filter className="mr-2 h-4 w-4" />
                    Questionnaire
                    {hasFilters && (
                        <Badge
                            variant="secondary"
                            className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center"
                        >
                            {filters.answerFilters?.length || 0}
                        </Badge>
                    )}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Filter by Questionnaire Responses</DialogTitle>
                    <DialogDescription>
                        Filter candidates based on their questionnaire answers
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Active Filters */}
                    {hasFilters && (
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label className="text-sm font-medium">Active Filters</Label>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={clearFilters}
                                    className="h-8 text-xs"
                                >
                                    Clear All
                                </Button>
                            </div>
                            <ScrollArea className="max-h-32">
                                <div className="flex flex-wrap gap-2">
                                    {filters.answerFilters?.map((filter) => (
                                        <Badge
                                            key={filter.questionId}
                                            variant="secondary"
                                            className="flex items-center gap-1 pr-1"
                                        >
                                            <span className="max-w-[200px] truncate">
                                                {getQuestionText(filter.questionId)}
                                            </span>
                                            <span className="text-xs opacity-70">
                                                ({getFilterTypeLabel(filter.filterType)})
                                            </span>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-4 w-4 p-0 hover:bg-transparent"
                                                onClick={() => removeFilter(filter.questionId)}
                                            >
                                                <X className="h-3 w-3" />
                                            </Button>
                                        </Badge>
                                    ))}
                                </div>
                            </ScrollArea>
                        </div>
                    )}

                    {/* Add New Filter */}
                    <div className="space-y-4 border-t pt-4">
                        <Label className="text-sm font-medium">Add New Filter</Label>

                        <div className="grid gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="question">Question</Label>
                                <Select
                                    value={selectedQuestion?.toString()}
                                    onValueChange={(value) => setSelectedQuestion(Number(value))}
                                    disabled={loading}
                                >
                                    <SelectTrigger id="question">
                                        <SelectValue placeholder={loading ? "Loading questions..." : "Select a question"} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <ScrollArea className="max-h-[200px]">
                                            {questions.map((question) => (
                                                <SelectItem key={question.id} value={question.id.toString()}>
                                                    <div className="flex flex-col">
                                                        <span className="font-medium">{question.question}</span>
                                                        {question.category && (
                                                            <span className="text-xs text-muted-foreground">
                                                                {question.category}
                                                            </span>
                                                        )}
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </ScrollArea>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="filterType">Filter Type</Label>
                                <Select
                                    value={filterType}
                                    onValueChange={(value: any) => setFilterType(value)}
                                >
                                    <SelectTrigger id="filterType">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="CORRECT_ANSWER">Correct Answer Only</SelectItem>
                                        <SelectItem value="SPECIFIC_VALUE">Specific Value</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {filterType === 'CORRECT_ANSWER' && (
                                <div className="flex items-center space-x-2">
                                    <Switch
                                        id="correctAnswer"
                                        checked={filterValue === true}
                                        onCheckedChange={(checked) => setFilterValue(checked)}
                                    />
                                    <Label htmlFor="correctAnswer">
                                        Show only candidates with correct answers
                                    </Label>
                                </div>
                            )}

                            <Button
                                onClick={handleAddFilter}
                                disabled={!selectedQuestion}
                                className="w-full"
                            >
                                Add Filter
                            </Button>
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
