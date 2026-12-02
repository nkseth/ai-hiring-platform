'use client';

import { AlertTriangle, CheckCircle2, ExternalLink, ShieldAlert, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useTranslation } from '@/components/providers/i18n-provider';

interface Requirement {
  requirement?: string;
  is_met?: boolean;
  is_mandatory?: boolean;
  evidence?: string;
  score?: number;
}

interface SourcingInsightsSectionProps {
  candidateData: Record<string, any>;
}

const RISK_STYLES: Record<string, string> = {
  LOW: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800',
  MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800',
  HIGH: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800',
  UNKNOWN: 'bg-muted text-muted-foreground border-border'
};

const withProtocol = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`);

export function SourcingInsightsSection({ candidateData }: SourcingInsightsSectionProps) {
  const { t } = useTranslation();
  const critical = candidateData?.critical_instructions_evaluation;
  const riskStatus: string | undefined = candidateData?.riskStatus;
  const riskReasons: string[] = candidateData?.risk_reasons || [];
  const personalInfo = candidateData?.personal_info || {};
  const links = [
    { label: 'LinkedIn', url: personalInfo.linkedin_url },
    { label: 'GitHub', url: personalInfo.github_url },
    { label: t('candidateReports.sourcingSummary.insights.portfolio'), url: personalInfo.portfolio_url }
  ].filter((link) => link.url);

  const hasCritical = Boolean(critical?.has_critical_instructions);
  const requirements: Requirement[] = critical?.requirements_evaluated || [];
  const disqualifying: string[] = critical?.disqualifying_factors || [];

  if (!hasCritical && !riskStatus && links.length === 0) return null;

  return (
    <>
      {hasCritical && (
        <Card className="border border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-primary" />
                {t('candidateReports.sourcingSummary.insights.criticalRequirements')}
              </span>
              <Badge
                variant="outline"
                className={
                  critical.mandatory_requirements_met
                    ? RISK_STYLES.LOW
                    : RISK_STYLES.HIGH
                }
              >
                {critical.mandatory_requirements_met
                  ? t('candidateReports.sourcingSummary.insights.mandatoryMet')
                  : t('candidateReports.sourcingSummary.insights.mandatoryNotMet')}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">
                {t('candidateReports.sourcingSummary.insights.complianceScore')}
              </span>
              <Progress value={critical.overall_compliance_score || 0} className="w-32 h-2" />
              <span className="text-sm font-semibold">{critical.overall_compliance_score || 0}%</span>
            </div>

            {disqualifying.length > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 dark:border-red-800 dark:bg-red-950/30">
                <p className="text-sm font-semibold text-red-700 dark:text-red-300 mb-1 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  {t('candidateReports.sourcingSummary.insights.disqualifyingFactors')}
                </p>
                <ul className="list-disc pl-5 text-sm text-red-700 dark:text-red-300 space-y-1">
                  {disqualifying.map((factor, index) => (
                    <li key={index}>{factor}</li>
                  ))}
                </ul>
              </div>
            )}

            {requirements.length > 0 && (
              <div className="space-y-2">
                {requirements.map((req, index) => (
                  <div key={index} className="flex items-start gap-3 rounded-lg border border-border bg-muted/50 p-3">
                    {req.is_met ? (
                      <CheckCircle2 className="h-4 w-4 mt-0.5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 mt-0.5 text-red-600 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{req.requirement}</span>
                        {req.is_mandatory && (
                          <Badge variant="outline" className="text-xs">
                            {t('candidateReports.sourcingSummary.insights.mandatory')}
                          </Badge>
                        )}
                      </div>
                      {req.evidence && (
                        <p className="text-xs text-muted-foreground mt-1">{req.evidence}</p>
                      )}
                    </div>
                    {typeof req.score === 'number' && (
                      <span className="text-sm font-semibold text-foreground shrink-0">{req.score}%</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {critical.compliance_notes && (
              <p className="text-sm text-muted-foreground">{critical.compliance_notes}</p>
            )}
          </CardContent>
        </Card>
      )}

      {riskStatus && (
        <Card className="border border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                {t('candidateReports.sourcingSummary.insights.riskAssessment')}
              </span>
              <Badge variant="outline" className={RISK_STYLES[riskStatus] || RISK_STYLES.UNKNOWN}>
                {t(`candidateReports.sourcingSummary.insights.riskLevels.${riskStatus}`)}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {riskReasons.length > 0 ? (
              <ul className="list-disc pl-5 text-sm text-foreground space-y-1">
                {riskReasons.map((reason, index) => (
                  <li key={index}>{reason}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                {riskStatus === 'UNKNOWN'
                  ? t('candidateReports.sourcingSummary.insights.riskUnknown')
                  : t('candidateReports.sourcingSummary.insights.noRiskFlags')}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {links.length > 0 && (
        <Card className="border border-border">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <ExternalLink className="h-5 w-5 text-cyan-600" />
              {t('candidateReports.sourcingSummary.insights.profileLinks')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {links.map((link) => (
              <a
                key={link.label}
                href={withProtocol(link.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-sm text-primary hover:bg-muted"
              >
                {link.label}
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </CardContent>
        </Card>
      )}
    </>
  );
}
