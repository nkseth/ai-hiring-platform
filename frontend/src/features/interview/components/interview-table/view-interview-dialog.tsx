'use client'

import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Video, Link as LinkIcon } from 'lucide-react'
import Image from 'next/image'
import { Interview } from '@/types/interview'

interface ViewInterviewDialogProps {
  interview: Interview | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ViewInterviewDialog({
  interview,
  open,
  onOpenChange
}: ViewInterviewDialogProps) {
  if (!interview) return null

  // Helper functions
  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    return {
      date: date.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric',
        month: 'long', 
        day: 'numeric' 
      }),
      time: date.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      })
    }
  }

  const getStatusBadgeVariant = (status: string) => {
    switch (status.toUpperCase()) {
      case 'SCHEDULED':
        return 'default' as const
      case 'IN_PROGRESS':
        return 'secondary' as const
      case 'COMPLETED':
        return 'outline' as const
      case 'CANCELLED':
        return 'destructive' as const
      case 'NO_SHOW':
        return 'destructive' as const
      case 'RESCHEDULED':
        return 'secondary' as const
      default:
        return 'outline' as const
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'google':
        return (
          <Image
            src="/icons/google-meet.svg"
            alt="Google Meet"
            width={24}
            height={24}
          />
        )
      case 'microsoft':
        return (
          <Image
            src="/icons/microsoft-teams.svg"
            alt="Microsoft Teams"
            width={24}
            height={24}
          />
        )
      default:
        return <LinkIcon className="h-6 w-6" />
    }
  }

  const getTypeName = (type: string) => {
    switch (type) {
      case 'google':
        return 'Google Meet'
      case 'microsoft':
        return 'Microsoft Teams'
      default:
        return 'Manual'
    }
  }

  const handleJoinMeeting = () => {
    if (interview.metadata?.meetLink) {
      window.open(interview.metadata.meetLink, '_blank')
    }
  }

  const { date, time } = formatDateTime(interview.metadata?.scheduledDateTime || interview.scheduledDateTime || '')
  const candidateName = interview.metadata?.candidateName || interview.candidateName || 'Unknown Candidate'
  const candidateEmail = interview.metadata?.candidateEmail || interview.candidateEmail
  const duration = interview.metadata?.duration || 60
  const timezone = interview.metadata?.timezone || interview.timezone
  const organizationName = interview.metadata?.organizationName
  const description = interview.metadata?.description
  const meetLink = interview.metadata?.meetLink
  const participantEmails = interview.metadata?.participantEmails || interview.participantEmails || []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="text-xl">{getTypeIcon(interview.interviewType)}</div>
            {interview.metadata?.title || 'Interview Session'}
          </DialogTitle>
          <DialogDescription>
            Interview details and information
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Status and Type */}
          <div className="flex items-center gap-2">
            <Badge variant={getStatusBadgeVariant(interview.status)}>
              {interview.status}
            </Badge>
            <Badge variant="outline">
              {interview.metadata?.interviewType || interview.interviewType}
            </Badge>
            <Badge variant="outline">
              {getTypeName(interview.interviewType)}
            </Badge>
          </div>

          {/* Interview Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Candidate</label>
                <p className="text-sm">{candidateName}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Email</label>
                <p className="text-sm">{candidateEmail}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Duration</label>
                <p className="text-sm">{duration} minutes</p>
              </div>
            </div>
            
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Date & Time</label>
                <p className="text-sm">{date} at {time}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Timezone</label>
                <p className="text-sm">{timezone}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Organization</label>
                <p className="text-sm">{organizationName}</p>
              </div>
            </div>
          </div>

          {/* Description */}
          {description && (
            <div>
              <label className="text-sm font-medium text-muted-foreground">Description</label>
              <p className="text-sm mt-1 p-3 bg-muted rounded-lg">
                {description}
              </p>
            </div>
          )}

          {/* Meeting Link */}
          {meetLink && (
            <div>
              <label className="text-sm font-medium text-muted-foreground">Meeting Link</label>
              <div className="flex items-center gap-2 mt-1">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleJoinMeeting}
                  className="flex items-center gap-2"
                >
                  <Video className="h-4 w-4" />
                  Join Meeting
                </Button>
              </div>
            </div>
          )}

          {/* Participants */}
          {participantEmails.length > 0 && (
            <div>
              <label className="text-sm font-medium text-muted-foreground">Participants</label>
              <div className="mt-1 space-y-1">
                {participantEmails.map((email, index) => (
                  <p key={index} className="text-sm">{email}</p>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end pt-4 border-t">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
