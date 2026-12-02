'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  getPipelineQueueMetrics,
  getQueueInfo,
  retryFailedJobs,
  cleanupQueue
} from '@/lib/actions/admin/pipeline-failures';

const PIPELINE_QUEUE_NAMES: Record<string, string> = {
  'resume-processing': 'Sourcing',
  'candidate-screening': 'Screening',
  'assessment-completion': 'Assessment',
  'call-initiation': 'Screening Calls',
  'interview-transcript-processing': 'Interview'
};

const QUEUE_ORDER = [
  'resume-processing',
  'candidate-screening',
  'assessment-completion',
  'call-initiation',
  'interview-transcript-processing'
];

export default function PipelineFailuresDashboard() {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<Record<string, any>>({});
  const [selectedQueue, setSelectedQueue] = useState<string | null>(null);
  const [queueDetails, setQueueDetails] = useState<any>(null);
  const [processing, setProcessing] = useState<Record<string, boolean>>({});

  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const data = await getPipelineQueueMetrics();
      setMetrics(data || {});
    } catch (err) {
      toast.error('Failed to load pipeline metrics');
    } finally {
      setLoading(false);
    }
  };

  const fetchQueueDetails = async (queueName: string) => {
    try {
      const data = await getQueueInfo(queueName);
      setQueueDetails(data);
      setSelectedQueue(queueName);
    } catch (err) {
      toast.error(`Failed to load ${queueName} details`);
    }
  };

  const handleRetry = async (queueName: string) => {
    setProcessing(prev => ({ ...prev, [queueName]: true }));
    try {
      const res = await retryFailedJobs(queueName);
      if (res.success) {
        toast.success(res.message);
        fetchMetrics();
        if (selectedQueue === queueName) fetchQueueDetails(queueName);
      } else {
        toast.error(res.error || 'Retry failed');
      }
    } finally {
      setProcessing(prev => ({ ...prev, [queueName]: false }));
    }
  };

  const handleCleanup = async (queueName: string) => {
    setProcessing(prev => ({ ...prev, [`${queueName}-cleanup`]: true }));
    try {
      const res = await cleanupQueue(queueName, 50);
      if (res.success) {
        toast.success(res.message);
        fetchMetrics();
      } else {
        toast.error(res.error || 'Cleanup failed');
      }
    } finally {
      setProcessing(prev => ({ ...prev, [`${queueName}-cleanup`]: false }));
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div className='space-y-4'>
        <Skeleton className='h-32 w-full' />
        <Skeleton className='h-64 w-full' />
      </div>
    );
  }

  const queueList = QUEUE_ORDER.map(name => ({
    name,
    label: PIPELINE_QUEUE_NAMES[name] || name,
    data: metrics[name] || {}
  }));

  const totalFailed = queueList.reduce((sum, q) => sum + (q.data.failed || 0), 0);

  return (
    <div className='space-y-6'>
      <div className='flex items-center justify-between'>
        <div />
        <Button variant='outline' onClick={fetchMetrics}>
          Refresh
        </Button>
      </div>

      <div className='grid gap-4 md:grid-cols-3 lg:grid-cols-5'>
        {queueList.map(q => (
          <Card key={q.name} className={q.data.failed > 0 ? 'border-destructive' : ''}>
            <CardHeader className='pb-2'>
              <CardDescription>{q.label}</CardDescription>
              <CardTitle className='text-2xl'>
                {q.data.failed > 0 ? (
                  <span className='text-destructive'>{q.data.failed}</span>
                ) : (
                  q.data.failed || 0
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className='text-muted-foreground text-xs'>Failed jobs</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pipeline Failure Summary</CardTitle>
          <CardDescription>
            Total failed jobs: <strong>{totalFailed}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className='overflow-x-auto'>
            <table className='w-full text-sm'>
              <thead>
                <tr className='border-b text-left'>
                  <th className='py-2 font-medium'>Pipeline</th>
                  <th className='py-2 font-medium'>Waiting</th>
                  <th className='py-2 font-medium'>Active</th>
                  <th className='py-2 font-medium'>Completed</th>
                  <th className='py-2 font-medium'>Failed</th>
                  <th className='py-2 font-medium'>Actions</th>
                </tr>
              </thead>
              <tbody>
                {queueList.map(q => (
                  <tr key={q.name} className='border-b'>
                    <td className='py-2 font-medium'>{q.label}</td>
                    <td className='py-2'>{q.data.waiting || 0}</td>
                    <td className='py-2'>{q.data.active || 0}</td>
                    <td className='py-2'>{q.data.completed || 0}</td>
                    <td className='py-2'>
                      {q.data.failed > 0 ? <Badge variant='destructive'>{q.data.failed}</Badge> : 0}
                    </td>
                    <td className='py-2'>
                      <div className='flex items-center gap-2'>
                        <Button
                          size='sm'
                          variant='outline'
                          onClick={() => fetchQueueDetails(q.name)}
                        >
                          View
                        </Button>
                        <Button
                          size='sm'
                          variant='secondary'
                          disabled={!q.data.failed || processing[q.name]}
                          onClick={() => handleRetry(q.name)}
                        >
                          {processing[q.name] ? 'Retrying...' : 'Retry Failed'}
                        </Button>
                        <Button
                          size='sm'
                          variant='ghost'
                          disabled={processing[`${q.name}-cleanup`]}
                          onClick={() => handleCleanup(q.name)}
                        >
                          {processing[`${q.name}-cleanup`] ? 'Cleaning...' : 'Clean Up'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {selectedQueue && queueDetails && (
        <Card>
          <CardHeader>
            <CardTitle>
              {PIPELINE_QUEUE_NAMES[selectedQueue] || selectedQueue} Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className='grid gap-4 md:grid-cols-4'>
              <div>
                <div className='text-2xl font-bold'>{queueDetails.waiting || 0}</div>
                <div className='text-muted-foreground text-xs'>Waiting</div>
              </div>
              <div>
                <div className='text-2xl font-bold'>{queueDetails.active || 0}</div>
                <div className='text-muted-foreground text-xs'>Active</div>
              </div>
              <div>
                <div className='text-2xl font-bold'>{queueDetails.completed || 0}</div>
                <div className='text-muted-foreground text-xs'>Completed</div>
              </div>
              <div>
                <div className='text-2xl font-bold text-destructive'>{queueDetails.failed || 0}</div>
                <div className='text-muted-foreground text-xs'>Failed</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
