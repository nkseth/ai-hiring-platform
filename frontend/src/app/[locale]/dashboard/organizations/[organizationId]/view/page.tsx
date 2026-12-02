import { getOrganization } from '@/lib/actions/all-organization';
import { notFound } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle } from 'lucide-react';
import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { OrganizationEditDialog } from '@/features/organizations/components/organization-edit-dailog';
import { OrganizationLogoUpload } from '@/features/organizations/components/organization-logo-upload';

export const metadata: Metadata = {
  title: 'Organization Details',
  description: 'View organization details'
};

export default async function OrganizationViewPage({
  organizationId
}: {
  organizationId: string;
}) {
  try {
    const result = await getOrganization(Number(organizationId));

    if (!result.success || !result.data) {
      notFound();
    }

    const organization = result.data;

    return (
      <PageContainer scrollable>
        <div className='flex flex-1 flex-col space-y-4'>
          <div className='flex items-start justify-between'>
            <Heading
              title='Organization Details'
              description='Manage and view your Organizations details'
            />

            <div className='flex items-center gap-2'>
              <Badge variant={organization.verified ? 'default' : 'secondary'}>
                {organization.verified ? (
                  <>
                    <CheckCircle2 className='mr-1 h-3 w-3' />
                    Verified
                  </>
                ) : (
                  <>
                    <XCircle className='mr-1 h-3 w-3' />
                    Not Verified
                  </>
                )}
              </Badge>
              <OrganizationEditDialog organization={organization} />
            </div>
          </div>

          <div className='grid gap-6 lg:grid-cols-2'>
            {/* Logo Upload Section */}
     

            {/* General Information */}
            <Card>
              <CardHeader>
                <CardTitle>General Information</CardTitle>
                <CardDescription>
                  View organization&apos;s general information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className='grid gap-4'>
                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <div>
                      <h3 className='text-muted-foreground text-sm font-medium'>
                        Organization Name
                      </h3>
                      <p className='text-base'>{organization.name || 'N/A'}</p>
                    </div>
                    <div>
                      <h3 className='text-muted-foreground text-sm font-medium'>
                        Organization ID
                      </h3>
                      <p className='text-base'>{organization.orgId || 'N/A'}</p>
                    </div>
                  </div>

                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <div>
                      <h3 className='text-muted-foreground text-sm font-medium'>
                        Email
                      </h3>
                      <p className='text-base'>{organization.email || 'N/A'}</p>
                    </div>
                    <div>
                      <h3 className='text-muted-foreground text-sm font-medium'>
                        Domain
                      </h3>
                      <p className='text-base'>
                        {organization.domain || 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <div>
                      <h3 className='text-muted-foreground text-sm font-medium'>
                        Industry
                      </h3>
                      <p className='text-base'>
                        {organization.industry || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <h3 className='text-muted-foreground text-sm font-medium'>
                        Category
                      </h3>
                      <p className='text-base'>
                        {organization.category || 'N/A'}
                      </p>
                    </div>
                  </div>

                  <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    <div>
                      <h3 className='text-muted-foreground text-sm font-medium'>
                        Unique ID
                      </h3>
                      <p className='text-base'>
                        {organization.uniqueId || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <h3 className='text-muted-foreground text-sm font-medium'>
                        Created At
                      </h3>
                      <p className='text-base'>
                        {organization.createdAt
                          ? new Date(
                              organization.createdAt
                            ).toLocaleDateString()
                          : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </PageContainer>
    );
  } catch (error) {
    notFound();
  }
}
