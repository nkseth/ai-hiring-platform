import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { IntegrationComponent } from '@/features/integrations/components/integration-component';
import { Suspense } from 'react';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

export const metadata = {
  title: 'Dashboard: Integrations',
  description: 'Manage your integrations'
};

type PageProps = {
  params: Promise<{ locale: Locale }>;
}

export default async function IntegrationsPage({ params }: PageProps) {
  const resolvedParams = await params;
  const dictionary = await getDictionary(resolvedParams.locale);
  
  return (
    <PageContainer scrollable={true}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dictionary.integrations.title}
            description={dictionary.integrations.description}
          />
        </div>
        <Separator />
        <Suspense fallback={<IntegrationsSkeleton />}>
          <IntegrationComponent />
        </Suspense>
      </div>
    </PageContainer>
  );
}
const IntegrationsSkeleton = () => (
  <div className='grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
    {[...Array(3)].map((_, i) => (
      <div
        key={i}
        className='bg-muted h-[200px] animate-pulse rounded-lg p-6'
      />
    ))}
  </div>
);
