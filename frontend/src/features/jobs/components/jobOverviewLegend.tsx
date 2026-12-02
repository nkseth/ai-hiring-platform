import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, CheckCircle, Clock, XCircle, TrendingUp } from 'lucide-react';

interface OverallStats {
  totalCandidates: number;
  completedAllStages: number;
  inProgress: number;
  rejected: number;
  completionRate: number;
}

interface JobOverviewLegendProps {
  overallStats: OverallStats;
  hiringFlowName?: string;
}

export function JobOverviewLegend({ 
  overallStats, 
  hiringFlowName = "Hiring Flow" 
}: JobOverviewLegendProps) {
  const stats = [
    {
      label: 'Total Candidates',
      value: overallStats.totalCandidates,
      icon: Users,
      color: 'bg-blue-50 text-blue-700 border-blue-200',
      iconColor: 'text-blue-600'
    },
    {
      label: 'Completed',
      value: overallStats.completedAllStages,
      icon: CheckCircle,
      color: 'bg-green-50 text-green-700 border-green-200',
      iconColor: 'text-green-600'
    },
    {
      label: 'In Progress',
      value: overallStats.inProgress,
      icon: Clock,
      color: 'bg-yellow-50 text-yellow-700 border-yellow-200',
      iconColor: 'text-yellow-600'
    },
    {
      label: 'Rejected',
      value: overallStats.rejected,
      icon: XCircle,
      color: 'bg-red-50 text-red-700 border-red-200',
      iconColor: 'text-red-600'
    }
  ];

  return (
    <Card className="w-full">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <h3 className="font-medium text-sm text-muted-foreground">
              {hiringFlowName} Overview
            </h3>
          </div>
          <div className="flex items-center gap-1">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            <Badge variant="outline" className="text-xs">
              {overallStats.completionRate}% completion
            </Badge>
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className={`flex items-center gap-2 p-2 rounded-lg border ${stat.color}`}
              >
                <Icon className={`h-4 w-4 ${stat.iconColor}`} />
                <div className="flex flex-col">
                  <span className="font-semibold text-sm">{stat.value}</span>
                  <span className="text-xs opacity-80">{stat.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}