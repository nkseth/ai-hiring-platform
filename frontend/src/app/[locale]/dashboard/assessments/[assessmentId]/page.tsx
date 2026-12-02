import { redirect } from 'next/navigation';

export default async function AssessmentPage() {
  return redirect('/dashboard/assessments');
}
