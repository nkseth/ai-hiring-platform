'use client';

import {
  AlertCircle,
  BarChart4,
  Brain,
  Star,
  GraduationCap,
  Briefcase,
  Target,
  TrendingUp,
  Globe,
  FileText,
  Code,
  Layers,
  CheckCircle2,
  Mail,
  Phone,
  Sparkles,
  Calendar,
  ExternalLink,
  Award,
  Heart,
  Coffee
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Progress } from '@/components/ui/progress';
import { useState } from 'react';
import { useTranslation } from '@/components/providers/i18n-provider';
import { ProjectsSection } from './projects-section';
import { CareerSummarySection } from './career-summary-section';
import { ResumeQualitySection } from './resume-quality-section';
import { SourcingInsightsSection } from './sourcing-insights-section';

interface SourcingSummaryProps {
  processedData: Record<string, any>;
}

// Theme-consistent helper functions
const getScoreColor = (score: number): string => {
  if (score >= 80) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 60) return 'text-primary';
  if (score >= 40) return 'text-amber-600 dark:text-amber-400';
  return 'text-destructive';
};

const getScoreBgColor = (score: number): string => {
  if (score >= 80) return 'bg-emerald-500';
  if (score >= 60) return 'bg-primary';
  if (score >= 40) return 'bg-amber-500';
  return 'bg-destructive';
};

const getJobFitVariant = (score: string): string => {
  switch (score?.toUpperCase()) {
    case 'EXCELLENT': return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800';
    case 'GOOD': return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800';
    case 'FAIR':
    case 'MAYBE': return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800';
    case 'POOR':
    case 'NO': return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800';
    default: return 'bg-muted text-muted-foreground border-border';
  }
};

export function SourcingSummary({ processedData }: SourcingSummaryProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const { t } = useTranslation();
  if (!processedData) return null;

  const candidateData = processedData.candidateData || processedData.resumeAnalysisResults || processedData;
  const personalInfo = candidateData?.personal_info || {};
  const experiences = candidateData?.experiences || [];
  const careerSummary = candidateData?.career_summary || {};
  const education = candidateData?.education || [];
  const skills = candidateData?.skills || [];
  const certificates = candidateData?.certificates || [];
  const achievements = candidateData?.achievements || [];
  const projects = candidateData?.projects || [];
  const languages = candidateData?.languages || [];
  const interests = candidateData?.interests || [];
  const resumeQuality = candidateData?.resume_quality || {};
  const jobFitScores = candidateData?.job_fit_scores || {};
  const personalityTraits = candidateData?.personality_traits || {};
  const jobFitScore = candidateData?.jobFitScore || jobFitScores?.overall_score || 0;
  const jobFitReason = candidateData?.jobFitReason || '';
  // Prepare score data with theme colors using new schema
  const relevanceScores = jobFitScores ? [
    { key: t('candidateReports.sourcingSummary.scores.skillsRelevance'), value: jobFitScores.skills_relevance, icon: Code },
    { key: t('candidateReports.sourcingSummary.scores.educationRelevance'), value: jobFitScores.education_relevance, icon: GraduationCap },
    { key: t('candidateReports.sourcingSummary.scores.workExperience'), value: jobFitScores.experience_relevance, icon: Briefcase },
    { key: t('candidateReports.sourcingSummary.scores.careerProgression'), value: jobFitScores.career_progression, icon: TrendingUp },
    { key: t('candidateReports.sourcingSummary.scores.workStability'), value: jobFitScores.work_stability, icon: Target },
    { key: t('candidateReports.sourcingSummary.scores.culturalFit'), value: jobFitScores.cultural_fit, icon: Heart }
  ].filter(item => item.value !== undefined && item.value !== null) : [];

  const scoreBreakdown = jobFitScores ? [
    { key: t('candidateReports.sourcingSummary.scores.skillsMatch'), value: jobFitScores.skills_relevance, icon: Code },
    { key: t('candidateReports.sourcingSummary.scores.educationMatch'), value: jobFitScores.education_relevance, icon: GraduationCap },
    { key: t('candidateReports.sourcingSummary.scores.experienceMatch'), value: jobFitScores.experience_relevance, icon: Briefcase },
    { key: t('candidateReports.sourcingSummary.scores.achievementsImpact'), value: jobFitScores.achievements_impact, icon: Award },
    { key: t('candidateReports.sourcingSummary.scores.overallScore'), value: jobFitScores.overall_score, icon: Target }
  ].filter(item => item.value !== undefined && item.value !== null) : [];

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Executive Summary Header */}
      <div className="bg-card border border-border rounded-lg p-6 mx-6 mt-6 shrink-0">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-foreground mb-2">
              {t('candidateReports.sourcingSummary.title')}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t('candidateReports.sourcingSummary.subtitle')}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-primary border-border">
              <Sparkles className="h-3 w-3 mr-1" />
              {t('candidateReports.sourcingSummary.badges.aiAnalysis')}
            </Badge>
          </div>
        </div>

        {/* Candidate Overview */}
        {personalInfo.name && (
          <div className="bg-muted/50 rounded-lg p-4 border border-border">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-primary rounded-lg flex items-center justify-center text-primary-foreground font-semibold text-lg">
                  {personalInfo.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    {personalInfo.name}
                  </h3>
                  <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                    {personalInfo.email && (
                      <div className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        <span className="truncate max-w-[200px]">{personalInfo.email}</span>
                      </div>
                    )}
                    {personalInfo.phone && (
                      <div className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {personalInfo.phone}
                      </div>
                    )}
                    {(personalInfo.address || personalInfo.country) && (
                      <div className="flex items-center gap-1">
                        <Globe className="h-3 w-3" />
                        {personalInfo.address || personalInfo.country}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {(jobFitScore || jobFitScores?.overall_score) && (
                <Badge className={getJobFitVariant(String(jobFitScore || jobFitScores?.overall_score))}>
                  {jobFitScore || jobFitScores?.overall_score}% {t('candidateReports.sourcingSummary.badges.fit')}
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Professional Summary */}
        {personalInfo.summary && (
          <div className="bg-muted/50 border border-border rounded-lg p-4 mt-4">
            <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              {t('candidateReports.sourcingSummary.candidate.professionalSummary')}
            </h4>
            <p className="text-sm text-foreground leading-relaxed">
              {personalInfo.summary}
            </p>
          </div>
        )}
        {/* Verdict: one-glance recommendation */}
        {Number(jobFitScore) > 0 && (() => {
          const n = Number(jobFitScore);
          const dims = scoreBreakdown.filter((d) => d.key !== t('candidateReports.sourcingSummary.scores.overallScore'));
          const sorted = [...dims].sort((a, b) => Number(b.value) - Number(a.value));
          const strong = sorted.slice(0, 2).filter((d) => Number(d.value) >= 60);
          const weak = sorted.slice(-2).reverse().filter((d) => Number(d.value) < 60);
          const tone = n >= 80 ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800/50 dark:bg-emerald-900/20' : n >= 60 ? 'border-amber-300 bg-amber-50 dark:border-amber-800/50 dark:bg-amber-900/20' : 'border-red-300 bg-red-50 dark:border-red-800/50 dark:bg-red-900/20';
          const headline = n >= 80 ? 'Strong fit — recommended to proceed' : n >= 60 ? 'Partial fit — review the gaps before proceeding' : 'Weak fit — significant gaps for this role';
          return (
            <div role='status' className={`mt-4 rounded-lg border p-4 ${tone}`}>
              <p className='text-foreground text-sm font-semibold'>{headline} ({n}/100)</p>
              <div className='text-foreground mt-2 grid gap-1 text-sm sm:grid-cols-2'>
                {strong.length > 0 && <p><span className='font-medium'>Strongest:</span> {strong.map((d) => d.key).join(', ')}</p>}
                {weak.length > 0 && <p><span className='font-medium'>Weakest:</span> {weak.map((d) => d.key).join(', ')}</p>}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Tabs with clean design */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col flex-1">
        <div className="px-6 border-b border-border bg-background">
          <TabsList className="grid w-full grid-cols-3 bg-muted h-10 mb-4">
            <TabsTrigger value="overview" className="text-sm font-medium h-8">
              {t('candidateReports.sourcingSummary.tabs.overview')}
            </TabsTrigger>
            <TabsTrigger value="detailed" className="text-sm font-medium h-8">
              {t('candidateReports.sourcingSummary.tabs.detailed')}
            </TabsTrigger>
            <TabsTrigger value="data" className="text-sm font-medium h-8">
              {t('candidateReports.sourcingSummary.tabs.data')}
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 overflow-y-auto">

          {/* Executive Summary Tab */}
          <TabsContent value="overview" className="h-full p-6 pt-0">
            <div className="space-y-6 h-full flex flex-col">
              {/* Key Metrics Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                <Card className="border border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">{t('candidateReports.sourcingSummary.metrics.jobMatchScore')}</p>
                        <p className="text-2xl font-bold text-foreground">
                          {jobFitScore || jobFitScores?.overall_score || 0}%
                        </p>
                      </div>
                      <div className={`w-12 h-12 rounded-lg ${getScoreBgColor(jobFitScore || jobFitScores?.overall_score || 0)} flex items-center justify-center`}>
                        <Target className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">{t('candidateReports.sourcingSummary.metrics.roleShifts')}</p>
                        <p className="text-2xl font-bold text-foreground">{experiences.length}</p>
                        <p className="text-xs text-muted-foreground">{t('candidateReports.sourcingSummary.metrics.positions')} · {careerSummary.total_work_experience_years ?? 0} {t('candidateReports.careerSummary.years')}</p>
                      </div>
                      <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center">
                        <Briefcase className="h-6 w-6 text-primary-foreground" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">{t('candidateReports.sourcingSummary.metrics.employmentGap')}</p>
                        <p className="text-2xl font-bold text-foreground">{careerSummary.total_employment_gap_months}</p>
                        <p className="text-xs text-muted-foreground">{t('candidateReports.sourcingSummary.metrics.months')}</p>
                      </div>
                      <div className="w-12 h-12 rounded-lg bg-emerald-600 flex items-center justify-center">
                        <GraduationCap className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">{t('candidateReports.sourcingSummary.metrics.skills')}</p>
                        <p className="text-2xl font-bold text-foreground">{skills.length}</p>
                        <p className="text-xs text-muted-foreground">{t('candidateReports.sourcingSummary.metrics.identified')}</p>
                      </div>
                      <div className="w-12 h-12 rounded-lg bg-purple-600 flex items-center justify-center">
                        <Code className="h-6 w-6 text-white" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Score Breakdown */}
              {scoreBreakdown.length > 0 && (
                <Card className="border border-border">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      <BarChart4 className="h-5 w-5 text-blue-600" />
                      {t('candidateReports.sourcingSummary.sections.performanceAnalysis')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {scoreBreakdown.map((item, index) => {
                        const IconComponent = item.icon;
                        return (
                          <div key={index} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <IconComponent className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm font-medium text-foreground">
                                {item.key}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 min-w-[120px]">
                              <Progress value={item.value} className="w-20 h-2" />
                              <span className={`text-sm font-semibold ${getScoreColor(item.value)} min-w-[3rem] text-right`}>
                                {item.value}%
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Critical requirements, risk and profile links */}
              <SourcingInsightsSection candidateData={candidateData} />

              {/* Personality Analysis */}
              {personalityTraits && Object.keys(personalityTraits).length > 0 && (
                <Card className="border border-border">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      <Brain className="h-5 w-5 text-indigo-600" />
                      {t('candidateReports.sourcingSummary.sections.workPersonalityProfile')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <h4 className="text-sm font-semibold text-foreground mb-2">{t('candidateReports.sourcingSummary.personality.personalityOverview')}</h4>
                          <div className="flex flex-wrap items-center gap-2">
                            {personalityTraits.personality_type && (
                              <Badge className="bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-300 dark:border-indigo-700">
                                {personalityTraits.personality_type}
                              </Badge>
                            )}
                            {personalityTraits.work_style && (
                              <Badge variant="outline" className="text-muted-foreground">
                                {personalityTraits.work_style}
                              </Badge>
                            )}
                          </div>
                          {personalityTraits.cultural_fit_notes && (
                            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                              {personalityTraits.cultural_fit_notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <h4 className="text-sm font-semibold text-foreground mb-3">{t('candidateReports.sourcingSummary.personality.keyStrengths')}</h4>
                          <div className="space-y-2">
                            {Object.entries({
                              analytical_thinking: 'Analytical Thinking',
                              communication_skills: 'Communication Skills',
                              leadership_potential: 'Leadership Potential',
                              technical_aptitude: 'Technical Aptitude'
                            }).filter(([key]) => personalityTraits[key]).map(([key, label]) => (
                              <div key={key} className="flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                <span className="text-sm text-foreground">
                                  {label}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Job Fit Analysis */}
                {jobFitReason && (
                  <Card className="border border-border">
                    <CardHeader className="pb-4">
                      <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <Brain className="h-5 w-5 text-blue-600" />
                        {t('candidateReports.sourcingSummary.sections.aiRecommendation')}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                        <p className="text-sm text-foreground leading-relaxed">
                          {jobFitReason}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Key Strengths */}
                {jobFitScores.strengths && (
                  <Card className="border border-border">
                    <CardHeader className="pb-4">
                      <CardTitle className="text-lg font-semibold flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        {t('candidateReports.sourcingSummary.sections.keyStrengths')}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg p-4">
                        <p className="text-sm text-foreground leading-relaxed">
                          {jobFitScores.strengths}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Areas for Improvement */}
              {jobFitScores.weaknesses && (
                <Card className="border border-border">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      <AlertCircle className="h-5 w-5 text-amber-600" />
                      {t('candidateReports.sourcingSummary.sections.areasForDevelopment')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                      <p className="text-sm text-foreground leading-relaxed">
                        {jobFitScores.weaknesses}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Skills Overview */}
              {skills.length > 0 && (
                <Card className="border border-border">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      <Star className="h-5 w-5 text-purple-600" />
                      {t('candidateReports.sourcingSummary.sections.technicalSkills')} ({skills.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {skills.slice(0, 12).map((skill: any, index: number) => (
                        <Badge key={index} variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800">
                          {skill.name}
                        </Badge>
                      ))}
                      {skills.length > 12 && (
                        <Badge
                          variant="outline"
                          className="cursor-pointer hover:bg-accent"
                          onClick={() => setActiveTab('detailed')}
                        >
                          {t('candidateReports.sourcingSummary.skills.more').replace('{{count}}', (skills.length - 12).toString())}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Processing Information */}
              {processedData.metadata && (
                <Card className="border border-border">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold flex items-center gap-2">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                      {t('candidateReports.sourcingSummary.sections.processingSummary')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">{t('candidateReports.sourcingSummary.processingInfo.status')}:</span>
                        <p className="font-medium text-foreground">{processedData.status}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t('candidateReports.sourcingSummary.processingInfo.processingTime')}:</span>
                        <p className="font-medium text-foreground">{processedData.metadata.resumeProcessingTime}s</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t('candidateReports.sourcingSummary.processingInfo.fieldsParsed')}:</span>
                        <p className="font-medium text-foreground">{processedData.metadata.parsedFields?.length || 0}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">{t('candidateReports.sourcingSummary.processingInfo.jobTitle')}:</span>
                        <p className="font-medium text-foreground">{processedData.metadata.jobTitle}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Detailed Analysis Tab */}
          <TabsContent value="detailed" className="h-full p-6 pt-0">
            <div className="h-full flex flex-col">
              <Accordion type="multiple" className="space-y-4">
                {/* Work Experience */}
                {experiences.length > 0 && (
                  <AccordionItem value="work-experience" className="border border-border rounded-lg">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-5 w-5 text-blue-600" />
                        <span className="text-lg font-semibold">{t('candidateReports.sourcingSummary.sections.workExperience')} ({experiences.length} {t('candidateReports.sourcingSummary.workExperience.positions')})</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6">
                      <div className="space-y-6">
                        {experiences.map((exp: any, index: number) => (
                          <div key={index} className="border border-border rounded-lg p-4 bg-blue-50 dark:bg-blue-950/20">
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <h4 className="font-semibold text-foreground">
                                  {exp.position || exp.title}
                                </h4>
                                <p className="text-blue-700 dark:text-blue-400 font-medium">
                                  {exp.company || exp.organization}
                                </p>
                                <div className="flex items-center gap-2 mt-1">
                                  <Calendar className="h-3 w-3 text-muted-foreground" />
                                  <span className="text-sm text-muted-foreground">
                                    {exp.start_date} - {exp.end_date || 'Present'}
                                  </span>
                                  {(!exp.end_date || exp.end_date === 'Present') && (
                                    <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800">
                                      Current
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>

                            {exp.summary && (
                              <div className="bg-card border border-border rounded-lg p-3 mt-3">
                                <p className="text-sm text-foreground leading-relaxed">
                                  {exp.summary}
                                </p>
                              </div>
                            )}

                            {Array.isArray(exp.highlights) && exp.highlights.length > 0 && (
                              <ul className="list-disc pl-5 mt-3 space-y-1 text-sm text-foreground">
                                {exp.highlights.map((highlight: string, hIndex: number) => (
                                  <li key={hIndex}>{highlight}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )}

                {/* Education */}
                {education.length > 0 && (
                  <AccordionItem value="education" className="border border-border rounded-lg">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="h-5 w-5 text-emerald-600" />
                        <span className="text-lg font-semibold">
                          {t('candidateReports.sourcingSummary.sections.education')} ({education.length} {education.length === 1 ? t('candidateReports.sourcingSummary.education.degree') : t('candidateReports.sourcingSummary.education.degrees')})
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6">
                      <div className="space-y-4">
                        {education.map((edu: any, index: number) => (
                          <div key={index} className="border border-border rounded-lg p-4 bg-emerald-50 dark:bg-emerald-950/20">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center">
                                <GraduationCap className="h-5 w-5 text-white" />
                              </div>
                              <div className="flex-1">
                                <h4 className="font-semibold text-foreground">
                                  {edu.study_type} in {edu.area}
                                </h4>
                                <p className="text-emerald-700 dark:text-emerald-400 font-medium">
                                  {edu.institution}
                                </p>
                                <div className="flex items-center gap-2 mt-1">
                                  <Calendar className="h-3 w-3 text-muted-foreground" />
                                  <span className="text-sm text-muted-foreground">
                                    {edu.start_date} - {edu.end_date}
                                  </span>
                                  {edu.relevance_to_role && (
                                    <Badge variant="outline" className="text-xs">
                                      {edu.relevance_to_role}
                                    </Badge>
                                  )}
                                  {edu.gpa && (
                                    <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800">
                                      GPA: {edu.gpa}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )}

                {/* All Skills */}
                {skills.length > 0 && (
                  <AccordionItem value="skills" className="border border-border rounded-lg">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Code className="h-5 w-5 text-purple-600" />
                        <span className="text-lg font-semibold">
                          {t('candidateReports.sourcingSummary.sections.allSkills')} ({skills.length})
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6">
                      <div className="flex flex-wrap gap-2">
                        {skills.map((skill: any, index: number) => (
                          <Badge
                            key={index}
                            variant="outline"
                            className={
                              skill.is_direct_match
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-700'
                                : 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800'
                            }
                            title={skill.is_direct_match ? t('candidateReports.sourcingSummary.insights.directMatch') : undefined}
                          >
                            {skill.is_direct_match && <CheckCircle2 className="h-3 w-3 mr-1" />}
                            {skill.name}
                            {skill.proficiency_level ? ` · ${skill.proficiency_level}` : ''}
                          </Badge>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )}

                {/* Social Links */}
                {candidateData?.social && candidateData.social.length > 0 && (
                  <AccordionItem value="social-links" className="border border-border rounded-lg">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Globe className="h-5 w-5 text-cyan-600" />
                        <span className="text-lg font-semibold">
                          {t('candidateReports.sourcingSummary.sections.professionalLinks')}
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {candidateData.social.map((social: any, index: number) => (
                          <a
                            key={index}
                            href={social.url.startsWith('http') ? social.url : `https://${social.url}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 p-3 border border-border rounded-lg hover:bg-accent transition-colors"
                          >
                            <Globe className="h-4 w-4 text-cyan-600" />
                            <div>
                              <span className="font-medium text-foreground">{social.name}</span>
                              <p className="text-xs text-muted-foreground truncate max-w-[200px]">{social.url}</p>
                            </div>
                            <ExternalLink className="h-3 w-3 text-muted-foreground ml-auto" />
                          </a>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )}

                {/* Languages */}
                {languages.length > 0 && (
                  <AccordionItem value="languages" className="border border-border rounded-lg">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Globe className="h-5 w-5 text-blue-600" />
                        <span className="text-lg font-semibold">
                          {t('candidateReports.sourcingSummary.sections.languages')} ({languages.length})
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6">
                      <div className="space-y-4">
                        {languages.map((lang: any, index: number) => {
                          const languageName = lang.language || lang.name || lang.title || `Language ${index + 1}`;
                          const proficiency = lang.fluency || lang.proficiency || lang.level;
                          const details = lang.details || lang.description;
                          const years = lang.years_of_experience || lang.years || lang.experience;

                          // Get proficiency color
                          const getProficiencyColor = (level: string) => {
                            if (!level) return 'bg-muted text-muted-foreground border-border';
                            const lowerLevel = level.toLowerCase();
                            if (lowerLevel.includes('native') || lowerLevel.includes('fluent') || lowerLevel.includes('advanced')) {
                              return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800';
                            }
                            if (lowerLevel.includes('intermediate') || lowerLevel.includes('conversational')) {
                              return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800';
                            }
                            if (lowerLevel.includes('basic') || lowerLevel.includes('beginner') || lowerLevel.includes('elementary')) {
                              return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800';
                            }
                            return 'bg-muted text-muted-foreground border-border';
                          };

                          return (
                            <div key={index} className="border border-border rounded-lg p-4 bg-muted/30">
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center gap-3">
                                  <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                                    <Globe className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                  </div>
                                  <div>
                                    <h4 className="font-semibold text-foreground">{languageName}</h4>
                                    {years && (
                                      <p className="text-sm text-muted-foreground">
                                        {years} {t('candidateReports.sourcingSummary.languages.yearsOfExperience')}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                {proficiency && (
                                  <Badge
                                    variant="outline"
                                    className={getProficiencyColor(proficiency)}
                                  >
                                    {proficiency}
                                  </Badge>
                                )}
                              </div>

                              {details && (
                                <div className="mt-3 p-3 bg-card border border-border rounded-lg">
                                  <p className="text-sm text-foreground leading-relaxed">
                                    {details}
                                  </p>
                                </div>
                              )}

                              {/* Show additional properties if available */}
                              {Object.keys(lang).length > 3 && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                  {Object.entries(lang).map(([key, value]: [string, any]) => {
                                    if (['language', 'name', 'title', 'fluency', 'proficiency', 'level', 'details', 'description', 'years_of_experience', 'years', 'experience'].includes(key) || !value) {
                                      return null;
                                    }
                                    return (
                                      <Badge key={key} variant="outline" className="text-xs bg-muted text-muted-foreground">
                                        {key.replace(/_/g, ' ')}: {String(value)}
                                      </Badge>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )}

                {/* Certificates */}
                {certificates.length > 0 && (
                  <AccordionItem value="certificates" className="border border-border rounded-lg">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Award className="h-5 w-5 text-amber-600" />
                        <span className="text-lg font-semibold">
                          {t('candidateReports.sourcingSummary.sections.certifications')} ({certificates.length})
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6">
                      <div className="space-y-3">
                        {certificates.map((cert: any, index: number) => (
                          <div key={index} className="border border-border rounded-lg p-4 bg-amber-50 dark:bg-amber-950/20">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 bg-amber-600 rounded-lg flex items-center justify-center">
                                <Award className="h-5 w-5 text-white" />
                              </div>
                              <div className="flex-1">
                                <h4 className="font-semibold text-foreground">
                                  {cert.name || cert.title}
                                </h4>
                                {(cert.authority || cert.issuer) && (
                                  <p className="text-amber-700 dark:text-amber-400 font-medium">
                                    {cert.authority || cert.issuer}
                                  </p>
                                )}
                                <div className="flex items-center gap-2 mt-1">
                                  <Calendar className="h-3 w-3 text-muted-foreground" />
                                  <span className="text-sm text-muted-foreground">
                                    {cert.start_date || cert.date || cert.issued_date}
                                  </span>
                                  {cert.url && (
                                    <a
                                      href={cert.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300"
                                    >
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )}

                {/* Achievements */}
                {achievements.length > 0 && (
                  <AccordionItem value="achievements" className="border border-border rounded-lg">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Star className="h-5 w-5 text-yellow-600" />
                        <span className="text-lg font-semibold">
                          {t('candidateReports.sourcingSummary.sections.achievements')} ({achievements.length})
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6">
                      <div className="space-y-3">
                        {achievements.map((achievement: any, index: number) => (
                          <div key={index} className="border border-border rounded-lg p-4 bg-yellow-50 dark:bg-yellow-950/20">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 bg-yellow-600 rounded-lg flex items-center justify-center">
                                <Star className="h-5 w-5 text-white" />
                              </div>
                              <div className="flex-1">
                                <h4 className="font-semibold text-foreground">
                                  {achievement.title || achievement.name}
                                </h4>
                                {achievement.description && (
                                  <p className="text-sm text-foreground mt-1">
                                    {achievement.description}
                                  </p>
                                )}
                                {achievement.date && (
                                  <div className="flex items-center gap-2 mt-2">
                                    <Calendar className="h-3 w-3 text-muted-foreground" />
                                    <span className="text-sm text-muted-foreground">
                                      {achievement.date}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )}

                {/* Interests */}
                {interests.length > 0 && (
                  <AccordionItem value="interests" className="border border-border rounded-lg">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Heart className="h-5 w-5 text-pink-600" />
                        <span className="text-lg font-semibold">
                          {t('candidateReports.sourcingSummary.sections.interests')} ({interests.length})
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6">
                      <div className="flex flex-wrap gap-2">
                        {interests.map((interest: any, index: number) => (
                          <Badge key={index} variant="outline" className="bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950 dark:text-pink-300 dark:border-pink-800">
                            {interest.name || interest}
                          </Badge>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )}

                {/* Career Summary */}
                <AccordionItem value="career-summary" className="border border-border rounded-lg">
                  <AccordionTrigger className="px-6 py-4 hover:no-underline">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-blue-600" />
                      <span className="text-lg font-semibold">{t('candidateReports.sourcingSummary.sections.careerSummary')}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-6 pb-6">
                    <CareerSummarySection careerSummary={careerSummary} />
                  </AccordionContent>
                </AccordionItem>

                {/* Projects */}
                <AccordionItem value="projects" className="border border-border rounded-lg">
                  <AccordionTrigger className="px-6 py-4 hover:no-underline">
                    <div className="flex items-center gap-2">
                      <Layers className="h-5 w-5 text-purple-600" />
                      <span className="text-lg font-semibold">{t('candidateReports.sourcingSummary.sections.projects')}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-6 pb-6">
                    <ProjectsSection projects={projects} />
                  </AccordionContent>
                </AccordionItem>

                {/* Cultural Fit Interests */}
                {interests.length > 0 && (
                  <AccordionItem value="cultural-fit" className="border border-border rounded-lg">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Coffee className="h-5 w-5 text-orange-600" />
                        <span className="text-lg font-semibold">
                          {t('candidateReports.sourcingSummary.sections.interestsAndCulturalFit')} ({interests.length})
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6">
                      <div className="space-y-2">
                        {interests.map((interest: any, index: number) => (
                          <div key={index} className="flex items-center justify-between p-2 border border-border dark:border-slate-700 rounded">
                            <span className="text-sm font-medium text-foreground">
                              {interest.name || interest}
                            </span>
                            {interest.cultural_alignment && (
                              <Badge
                                variant="outline"
                                className={`text-xs ${interest.cultural_alignment === 'Strong'
                                  ? 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-700'
                                  : interest.cultural_alignment === 'Moderate'
                                    ? 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/50 dark:text-amber-300 dark:border-amber-700'
                                    : 'bg-muted text-muted-foreground border-border'
                                  }`}
                              >
                                {interest.cultural_alignment} {t('candidateReports.sourcingSummary.culturalFit.fit')}
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )}

                {/* Resume Quality Assessment */}
                <AccordionItem value="resume-quality" className="border border-border rounded-lg">
                  <AccordionTrigger className="px-6 py-4 hover:no-underline">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-green-600" />
                      <span className="text-lg font-semibold">{t('candidateReports.sourcingSummary.sections.resumeQualityAssessment')}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-6 pb-6">
                    <ResumeQualitySection resumeQuality={resumeQuality} />
                  </AccordionContent>
                </AccordionItem>

                {/* Detailed Personality Analysis */}
                {personalityTraits && Object.keys(personalityTraits).length > 0 && (
                  <AccordionItem value="personality-analysis" className="border border-border rounded-lg">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Brain className="h-5 w-5 text-indigo-600" />
                        <span className="text-lg font-semibold">
                          {t('candidateReports.sourcingSummary.sections.completePersonalityProfile')}
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-6">
                      <div className="space-y-6">
                        {/* Personality Type & Work Style */}
                        {(personalityTraits.personality_type || personalityTraits.work_style) && (
                          <div className="bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-800 rounded-lg p-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {personalityTraits.personality_type && (
                                <div>
                                  <h4 className="text-sm font-semibold text-foreground mb-2">
                                    {t('candidateReports.sourcingSummary.personality.personalityType')}
                                  </h4>
                                  <Badge className="bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-300 dark:border-indigo-700">
                                    {personalityTraits.personality_type}
                                  </Badge>
                                </div>
                              )}
                              {personalityTraits.work_style && (
                                <div>
                                  <h4 className="text-sm font-semibold text-foreground mb-2">
                                    {t('candidateReports.sourcingSummary.personality.workStyle')}
                                  </h4>
                                  <p className="text-sm text-indigo-700 dark:text-indigo-300">
                                    {personalityTraits.work_style}
                                  </p>
                                </div>
                              )}
                            </div>
                            {personalityTraits.cultural_fit_notes && (
                              <div className="mt-4 pt-4 border-t border-indigo-200 dark:border-indigo-700">
                                <h4 className="text-sm font-semibold text-foreground mb-2">
                                  {t('candidateReports.sourcingSummary.personality.culturalFitNotes')}
                                </h4>
                                <p className="text-sm text-foreground leading-relaxed">
                                  {personalityTraits.cultural_fit_notes}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Holland Code Traits */}
                        <div>
                          <h4 className="font-semibold text-foreground mb-3">
                            {t('candidateReports.sourcingSummary.personality.hollandCodeProfile')}
                          </h4>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {Object.entries({
                              realistic: t('candidateReports.sourcingSummary.personality.holland.realistic'),
                              investigative: t('candidateReports.sourcingSummary.personality.holland.investigative'),
                              artistic: t('candidateReports.sourcingSummary.personality.holland.artistic'),
                              social: t('candidateReports.sourcingSummary.personality.holland.social'),
                              enterprising: t('candidateReports.sourcingSummary.personality.holland.enterprising'),
                              conventional: t('candidateReports.sourcingSummary.personality.holland.conventional')
                            }).map(([trait, label]) => (
                              <div key={trait} className={`flex items-center gap-2 p-2 rounded border ${personalityTraits[trait]
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-700'
                                : 'bg-muted/50 border-border'
                                }`}>
                                {personalityTraits[trait] ? (
                                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                ) : (
                                  <div className="h-4 w-4 rounded-full border border-muted-foreground" />
                                )}
                                <span className={`text-sm capitalize ${personalityTraits[trait]
                                  ? 'text-emerald-700 dark:text-emerald-300 font-medium'
                                  : 'text-muted-foreground'
                                  }`}>
                                  {label}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Core Intelligence Indicators */}
                        <div>
                          <h4 className="font-semibold text-foreground mb-3">
                            {t('candidateReports.sourcingSummary.personality.coreCompetencies')}
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {Object.entries({
                              analytical_thinking: t('candidateReports.sourcingSummary.personality.competencies.analyticalThinking'),
                              communication_skills: t('candidateReports.sourcingSummary.personality.competencies.communicationSkills'),
                              leadership_potential: t('candidateReports.sourcingSummary.personality.competencies.leadershipPotential'),
                              technical_aptitude: t('candidateReports.sourcingSummary.personality.competencies.technicalAptitude')
                            }).map(([trait, label]) => (
                              <div key={trait} className={`flex items-center gap-2 p-3 rounded border ${personalityTraits[trait]
                                ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-700'
                                : 'bg-muted/50 border-border'
                                }`}>
                                {personalityTraits[trait] ? (
                                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                                ) : (
                                  <div className="h-4 w-4 rounded-full border border-muted-foreground" />
                                )}
                                <span className={`text-sm ${personalityTraits[trait]
                                  ? 'text-blue-700 dark:text-blue-300 font-medium'
                                  : 'text-muted-foreground'
                                  }`}>
                                  {label}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )}

                {/* Relevance Analysis */}
                {relevanceScores.length > 0 && (
                  <AccordionItem value="relevance-analysis" className="border border-border rounded-lg">
                    <AccordionTrigger className="px-6 py-4 hover:no-underline">
                      <div className="flex items-center gap-2">
                        <Target className="h-5 w-5 text-orange-600" />
                        <span className="text-lg font-semibold">
                          {t('candidateReports.sourcingSummary.sections.detailedRelevanceScoring')}
                        </span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-12">
                      <div className="space-y-4">
                        {relevanceScores.map((item, index) => {
                          const IconComponent = item.icon;
                          return (
                            <div key={index} className="flex items-center justify-between p-3 border border-border rounded-lg bg-muted/50">
                              <div className="flex items-center gap-3">
                                <IconComponent className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm font-medium text-foreground">
                                  {item.key}
                                </span>
                              </div>
                              <div className="flex items-center gap-3 min-w-[120px]">
                                <Progress value={item.value} className="w-20 h-2" />
                                <span className={`text-sm font-semibold ${getScoreColor(item.value)} min-w-[3rem] text-right`}>
                                  {item.value}%
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )}
              </Accordion>
            </div>
          </TabsContent>

          {/* Technical Data Tab */}
          <TabsContent value="data" className="h-full p-6 pt-0">
            <div className="space-y-6 h-full flex flex-col pb-8">

              <Card className="border border-border">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg font-semibold flex items-center gap-2">
                    <FileText className="h-5 w-5 text-muted-foreground" />
                    {t('candidateReports.sourcingSummary.sections.technicalAnalysisData')}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value="processing" className="border-border">
                      <AccordionTrigger className="hover:no-underline">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full" />
                          {t('candidateReports.sourcingSummary.accordions.processingSummary')}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg border">
                          {processedData.status && (
                            <div>
                              <span className="text-sm font-medium text-foreground">
                                {t('candidateReports.sourcingSummary.technicalData.status')}:
                              </span>
                              <p className="text-foreground">{processedData.status}</p>
                            </div>
                          )}
                          {processedData.metadata?.resumeProcessingTime !== undefined && (
                            <div>
                              <span className="text-sm font-medium text-foreground">
                                {t('candidateReports.sourcingSummary.technicalData.processingTime')}:
                              </span>
                              <p className="text-foreground">{processedData.metadata.resumeProcessingTime}s</p>
                            </div>
                          )}
                          <div>
                            <span className="text-sm font-medium text-foreground">
                              {t('candidateReports.sourcingSummary.technicalData.jobFitScore')}:
                            </span>
                            <p className="text-foreground">{jobFitScore}%</p>
                          </div>
                          {processedData.assessmentType && (
                            <div>
                              <span className="text-sm font-medium text-foreground">
                                {t('candidateReports.sourcingSummary.technicalData.assessmentType')}:
                              </span>
                              <p className="text-foreground">{processedData.assessmentType}</p>
                            </div>
                          )}
                        </div>
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="scores" className="border-border">
                      <AccordionTrigger className="hover:no-underline">
                        <div className="flex items-center gap-2">
                          <BarChart4 className="h-4 w-4" />
                          {t('candidateReports.sourcingSummary.accordions.jobFitScoreBreakdown')}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-3">
                          {jobFitScores && Object.entries(jobFitScores).map(([key, value]: [string, any]) => (
                            typeof value === 'number' && (
                              <div key={key} className="flex items-center justify-between p-3 bg-muted/50 rounded border border-border">
                                <span className="text-sm font-medium text-foreground capitalize">
                                  {key.replace(/_/g, ' ')}
                                </span>
                                <div className="flex items-center gap-2">
                                  <Progress value={value} className="w-16 h-2" />
                                  <span className={`text-sm font-bold ${getScoreColor(value)} min-w-[3rem] text-right`}>
                                    {value}%
                                  </span>
                                </div>
                              </div>
                            )
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="personality" className="border-border">
                      <AccordionTrigger className="hover:no-underline">
                        <div className="flex items-center gap-2">
                          <Brain className="h-4 w-4" />
                          {t('candidateReports.sourcingSummary.accordions.personalityAnalysis')}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-3">
                          {personalityTraits && Object.entries(personalityTraits).map(([key, value]: [string, any]) => (
                            <div key={key} className="flex items-center justify-between p-3 bg-muted/50 rounded border border-border">
                              <span className="text-sm font-medium text-foreground capitalize">
                                {key.replace(/_/g, ' ')}
                              </span>
                              <div className="text-right">
                                {typeof value === 'boolean' ? (
                                  <Badge className={value ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}>
                                    {value ? t('candidateReports.sourcingSummary.common.yes') : t('candidateReports.sourcingSummary.common.no')}
                                  </Badge>
                                ) : (
                                  <span className="text-sm text-muted-foreground max-w-xs truncate">
                                    {value || t('candidateReports.sourcingSummary.common.notAvailable')}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
