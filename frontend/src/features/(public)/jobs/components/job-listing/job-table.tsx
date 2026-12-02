"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Skeleton } from "@/components/ui/skeleton"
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

interface JobTableProps {
  jobs: PublicJobs[]
}

export function JobTable({ jobs }: JobTableProps) {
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
    <Card className="w-full">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b">
                <TableHead className="w-[300px] min-w-[250px]">Job Title</TableHead>
                <TableHead className="w-[200px] min-w-[150px]">Company</TableHead>
                <TableHead className="w-[150px] min-w-[120px]">Location</TableHead>
                <TableHead className="w-[120px] min-w-[100px]">Type</TableHead>
                <TableHead className="w-[120px] min-w-[100px]">Category</TableHead>
                <TableHead className="w-[250px] min-w-[200px] hidden lg:table-cell">Skills</TableHead>
                <TableHead className="w-[100px] min-w-[80px]">Status</TableHead>
                <TableHead className="w-[150px] min-w-[120px] hidden md:table-cell">Posted</TableHead>
                <TableHead className="w-[120px] min-w-[100px]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.map((job) => {
                const encryptedId = encryptJobId(job.id)
                const isExpired = job.expiryDate ? new Date(job.expiryDate) < new Date() : false
                const skills = Array.isArray(job?.skills) ? job.skills : Array.isArray((job?.skills as any)?.skills) ? (job.skills as any).skills : []
                
                return (
                  <TableRow 
                    key={job.id} 
                    className={cn(
                      "border-b hover:bg-muted/50 transition-colors",
                      isExpired && "opacity-75"
                    )}
                  >
                    {/* Job Title */}
                    <TableCell className="py-4">
                      <div className="space-y-1">
                        <Link
                          href={`/public/jobs/${encryptedId}`}
                          className="font-semibold text-sm hover:text-primary hover:underline line-clamp-2 leading-tight"
                        >
                          {job.title}
                        </Link>
                      </div>
                    </TableCell>

                    {/* Company */}
                    <TableCell className="py-4">
                      {job.organization?.name && (
                        <div className="flex items-center gap-1">
                          <Building2 className="h-3 w-3 text-muted-foreground shrink-0" />
                          <span className="text-sm font-medium truncate">{job.organization.name}</span>
                        </div>
                      )}
                    </TableCell>

                    {/* Location */}
                    <TableCell className="py-4">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
                        <span className="text-sm truncate">{job.location || "Remote"}</span>
                      </div>
                    </TableCell>

                    {/* Job Type */}
                    <TableCell className="py-4">
                      {job.jobType && (
                        <div className="flex items-center gap-1">
                          <Briefcase className="h-3 w-3 text-muted-foreground shrink-0" />
                          <Badge variant="secondary" className="text-xs">
                            {job.jobType}
                          </Badge>
                        </div>
                      )}
                    </TableCell>

                    {/* Category */}
                    <TableCell className="py-4">
                      {job.jobCategory && (
                        <div className="flex items-center gap-1">
                          <Tag className="h-3 w-3 text-muted-foreground shrink-0" />
                          <Badge variant="outline" className="text-xs">
                            {job.jobCategory}
                          </Badge>
                        </div>
                      )}
                    </TableCell>

                    {/* Skills */}
                    <TableCell className="py-4 hidden lg:table-cell">
                      {skills.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {skills.slice(0, 3).map((skill, index) => (
                            <Badge key={index} variant="secondary" className="text-xs">
                              {skill}
                            </Badge>
                          ))}
                          {skills.length > 3 && (
                            <Badge variant="secondary" className="text-xs">
                              +{skills.length - 3}
                            </Badge>
                          )}
                        </div>
                      )}
                    </TableCell>

                    {/* Status */}
                    <TableCell className="py-4">
                      <Badge className={getStatusColor(job.stage)} variant="outline">
                        {job.stage || "Unknown"}
                      </Badge>
                    </TableCell>

                    {/* Posted Date */}
                    <TableCell className="py-4 hidden md:table-cell">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                        {job.expiryDate && (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            <span className={cn(
                              "text-xs",
                              isExpired ? "text-red-600 font-medium" : "text-muted-foreground"
                            )}>
                              {isExpired ? "Expired" : "Expires"} {formatDistanceToNow(new Date(job.expiryDate), { addSuffix: true })}
                            </span>
                          </div>
                        )}
                      </div>
                    </TableCell>

                    {/* Action */}
                    <TableCell className="py-4">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/public/jobs/${encryptedId}`}>
                          <ExternalLink className="h-3 w-3 mr-1" />
                          View
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}

// Table skeleton for loading state
export function JobTableSkeleton({ itemCount = 10 }: { itemCount?: number }) {
  return (
    <Card className="w-full">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b">
                <TableHead className="w-[300px] min-w-[250px]">Job Title</TableHead>
                <TableHead className="w-[200px] min-w-[150px]">Company</TableHead>
                <TableHead className="w-[150px] min-w-[120px]">Location</TableHead>
                <TableHead className="w-[120px] min-w-[100px]">Type</TableHead>
                <TableHead className="w-[120px] min-w-[100px]">Category</TableHead>
                <TableHead className="w-[250px] min-w-[200px] hidden lg:table-cell">Skills</TableHead>
                <TableHead className="w-[100px] min-w-[80px]">Status</TableHead>
                <TableHead className="w-[150px] min-w-[120px] hidden md:table-cell">Posted</TableHead>
                <TableHead className="w-[120px] min-w-[100px]">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: itemCount }, (_, i) => (
                <TableRow key={i} className="border-b">
                  <TableCell className="py-4">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-3 w-3/4" />
                    </div>
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-4 w-32" />
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-4 w-24" />
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-6 w-20" />
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-6 w-16" />
                  </TableCell>
                  <TableCell className="py-4 hidden lg:table-cell">
                    <div className="flex gap-1">
                      <Skeleton className="h-5 w-16" />
                      <Skeleton className="h-5 w-20" />
                      <Skeleton className="h-5 w-14" />
                    </div>
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-6 w-16" />
                  </TableCell>
                  <TableCell className="py-4 hidden md:table-cell">
                    <div className="space-y-1">
                      <Skeleton className="h-3 w-24" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-8 w-16" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}
