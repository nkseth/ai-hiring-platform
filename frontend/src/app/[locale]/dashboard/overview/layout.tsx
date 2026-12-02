import PageContainer from '@/components/layout/page-container';
import React from 'react';
import { getDashboardStats } from '@/lib/actions/dashboard';
import { DashboardDateProvider } from '@/features/overview/context/dashboard-date-context';
import { GlobalDateRangePicker } from '@/features/overview/components/global-date-range-picker';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';
import { DashboardStatsContent } from '@/features/overview/components/dashboard-stats-content';

export default async function OverviewLayoutPage(props: {
  bar_stats: React.ReactNode;
  sales: React.ReactNode;
  params: Promise<{ locale: Locale }>;
}) {
  const { bar_stats, sales, params } = props;
  const { locale } = await params;
  const dictionary = await getDictionary(locale);

  const statsResult = await getDashboardStats({ period: '7d' });
  const stats = 'error' in statsResult ? null : statsResult;

  return (
    <DashboardDateProvider>
      <PageContainer>
        <div className='flex flex-1 flex-col space-y-6'>
          <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
            <div>
              <h2 className='text-3xl font-bold tracking-tight'>
                {dictionary.dashboard.welcome}
              </h2>
              <p className='text-muted-foreground mt-1'>
                Here&apos;s what&apos;s happening with your hiring pipeline today.
              </p>
            </div>
            <GlobalDateRangePicker />
          </div>

          <DashboardStatsContent
            initialStats={stats}
            dictionary={dictionary}
            bar_stats={bar_stats}
            sales={sales}
          />
        </div>
      </PageContainer>
    </DashboardDateProvider>
  );
}
