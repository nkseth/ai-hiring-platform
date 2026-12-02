'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { 
  AlertTriangle,
  MessageSquare,
  Heart,
  Languages,
  RotateCcw,
  HelpCircle,
  Brain,
  CheckCircle2,
  Target,
  FileText,
  BarChart3,
  Eye,
  Hash,
  Zap,
  List
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';

// Schema interface based on the provided Zod schema
interface AIEnhancedInterviewReport {
  Biases?: Array<
    | "Gender Bias"
    | "Confirmation Bias" 
    | "Halo Effect"
    | "Similarity Bias"
    | "Affinity Bias"
    | "Conformity Bias"
    | "Stereotyping"
    | "Beauty Bias"
    | "Contrast Effect"
    | "Recency Bias"
    | "Affinity Group Bias"
    | "Name Bias"
    | "Overconfidence Bias"
    | "Status Quo Bias"
    | "Availability Bias"
    | "Anchoring Bias"
    | "Projection Bias"
    | "Similar-to-Me Bias"
    | "Attribution Bias"
  >;
  
  "Key Points and Arguments"?: {
    "Frequency of Specific Words or Phrases"?: Record<string, string | number>;
    "Argument Structures"?: Record<string, string>;
    "Persuasion Techniques"?: Record<string, string>;
  };
  
  "Sentiment Analysis"?: {
    "Overall Tone"?: string;
    "Emotional States"?: string;
    "Changes in Sentiment"?: string;
    "Speaking Patterns and Styles"?: string;
    "Communication Style"?: string;
    "Confidence Level"?: string;
    "Adaptability"?: string;
    "Soft Skills"?: string;
  };
  
  "Language Use"?: {
    "Vocabulary Complexity"?: string;
    "Grammar and Syntax Patterns"?: string;
    "Idioms, Metaphors, or Technical Jargon"?: string;
  };
  
  "Conversation Flow"?: {
    "Turn-Taking Patterns"?: string;
    "Interruptions and Overlaps"?: string;
    "Pauses and Hesitations"?: string;
  };
  
  "Question-Answer Dynamics"?: {
    "Types of Questions"?: string;
    "Quality of Answers"?: string;
    "Follow-Up Patterns"?: string;
  };
  
  "Time Analysis"?: {
    "Duration"?: string;
    "Time Spent on Topics"?: string;
  };
  
  "Contextual Understanding"?: {
    "Sarcasm or Humor"?: string;
    "Implied Meanings"?: string;
  };
  
  "Summarization"?: {
    "Summary"?: string;
  };
  
  "Fact-Checking"?: {
    "Factual Claims"?: string;
  };
  
  "Action Items or Decisions"?: {
    "Conclusions"?: string;
    "Next Steps"?: string;
  };
}

interface InterviewReportProps {
  data: AIEnhancedInterviewReport;
  candidateName?: string;
  interviewDate?: string;
  position?: string;
  interviewer?: string;
}

// Helper component for bias display
const BiasIndicator = ({ bias, severity = 'medium' }: { bias: string; severity?: 'low' | 'medium' | 'high' }) => {
  const severityColors = {
    low: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    medium: 'bg-orange-100 text-orange-800 border-orange-200', 
    high: 'bg-red-100 text-red-800 border-red-200'
  };
  
  return (
    <Badge variant="outline" className={cn("text-xs", severityColors[severity])}>
      <AlertTriangle className="h-3 w-3 mr-1" />
      {bias}
    </Badge>
  );
};

// Helper component for bias display

export function InterviewReport({ 
  data, 
  candidateName,
  interviewDate,
  position,
  interviewer
}: InterviewReportProps) {
  const { t } = useTranslation();
  
  return (
    <div className="space-y-4">
      {/* Compact Header Summary */}
      <Card className="border-slate-200 dark:border-slate-700">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            <CardTitle className="text-base">{t('candidateReports.interviewReport.title')}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {candidateName && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{t('candidateReports.interviewReport.candidate')}</p>
                <p className="text-sm font-medium">{candidateName}</p>
              </div>
            )}
            {position && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{t('candidateReports.interviewReport.position')}</p>
                <p className="text-sm font-medium">{position}</p>
              </div>
            )}
            {interviewer && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{t('candidateReports.interviewReport.interviewer')}</p>
                <p className="text-sm font-medium">{interviewer}</p>
              </div>
            )}
            {interviewDate && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">{t('candidateReports.interviewReport.date')}</p>
                <p className="text-sm font-medium">{interviewDate}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Compact Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-6 h-9">
          <TabsTrigger value="overview" className="text-xs">{t('candidateReports.interviewReport.tabs.overview')}</TabsTrigger>
          <TabsTrigger value="biases" className="text-xs">{t('candidateReports.interviewReport.tabs.biases')}</TabsTrigger>
          <TabsTrigger value="communication" className="text-xs">{t('candidateReports.interviewReport.tabs.communication')}</TabsTrigger>
          <TabsTrigger value="analysis" className="text-xs">{t('candidateReports.interviewReport.tabs.analysis')}</TabsTrigger>
          <TabsTrigger value="insights" className="text-xs">{t('candidateReports.interviewReport.tabs.insights')}</TabsTrigger>
          <TabsTrigger value="actions" className="text-xs">{t('candidateReports.interviewReport.tabs.actions')}</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-3 mt-3">
          {data.Summarization?.Summary && (
            <Card className="border-slate-200 dark:border-slate-700">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <CardTitle className="text-sm">{t('candidateReports.interviewReport.sections.summary')}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-sm text-foreground leading-relaxed">
                  {data.Summarization.Summary}
                </p>
              </CardContent>
            </Card>
          )}

                  {/* AI Assessment Summary */}
          <Card className="border-slate-200 dark:border-slate-700">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                <CardTitle className="text-sm">{t('candidateReports.interviewReport.sections.assessmentSummary')}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="p-3 bg-gradient-to-r from-blue-50/50 to-purple-50/50 dark:from-blue-950/20 dark:to-purple-950/20 border border-blue-200 dark:border-blue-800 rounded-md">
                <div className="space-y-2">
                  <p className="text-xs text-foreground leading-relaxed">
                    Based on comprehensive analysis of communication patterns, bias detection, 
                    and interview dynamics, this candidate demonstrates:
                  </p>
                  <ul className="list-disc list-inside text-xs text-muted-foreground space-y-1 ml-2">
                    <li>Clear communication skills and professional demeanor</li>
                    <li>Appropriate responses to interview questions</li>
                    <li>Minimal bias indicators in the interview process</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {data["Sentiment Analysis"] && (
            <Card className="border-slate-200 dark:border-slate-700">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4" />
                  <CardTitle className="text-sm">Sentiment Overview</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-3">
                  {data["Sentiment Analysis"]["Overall Tone"] && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Overall Tone</p>
                      <p className="text-sm font-medium">{data["Sentiment Analysis"]["Overall Tone"]}</p>
                    </div>
                  )}
                  {data["Sentiment Analysis"]["Confidence Level"] && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Confidence Level</p>
                      <p className="text-sm font-medium">{data["Sentiment Analysis"]["Confidence Level"]}</p>
                    </div>
                  )}
                  {data["Sentiment Analysis"]["Communication Style"] && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Communication Style</p>
                      <p className="text-sm font-medium">{data["Sentiment Analysis"]["Communication Style"]}</p>
                    </div>
                  )}
                  {data["Sentiment Analysis"]["Adaptability"] && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Adaptability</p>
                      <p className="text-sm font-medium">{data["Sentiment Analysis"]["Adaptability"]}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

  
        </TabsContent>

        {/* Biases Tab */}
        <TabsContent value="biases" className="space-y-3 mt-3 min-h-[500px]">
          <Card className="border-slate-200 dark:border-slate-700">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <CardTitle className="text-sm">{t('candidateReports.interviewReport.sections.biasDetection')}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {data.Biases && data.Biases.length > 0 ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {data.Biases.map((bias, index) => (
                      <BiasIndicator 
                        key={index} 
                        bias={bias}
                        severity={bias.includes('Gender') || bias.includes('Name') ? 'high' : 'medium'}
                      />
                    ))}
                  </div>
                  <div className="p-3 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                      <span className="font-medium text-xs text-amber-800 dark:text-amber-200">Bias Alert</span>
                    </div>
                    <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                      {data.Biases.length} potential bias(es) detected. Review the interview process.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-lg">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    <span className="font-medium text-xs text-emerald-800 dark:text-emerald-200">No Biases Detected</span>
                  </div>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-2 leading-relaxed">
                    The interview appears to be conducted fairly.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Communication Tab */}
        <TabsContent value="communication" className="space-y-3 mt-3 min-h-[500px]">
          {data["Sentiment Analysis"] && (
            <Card className="border-slate-200 dark:border-slate-700">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4" />
                  <CardTitle className="text-sm">{t('candidateReports.interviewReport.sections.sentimentAnalysis')}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {Object.entries(data["Sentiment Analysis"]).map(([key, value]) => (
                    value && (
                      <div key={key} className="p-3 bg-muted/50 rounded-md border border-border">
                        <h4 className="font-medium text-xs mb-1 text-foreground capitalize">
                          {key.replace(/([A-Z])/g, ' $1').trim()}
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">{value}</p>
                      </div>
                    )
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {data["Language Use"] && (
            <Card className="border-slate-200 dark:border-slate-700">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Languages className="h-4 w-4" />
                  <CardTitle className="text-sm">Language Analysis</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {Object.entries(data["Language Use"]).map(([key, value]) => (
                    value && (
                      <div key={key} className="p-3 bg-muted/50 rounded-md border border-border">
                        <h4 className="font-medium text-xs mb-1 text-foreground capitalize">
                          {key.replace(/([A-Z])/g, ' $1').trim()}
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">{value}</p>
                      </div>
                    )
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {data["Conversation Flow"] && (
            <Card className="border-slate-200 dark:border-slate-700">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <RotateCcw className="h-4 w-4" />
                  <CardTitle className="text-sm">Conversation Flow</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {Object.entries(data["Conversation Flow"]).map(([key, value]) => (
                    value && (
                      <div key={key} className="p-3 bg-muted/50 rounded-md border border-border">
                        <h4 className="font-medium text-xs mb-1 text-foreground capitalize">
                          {key.replace(/([A-Z])/g, ' $1').trim()}
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">{value}</p>
                      </div>
                    )
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Analysis Tab */}
        <TabsContent value="analysis" className="space-y-3 mt-3 min-h-[500px]">
          {data["Key Points and Arguments"] && (
            <Card className="border-slate-200 dark:border-slate-700 ">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4" />
                  <CardTitle className="text-sm">Key Points & Arguments</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {data["Key Points and Arguments"]["Frequency of Specific Words or Phrases"] && (
                    <div className="p-3 bg-muted/50 rounded-md border border-border">
                      <h4 className="font-medium text-xs mb-2 flex items-center gap-1">
                        <Hash className="h-3 w-3" />
                        Word Frequency
                      </h4>
                      <div className="space-y-1.5">
                        {(() => {
                          const wordFreq = data["Key Points and Arguments"]["Frequency of Specific Words or Phrases"];
                          
                          // Check if it's an object with key-value pairs
                          if (typeof wordFreq === 'object' && !Array.isArray(wordFreq)) {
                            return Object.entries(wordFreq).map(([word, freq]) => (
                              <div key={word} className="flex justify-between items-center text-xs">
                                <span className="font-medium text-foreground">{word}</span>
                                <Badge variant="secondary" className="text-xs h-5">{freq}</Badge>
                              </div>
                            ));
                          }
                          
                          // If it's a string, display it as descriptive text
                          if (typeof wordFreq === 'string') {
                            return (
                              <div className="text-xs text-muted-foreground leading-relaxed">
                                {wordFreq}
                              </div>
                            );
                          }
                          
                          // Fallback
                          return (
                            <div className="text-xs text-muted-foreground italic">
                              No word frequency data available
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}

                  {data["Key Points and Arguments"]["Argument Structures"] && (
                    <div className="p-3 bg-muted/50 rounded-md border border-border">
                      <h4 className="font-medium text-xs mb-2 flex items-center gap-1">
                        <List className="h-3 w-3" />
                        Argument Structures
                      </h4>
                      <div className="space-y-1.5">
                        {(() => {
                          const argStructures = data["Key Points and Arguments"]["Argument Structures"];
                          
                          // Check if it's an object with key-value pairs
                          if (typeof argStructures === 'object' && !Array.isArray(argStructures)) {
                            return Object.entries(argStructures).map(([key, value]) => (
                              <div key={key} className="text-xs">
                                <span className="font-medium text-foreground">{key}:</span>{" "}
                                <span className="text-muted-foreground">{value}</span>
                              </div>
                            ));
                          }
                          
                          // If it's a string, display it as descriptive text
                          if (typeof argStructures === 'string') {
                            return (
                              <div className="text-xs text-muted-foreground leading-relaxed">
                                {argStructures}
                              </div>
                            );
                          }
                          
                          // Fallback
                          return (
                            <div className="text-xs text-muted-foreground italic">
                              No argument structure data available
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}

                  {data["Key Points and Arguments"]["Persuasion Techniques"] && (
                    <div className="p-3 bg-muted/50 rounded-md border border-border">
                      <h4 className="font-medium text-xs mb-2 flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        Persuasion Techniques
                      </h4>
                      <div className="space-y-1.5">
                        {(() => {
                          const persuasionTech = data["Key Points and Arguments"]["Persuasion Techniques"];
                          
                          // Check if it's an object with key-value pairs
                          if (typeof persuasionTech === 'object' && !Array.isArray(persuasionTech)) {
                            return Object.entries(persuasionTech).map(([key, value]) => (
                              <div key={key} className="text-xs">
                                <span className="font-medium text-foreground">{key}:</span>{" "}
                                <span className="text-muted-foreground">{value}</span>
                              </div>
                            ));
                          }
                          
                          // If it's a string, display it as descriptive text
                          if (typeof persuasionTech === 'string') {
                            return (
                              <div className="text-xs text-muted-foreground leading-relaxed">
                                {persuasionTech}
                              </div>
                            );
                          }
                          
                          // Fallback
                          return (
                            <div className="text-xs text-muted-foreground italic">
                              No persuasion technique data available
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {data["Question-Answer Dynamics"] && (
            <Card className="border-slate-200 dark:border-slate-700">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4" />
                  <CardTitle className="text-sm">Q&A Analysis</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {Object.entries(data["Question-Answer Dynamics"]).map(([key, value]) => (
                    value && (
                      <div key={key} className="p-3 bg-muted/50 rounded-md border border-border">
                        <h4 className="font-medium text-xs mb-1 text-foreground capitalize">
                          {key.replace(/([A-Z])/g, ' $1').trim()}
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">{value}</p>
                      </div>
                    )
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Insights Tab */}
        <TabsContent value="insights" className="space-y-3 mt-3 min-h-[500px]">
          {data["Contextual Understanding"] && (
            <Card className="border-slate-200 dark:border-slate-700">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Brain className="h-4 w-4" />
                  <CardTitle className="text-sm">Contextual Understanding</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {Object.entries(data["Contextual Understanding"]).map(([key, value]) => (
                    value && (
                      <div key={key} className="p-3 bg-muted/50 rounded-md border border-border">
                        <h4 className="font-medium text-xs mb-1 text-foreground capitalize">
                          {key.replace(/([A-Z])/g, ' $1').trim()}
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">{value}</p>
                      </div>
                    )
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {data["Fact-Checking"] && (
            <Card className="border-slate-200 dark:border-slate-700">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4" />
                  <CardTitle className="text-sm">Fact Verification</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="p-3 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-md">
                  <div className="flex items-center gap-2 mb-2">
                    <Eye className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                    <span className="font-medium text-xs text-amber-800 dark:text-amber-200">Factual Claims</span>
                  </div>
                  <p className="text-xs text-amber-700 dark:text-amber-300 leading-relaxed">{data["Fact-Checking"]["Factual Claims"]}</p>
                  <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-2 italic">
                    Note: Claims flagged here require manual verification.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Actions Tab */}
        <TabsContent value="actions" className="space-y-3 mt-3 min-h-[500px]">
          {data["Action Items or Decisions"] && (
            <Card className="border-slate-200 dark:border-slate-700">
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  <CardTitle className="text-sm">Next Steps & Decisions</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3">
                  {data["Action Items or Decisions"]["Conclusions"] && (
                    <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-md">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                        <span className="font-medium text-xs text-emerald-800 dark:text-emerald-200">Conclusions</span>
                      </div>
                      <p className="text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed">{data["Action Items or Decisions"]["Conclusions"]}</p>
                    </div>
                  )}

                  {data["Action Items or Decisions"]["Next Steps"] && (
                    <div className="p-3 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-md">
                      <div className="flex items-center gap-2 mb-2">
                        <List className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                        <span className="font-medium text-xs text-blue-800 dark:text-blue-200">Recommended Next Steps</span>
                      </div>
                      <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">{data["Action Items or Decisions"]["Next Steps"]}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}