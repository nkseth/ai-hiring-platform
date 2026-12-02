'use client';

import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Clock, 
  User, 
  CheckCircle2,
  Target,
  Brain,
  Award,
  Calendar,
  Mic,
  Volume2,
  Briefcase,
  FileText,
  UserCheck,
  AlertTriangle,
  ThumbsUp,
  Settings
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';

// Helper function to format percentage values to 2 decimal places
const formatPercentage = (value: number | undefined): string => {
  if (value === undefined || value === null) return '0.00';
  return Number(value).toFixed(2);
};

// Optimized interface matching the new schema - with fallbacks for flexibility
interface AIEnhancedScreeningDataOptimized {
  // Basic metadata - with fallbacks from candidate object
  candidateName?: string;
  candidateId?: string | number;
  jobId?: string | number;
  jobTitle?: string;
  interviewDate?: string;
  callDuration?: number;
  nextAvailableDate?: string;
  interviewerName?: string;
  jobFitScore?: number;
  jobFitReason?: string;
  
  // Communication & Language Proficiency - all optional
  verbalFluencyScore?: number;
  grammarVocabularyRating?: 'poor' | 'fair' | 'good' | 'excellent';
  fillerWordPercentage?: number;
  pronunciationRating?: 'poor' | 'fair' | 'good' | 'excellent';
  listeningResponsiveness?: 'yes' | 'no' | 'maybe';
  overallTone?: 'positive' | 'neutral' | 'negative';
  communicationNotes?: string;

  // Role & Intent Understanding - all optional
  jobRoleUnderstanding?: 'poor' | 'fair' | 'good' | 'excellent';
  experienceStorytellingClarity?: 'poor' | 'fair' | 'good' | 'excellent';
  motivationLevel?: 'poor' | 'fair' | 'good' | 'excellent';
  mentionedTechnologies?: string[];
  salaryExpectationMentioned?: boolean;
  salaryRange?: string;
  jobSwitchReason?: string;
  roleUnderstandingNotes?: string;

  // Experience Validation & Consistency - all optional
  resumeCallConsistency?: 'consistent' | 'partially_consistent' | 'inconsistent';
  employmentGapsDiscussed?: boolean;
  leadershipExamples?: string[];
  projectComplexity?: 'poor' | 'fair' | 'good' | 'excellent';
  inflatedClaimsDetected?: 'yes' | 'no' | 'maybe';
  experienceRelevanceScore?: number;
  consistencyNotes?: string;

  // Final Evaluation & Recommendation - all optional
  aiConfidenceScore?: number;
  aiSummaryBullets?: string[];
  recommendation?: 'move_to_next_round' | 'hold_for_review' | 'reject';
  cultureFit?: 'yes' | 'no' | 'maybe';
  topStrengths?: string[];
  areasOfConcern?: string[];
  recommendationReasoning?: string;

  // Scoring & Weightage - all optional
  communicationScore?: number;
  roleUnderstandingScore?: number;
  experienceScore?: number;
  overallScore?: number;

  // Role-Specific Adjustments - all optional
  roleLevel?: 'junior' | 'mid_level' | 'senior' | 'executive';
  passingThreshold?: number;
  roleSpecificFitScore?: number;

  // Technical Assessment - all optional
  criticalSkillsMet?: string[];
  criticalSkillsMissing?: string[];
  technicalProficiencyLevel?: 'poor' | 'fair' | 'good' | 'excellent';

  // Behavioral Indicators - all optional
  enthusiasm?: 'poor' | 'fair' | 'good' | 'excellent';
  preparedness?: 'poor' | 'fair' | 'good' | 'excellent';
  questionsAskedQuality?: 'poor' | 'fair' | 'good' | 'excellent';
  availability?: string;
  noticePeriod?: string;

  // Follow-up Recommendations - all optional
  nextSteps?: string;
  focusAreasNextInterview?: string[];
  followUpQuestionsNeeded?: string[];

  // Red Flags & Risks - all optional
  redFlags?: string[];
  riskLevel?: 'low' | 'medium' | 'high';

  // Call Outcome & Completion Status - missing fields from sample data
  callOutcome?: {
    type?: string;
    reason?: string;
    status?: string;
    additionalData?: any;
    shouldCompleteLevel?: boolean;
    shouldCompleteStage?: boolean;
    shouldCreateNewAttempt?: boolean;
  };
  completionConfirmed?: boolean;
  callTerminationReason?: string;
  scheduleRequested?: boolean;

  // Metadata - all optional
  transcriptQuality?: 'poor' | 'fair' | 'good' | 'excellent';
  analysisTimestamp?: string;
  interviewerFinalComments?: string;

  // Allow any additional properties from the backend
  [key: string]: any;
}

interface ScreeningSummaryProps {
  data: AIEnhancedScreeningDataOptimized;
}

// Enhanced status badge component supporting comprehensive schema
const StatusBadge = ({ status, type, className }: { 
  status: string; 
  type?: 'sentiment' | 'recommendation' | 'level' | 'consistency' | 'urgency' | 'yesno' | 'impact' | 'category' | 'default'; 
  className?: string;
}) => {
  const getColorClass = () => {
    if (type === 'sentiment') {
      return {
        'positive': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
        'neutral': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
        'negative': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
      }[status] || 'bg-muted text-muted-foreground';
    }
    
    if (type === 'recommendation') {
      return {
        'move_to_next_round': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
        'hold_for_review': 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
        'reject': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
      }[status] || 'bg-muted text-muted-foreground';
    }

    if (type === 'level') {
      return {
        'excellent': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
        'good': 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
        'fair': 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
        'poor': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
      }[status] || 'bg-muted text-muted-foreground';
    }
    
    if (type === 'consistency') {
      return {
        'consistent': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
        'partially_consistent': 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
        'inconsistent': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
      }[status] || 'bg-muted text-muted-foreground';
    }
    
    if (type === 'urgency') {
      return {
        'immediate': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
        'within_month': 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
        'flexible': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
        'not_urgent': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300'
      }[status] || 'bg-muted text-muted-foreground';
    }
    
    if (type === 'yesno') {
      return {
        'yes': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
        'no': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
        'maybe': 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300'
      }[status] || 'bg-muted text-muted-foreground';
    }
    
    if (type === 'impact') {
      return {
        'low': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
        'medium': 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
        'high': 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
        'critical': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
      }[status] || 'bg-muted text-muted-foreground';
    }
    
    if (type === 'category') {
      return {
        'technical': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
        'communication': 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
        'experience': 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
        'attitude': 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300',
        'cultural_fit': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300'
      }[status] || 'bg-muted text-muted-foreground';
    }
    
    return 'bg-muted text-muted-foreground';
  };

  return (
    <Badge variant="secondary" className={cn('font-medium', getColorClass(), className)}>
      {status.replace(/_/g, ' ')}
    </Badge>
  );
};

// Information card component
const InfoCard = ({ title, value, icon, description }: { 
  title: string; 
  value: string | number; 
  icon?: React.ReactNode; 
  description?: string;
}) => (
  <div className="p-4 bg-card rounded-lg border border-border">
    <div className="flex items-center gap-2 mb-2">
      {icon}
      <h4 className="text-sm font-medium text-muted-foreground">{title}</h4>
    </div>
    <p className="text-lg font-semibold text-foreground mb-1">{value}</p>
    {description && (
      <p className="text-xs text-muted-foreground">{description}</p>
    )}
  </div>
);

export function ScreeningSummary({ data }: ScreeningSummaryProps) {
  const { t } = useTranslation();
  
  return (
    <div className="flex flex-col h-full">
      <Tabs defaultValue="summary" className="flex flex-col h-full">
        <div className="px-6 pt-6 border-b border-border bg-background">
          <TabsList className="grid w-full grid-cols-4 h-10 mb-4">
            <TabsTrigger value="summary" className="h-8 text-sm">{t('hiringStages.screeningSummary.tabs.summary')}</TabsTrigger>
            <TabsTrigger value="communication" className="h-8 text-sm">{t('hiringStages.screeningSummary.tabs.communication')}</TabsTrigger>
            <TabsTrigger value="experience" className="h-8 text-sm">{t('hiringStages.screeningSummary.tabs.experience')}</TabsTrigger>
            <TabsTrigger value="evaluation" className="h-8 text-sm">{t('hiringStages.screeningSummary.tabs.evaluation')}</TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Executive Summary Tab */}
          <TabsContent value="summary" className="h-full p-6 pt-0">
            <div className="space-y-6">
              {/* Header Card */}
              <Card className="p-6">
                <div className="flex justify-between items-start mb-6 min-h-[80px]">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg shrink-0">
                      <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-xl font-semibold text-foreground truncate">{data.candidateName}</h3>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1 flex-wrap">
                        <Target className="h-4 w-4 shrink-0" />
                        <span className="truncate">{t('hiringStages.screeningSummary.metadata.interviewDate')} {data.jobTitle}</span>
                        <span className="shrink-0">•</span>
                        <Calendar className="h-4 w-4 shrink-0" />
                        <span className="shrink-0">{data.interviewDate ? new Date(data.interviewDate).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'short', 
                          day: 'numeric' 
                        }) : t('hiringStages.screeningSummary.statusLabels.notSpecified')}</span>
                        <span className="shrink-0">•</span>
                        <Clock className="h-4 w-4 shrink-0" />
                        <span className="shrink-0">{data.callDuration} min</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <StatusBadge 
                      status={data.recommendation || 'pending'} 
                      type="recommendation"
                    />
                    {data.callOutcome?.status && (
                      <div className="mt-1">
                        <StatusBadge 
                          status={data.callOutcome.status} 
                          type="level"
                          className="text-xs"
                        />
                      </div>
                    )}
                    <div className="mt-2 text-sm text-muted-foreground">
                      {t('hiringStages.screeningSummary.executiveSummary.roleLevel')}: <StatusBadge status={data.roleLevel || 'not-specified'} className="ml-1" />
                    </div>
                    {data.completionConfirmed && (
                      <div className="mt-1 text-xs text-muted-foreground flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                        {t('hiringStages.screeningSummary.executiveSummary.analysisConfirmed')}
                      </div>
                    )}
                  </div>
                </div>
                
                {/* AI Summary */}
                {data.aiSummaryBullets && data.aiSummaryBullets.length > 0 && (
                  <div className="bg-muted/50 rounded-lg p-4 border border-border">
                    <h4 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                      <Brain className="h-4 w-4" />
                      {t('hiringStages.screeningSummary.executiveSummary.aiGeneratedSummary')}
                    </h4>
                    <ul className="space-y-2">
                      {data.aiSummaryBullets?.map((point, index) => (
                        <li key={index} className="text-sm text-foreground flex items-start gap-2">
                          <CheckCircle2 className="h-3 w-3 text-emerald-500 mt-0.5 shrink-0" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Card>

              {/* Key Scores Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <InfoCard
                  title={t('hiringStages.screeningSummary.executiveSummary.overallScore')}
                  value={`${formatPercentage(data.overallScore)}%`}
                  icon={<Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
                  description={t('hiringStages.screeningSummary.executiveSummary.weightedComposite')}
                />
                <InfoCard
                  title={t('hiringStages.screeningSummary.executiveSummary.jobFitScore')}
                  value={`${formatPercentage(data.jobFitScore)}%`}
                  icon={<Briefcase className="h-4 w-4 text-green-600 dark:text-green-400" />}
                  description={data.jobFitReason}
                />
                <InfoCard
                  title={t('hiringStages.screeningSummary.executiveSummary.roleSpecificFit')}
                  value={`${formatPercentage(data.roleSpecificFitScore)}%`}
                  icon={<Award className="h-4 w-4 text-purple-600 dark:text-purple-400" />}
                  description={t('hiringStages.screeningSummary.executiveSummary.fitForRoleRequirements')}
                />
              </div>

              {/* AI Confidence and Metadata */}
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  {t('hiringStages.screeningSummary.executiveSummary.analysisQuality')}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{t('hiringStages.screeningSummary.executiveSummary.aiConfidence')}</span>
                      <span className="text-lg font-semibold text-foreground">{formatPercentage(data.aiConfidenceScore)}%</span>
                    </div>
                    <Progress 
                      value={data.aiConfidenceScore} 
                      className="h-2 bg-muted [&>div]:bg-blue-500"
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{t('hiringStages.screeningSummary.executiveSummary.transcriptQuality')}</span>
                      <StatusBadge status={data.transcriptQuality || 'not-specified'} type="level" />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {t('hiringStages.screeningSummary.executiveSummary.analysis')}: {data.analysisTimestamp ? new Date(data.analysisTimestamp).toLocaleString() : t('hiringStages.common.noData')}
                    </div>
                    {data.callTerminationReason && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">{t('hiringStages.screeningSummary.metadata.callTermination')}</span>
                        <Badge variant="outline" className="text-xs">
                          {data.callTerminationReason.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                    )}
                    {data.scheduleRequested !== undefined && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">{t('hiringStages.screeningSummary.metadata.scheduleRequested')}</span>
                        <StatusBadge status={data.scheduleRequested ? 'yes' : 'no'} type="yesno" className="text-xs" />
                      </div>
                    )}
                  </div>
                </div>
              </Card>

              {/* Call Outcome Details */}
              {data.callOutcome && (
                <Card className="p-6">
                  <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    {t('hiringStages.screeningSummary.executiveSummary.callOutcomeDetails')}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h5 className="text-sm font-medium text-foreground mb-2">{t('hiringStages.screeningSummary.executiveSummary.outcomeType')}</h5>
                      <StatusBadge 
                        status={data.callOutcome.type || 'not-specified'} 
                        className="mb-2"
                      />
                      {data.callOutcome.reason && (
                        <p className="text-xs text-muted-foreground">{data.callOutcome.reason}</p>
                      )}
                    </div>
                    <div>
                      <h5 className="text-sm font-medium text-foreground mb-2">{t('hiringStages.screeningSummary.executiveSummary.outcomeStatus')}</h5>
                      <StatusBadge 
                        status={data.callOutcome.status || 'not-specified'} 
                        type="level"
                      />
                    </div>
                  </div>
                  {(data.callOutcome.shouldCompleteLevel || data.callOutcome.shouldCompleteStage) && (
                    <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                      <h5 className="text-sm font-medium text-emerald-800 dark:text-emerald-200 mb-2">{t('hiringStages.screeningSummary.executiveSummary.completionActions')}</h5>
                      <div className="space-y-1 text-xs text-emerald-700 dark:text-emerald-300">
                        {data.callOutcome.shouldCompleteLevel && (
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-3 w-3" />
                            {t('hiringStages.screeningSummary.executiveSummary.shouldCompleteLevel')}
                          </div>
                        )}
                        {data.callOutcome.shouldCompleteStage && (
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-3 w-3" />
                            {t('hiringStages.screeningSummary.executiveSummary.shouldCompleteStage')}
                          </div>
                        )}
                        {data.callOutcome.shouldCreateNewAttempt && (
                          <div className="flex items-center gap-2">
                            <Clock className="h-3 w-3" />
                            {t('hiringStages.screeningSummary.executiveSummary.shouldCreateNewAttempt')}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </Card>
              )}

              {/* Next Steps & Follow-up */}
              {(data.nextSteps || (data.focusAreasNextInterview && data.focusAreasNextInterview.length > 0)) && (
                <Card className="p-6">
                  <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Next Steps & Follow-up
                  </h4>
                  {data.nextSteps && (
                    <div className="mb-4">
                      <h5 className="text-sm font-medium text-foreground mb-2">Recommended Next Steps</h5>
                      <p className="text-sm text-muted-foreground">{data.nextSteps}</p>
                    </div>
                  )}
                  {data.focusAreasNextInterview && data.focusAreasNextInterview.length > 0 && (
                    <div className="mb-4">
                      <h5 className="text-sm font-medium text-foreground mb-2">Focus Areas for Next Interview</h5>
                      <div className="flex flex-wrap gap-2">
                        {data.focusAreasNextInterview?.map((area, index) => (
                          <Badge key={index} variant="outline">{area}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {data.followUpQuestionsNeeded && data.followUpQuestionsNeeded.length > 0 && (
                    <div>
                      <h5 className="text-sm font-medium text-foreground mb-2">Follow-up Questions Needed</h5>
                      <ul className="space-y-1">
                        {data.followUpQuestionsNeeded?.map((question, index) => (
                          <li key={index} className="text-sm text-muted-foreground">• {question}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Card>
              )}

              {/* Red Flags */}
              {data.redFlags && data.redFlags.length > 0 && (
                <Card className="p-6 border-red-200 dark:border-red-800/50">
                  <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    Red Flags & Risk Assessment
                  </h4>
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">Risk Level</span>
                      <StatusBadge status={data.riskLevel || 'not-specified'} type="impact" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    {data.redFlags?.map((flag, index) => (
                      <div key={index} className="flex items-start gap-2 p-2 bg-red-50 dark:bg-red-900/20 rounded">
                        <AlertTriangle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                        <span className="text-sm text-foreground">{flag}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Communication & Language Tab */}
          <TabsContent value="communication" className="h-full p-6 pt-0">
            <div className="space-y-6">
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Mic className="h-5 w-5" />
                  {t('hiringStages.screeningSummary.communication.title')}
                </h4>
                
                {/* Overall Communication Score */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">{t('hiringStages.screeningSummary.communication.overallScore')}</span>
                    <span className="text-lg font-semibold text-foreground">{formatPercentage(data.communicationScore)}%</span>
                  </div>
                  <Progress 
                    value={data.communicationScore} 
                    className="h-2 bg-muted [&>div]:bg-blue-500"
                  />
                </div>

                {/* Verbal Fluency & Grammar */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">{t('hiringStages.screeningSummary.communication.verbalFluency')}</h5>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">{t('hiringStages.common.score')}</span>
                      <span className="text-lg font-semibold text-foreground">{formatPercentage(data.verbalFluencyScore)}%</span>
                    </div>
                    <Progress 
                      value={data.verbalFluencyScore} 
                      className="h-2 bg-muted [&>div]:bg-blue-500"
                    />
                  </div>
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">{t('hiringStages.screeningSummary.communication.grammarVocabulary')}</h5>
                    <StatusBadge 
                      status={data.grammarVocabularyRating || 'not-specified'} 
                      type="level" 
                      className="text-lg"
                    />
                  </div>
                </div>

                {/* Filler Words Analysis */}
                <div className="bg-muted/30 rounded-lg p-4 mb-6">
                  <h5 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                    <Volume2 className="h-4 w-4" />
                    {t('hiringStages.screeningSummary.communication.fillerWordsAnalysis')}
                  </h5>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">{t('hiringStages.screeningSummary.communication.fillerWordPercentage')}</span>
                    <span className="text-lg font-semibold text-foreground">{formatPercentage(data.fillerWordPercentage)}%</span>
                  </div>
                </div>

                {/* Pronunciation & Listening */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">{t('hiringStages.screeningSummary.communication.pronunciation')}</h5>
                    <StatusBadge status={data.pronunciationRating || 'not-specified'} type="level" />
                  </div>
                  
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">{t('hiringStages.screeningSummary.communication.listeningResponsiveness')}</h5>
                    <StatusBadge 
                      status={data.listeningResponsiveness || 'not-specified'} 
                      type="yesno" 
                      className="mb-2"
                    />
                  </div>
                </div>

                {/* Overall Tone */}
                <div className="bg-muted/30 rounded-lg p-4">
                  <h5 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                    <Brain className="h-4 w-4" />
                    {t('hiringStages.screeningSummary.communication.interviewTone')}
                  </h5>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">{t('hiringStages.screeningSummary.communication.tone')}</span>
                    <StatusBadge status={data.overallTone || 'not-specified'} type="sentiment" />
                  </div>
                </div>

                {/* Communication Notes */}
                {data.communicationNotes && (
                  <Card className="p-4 bg-muted/20">
                    <h5 className="text-sm font-medium text-foreground mb-2">{t('hiringStages.screeningSummary.communication.communicationNotes')}</h5>
                    <p className="text-sm text-muted-foreground">{data.communicationNotes}</p>
                  </Card>
                )}
              </Card>
            </div>
          </TabsContent>

          {/* Experience & Role Understanding Tab */}
          <TabsContent value="experience" className="h-full p-6 pt-0">
            <div className="space-y-6">
              {/* Role Understanding */}
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  {t('hiringStages.screeningSummary.experience.roleUnderstanding')}
                </h4>
                
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">{t('hiringStages.screeningSummary.experience.roleUnderstandingScore')}</span>
                    <span className="text-lg font-semibold text-foreground">{formatPercentage(data.roleUnderstandingScore)}%</span>
                  </div>
                  <Progress 
                    value={data.roleUnderstandingScore} 
                    className="h-2 bg-muted [&>div]:bg-green-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">{t('hiringStages.screeningSummary.experience.jobRoleUnderstanding')}</h5>
                    <StatusBadge status={data.jobRoleUnderstanding || 'not-specified'} type="level" />
                  </div>
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Experience Storytelling</h5>
                    <StatusBadge status={data.experienceStorytellingClarity || 'not-specified'} type="level" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Motivation Level</h5>
                    <StatusBadge status={data.motivationLevel || 'not-specified'} type="level" />
                  </div>
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Project Complexity</h5>
                    <StatusBadge status={data.projectComplexity || 'not-specified'} type="level" />
                  </div>
                </div>

                {/* Technologies Mentioned */}
                {data.mentionedTechnologies && data.mentionedTechnologies.length > 0 && (
                  <div className="mb-6">
                    <h5 className="text-sm font-medium text-foreground mb-3">Technologies Mentioned</h5>
                    <div className="flex flex-wrap gap-2">
                      {data.mentionedTechnologies?.map((tech, index) => (
                        <Badge key={index} variant="outline">{tech}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Salary & Job Switch */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Salary Discussion</h5>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Mentioned</span>
                        <StatusBadge status={data.salaryExpectationMentioned ? 'yes' : 'no'} type="yesno" />
                      </div>
                      {data.salaryRange && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Range</span>
                          <span className="text-sm font-medium">{data.salaryRange}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Job Switch Reason</h5>
                    <p className="text-sm text-muted-foreground">{data.jobSwitchReason || 'Not specified'}</p>
                  </div>
                </div>

                {data.roleUnderstandingNotes && (
                  <Card className="p-4 bg-muted/20 mt-6">
                    <h5 className="text-sm font-medium text-foreground mb-2">Additional Notes</h5>
                    <p className="text-sm text-muted-foreground">{data.roleUnderstandingNotes}</p>
                  </Card>
                )}
              </Card>

              {/* Experience Validation */}
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Experience Validation & Consistency
                </h4>
                
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">Experience Score</span>
                    <span className="text-lg font-semibold text-foreground">{formatPercentage(data.experienceScore)}%</span>
                  </div>
                  <Progress 
                    value={data.experienceScore} 
                    className="h-2 bg-muted [&>div]:bg-purple-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">{t('hiringStages.screeningSummary.experience.resumeConsistency')}</h5>
                    <StatusBadge status={data.resumeCallConsistency || 'not-specified'} type="consistency" />
                  </div>
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">{t('hiringStages.screeningSummary.experience.employmentGaps')}</h5>
                    <StatusBadge status={data.employmentGapsDiscussed ? 'yes' : 'no'} type="yesno" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Inflated Claims Detected</h5>
                    <StatusBadge status={data.inflatedClaimsDetected || 'not-specified'} type="yesno" />
                  </div>
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Experience Relevance</h5>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Score</span>
                      <span className="text-lg font-semibold text-foreground">{formatPercentage(data.experienceRelevanceScore)}%</span>
                    </div>
                  </div>
                </div>

                {/* Leadership Examples */}
                {data.leadershipExamples && data.leadershipExamples.length > 0 && (
                  <div className="mb-6">
                    <h5 className="text-sm font-medium text-foreground mb-3">Leadership Examples</h5>
                    <div className="space-y-2">
                      {data.leadershipExamples?.map((example, index) => (
                        <div key={index} className="bg-card border border-border rounded-lg p-3">
                          <p className="text-sm text-foreground">{example}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {data.consistencyNotes && (
                  <Card className="p-4 bg-muted/20">
                    <h5 className="text-sm font-medium text-foreground mb-2">Consistency Notes</h5>
                    <p className="text-sm text-muted-foreground">{data.consistencyNotes}</p>
                  </Card>
                )}
              </Card>

              {/* Technical Assessment */}
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Brain className="h-5 w-5" />
                  Technical Assessment
                </h4>
                
                <div className="mb-6">
                  <h5 className="text-sm font-medium text-foreground mb-3">Technical Proficiency Level</h5>
                  <StatusBadge status={data.technicalProficiencyLevel || 'not-specified'} type="level" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {data.criticalSkillsMet && data.criticalSkillsMet.length > 0 && (
                    <div>
                      <h5 className="text-sm font-medium text-foreground mb-3">Critical Skills Met</h5>
                      <div className="space-y-1">
                        {data.criticalSkillsMet?.map((skill, index) => (
                          <div key={index} className="flex items-center gap-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            <span className="text-sm text-foreground">{skill}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {data.criticalSkillsMissing && data.criticalSkillsMissing.length > 0 && (
                    <div>
                      <h5 className="text-sm font-medium text-foreground mb-3">Critical Skills Missing</h5>
                      <div className="space-y-1">
                        {data.criticalSkillsMissing?.map((skill, index) => (
                          <div key={index} className="flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-red-500" />
                            <span className="text-sm text-foreground">{skill}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Final Evaluation Tab */}
          <TabsContent value="evaluation" className="h-full p-6 pt-0">
            <div className="space-y-6">
              {/* Final Recommendation */}
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <UserCheck className="h-5 w-5" />
                  {t('hiringStages.screeningSummary.evaluation.finalRecommendation')}
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">{t('hiringStages.screeningSummary.evaluation.recommendation')}</h5>
                    <StatusBadge 
                      status={data.recommendation || 'pending'} 
                      type="recommendation" 
                      className="text-lg mb-2"
                    />
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">{t('hiringStages.screeningSummary.evaluation.cultureFit')}:</span>
                      <StatusBadge status={data.cultureFit || 'not-specified'} type="yesno" />
                    </div>
                  </div>
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Reasoning</h5>
                    <p className="text-sm text-muted-foreground">
                      {data.recommendationReasoning || 'No specific reasoning provided.'}
                    </p>
                  </div>
                </div>

                {/* Passing Threshold */}
                <div className="bg-muted/30 rounded-lg p-4">
                  <h5 className="text-sm font-medium text-foreground mb-3">{t('hiringStages.screeningSummary.evaluation.roleSpecificThresholds')}</h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{t('hiringStages.screeningSummary.evaluation.passingThreshold')}</span>
                      <span className="text-lg font-semibold text-foreground">{formatPercentage(data.passingThreshold)}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{t('hiringStages.screeningSummary.executiveSummary.overallScore')}</span>
                      <span className={cn(
                        "text-lg font-semibold",
                        (data.overallScore ?? 0) >= (data.passingThreshold ?? 0)
                          ? "text-emerald-600 dark:text-emerald-400" 
                          : "text-red-600 dark:text-red-400"
                      )}>
                        {formatPercentage(data.overallScore)}%
                      </span>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Strengths and Concerns */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Top Strengths */}
                <Card className="p-6">
                  <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <ThumbsUp className="h-5 w-5 text-emerald-600" />
                    {t('hiringStages.screeningSummary.evaluation.topStrengths')}
                  </h4>
                  <div className="space-y-3">
                    {data.topStrengths && data.topStrengths.length > 0 ? (
                      data.topStrengths?.map((strength, index) => (
                        <div key={index} className="bg-emerald-50 dark:bg-emerald-900/20 rounded-lg p-3">
                          <p className="text-sm text-foreground font-medium">{strength}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">{t('hiringStages.common.noData')}</p>
                    )}
                  </div>
                </Card>

                {/* Areas of Concern */}
                <Card className="p-6">
                  <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                    {t('hiringStages.screeningSummary.evaluation.areasOfConcern')}
                  </h4>
                  <div className="space-y-3">
                    {data.areasOfConcern && data.areasOfConcern.length > 0 ? (
                      data.areasOfConcern?.map((concern, index) => (
                        <div key={index} className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-3">
                          <p className="text-sm text-foreground font-medium">{concern}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No significant concerns identified.</p>
                    )}
                  </div>
                </Card>
              </div>

              {/* Behavioral Indicators */}
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <User className="h-5 w-5" />
                  {t('hiringStages.screeningSummary.evaluation.behavioralIndicators')}
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-2">{t('hiringStages.screeningSummary.evaluation.enthusiasm')}</h5>
                    <StatusBadge status={data.enthusiasm || 'not-specified'} type="level" />
                  </div>
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-2">{t('hiringStages.screeningSummary.evaluation.preparedness')}</h5>
                    <StatusBadge status={data.preparedness || 'not-specified'} type="level" />
                  </div>
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-2">{t('hiringStages.screeningSummary.evaluation.questionsQuality')}</h5>
                    <StatusBadge status={data.questionsAskedQuality || 'not-specified'} type="level" />
                  </div>
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-2">{t('hiringStages.common.duration')}</h5>
                    <span className="text-sm text-foreground">{data.noticePeriod || t('hiringStages.screeningSummary.statusLabels.notSpecified')}</span>
                  </div>
                </div>

                {data.availability && (
                  <div className="bg-muted/30 rounded-lg p-4">
                    <h5 className="text-sm font-medium text-foreground mb-2">{t('hiringStages.screeningSummary.evaluation.availability')}</h5>
                    <p className="text-sm text-muted-foreground">{data.availability}</p>
                    {data.nextAvailableDate && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {t('hiringStages.screeningSummary.evaluation.nextAvailable')}: {new Date(data.nextAvailableDate).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                )}
              </Card>

              {/* Interviewer Comments */}
              {data.interviewerFinalComments && (
                <Card className="p-6">
                  <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    {t('hiringStages.screeningSummary.evaluation.interviewerComments')}
                  </h4>
                  <div className="bg-muted/50 rounded-lg p-4">
                    <p className="text-sm text-foreground">{data.interviewerFinalComments}</p>
                    {data.interviewerName && (
                      <p className="text-xs text-muted-foreground mt-2">— {data.interviewerName}</p>
                    )}
                  </div>
                </Card>
              )}
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
