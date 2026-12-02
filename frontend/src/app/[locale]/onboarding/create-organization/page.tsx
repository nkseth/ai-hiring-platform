import CreateOrganizationView from '@/features/onboarding/create-organization-view';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Create Organization',
  description: 'Set up your organization'
};

export default function CreateOrganizationPage() {
  return <CreateOrganizationView />;
}
