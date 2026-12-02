import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { getSettings } from '@/lib/actions/admin/setting';

export const metadata = {
  title: 'Privacy Policy',
  description: 'Read our privacy policy and learn how we handle your data.'
};

export default async function PrivacyPage() {
  let privacy = 'No privacy policy available.';
  let privacyUpdatedAt: string | null = null;

  try {
    const settings: any = await getSettings();
    privacy = settings?.data?.privacy || privacy;
    privacyUpdatedAt = settings?.data?.privacyUpdatedAt
      ? new Date(settings.data.privacyUpdatedAt).toLocaleDateString()
      : null;
  } catch {
    // Keep defaults if settings cannot be fetched.
  }

  return (

    <div className='container mx-auto flex flex-1 flex-col space-y-4 px-4 py-6 md:px-8'>
      <div className='flex flex-col space-y-2 md:flex-row md:items-center md:justify-between md:space-y-0'>
        <Heading
          title='Privacy Policy'
          description='Read our privacy policy and learn how we handle your data.'
        />
        {privacyUpdatedAt && (
          <div className='text-muted-foreground text-sm md:text-right'>
            Last updated: {privacyUpdatedAt}
          </div>
        )}
      </div>
      <Separator />
      <div
        className='prose prose-sm sm:prose lg:prose-lg job-description-content xl:prose-xl max-w-none break-words'
        dangerouslySetInnerHTML={{ __html: privacy }}
      ></div>
    </div>
  );
}
