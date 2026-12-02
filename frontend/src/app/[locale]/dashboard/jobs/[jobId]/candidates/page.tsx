import { redirect } from 'next/navigation';

type PageProps = {
  params: Promise<{ jobId: string }>;
};

export default async function Page(props: PageProps) {
  const params = await props.params;
  const jobId = await params.jobId;
  redirect(`/dashboard/jobs/${jobId}`);
}
