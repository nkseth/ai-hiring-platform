import { Separator } from '@/components/ui/separator';
import { Heading } from '@/components/ui/heading';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import type { SearchParams } from 'nuqs/server';
import { Suspense } from 'react';
import type { Metadata } from 'next';
import { MemberInviteButton } from '@/features/members/components/member-invite-button';
import MemberListingPage from '@/features/members/components/member-listing';
import { MembersCache } from '@/lib/searchparams';
import PageContainer from '@/components/layout/page-container';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

export const metadata: Metadata = {
  title: 'Organization Members',
  description: 'Manage your organization members'
};

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchParams>;
};

export default async function OrganizationMembersPage(props: PageProps) {
  const resolvedParams = await props.params;
  const dictionary = await getDictionary(resolvedParams.locale);
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params (in a type-safe way)
  MembersCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dictionary.members.title}
            description={dictionary.members.description}
          />
          <MemberInviteButton />
        </div>

        <Separator />

        <Suspense
          fallback={
            <DataTableSkeleton columnCount={5} rowCount={8} filterCount={1} />
          }
        >
          <MemberListingPage />
        </Suspense>
      </div>
    </PageContainer>
  );
}
