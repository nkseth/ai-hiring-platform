'use client';

import { useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  RefreshCw,
  Server,
  XCircle
} from 'lucide-react';
import {
  getQueueHealth,
  getQueueMetrics,
  getPerformanceHealth,
  getPerformanceDashboard,
  getEmailQueueStats
} from '@/lib/actions/admin/system-health';

interface QueueStats {
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  isPaused: boolean;
}

interface QueueHealth {
  status?: string;
  queues?: Record<string, QueueStats>;
  alerts?: Array<{
    type: string;
    severity: string;
    message: string;
    queue?: string;
  }>;
  lastCheck?: string;
}

function formatQueueName(name: string) {
  return name.replace(/-/g, ' ');
}

function statusVariant(status?: string) {
  if (status === 'healthy') return 'success';
  if (status === 'degraded' || status === 'warning') return 'warning';
  return 'destructive';
}

function isCheckHealthy(check: { healthy?: boolean; status?: string }) {
  return check.healthy ?? check.status === 'healthy';
}

function getCheckMessage(check: { message?: string; status?: string }) {
  return (
    check.message ??
    (check.status && check.status !== 'healthy' ? check.status : undefined)
  );
}

function LoadingSkeleton() {
  return (
    <div className='space-y-6'>
      <div className='flex justify-end'>
        <Skeleton className='h-9 w-24' />
      </div>
      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className='h-28 w-full' />
        ))}
      </div>
      <Skeleton className='h-72 w-full' />
      <Skeleton className='h-48 w-full' />
    </div>
  );
}

function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  valueClassName
}: {
  title: string;
  value: React.ReactNode;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  valueClassName?: string;
}) {
  return (
    <Card>
      <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
        <CardDescription>{title}</CardDescription>
        <Icon className='text-muted-foreground h-4 w-4' />
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-semibold tracking-tight ${valueClassName || ''}`}>
          {value}
        </div>
        <p className='text-muted-foreground mt-1 text-xs'>{hint}</p>
      </CardContent>
    </Card>
  );
}

export default function SystemHealthDashboard() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [queueHealth, setQueueHealth] = useState<QueueHealth | null>(null);
  const [queueMetrics, setQueueMetrics] = useState<Record<string, any>>({});
  const [perfHealth, setPerfHealth] = useState<any>(null);
  const [perfDashboard, setPerfDashboard] = useState<any>(null);
  const [emailStats, setEmailStats] = useState<any>(null);

  const fetchAll = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [qh, qm, ph, pd, es] = await Promise.all([
        getQueueHealth(),
        getQueueMetrics(),
        getPerformanceHealth(),
        getPerformanceDashboard(),
        getEmailQueueStats()
      ]);
      setQueueHealth(qh);
      setQueueMetrics(qm || {});
      setPerfHealth(ph);
      setPerfDashboard(pd);
      setEmailStats(es);
    } catch {
      toast.error('Failed to load system health data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  if (loading) {
    return <LoadingSkeleton />;
  }

  const queues = queueHealth?.queues || {};
  const queueEntries = Object.entries(queues);
  const totalFailed = queueEntries.reduce(
    (sum, [, q]) => sum + (q.failed || 0),
    0
  );
  const totalWaiting = queueEntries.reduce(
    (sum, [, q]) => sum + (q.waiting || 0),
    0
  );
  const totalActive = queueEntries.reduce(
    (sum, [, q]) => sum + (q.active || 0),
    0
  );
  const alerts = queueHealth?.alerts || [];
  const checks = perfHealth?.checks
    ? Object.entries(perfHealth.checks)
    : [];

  return (
    <div className='space-y-6'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <p className='text-muted-foreground text-sm'>
          Last check:{' '}
          {queueHealth?.lastCheck
            ? new Date(queueHealth.lastCheck).toLocaleString()
            : 'N/A'}
        </p>
        <Button
          variant='outline'
          size='sm'
          onClick={() => fetchAll(true)}
          disabled={refreshing}
        >
          {refreshing ? (
            <Loader2 className='mr-2 h-4 w-4 animate-spin' />
          ) : (
            <RefreshCw className='mr-2 h-4 w-4' />
          )}
          Refresh
        </Button>
      </div>

      <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
        <StatCard
          title='Queue Status'
          value={
            <Badge variant={statusVariant(queueHealth?.status)} className='text-sm'>
              {queueHealth?.status || 'Unknown'}
            </Badge>
          }
          hint={`${queueEntries.length} pipeline queues monitored`}
          icon={Server}
        />
        <StatCard
          title='Waiting Jobs'
          value={totalWaiting}
          hint='Across all queues'
          icon={Clock}
        />
        <StatCard
          title='Active Jobs'
          value={totalActive}
          hint='Currently processing'
          icon={Activity}
        />
        <StatCard
          title='Failed Jobs'
          value={totalFailed}
          hint='Need attention'
          icon={XCircle}
          valueClassName={totalFailed > 0 ? 'text-destructive' : undefined}
        />
      </div>

      {alerts.length > 0 && (
        <Card className='border-destructive/40'>
          <CardHeader className='pb-3'>
            <div className='flex items-center gap-2'>
              <AlertTriangle className='text-destructive h-4 w-4' />
              <CardTitle className='text-base'>Active Alerts</CardTitle>
              <Badge variant='destructive'>{alerts.length}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className='h-48'>
              <ul className='space-y-2 pr-4'>
                {alerts.map((alert, idx) => (
                  <li
                    key={`${alert.type}-${alert.queue || 'global'}-${idx}`}
                    className='bg-muted/40 flex items-start gap-2 rounded-md border p-3 text-sm'
                  >
                    <Badge
                      variant={
                        alert.severity === 'critical' ? 'destructive' : 'warning'
                      }
                      className='shrink-0'
                    >
                      {alert.severity}
                    </Badge>
                    <div className='min-w-0'>
                      <p>{alert.message}</p>
                      {alert.queue && (
                        <p className='text-muted-foreground mt-1 text-xs capitalize'>
                          {formatQueueName(alert.queue)}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className='text-base'>Queue Metrics</CardTitle>
          <CardDescription>Real-time counts per pipeline queue</CardDescription>
        </CardHeader>
        <CardContent>
          {queueEntries.length === 0 ? (
            <div className='text-muted-foreground flex flex-col items-center justify-center gap-2 py-10 text-sm'>
              <Server className='h-8 w-8 opacity-40' />
              <p>No queue metrics available</p>
            </div>
          ) : (
            <div className='overflow-x-auto'>
              <table className='w-full min-w-[640px] text-sm'>
                <thead>
                  <tr className='border-b text-left'>
                    <th className='pb-3 pr-4 font-medium'>Queue</th>
                    <th className='pb-3 pr-4 font-medium'>Waiting</th>
                    <th className='pb-3 pr-4 font-medium'>Active</th>
                    <th className='pb-3 pr-4 font-medium'>Completed</th>
                    <th className='pb-3 pr-4 font-medium'>Failed</th>
                    <th className='pb-3 font-medium'>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {queueEntries.map(([name, q]) => {
                    const metrics = queueMetrics?.[name];
                    return (
                      <tr key={name} className='border-b last:border-0'>
                        <td className='py-3 pr-4 capitalize'>
                          <div className='font-medium'>
                            {formatQueueName(name)}
                          </div>
                          {metrics?.successRate != null && (
                            <div className='text-muted-foreground text-xs'>
                              Success {metrics.successRate}%
                            </div>
                          )}
                        </td>
                        <td className='py-3 pr-4'>{q.waiting}</td>
                        <td className='py-3 pr-4'>{q.active}</td>
                        <td className='py-3 pr-4'>{q.completed}</td>
                        <td className='py-3 pr-4'>
                          {q.failed > 0 ? (
                            <Badge variant='destructive'>{q.failed}</Badge>
                          ) : (
                            q.failed
                          )}
                        </td>
                        <td className='py-3'>
                          {q.isPaused ? (
                            <Badge variant='warning'>Paused</Badge>
                          ) : (
                            <Badge variant='success'>Running</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className='grid gap-6 lg:grid-cols-2'>
        <Card>
          <CardHeader>
            <div className='flex flex-wrap items-center gap-2'>
              <CardTitle className='text-base'>System Health Checks</CardTitle>
              {perfHealth?.status && (
                <Badge variant={statusVariant(perfHealth.status)}>
                  {perfHealth.status}
                </Badge>
              )}
            </div>
            <CardDescription>
              {perfHealth?.score != null
                ? `Health score: ${perfHealth.score}%`
                : 'Database, cache, and Redis status'}
              {perfDashboard?.overview?.health && (
                <span className='text-muted-foreground'>
                  {' '}
                  · Dashboard: {perfDashboard.overview.health}
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {checks.length === 0 ? (
              <div className='text-muted-foreground flex flex-col items-center justify-center gap-2 py-8 text-sm'>
                <Activity className='h-8 w-8 opacity-40' />
                <p>No health checks available</p>
              </div>
            ) : (
              <ScrollArea className='h-72'>
                <div className='grid gap-2 pr-4 sm:grid-cols-2'>
                  {checks.map(([name, check]: [string, any]) => {
                    const healthy = isCheckHealthy(check);
                    return (
                      <div
                        key={name}
                        className='bg-muted/30 rounded-lg border p-3'
                      >
                        <div className='flex items-center justify-between gap-2'>
                          <span className='text-sm font-medium capitalize'>
                            {name.replace(/_/g, ' ')}
                          </span>
                          {healthy ? (
                            <CheckCircle2 className='h-4 w-4 shrink-0 text-emerald-600' />
                          ) : (
                            <XCircle className='text-destructive h-4 w-4 shrink-0' />
                          )}
                        </div>
                        <div className='mt-2'>
                          <Badge variant={healthy ? 'success' : 'destructive'}>
                            {healthy ? 'Healthy' : 'Unhealthy'}
                          </Badge>
                        </div>
                        {getCheckMessage(check) && (
                          <p className='text-muted-foreground mt-2 text-xs'>
                            {getCheckMessage(check)}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className='flex items-center gap-2'>
              <Mail className='text-muted-foreground h-4 w-4' />
              <CardTitle className='text-base'>Email Queue</CardTitle>
            </div>
            <CardDescription>Outbound email processing stats</CardDescription>
          </CardHeader>
          <CardContent>
            {!emailStats ? (
              <div className='text-muted-foreground flex flex-col items-center justify-center gap-2 py-8 text-sm'>
                <Mail className='h-8 w-8 opacity-40' />
                <p>No email queue stats available</p>
              </div>
            ) : (
              <div className='grid gap-3 sm:grid-cols-2'>
                <div className='bg-muted/30 rounded-lg border p-4'>
                  <div className='text-2xl font-semibold'>
                    {emailStats.waiting || 0}
                  </div>
                  <div className='text-muted-foreground text-xs'>Waiting</div>
                </div>
                <div className='bg-muted/30 rounded-lg border p-4'>
                  <div className='text-2xl font-semibold'>
                    {emailStats.active || 0}
                  </div>
                  <div className='text-muted-foreground text-xs'>Active</div>
                </div>
                <div className='bg-muted/30 rounded-lg border p-4'>
                  <div className='text-2xl font-semibold'>
                    {emailStats.completed || 0}
                  </div>
                  <div className='text-muted-foreground text-xs'>Completed</div>
                </div>
                <div className='bg-muted/30 rounded-lg border p-4'>
                  <div
                    className={`text-2xl font-semibold ${
                      (emailStats.failed || 0) > 0 ? 'text-destructive' : ''
                    }`}
                  >
                    {emailStats.failed || 0}
                  </div>
                  <div className='text-muted-foreground text-xs'>Failed</div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
