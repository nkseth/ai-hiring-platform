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
  Settings,
  Building
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Enhanced interface matching the comprehensive schema
interface AIEnhancedScreeningData {
  // Basic metadata
  candidateName: string;
  candidateId: string | number;
  jobId: string | number;
  jobTitle: string;
  interviewDate: string;
  callDuration: number;
  
  // Communication & Language Proficiency
  communicationProficiency: {
    verbalFluencyScore: number;
    grammarVocabularyRating: 'poor' | 'fair' | 'good' | 'excellent';
    fillerWordUsage: {
      percentage: number;
      qualitativeBand: 'minimal' | 'moderate' | 'frequent' | 'excessive';
      examples: string[];
    };
    pronunciationAccentRating: {
      aiRating: 'poor' | 'fair' | 'good' | 'excellent';
      interviewerOverride?: 'poor' | 'fair' | 'good' | 'excellent';
      notes: string;
    };
    listeningResponsiveness: {
      rating: 'yes' | 'no' | 'maybe';
      notes: string;
      examples: string[];
    };
    sentimentAnalysis: {
      overallTone: 'positive' | 'neutral' | 'negative';
      confidenceScore: number;
      toneVariations: string[];
    };
  };
  
  // Role & Intent Understanding
  roleIntentUnderstanding: {
    jobRoleUnderstanding: {
      aiAnalysis: 'poor' | 'fair' | 'good' | 'excellent';
      interviewerOverride?: 'poor' | 'fair' | 'good' | 'excellent';
      evidenceQuotes: string[];
      misunderstandings: string[];
    };
    experienceClarity: {
      storytellingClarity: 'poor' | 'fair' | 'good' | 'excellent';
      coherenceScore: number;
      detailLevel: 'too_vague' | 'adequate' | 'detailed' | 'too_detailed';
      examples: string[];
    };
    motivationCareerIntent: {
      aiAssessment: 'poor' | 'fair' | 'good' | 'excellent';
      humanCheckbox: 'yes' | 'no' | 'maybe';
      careerGoalsClarity: 'poor' | 'fair' | 'good' | 'excellent';
      longTermVision: string;
      passionIndicators: string[];
    };
    techStackFamiliarity: {
      mentionedTools: string[];
      proficiencyLevels: Array<{
        tool: string;
        level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
        experience: string;
      }>;
      missingCriticalSkills: string[];
    };
    compensationDiscussion: {
      salaryExpectationMentioned: boolean;
      salaryRange: string;
      negotiable: boolean;
      otherBenefitsDiscussed: string[];
    };
    jobSwitchReasoning: {
      primaryReason: string;
      additionalFactors: string[];
      currentSituation: string;
      urgency: 'immediate' | 'within_month' | 'flexible' | 'not_urgent';
    };
  };
  
  // Experience Validation & Consistency
  experienceValidation: {
    extractedExperience: Array<{
      role: string;
      company: string;
      duration: string;
      relevantQuote: string;
      skillsUsed: string[];
    }>;
    resumeConsistencyCheck: {
      aiScore: 'consistent' | 'partially_consistent' | 'inconsistent';
      discrepancies: Array<{
        area: string;
        resumeVersion: string;
        callVersion: string;
        severity: 'minor' | 'moderate' | 'major';
      }>;
      overallConsistency: number;
    };
    employmentGaps: {
      gapsDiscussed: boolean;
      gapsSummary: string;
      gapDetails: Array<{
        period: string;
        reason: string;
        activities: string;
      }>;
      satisfactoryExplanation: 'yes' | 'no' | 'maybe';
    };
    projectOwnership: {
      leadershipEvidence: string[];
      individualContribution: string[];
      teamworkExamples: string[];
      projectComplexity: 'poor' | 'fair' | 'good' | 'excellent';
      resultsOriented: boolean;
    };
    inflatedClaims: {
      suspiciousAreas: string[];
      interviewerJudgment: 'yes' | 'no' | 'maybe';
      notes: string;
      followUpRequired: boolean;
    };
  };
  
  // Final Evaluation & Recommendation
  finalEvaluation: {
    aiConfidenceScore: number;
    aiSummary: string[];
    humanRecommendation: {
      decision: 'move_to_next_round' | 'hold_for_review' | 'reject';
      cultureFit: 'yes' | 'no' | 'maybe';
      reasoning: string;
    };
    topStrengths: Array<{
      strength: string;
      evidence: string;
      category: 'technical' | 'communication' | 'experience' | 'attitude' | 'cultural_fit';
    }>;
    areasOfConcern: Array<{
      concern: string;
      impact: 'low' | 'medium' | 'high' | 'critical';
      mitigation: string;
      category: 'technical' | 'communication' | 'experience' | 'attitude' | 'cultural_fit';
    }>;
    finalComments: string;
  };
  
  // Auto-Scoring Weightage Logic
  scoringWeightage: {
    communicationWeight: number;
    roleUnderstandingWeight: number;
    experienceWeight: number;
    overallScore: number;
    roleSpecificScore: number;
    hirabilityScore: number;
  };
  
  // Role-Specific Adjustments
  roleAdjustments: {
    roleLevel: 'junior' | 'mid_level' | 'senior' | 'executive';
    scoringBands: {
      passingThreshold: number;
      excellentThreshold: number;
      adjustedWeights: {
        communication: number;
        experience: number;
        potential: number;
      };
    };
    roleSpecificRequirements: Array<{
      requirement: string;
      met: boolean;
      score: number;
    }>;
  };
  
  // Metadata
  analysisMetadata: {
    analysisVersion: string;
    processingTime: number;
    transcriptQuality: 'poor' | 'fair' | 'good' | 'excellent';
    aiModelUsed: string;
    timestamp: string;
  };
}

interface ScreeningSummaryProps {
  data: AIEnhancedScreeningData;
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
  return (
    <div className="flex flex-col h-full">
      <Tabs defaultValue="summary" className="flex flex-col h-full">
        <div className="px-6 pt-6 border-b border-border bg-background">
          <TabsList className="grid w-full grid-cols-4 h-10 mb-4">
            <TabsTrigger value="summary" className="h-8 text-sm">Executive Summary</TabsTrigger>
            <TabsTrigger value="communication" className="h-8 text-sm">Communication</TabsTrigger>
            <TabsTrigger value="experience" className="h-8 text-sm">Experience</TabsTrigger>
            <TabsTrigger value="evaluation" className="h-8 text-sm">Final Evaluation</TabsTrigger>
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
                        <span className="truncate">Interview for {data.jobTitle}</span>
                        <span className="shrink-0">•</span>
                        <Calendar className="h-4 w-4 shrink-0" />
                        <span className="shrink-0">{new Date(data.interviewDate).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'short', 
                          day: 'numeric' 
                        })}</span>
                        <span className="shrink-0">•</span>
                        <Clock className="h-4 w-4 shrink-0" />
                        <span className="shrink-0">{data.callDuration} min</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <StatusBadge 
                      status={data.finalEvaluation.humanRecommendation.decision} 
                      type="recommendation"
                    />
                    <div className="mt-2 text-sm text-muted-foreground">
                      Role Level: <StatusBadge status={data.roleAdjustments.roleLevel} className="ml-1" />
                    </div>
                  </div>
                </div>
                
                {/* AI Summary */}
                {data.finalEvaluation.aiSummary.length > 0 && (
                  <div className="bg-muted/50 rounded-lg p-4 border border-border">
                    <h4 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                      <Brain className="h-4 w-4" />
                      AI-Generated Summary
                    </h4>
                    <ul className="space-y-2">
                      {data.finalEvaluation.aiSummary.map((point, index) => (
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
                  title="Overall Score"
                  value={`${data.scoringWeightage.overallScore}%`}
                  icon={<Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
                  description="Weighted composite score"
                />
                <InfoCard
                  title="Role-Specific Fit"
                  value={`${data.scoringWeightage.roleSpecificScore}%`}
                  icon={<Briefcase className="h-4 w-4 text-green-600 dark:text-green-400" />}
                  description="Fit for specific role requirements"
                />
                <InfoCard
                  title="Hirability Score"
                  value={`${data.scoringWeightage.hirabilityScore}%`}
                  icon={<Award className="h-4 w-4 text-purple-600 dark:text-purple-400" />}
                  description="General hiring potential"
                />
              </div>

              {/* AI Confidence and Metadata */}
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Analysis Quality & Metadata
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">AI Confidence</span>
                      <span className="text-lg font-semibold text-foreground">{data.finalEvaluation.aiConfidenceScore}%</span>
                    </div>
                    <Progress 
                      value={data.finalEvaluation.aiConfidenceScore} 
                      className="h-2 bg-muted [&>div]:bg-blue-500"
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Transcript Quality</span>
                      <StatusBadge status={data.analysisMetadata.transcriptQuality} type="level" />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Model: {data.analysisMetadata.aiModelUsed || 'N/A'} • 
                      Version: {data.analysisMetadata.analysisVersion || 'N/A'}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Communication & Language Tab */}
          <TabsContent value="communication" className="h-full p-6 pt-0">
            <div className="space-y-6">
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Mic className="h-5 w-5" />
                  Communication Proficiency Analysis
                </h4>
                
                {/* Verbal Fluency & Grammar */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Verbal Fluency</h5>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">AI Score</span>
                      <span className="text-lg font-semibold text-foreground">{data.communicationProficiency.verbalFluencyScore}%</span>
                    </div>
                    <Progress 
                      value={data.communicationProficiency.verbalFluencyScore} 
                      className="h-2 bg-muted [&>div]:bg-blue-500"
                    />
                  </div>
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Grammar & Vocabulary</h5>
                    <StatusBadge 
                      status={data.communicationProficiency.grammarVocabularyRating} 
                      type="level" 
                      className="text-lg"
                    />
                  </div>
                </div>

                {/* Filler Words Analysis */}
                <div className="bg-muted/30 rounded-lg p-4 mb-6">
                  <h5 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                    <Volume2 className="h-4 w-4" />
                    Filler Words Analysis
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">Usage Percentage</span>
                        <span className="text-lg font-semibold text-foreground">{data.communicationProficiency.fillerWordUsage.percentage}%</span>
                      </div>
                      <StatusBadge 
                        status={data.communicationProficiency.fillerWordUsage.qualitativeBand} 
                        className="mb-2"
                      />
                    </div>
                    {data.communicationProficiency.fillerWordUsage.examples.length > 0 && (
                      <div>
                        <span className="text-sm text-muted-foreground block mb-2">Examples Detected:</span>
                        <div className="flex flex-wrap gap-1">
                          {data.communicationProficiency.fillerWordUsage.examples.map((example, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              &ldquo;{example}&rdquo;
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Pronunciation & Accent */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Pronunciation & Accent</h5>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">AI Rating:</span>
                        <StatusBadge status={data.communicationProficiency.pronunciationAccentRating.aiRating} type="level" />
                      </div>
                      {data.communicationProficiency.pronunciationAccentRating.interviewerOverride && (
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Interviewer Override:</span>
                          <StatusBadge status={data.communicationProficiency.pronunciationAccentRating.interviewerOverride} type="level" />
                        </div>
                      )}
                    </div>
                    {data.communicationProficiency.pronunciationAccentRating.notes && (
                      <p className="text-sm text-muted-foreground mt-2 italic">
                        &ldquo;{data.communicationProficiency.pronunciationAccentRating.notes}&rdquo;
                      </p>
                    )}
                  </div>
                  
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Listening & Responsiveness</h5>
                    <StatusBadge 
                      status={data.communicationProficiency.listeningResponsiveness.rating} 
                      type="yesno" 
                      className="mb-2"
                    />
                    {data.communicationProficiency.listeningResponsiveness.notes && (
                      <p className="text-sm text-muted-foreground mt-2">
                        {data.communicationProficiency.listeningResponsiveness.notes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Sentiment Analysis */}
                <div className="bg-muted/30 rounded-lg p-4">
                  <h5 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                    <Brain className="h-4 w-4" />
                    AI Sentiment Analysis
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">Overall Tone</span>
                        <StatusBadge status={data.communicationProficiency.sentimentAnalysis.overallTone} type="sentiment" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Confidence</span>
                        <span className="text-sm font-semibold text-foreground">{data.communicationProficiency.sentimentAnalysis.confidenceScore}%</span>
                      </div>
                    </div>
                    {data.communicationProficiency.sentimentAnalysis.toneVariations.length > 0 && (
                      <div>
                        <span className="text-sm text-muted-foreground block mb-2">Tone Variations:</span>
                        <div className="space-y-1">
                          {data.communicationProficiency.sentimentAnalysis.toneVariations.map((variation, index) => (
                            <p key={index} className="text-xs text-muted-foreground">• {variation}</p>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Experience Validation Tab */}
          <TabsContent value="experience" className="h-full p-6 pt-0">
            <div className="space-y-6">
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Experience Validation & Consistency
                </h4>
                
                {/* Resume Consistency Check */}
                <div className="bg-muted/30 rounded-lg p-4 mb-6">
                  <h5 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Resume Consistency Analysis
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">AI Consistency Score</span>
                        <StatusBadge status={data.experienceValidation.resumeConsistencyCheck.aiScore} type="consistency" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Overall Score</span>
                        <span className="text-lg font-semibold text-foreground">{data.experienceValidation.resumeConsistencyCheck.overallConsistency}%</span>
                      </div>
                    </div>
                    {data.experienceValidation.resumeConsistencyCheck.discrepancies.length > 0 && (
                      <div>
                        <span className="text-sm text-muted-foreground block mb-2">Discrepancies Found:</span>
                        <div className="space-y-1">
                          {data.experienceValidation.resumeConsistencyCheck.discrepancies.slice(0, 3).map((discrepancy, index) => (
                            <div key={index} className="text-xs text-muted-foreground">
                              <StatusBadge status={discrepancy.severity} type="impact" className="mr-1" />
                              {discrepancy.area}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Extracted Experience */}
                {data.experienceValidation.extractedExperience.length > 0 && (
                  <div className="mb-6">
                    <h5 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                      <Building className="h-4 w-4" />
                      Experience Mentioned in Interview
                    </h5>
                    <div className="space-y-3">
                      {data.experienceValidation.extractedExperience.slice(0, 3).map((exp, index) => (
                        <div key={index} className="bg-card border border-border rounded-lg p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h6 className="font-medium text-foreground">{exp.role}</h6>
                              <p className="text-sm text-muted-foreground">{exp.company} • {exp.duration}</p>
                            </div>
                          </div>
                          {exp.relevantQuote && (
                            <blockquote className="text-sm text-muted-foreground italic border-l-2 border-muted pl-3 mt-2">
                              &ldquo;{exp.relevantQuote}&rdquo;
                            </blockquote>
                          )}
                          {exp.skillsUsed.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {exp.skillsUsed.map((skill, skillIndex) => (
                                <Badge key={skillIndex} variant="outline" className="text-xs">
                                  {skill}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Project Ownership */}
                <div className="bg-muted/30 rounded-lg p-4">
                  <h5 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
                    <Award className="h-4 w-4" />
                    Project Ownership & Leadership
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">Project Complexity</span>
                        <StatusBadge status={data.experienceValidation.projectOwnership.projectComplexity} type="level" />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Results Oriented</span>
                        <StatusBadge status={data.experienceValidation.projectOwnership.resultsOriented ? 'yes' : 'no'} type="yesno" />
                      </div>
                    </div>
                    <div>
                      {data.experienceValidation.projectOwnership.leadershipEvidence.length > 0 && (
                        <div>
                          <span className="text-sm text-muted-foreground block mb-2">Leadership Evidence:</span>
                          <div className="space-y-1">
                            {data.experienceValidation.projectOwnership.leadershipEvidence.slice(0, 2).map((evidence, index) => (
                              <p key={index} className="text-xs text-muted-foreground">• {evidence}</p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Final Evaluation Tab */}
          <TabsContent value="evaluation" className="h-full p-6 pt-0">
            <div className="space-y-6">
              {/* Human Recommendation */}
              <Card className="p-6">
                <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <UserCheck className="h-5 w-5" />
                  Final Recommendation
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Decision</h5>
                    <StatusBadge 
                      status={data.finalEvaluation.humanRecommendation.decision} 
                      type="recommendation" 
                      className="text-lg mb-2"
                    />
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Cultural Fit:</span>
                      <StatusBadge status={data.finalEvaluation.humanRecommendation.cultureFit} type="yesno" />
                    </div>
                  </div>
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-3">Reasoning</h5>
                    <p className="text-sm text-muted-foreground">
                      {data.finalEvaluation.humanRecommendation.reasoning || 'No specific reasoning provided.'}
                    </p>
                  </div>
                </div>

                {/* Final Comments */}
                {data.finalEvaluation.finalComments && (
                  <div className="bg-muted/50 rounded-lg p-4">
                    <h5 className="text-sm font-medium text-foreground mb-2">Final Comments</h5>
                    <p className="text-sm text-foreground">{data.finalEvaluation.finalComments}</p>
                  </div>
                )}
              </Card>

              {/* Strengths and Concerns */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Top Strengths */}
                <Card className="p-6">
                  <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <ThumbsUp className="h-5 w-5 text-emerald-600" />
                    Top Strengths
                  </h4>
                  <div className="space-y-3">
                    {data.finalEvaluation.topStrengths.length > 0 ? (
                      data.finalEvaluation.topStrengths.map((strength, index) => (
                        <div key={index} className="bg-emerald-50 dark:bg-emerald-900/20 rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <h6 className="font-medium text-foreground">{strength.strength}</h6>
                            <StatusBadge status={strength.category} type="category" />
                          </div>
                          <p className="text-sm text-muted-foreground">{strength.evidence}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No specific strengths identified.</p>
                    )}
                  </div>
                </Card>

                {/* Areas of Concern */}
                <Card className="p-6">
                  <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                    Areas of Concern
                  </h4>
                  <div className="space-y-3">
                    {data.finalEvaluation.areasOfConcern.length > 0 ? (
                      data.finalEvaluation.areasOfConcern.map((concern, index) => (
                        <div key={index} className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <h6 className="font-medium text-foreground">{concern.concern}</h6>
                            <div className="flex gap-2">
                              <StatusBadge status={concern.impact} type="impact" />
                              <StatusBadge status={concern.category} type="category" />
                            </div>
                          </div>
                          {concern.mitigation && (
                            <p className="text-sm text-muted-foreground">
                              <strong>Mitigation:</strong> {concern.mitigation}
                            </p>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No significant concerns identified.</p>
                    )}
                  </div>
                </Card>
              </div>

              {/* Role-Specific Requirements */}
              {data.roleAdjustments.roleSpecificRequirements.length > 0 && (
                <Card className="p-6">
                  <h4 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Role-Specific Requirements Assessment
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {data.roleAdjustments.roleSpecificRequirements.map((req, index) => (
                      <div key={index} className="bg-card border border-border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h6 className="font-medium text-foreground">{req.requirement}</h6>
                          <StatusBadge status={req.met ? 'yes' : 'no'} type="yesno" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Score</span>
                          <span className="text-lg font-semibold text-foreground">{req.score}%</span>
                        </div>
                      </div>
                    ))}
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
