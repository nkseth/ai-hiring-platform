import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import AdminRolesListing from '@/features/admin/roles/components/admin-roles-listing';
import { CreateAdminRoleDialog } from '@/features/admin/roles/components/create-admin-role-dialog';
import { adminRolesCache } from '@/lib/searchparams';
import { Suspense } from 'react';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

export const metadata = {
  title: 'Dashboard: Global Roles',
  description: 'Manage global role templates'
};

type PageProps = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<any>;
};

export default async function AdminRolesPage(props: PageProps) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const dict = await getDictionary(params.locale);
  adminRolesCache.parse(searchParams);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dict.roles.globalTitle}
            description={dict.roles.globalDescription}
          />
          <CreateAdminRoleDialog />
        </div>
        <Separator />
        <Suspense
          fallback={<DataTableSkeleton columnCount={6} rowCount={10} />}
        >
          <AdminRolesListing />
        </Suspense>
      </div>
    </PageContainer>
  );
}
