import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { rolesCache } from '@/lib/searchparams';
import PageContainer from '@/components/layout/page-container';
import RolesListing from '@/features/roles/components/roles-listing';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { Suspense } from 'react';
import { CreateRoleDialog } from '@/features/roles/components/create-role-dialog';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

export const metadata = {
  title: 'Roles',
  description: "Manage your organization's roles and permissions"
};

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<any>;
};

export default async function RolesPage(props: PageProps) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const dict = await getDictionary(params.locale);

  rolesCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dict.roles.title}
            description={dict.roles.description}
          />
          <CreateRoleDialog />
        </div>
        <Separator />
        <Suspense
          fallback={<DataTableSkeleton columnCount={6} rowCount={10} />}
        >
          <RolesListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
