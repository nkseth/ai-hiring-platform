import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Check, X } from 'lucide-react';
import { getCurrentOrganization } from '@/lib/actions/organization';
import type { Metadata } from 'next';
import { TimezoneManagement } from '@/features/organizations/components/timezone-management';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { auth } from '@/auth';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';
import { OrganizationLogoUpload } from '@/features/organizations/components/organization-logo-upload';
import { getCurrentUserPermissions } from '@/lib/actions/rbac';

export const metadata: Metadata = {
  title: 'Organization Information',
  description: 'Manage your organization timezone, business hours, and holiday settings'
};

interface PageProps {
  params: Promise<{ locale: Locale }>;
}

export default async function OrganizationDetailsPage({ params }: PageProps) {
  const resolvedParams = await params;
  const dictionary = await getDictionary(resolvedParams.locale);
  const organizationResult = await getCurrentOrganization();
  const session = await auth();
  const user = session?.user;

  // RBAC: check organization write permission
  const permRes = await getCurrentUserPermissions();
  const canEdit = user?.role === 'ADMIN' ||
    (permRes.success && Array.isArray(permRes.data) &&
      permRes.data.some((p: any) => p.service === 'organization' && p.actions?.includes('write')));
  // Handle error case
  if (organizationResult?.error) {
    return (
      <PageContainer scrollable>
        <div className='flex flex-1 flex-col space-y-6'>
          <div className='flex items-start justify-between'>
            <Heading
              title={dictionary.organization.organizationSettings}
              description='Error loading organization data'
            />
          </div>
          <Card>
            <CardContent className='pt-6'>
              <p className='text-destructive'>
                {organizationResult.message || 'Failed to load organization data'}
              </p>
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    );
  }

  const organization = organizationResult;
  console.log('Organization Details Page - organization:', organization);
  return (
    <PageContainer scrollable>
      <div className='flex flex-1 flex-col space-y-6 mb-6'>
        <div className='flex items-start justify-between'>
          <Heading
            title={dictionary.organization.organizationSettings}
            description={dictionary.organization.manageTimezoneAndHours}
          />
        </div>

        {/* Organization Basic Info - Read Only */}
        <Card>
          <CardHeader>
            <CardTitle>{dictionary.organization.organizationInformation}</CardTitle>
            <CardDescription>
              {dictionary.organization.basicOrganizationDetails}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className='grid gap-6'>
              <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
                <div>
                  <h3 className='text-muted-foreground text-sm font-medium'>
                    {dictionary.organization.organizationName}
                  </h3>
                  <p className='text-base font-medium'>
                    {organization?.name || 'N/A'}
                  </p>
                </div>
                <div>
                  <h3 className='text-muted-foreground text-sm font-medium'>
                    Organization ID
                  </h3>
                  <p className='text-base font-medium'>
                    {organization?.orgId || 'N/A'}
                  </p>
                </div>
                <div>
                  <h3 className='text-muted-foreground text-sm font-medium'>
                    Verification Status
                  </h3>
                  <p className='flex items-center text-base font-medium'>
                    {organization?.verified ? (
                      <>
                        <Check className='mr-1 h-4 w-4 text-green-500' />
                        {dictionary.organization.verified}
                      </>
                    ) : (
                      <>
                        <X className='mr-1 h-4 w-4 text-red-500' />
                        {dictionary.organization.notVerified}
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        {/* Organization Logo Upload */}
        {canEdit && (
          <OrganizationLogoUpload
            organizationId={organization?.id || ''}
            currentLogo={organization?.logo}
            organizationName={organization?.name || 'Organization'}
          />
        )}

        {/* Timezone Management Component */}
        <TimezoneManagement canEdit={canEdit} timezone={organizationResult.timezone} />
      </div>
    </PageContainer>
  );
}
