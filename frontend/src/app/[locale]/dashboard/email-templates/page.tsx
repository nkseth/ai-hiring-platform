import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { emailTemplatesCache } from '@/lib/searchparams';
import PageContainer from '@/components/layout/page-container';
import EmailTemplatesListing from '@/features/email-templates/components/email-templates-listing';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { Suspense } from 'react';
import { CreateEmailTemplateDialog } from '@/features/email-templates/components/create-email-template-dialog';
import EmailSettingsDialog from '@/features/email-templates/components/email-settings-dialog';
import { getDictionary } from '@/i18n/get-dictionary';
import type { Locale } from '@/i18n/config';

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<any>;
};

export default async function EmailTemplatesPage(props: PageProps) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const dict = await getDictionary(params.locale);

  emailTemplatesCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dict.emailTemplates.title}
            description={dict.emailTemplates.description}
          />
          <div className='flex items-center gap-2'>
            <EmailSettingsDialog />
            <CreateEmailTemplateDialog />
          </div>
        </div>
        <Separator />
        <Suspense
          fallback={<DataTableSkeleton columnCount={6} rowCount={10} />}
        >
          <EmailTemplatesListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
