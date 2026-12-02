import { redirect } from 'next/navigation';

export default function LogoutPage() {
  // Immediately redirect to the API route that handles logout
  redirect('/api/auth/logout');
}