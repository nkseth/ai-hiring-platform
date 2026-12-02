import { ScrollArea } from '@/components/ui/scroll-area';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { getSettings } from '@/lib/actions/admin/setting';

export const metadata = {
  title: 'Terms and Conditions',
  description:
    'Read our terms and conditions to understand your rights and obligations.'
};

export default async function TermsPage() {
  let terms = '<p>No terms and conditions available.</p>';
  let termsUpdatedAt: string | null = null;

  try {
    const settings: any = await getSettings();
    terms = settings?.data?.terms || terms;
    termsUpdatedAt = settings?.data?.termsUpdatedAt
      ? new Date(settings.data.termsUpdatedAt).toLocaleDateString()
      : null;
  } catch {
    // Keep defaults if settings cannot be fetched.
  }

  return (
 
      <div className='container mx-auto flex flex-col space-y-4 px-4 py-6 md:px-8'>
        <div className='flex flex-col space-y-2 md:flex-row md:items-center md:justify-between md:space-y-0'>
          <Heading
            title='Terms and Conditions'
            description='Read our terms and conditions to understand your rights and obligations.'
          />
          {termsUpdatedAt && (
            <div className='text-muted-foreground text-sm md:text-right'>
              Last updated: {termsUpdatedAt}
            </div>
          )}
        </div>
        <Separator />
        <div
          className='prose prose-sm sm:prose lg:prose-lg job-description-content xl:prose-xl max-w-none break-words'
          dangerouslySetInnerHTML={{ __html: terms }}
        />
      </div>

  );
}
