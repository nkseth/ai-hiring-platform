"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { PublicJobs } from "@/types/public-job"
import { encryptJobId } from "@/lib/id-encoder"
import { formatDistanceToNow } from "date-fns"
import { 
  MapPin, 
  Building2, 
  Calendar, 
  Clock, 
  ExternalLink,
  Briefcase,
  Tag
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

interface JobListItemProps {
  job: PublicJobs
}

export function JobListItem({ job }: JobListItemProps) {
  const encryptedId = encryptJobId(job.id)
  const isExpired = job.expiryDate ? new Date(job.expiryDate) < new Date() : false
  const skills = Array.isArray(job?.skills) ? job.skills : Array.isArray((job?.skills as any)?.skills) ? (job.skills as any).skills : []
  
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "active":
        return "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-400"
      case "draft":
        return "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/20 dark:text-gray-400"
      case "closed":
        return "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400"
      case "paused":
        return "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/20 dark:text-gray-400"
    }
  }

  return (
    <Card className={cn(
      "transition-all duration-200 hover:shadow-md hover:shadow-primary/5 border group",
      isExpired && "opacity-75"
    )}>
      <CardContent className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          {/* Main Content */}
          <div className="flex-1 space-y-3">
            {/* Title and Company */}
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-4">
                <Link
                  href={`/public/jobs/${encryptedId}`}
                  className="block group-hover:text-primary transition-colors flex-1"
                >
                  <h3 className="font-semibold text-xl leading-tight group-hover:underline">
                    {job.title}
                  </h3>
                </Link>
                <Badge className={getStatusColor(job.stage)} variant="outline">
                  {job.stage || "Unknown"}
                </Badge>
              </div>
              
              {job.organization?.name && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Building2 className="h-4 w-4 shrink-0" />
                  <span className="font-medium">{job.organization.name}</span>
                </div>
              )}
            </div>

            {/* Job Details Row */}
            <div className="flex flex-wrap items-center gap-4 text-sm">
              {/* Location */}
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="h-4 w-4 shrink-0" />
                <span>{job.location || "Remote"}</span>
              </div>

              {/* Job Type */}
              {job.jobType && (
                <div className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-muted-foreground shrink-0" />
                  <Badge variant="secondary" className="text-xs">
                    {job.jobType}
                  </Badge>
                </div>
              )}

              {/* Category */}
              {job.jobCategory && (
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-muted-foreground shrink-0" />
                  <Badge variant="outline" className="text-xs">
                    {job.jobCategory}
                  </Badge>
                </div>
              )}
            </div>

            {/* Skills */}
            {skills.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {skills.slice(0, 6).map((skill, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {skill}
                  </Badge>
                ))}
                {skills.length > 6 && (
                  <Badge variant="secondary" className="text-xs">
                    +{skills.length - 6} more
                  </Badge>
                )}
              </div>
            )}

            {/* Description */}
            {job.description && (
              <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                {job.description}
              </p>
            )}

            {/* Dates */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                <span>Posted {formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}</span>
              </div>
              
              {job.expiryDate && (
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  <span className={isExpired ? "text-red-600 font-medium" : ""}>
                    {isExpired ? "Expired" : "Expires"} {formatDistanceToNow(new Date(job.expiryDate), { addSuffix: true })}
                  </span>
                </div>
              )}
              
              {job.joiningDate && (
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  <span>Starts {new Date(job.joiningDate).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Button */}
          <div className="flex lg:flex-col lg:items-end lg:justify-start gap-2 lg:shrink-0">
            <Button asChild className="lg:w-auto group/button">
              <Link href={`/public/jobs/${encryptedId}`}>
                <ExternalLink className="h-4 w-4 mr-2 group-hover/button:translate-x-0.5 transition-transform" />
                View Details
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
