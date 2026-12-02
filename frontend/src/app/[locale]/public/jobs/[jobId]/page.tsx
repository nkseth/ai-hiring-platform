// import { notFound } from "next/navigation"
// import { Badge } from "@/components/ui/badge"
// import { Button } from "@/components/ui/button"
// import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
// import { Separator } from "@/components/ui/separator"

// import type { PublicJobs } from "@/types/public-job"
// import { MapPin, Calendar, Building2, Clock, Briefcase, Tag, FileText, Send } from "lucide-react"
// import { formatDistanceToNow, format } from "date-fns"
// import { ResumeUploadDialog } from "@/features/(public)/jobs/components/resume-upload-dialog"
// import { getPublicJob } from "@/lib/actions/public/public-job"
// import { decryptJobId } from "@/lib/id-encoder"

// interface JobPageProps {
//   params: {
//     jobId: string
//   }
// }

// export default async function JobPage({ params }: JobPageProps) {
//   // Decrypt the job ID
//   const jobId = decryptJobId(params.jobId)

//   if (!jobId) {
//     notFound()
//   }

//   // Fetch job details
//   const response = await getPublicJob(jobId)
//   console.log(response)

//   if (!response.success || !response.data) {
//     notFound()
//   }

//   // API may return shape { job: {...} } or the job object directly
//   const raw = (response.data as any)
//   const job: PublicJobs = raw.job ? raw.job : raw



//   const isExpired = job.expiryDate ? new Date(job.expiryDate) < new Date() : false

//   return (
//     <div className="space-y-8">
//       {/* Header */}
//       <div>
//         <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
//           <div className="space-y-2">
//             <h1 className="text-3xl font-bold text-balance">{job.title}</h1>
//             <div className="flex items-center gap-4 text-muted-foreground">
//               {job.organization?.name && (
//                 <div className="flex items-center gap-2">
//                   <Building2 className="h-4 w-4" />
//                   <span className="font-medium">{job.organization.name}</span>
//                 </div>
//               )}
//               {job.location && (
//                 <div className="flex items-center gap-2">
//                   <MapPin className="h-4 w-4" />
//                   <span>{job.location}</span>
//                 </div>
//               )}
//             </div>
//           </div>

//           <div className="flex flex-col gap-2 md:items-end">
//             <Badge
//               variant={job.stage?.toLowerCase() === "active" ? "default" : "secondary"}
//             >
//               {job.stage || "Unknown"}
//             </Badge>
//             {job.expiryDate && (() => {
//               const d = new Date(job.expiryDate)
//               if (!isNaN(d.getTime())) {
//                 return (
//                   <div className="flex items-center gap-2 text-sm text-muted-foreground">
//                     <Calendar className="h-4 w-4" />
//                     <span className={isExpired ? "text-destructive" : ""}>
//                       Expires {formatDistanceToNow(d, { addSuffix: true })}
//                     </span>
//                   </div>
//                 )
//               }
//               return null
//             })()}
//           </div>
//         </div>
//       </div>

//       <div className="grid gap-8 md:grid-cols-3">
//         {/* Main Content */}
//         <div className="md:col-span-2 space-y-6">
//           {/* Job Description */}
//           {job.description && (
//             <Card>
//               <CardHeader>
//                 <CardTitle className="flex items-center gap-2">
//                   <FileText className="h-5 w-5" />
//                   Job Description
//                 </CardTitle>
//               </CardHeader>
//               <CardContent>
//                 <div 
//                   className="prose prose-sm max-w-none prose-headings:text-foreground prose-p:text-muted-foreground prose-strong:text-foreground prose-ul:text-muted-foreground prose-ol:text-muted-foreground prose-li:text-muted-foreground"
//                   dangerouslySetInnerHTML={{ __html: job.description }}
//                 />
//               </CardContent>
//             </Card>
//           )}

//           {/* Skills */}
//           {job.skills && job.skills.length > 0 && (
//             <Card>
//               <CardHeader>
//                 <CardTitle className="flex items-center gap-2">
//                   <Tag className="h-5 w-5" />
//                   Required Skills
//                 </CardTitle>
//               </CardHeader>
//               <CardContent>
//                 <div className="flex flex-wrap gap-2">
//                   {job.skills.map((skill, index) => (
//                     <Badge key={index} variant="secondary">
//                       {skill}
//                     </Badge>
//                   ))}
//                 </div>
//               </CardContent>
//             </Card>
//           )}
//         </div>

//         {/* Sidebar */}
//         <div className="space-y-6">
//           {/* Apply Button */}
//           <Card>
//             <CardHeader>
//               <CardTitle>Apply for this position</CardTitle>
//               <CardDescription>Submit your application and resume to be considered for this role.</CardDescription>
//             </CardHeader>
//             <CardContent>
//               <ResumeUploadDialog jobId={job.id} jobTitle={job.title} organizationId={job.organizationId}>
//                 <Button className="w-full" size="lg" disabled={isExpired}>
//                   <Send className="h-4 w-4 mr-2" />
//                   {isExpired ? "Position Expired" : "Apply Now"}
//                 </Button>
//               </ResumeUploadDialog>
//             </CardContent>
//           </Card>

//           {/* Job Details */}
//           <Card>
//             <CardHeader>
//               <CardTitle>Job Details</CardTitle>
//             </CardHeader>
//             <CardContent className="space-y-4">
//               {job.jobType && (
//                 <div className="flex items-center justify-between">
//                   <div className="flex items-center gap-2">
//                     <Briefcase className="h-4 w-4 text-muted-foreground" />
//                     <span className="text-sm font-medium">Job Type</span>
//                   </div>
//                   <Badge variant="outline">{job.jobType}</Badge>
//                 </div>
//               )}

//               {job.jobCategory && (
//                 <div className="flex items-center justify-between">
//                   <div className="flex items-center gap-2">
//                     <Tag className="h-4 w-4 text-muted-foreground" />
//                     <span className="text-sm font-medium">Category</span>
//                   </div>
//                   <Badge variant="outline">{job.jobCategory}</Badge>
//                 </div>
//               )}

//               {job.joiningDate && (() => {
//                 const jd = new Date(job.joiningDate)
//                 if (!isNaN(jd.getTime())) {
//                   return (
//                     <div className="flex items-center justify-between">
//                       <div className="flex items-center gap-2">
//                         <Calendar className="h-4 w-4 text-muted-foreground" />
//                         <span className="text-sm font-medium">Start Date</span>
//                       </div>
//                       <span className="text-sm text-muted-foreground">
//                         {format(jd, "MMM dd, yyyy")}
//                       </span>
//                     </div>
//                   )
//                 }
//                 return null
//               })()}

//               <Separator />

//               <div className="flex items-center justify-between">
//                 <div className="flex items-center gap-2">
//                   <Clock className="h-4 w-4 text-muted-foreground" />
//                   <span className="text-sm font-medium">Posted</span>
//                 </div>
//                 <span className="text-sm text-muted-foreground">
//                   {(() => {
//                     const createdAtDate = job.createdAt ? new Date(job.createdAt) : null
//                     if (createdAtDate && !isNaN(createdAtDate.getTime())) {
//                       return formatDistanceToNow(createdAtDate, { addSuffix: true })
//                     }
//                     return "Unknown"
//                   })()}
//                 </span>
//               </div>
//             </CardContent>
//           </Card>
//         </div>
//       </div>
//     </div>
//   )
// }
