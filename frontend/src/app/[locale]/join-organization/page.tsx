import { getJoinRequest } from "@/lib/actions/member"
import { auth } from "@/auth"
import type { Metadata } from "next"
import JoinOrganizationView, { NotAValidInvitation } from "@/features/organizations/components/join-organization-view"
import { getDictionary } from "@/i18n/get-dictionary"
import { type Locale } from "@/i18n/config"

export const metadata: Metadata = {
  title: "Join Organization",
  description: "Accept or decline an invitation to join an organization",
}

export default async function JoinOrganizationPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams
  const resolvedParams = await params
  const dictionary = await getDictionary(resolvedParams.locale)
  const session = await auth()
  
  // If no token provided, show error state
  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold">{dictionary.joinOrganization.missingInvitationToken}</h1>
          <p>{dictionary.joinOrganization.noInvitationTokenProvided}</p>
          <p>{dictionary.joinOrganization.checkInvitationLink}</p>
        </div>
      </div>
    )
  }

  // If not authenticated, the component will handle the redirect with proper callback URL
  if (!session) {
    return <JoinOrganizationView 
      token={token} 
      isAuthenticated={false}
      session={null}
      dictionary={dictionary}
    />
  }

  try {
    const response = await getJoinRequest(token)
    
    if (!response.success || !response.data) {
      return <NotAValidInvitation />
    }

    const joinRequest = response.data

    return <JoinOrganizationView 
      token={token} 
      joinRequest={joinRequest.request} 
      isAuthenticated={true}
      session={session}
      dictionary={dictionary}
    />
  } catch (error) {
    // Instead of redirecting, show error state
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-bold">{dictionary.joinOrganization.errorLoadingInvitation}</h1>
          <p>{dictionary.joinOrganization.errorLoadingDetails}</p>
          <p className="text-sm text-muted-foreground">
            Error: {error instanceof Error ? error.message : 'Unknown error'}
          </p>
        </div>
      </div>
    )
  }
}

export const dynamic = 'force-dynamic';