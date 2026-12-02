'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useTranslation } from '@/components/providers/i18n-provider';
import {
  Card,
  CardHeader,
  CardContent,
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { getRecentActivity } from '@/lib/actions/dashboard';
import * as React from 'react';
import Image from 'next/image';

export function RecentActivity() {
  const { t } = useTranslation();
  const [activityData, setActivityData] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const fetchRecentActivity = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const result = await getRecentActivity(5);

        if ('error' in result && result.error) {
          setError(result.message || t('recentActivity.failedToFetchActivity'));
          setActivityData([]);
        } else {
          const activityResult = result as any;
          if (activityResult.data && Array.isArray(activityResult.data)) {
            setActivityData(activityResult.data);
            setError(null);
          } else {
            setError(t('recentActivity.noActivityData'));
            setActivityData([]);
          }
        }
      } catch (err) {
        setError(t('recentActivity.failedToConnect'));
        setActivityData([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRecentActivity();
  }, []);

  // Generate initials from candidate name
  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  // Map activity type to user-friendly text
  const getActivityText = (type: string, description?: string) => {
    if (description) return description;

    switch (type) {
      case 'new_application':
        return t('recentActivity.applicationSubmitted');
      case 'interview_scheduled':
        return t('recentActivity.interviewScheduled');
      case 'offer_extended':
        return t('recentActivity.offerExtended');
      case 'hire_completed':
        return t('recentActivity.hired');
      default:
        return t('recentActivity.activityUpdate');
    }
  };

  return (
    <Card className='h-full border-border/50 shadow-sm'>
      <CardHeader className='border-b border-border/40 py-3 px-4'>
        <div className="flex flex-col space-y-1">
          <CardTitle className='text-base font-semibold'>{t('recentActivity.title')}</CardTitle>
          <CardDescription className='text-xs text-muted-foreground'>
            {t('recentActivity.description')}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">{t('recentActivity.loadingActivity')}</span>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="text-red-600 font-medium mb-2">{t('recentActivity.failedToLoad')}</div>
              <div className="text-sm text-muted-foreground">{error}</div>
            </div>
          </div>
        ) : activityData.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8">
            <Image
              src="/searching-data.svg"
              alt="No recent activity"
              width={200}
              height={200}
              className="mb-4 opacity-80"
            />
            <div className="text-center space-y-2">
              <h3 className="text-lg font-semibold">{t('recentActivity.noRecentActivity')}</h3>
              <p className="text-sm text-muted-foreground max-w-md">
                {t('recentActivity.noActivityFound')}
              </p>
            </div>
          </div>
        ) : (
          <div className='space-y-0'>
            {activityData.map((item: any, index: number) => (
              <div key={item.id || index} className='flex items-start group hover:bg-muted/40 px-4 py-3 transition-all border-b border-border/40 last:border-0'>
                <Avatar className='h-8 w-8 ring-1 ring-border mt-0.5'>
                  <AvatarImage
                    src={item.candidateAvatar}
                    alt={`${item.candidateName} avatar`}
                  />
                  <AvatarFallback className='bg-primary/5 text-primary text-[10px] font-semibold'>
                    {getInitials(item.candidateName)}
                  </AvatarFallback>
                </Avatar>
                <div className='ml-3 space-y-1 flex-1 min-w-0'>
                  <div className="flex items-center justify-between gap-2">
                    <p className='text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate'>
                      {item.candidateName}
                    </p>
                    <span className='text-[10px] text-muted-foreground font-medium bg-muted/50 px-1.5 py-0.5 rounded-md whitespace-nowrap'>
                      {item.timeAgo || item.timestamp}
                    </span>
                  </div>
                  <p className='text-muted-foreground text-xs line-clamp-2 break-words'>
                    {getActivityText(item.type, item.description)} <span className="mx-1 text-muted-foreground/30">•</span> <span className="font-medium text-foreground/70">{item.jobTitle}</span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
