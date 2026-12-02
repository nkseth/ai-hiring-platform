"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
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

interface JobCardProps {
  job: PublicJobs
}

export function JobCard({ job }: JobCardProps) {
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
      "h-full flex flex-col transition-all duration-200 hover:shadow-lg hover:shadow-primary/5 border group",
      isExpired && "opacity-75"
    )}>
      <CardHeader className="pb-4 flex-shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <Link
              href={`/public/jobs/${encryptedId}`}
              className="block group-hover:text-primary transition-colors"
            >
              <h3 className="font-semibold text-lg leading-tight line-clamp-2 group-hover:underline min-h-[3.5rem]">
                {job.title}
              </h3>
            </Link>
          </div>
          <Badge className={getStatusColor(job.stage)} variant="outline">
            {job.stage || "Unknown"}
          </Badge>
        </div>
        
        {job.organization?.name && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <Building2 className="h-4 w-4 shrink-0" />
            <span className="font-medium truncate">{job.organization.name}</span>
          </div>
        )}
      </CardHeader>

      <CardContent className="flex-1 flex flex-col space-y-4">
        {/* Location */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4 shrink-0" />
          <span className="truncate">
            {job.location || "Remote"}
          </span>
        </div>

        {/* Job Type and Category */}
        <div className="flex flex-wrap gap-2">
          {job.jobType && (
            <div className="flex items-center gap-1">
              <Briefcase className="h-3 w-3 text-muted-foreground" />
              <Badge variant="secondary" className="text-xs">
                {job.jobType}
              </Badge>
            </div>
          )}
          {job.jobCategory && (
            <div className="flex items-center gap-1">
              <Tag className="h-3 w-3 text-muted-foreground" />
              <Badge variant="outline" className="text-xs">
                {job.jobCategory}
              </Badge>
            </div>
          )}
        </div>

        {/* Skills */}
        {skills.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-medium text-muted-foreground">Skills</div>
            <div className="flex flex-wrap gap-1">
              {skills.slice(0, 3).map((skill, index) => (
                <Badge key={index} variant="secondary" className="text-xs px-2 py-1">
                  {skill}
                </Badge>
              ))}
              {skills.length > 3 && (
                <Badge variant="secondary" className="text-xs px-2 py-1">
                  +{skills.length - 3} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Description Preview */}
        {job.description && (
          <div className="space-y-1 flex-1">
            <div className="text-xs font-medium text-muted-foreground">Description</div>
            <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
              {job.description}
            </p>
          </div>
        )}

        {/* Spacer to push dates and button to bottom */}
        <div className="flex-1" />

        {/* Dates */}
        <div className="space-y-2 text-xs text-muted-foreground flex-shrink-0">
          <div className="flex items-center gap-2">
            <Clock className="h-3 w-3" />
            <span>Posted {formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}</span>
          </div>
          
          {job.expiryDate && (
            <div className="flex items-center gap-2">
              <Calendar className="h-3 w-3" />
              <span className={isExpired ? "text-red-600 font-medium" : ""}>
                {isExpired ? "Expired" : "Expires"} {formatDistanceToNow(new Date(job.expiryDate), { addSuffix: true })}
              </span>
            </div>
          )}
          
          {job.joiningDate && (
            <div className="flex items-center gap-2">
              <Calendar className="h-3 w-3" />
              <span>Starts {new Date(job.joiningDate).toLocaleDateString()}</span>
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="pt-4 flex-shrink-0">
        <Button asChild className="w-full group/button">
          <Link href={`/public/jobs/${encryptedId}`}>
            <ExternalLink className="h-4 w-4 mr-2 group-hover/button:translate-x-0.5 transition-transform" />
            View Details
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
