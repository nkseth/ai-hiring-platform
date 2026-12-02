import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { getBillingOverview, getConsumptionStatus } from "@/lib/actions/billing";
import { BillingDetailsOverview } from '@/features/billing/components/billing-details-overview';
import { Card, CardContent } from '@/components/ui/card';
import { getDictionary } from '@/i18n/get-dictionary';
import { type Locale } from '@/i18n/config';

export const metadata = {
    title: 'Billing Details',
    description: 'View detailed billing information and account status'
};

interface PageProps {
    params: Promise<{ locale: Locale }>;
}

export default async function BillingDetailsPage({ params }: PageProps) {
    const resolvedParams = await params;
    const dictionary = await getDictionary(resolvedParams.locale);

    try {
        const data = await getBillingOverview({ includePredictions: true });
        const credits = await getConsumptionStatus();
        const consumptionData = credits.data;

        const overview = data.data
        if (!overview || overview.error) {
            return (
                <PageContainer scrollable={false}>
                    <div className='flex flex-1 flex-col space-y-4'>
                        <div className='flex items-start justify-between'>
                            <Heading
                                title={dictionary.billing.billingDetails}
                                description={dictionary.billing.billingDetailsDescription}
                            />
                        </div>
                        <Separator />
                        <Card>
                            <CardContent className="pt-6">
                                <div className="text-center py-8">
                                    <p className="text-sm text-muted-foreground">
                                        {overview?.message || dictionary.billing.errors.noBillingDataMessage}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </PageContainer>
            );
        }

        return (
            <PageContainer scrollable={true}>
                <div className='flex flex-1 flex-col space-y-4'>
                    <div className='flex items-start justify-between'>
                        <Heading
                            title={dictionary.billing.billingDetails}
                            description={dictionary.billing.billingDetailsDescription}
                        />
                    </div>
                    <Separator />
                    <BillingDetailsOverview data={overview} consumptionData={consumptionData} />
                </div>
            </PageContainer>
        );
    } catch (error) {
        return (
            <PageContainer scrollable={false}>
                <div className='flex flex-1 flex-col space-y-4'>
                    <div className='flex items-start justify-between'>
                        <Heading
                            title={dictionary.billing.billingDetails}
                            description={dictionary.billing.billingDetailsDescription}
                        />
                    </div>
                    <Separator />
                    <Card>
                        <CardContent className="pt-6">
                            <div className="text-center py-8">
                                <p className="text-sm text-muted-foreground">
                                    {dictionary.billing.errors.failedToLoadBillingDetails}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </PageContainer>
        );
    }
}
