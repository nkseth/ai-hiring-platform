"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { AuthLayoutLeft } from "@/features/auth/components/auth-layout-left"
import { respondToJoinRequest } from "@/lib/actions/member"
import { useJoinOrganizationStore } from "@/store/join-organization"
import { CheckCircle2, XCircle, Loader2, Building, LogIn, UserPlus } from "lucide-react"
import { signOut, useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useState, useEffect } from "react"
import { toast } from "sonner"
import type { Session } from "next-auth"
import { useTranslation } from "@/components/providers/i18n-provider"
import { I18nProvider } from "@/components/providers/i18n-provider"
import { type Dictionary } from "@/i18n/get-dictionary"
import { LanguageSwitcher } from "@/components/language-switcher"

interface JoinRequestData {
  status: string
  user: {
    email: string
  }
  org: {
    name: string
  }
  email: string
}

interface JoinOrganizationViewProps {
  token: string
  joinRequest?: JoinRequestData
  isAuthenticated: boolean
  session: Session | null
  dictionary: Dictionary
}

function JoinOrganizationViewInner({ token, joinRequest, isAuthenticated, session }: JoinOrganizationViewProps) {
  const [isAccepting, setIsAccepting] = useState(false)
  const [isDeclining, setIsDeclining] = useState(false)
  const router = useRouter()
  const { clearCallbackUrl, setCallbackUrl } = useJoinOrganizationStore()
  const { data: currentSession, update } = useSession()
  const { t } = useTranslation()

  // Use the most current session data
  const activeSession = currentSession || session


  // Clear callback URL when component unmounts
  useEffect(() => {
    return () => {
      clearCallbackUrl()
    }
  }, [clearCallbackUrl])

  // Store callback URL in the store for navigation after authentication
  useEffect(() => {
    setCallbackUrl(`/join-organization?token=${token}`)
  }, [token, setCallbackUrl])

  // Validate session - use either prop session or hook session
  const isUserAuthenticated = isAuthenticated && (activeSession?.user?.email || session?.user?.email)

  // If not authenticated, show sign in / sign up options
  if (!isUserAuthenticated) {
    return (
      <div className="relative min-h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0">
        <AuthLayoutLeft />
        <div className="flex h-full items-center justify-center p-4 lg:p-8 bg-background relative">
          <div className="absolute top-4 right-4 z-50">
            <LanguageSwitcher />
          </div>
          <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[400px]">
            <Card className="w-full">
              <CardHeader>
                <CardTitle className="text-2xl font-semibold">{t('joinOrganization.joinOrganization')}</CardTitle>
                <CardDescription>
                  {t('joinOrganization.youNeedToSignIn')}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center py-6 space-y-4">
                <Building className="h-16 w-16 text-primary mb-2" />
                <p className="text-center mb-4">
                  {t('joinOrganization.toAcceptInvitation')}
                </p>
                <div className="flex flex-col w-full space-y-3">
                  <Button asChild className="w-full">
                    <Link href={`/auth/sign-in?callbackUrl=${encodeURIComponent(`/join-organization?token=${token}`)}`}>
                      <LogIn className="mr-2 h-4 w-4" />
                      {t('joinOrganization.signInWithExisting')}
                    </Link>
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`/auth/sign-up?callbackUrl=${encodeURIComponent(`/join-organization?token=${token}`)}`}>
                      <UserPlus className="mr-2 h-4 w-4" />
                      {t('joinOrganization.createNewAccount')}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // If no joinRequest data is provided (shouldn't happen when authenticated)
  if (!joinRequest) {
    return <NotAValidInvitation />
  }

  // Validate that the authenticated user's email matches the invitation email
  const userEmail = activeSession?.user?.email?.toLowerCase()
  const invitedEmail = joinRequest.email?.toLowerCase()
  
  if (userEmail && invitedEmail && userEmail !== invitedEmail) {
    return (
      <div className="relative min-h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0">
        <AuthLayoutLeft>
          <blockquote className="space-y-2">
            <p className="text-lg">
              &ldquo;{t('joinOrganization.collaborationQuote')}&rdquo;
            </p>
            <footer className="text-sm">{t('joinOrganization.collaborationTeam')}</footer>
          </blockquote>
        </AuthLayoutLeft>
        <div className="flex h-full items-center justify-center p-4 lg:p-8 bg-background relative">
          <div className="absolute top-4 right-4 z-50">
            <LanguageSwitcher />
          </div>
          <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[400px]">
            <Card className="w-full">
              <CardHeader>
                <CardTitle className="text-2xl font-semibold">{t('joinOrganization.emailMismatch')}</CardTitle>
                <CardDescription>{t('joinOrganization.signedInDifferentEmail')}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center py-8">
                <XCircle className="h-16 w-16 text-destructive mb-4" />
                <div className="text-center space-y-2">
                  <p>{t('joinOrganization.invitationSentTo')} <strong>{joinRequest.email}</strong></p>
                  <p>{t('joinOrganization.currentlySignedInAs')} <strong>{activeSession?.user?.email}</strong></p>
                  <p className="text-sm text-muted-foreground mt-4">
                    Please sign in with the correct email address or ask for a new invitation.
                  </p>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col space-y-3 w-full">
                <Button 
                  onClick={() => signOut({ callbackUrl: `/auth/sign-in?callbackUrl=${encodeURIComponent(`/join-organization?token=${token}`)}` })}
                  className="w-full"
                >
                  {t('joinOrganization.signInDifferentAccount')}
                </Button>
                <Button 
                  onClick={() => router.push("/dashboard/overview")}
                  variant="outline"
                  className="w-full"
                >
                  {t('joinOrganization.goToDashboard')}
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  const handleAccept = async () => {
    setIsAccepting(true)
    try {
      const data = await respondToJoinRequest(token, "YES")
      const  resp = data.data
      // Update the session with new organization data
      if (update && resp.user) {
        try {
          await update({
            ...activeSession,
            user: {
              ...activeSession?.user,
              ...resp.user
            }
          })
        } catch (sessionError) {
          // Continue with the flow even if session update fails
        }
      }
      
      toast.success(t('joinOrganization.joinedSuccessfully'))
      // Clear the callback URL since we're done
      clearCallbackUrl()
      
      // Force a router refresh to ensure the session is properly updated
      router.refresh()
      router.push("/dashboard/overview")
    } catch (error: any) {
      toast.error(error.message || t('joinOrganization.failedToJoin'))
    } finally {
      setIsAccepting(false)
    }
  }

  const handleDecline = async () => {
    setIsDeclining(true)
    try {
      await respondToJoinRequest(token, "NO")
      toast.success(t('joinOrganization.declinedSuccessfully'))
      // Clear the callback URL since we're done
      clearCallbackUrl()
      router.push("/dashboard/overview")
    } catch (error: any) {
      toast.error(error.message || t('joinOrganization.failedToDecline'))
    } finally {
      setIsDeclining(false)
    }
  }

  // If the invitation has already been used or expired
  if (joinRequest && joinRequest.status !== "PENDING") {
    return (
      <div className="relative min-h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0">
        <AuthLayoutLeft>
          <blockquote className="space-y-2">
            <p className="text-lg">
              &ldquo;{t('joinOrganization.collaborationQuote')}&rdquo;
            </p>
            <footer className="text-sm">{t('joinOrganization.collaborationTeam')}</footer>
          </blockquote>
        </AuthLayoutLeft>
        <div className="flex h-full items-center justify-center p-4 lg:p-8 bg-background relative">
          <div className="absolute top-4 right-4 z-50">
            <LanguageSwitcher />
          </div>
          <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[400px]">
            <Card className="w-full">
              <CardHeader>
                <CardTitle className="text-2xl font-semibold">{t('joinOrganization.invitationExpired')}</CardTitle>
                <CardDescription>{t('joinOrganization.invitationNoLongerValid')}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center py-8">
                <XCircle className="h-16 w-16 text-destructive mb-4" />
                <p className="text-center">
                  {t('joinOrganization.invitationAlreadyProcessed')}
                </p>
              </CardContent>
              <CardFooter>
                <Button className="w-full" onClick={() => router.push("/dashboard/overview")}>
                  {t('joinOrganization.goToDashboard')}
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0">
      <AuthLayoutLeft>
        <blockquote className="space-y-2">
          <p className="text-lg">
            &ldquo;{t('joinOrganization.collaborationQuote')}&rdquo;
          </p>
          <footer className="text-sm">{t('joinOrganization.collaborationTeam')}</footer>
        </blockquote>
      </AuthLayoutLeft>
      <div className="flex h-full items-center justify-center p-4 lg:p-8 bg-background relative">
        <div className="absolute top-4 right-4 z-50">
          <LanguageSwitcher />
        </div>
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[400px]">
          <Card className="w-full">
            <CardHeader>
              <CardTitle className="text-2xl font-semibold">{t('joinOrganization.joinOrganization')}</CardTitle>
              <CardDescription>{t('joinOrganization.youveBeenInvited')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col items-center justify-center py-4">
                <Building className="h-16 w-16 text-primary mb-4" />
                <h3 className="text-xl font-semibold">{joinRequest?.org.name}</h3>
                <p className="text-sm text-muted-foreground">{t('joinOrganization.hasInvitedYou')}</p>
              </div>

              <div className="rounded-md border p-4">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium">{t('auth.email')}</p>
                  <p className="text-sm text-muted-foreground">{joinRequest?.email}</p>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-between gap-4">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleDecline}
                disabled={isAccepting || isDeclining}
              >
                {isDeclining ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('joinOrganization.declining')}
                  </>
                ) : (
                  <>
                    <XCircle className="mr-2 h-4 w-4" />
                    {t('joinOrganization.decline')}
                  </>
                )}
              </Button>
              <Button className="flex-1" onClick={handleAccept} disabled={isAccepting || isDeclining}>
                {isAccepting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('joinOrganization.accepting')}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    {t('joinOrganization.accept')}
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  )
}

// Main wrapper component that provides I18n context
export default function JoinOrganizationView({ dictionary, ...props }: JoinOrganizationViewProps) {
  return (
    <I18nProvider dictionary={dictionary}>
      <JoinOrganizationViewInner {...props} dictionary={dictionary} />
    </I18nProvider>
  )
}

function NotAValidInvitationInner() {
  const { t } = useTranslation()

  return (
    <div className="relative min-h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0">
      <AuthLayoutLeft>
        <blockquote className="space-y-2">
          <p className="text-lg">
            &ldquo;{t('joinOrganization.collaborationQuote')}&rdquo;
          </p>
          <footer className="text-sm">{t('joinOrganization.collaborationTeam')}</footer>
        </blockquote>
      </AuthLayoutLeft>
      <div className="flex h-full items-center justify-center p-4 lg:p-8 bg-background relative">
        <div className="absolute top-4 right-4 z-50">
          <LanguageSwitcher />
        </div>
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[400px]">
          <Card className="w-full">
            <CardHeader>
              <CardTitle className="text-2xl font-semibold">{t('joinOrganization.invalidInvitation')}</CardTitle>
              <CardDescription>{t('joinOrganization.invitationInvalidOrExpired')}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center py-8">
              <XCircle className="h-16 w-16 text-destructive mb-4" />
              <p className="text-center">
                {t('joinOrganization.contactAdministrator')}
              </p>
            </CardContent>
            <CardFooter className="flex flex-col space-y-3 w-full">
              <Button className="w-full" asChild>
                <Link href="/dashboard/overview">{t('joinOrganization.goToDashboard')}</Link>
              </Button>
              <Button 
                onClick={() => signOut({ callbackUrl: '/auth/sign-in' })}
                variant="outline"
                className="w-full"
              >
                {t('joinOrganization.signOut')}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  )
}

export const NotAValidInvitation = () => {
  return (
    <I18nProvider>
      <NotAValidInvitationInner />
    </I18nProvider>
  )
}