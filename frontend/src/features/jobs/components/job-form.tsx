"use client"

import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createJob, generateJobDescription, updateJob } from "@/lib/actions/job"
import {
  EDUCATION_LEVEL_OPTIONS,
  type Job,
  JOB_CATEGORY_OPTIONS,
  JOB_INDUSTRY_OPTIONS,
  JOB_TYPE_OPTIONS,
} from "@/types/job"
import { zodResolver } from "@hookform/resolvers/zod"
import { CalendarIcon, Loader2, Sparkles } from "lucide-react"
import { useLocaleRouter } from "@/hooks/use-locale-router"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { formatDate } from "@/lib/format"
import { HTMLEditor } from "@/components/html-editor"
import { useAuthStore } from "@/store/auth-store"

const formSchema = z
  .object({
    title: z.string().min(2, {
      message: "Job title must be at least 2 characters.",
    }),
    description: z.string().min(10, {
      message: "Description must be at least 10 characters.",
    }),
    location: z.string().min(2, {
      message: "Location must be at least 2 characters.",
    }),
    salaryMin: z.coerce.number().min(0, {
      message: "Minimum salary must be a positive number.",
    }),
    salaryMax: z.coerce.number().min(0, {
      message: "Maximum salary must be a positive number.",
    }),
    type: z.string().min(1, {
      message: "Job type is required.",
    }),
    skills: z.array(z.string()).min(1, {
      message: "At least one skill is required.",
    }),
    maxEducation: z.coerce.number().min(1).max(5),
    joiningDate: z.date(),
    expiryDate: z.date(),
    totalOpening: z.coerce.number().min(1, {
      message: "Total openings must be at least 1.",
    }),
    jobType: z.string().min(1, {
      message: "Job type is required.",
    }),
    jobCategory: z.string().min(1, {
      message: "Job category is required.",
    }),
    jobIndustry: z.string().min(1, {
      message: "Job industry is required.",
    }),
  })
  .refine((data) => data.salaryMax >= data.salaryMin, {
    message: "Maximum salary must be greater than or equal to minimum salary.",
    path: ["salaryMax"],
  })

export default function JobForm({
  initialData,
  pageTitle,
}: {
  initialData: Job | null
  pageTitle: string
}) {
  const router = useLocaleRouter()
  const [skillInput, setSkillInput] = useState("")
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false)
  const { organization } = useAuthStore()
  const defaultValues = {
    title: initialData?.title || "",
    description: initialData?.description || "",
    location: initialData?.location || "",
    salaryMin: initialData?.salaryMin || 0,
    salaryMax: initialData?.salaryMax || 0,
    type: initialData?.type || "FULL_TIME",
    skills: initialData?.skills || [],
    maxEducation: initialData?.maxEducation || 3,
    joiningDate: initialData?.joiningDate ? new Date(initialData.joiningDate) : new Date(),
    expiryDate: initialData?.expiryDate
      ? new Date(initialData.expiryDate)
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    totalOpening: initialData?.totalOpening || 1,
    jobType: initialData?.jobType || "FULL_TIME",
    jobCategory: initialData?.jobCategory || "ENGINEERING",
    jobIndustry: initialData?.jobIndustry || "TECHNOLOGY",
  }

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues,
  })

  const { isSubmitting } = form.formState

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const formattedValues = {
        ...values,
        joiningDate: formatDate(values.joiningDate),
        expiryDate: formatDate(values.expiryDate),
        organizationId: organization?.orgId,
      }
      console.log(formattedValues)
      if (initialData) {
        await updateJob(initialData.id, formattedValues)
        toast.success("Job updated successfully")
      } else {
        await createJob(formattedValues)
        toast.success("Job created successfully")
      }
      router.push("/dashboard/jobs")
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || "Something went wrong")
    }
  }

  const addSkill = () => {
    if (skillInput.trim() === "") return
    const currentSkills = form.getValues("skills")
    if (!currentSkills.includes(skillInput.trim())) {
      form.setValue("skills", [...currentSkills, skillInput.trim()])
    }
    setSkillInput("")
  }

  const removeSkill = (skill: string) => {
    const currentSkills = form.getValues("skills")
    form.setValue(
      "skills",
      currentSkills.filter((s) => s !== skill),
    )
  }

  const handleGenerateDescription = async () => {
    try {
      setIsGeneratingDescription(true)

      const jobTitle = form.getValues("title")
      const skills = form.getValues("skills").join(", ")
      const educationLevel =
        EDUCATION_LEVEL_OPTIONS.find((option) => Number(option.value) === form.getValues("maxEducation"))?.label ||
        ""
      const industry =
        JOB_INDUSTRY_OPTIONS.find((option) => option.value === form.getValues("jobIndustry"))?.label || ""

      if (!jobTitle) {
        toast.error("Please enter a job title first")
        return
      }

      if (skills.length === 0) {
        toast.error("Please add at least one skill")
        return
      }

      const response = await generateJobDescription({
        jobTitle,
        skills,
        education: educationLevel,
        company_industry: industry,
        jobLanguage: ""
      })
debugger
      // Format the response into HTML
      let htmlDescription = `<h1>${response.job_title || jobTitle}</h1>
<div class="job-summary">
  <h2>${response.job_summary_heading || "Job Summary"}</h2>
  <p>${response.job_summary || ""}</p>
</div>`

      if (response.responsibilities && response.responsibilities.length > 0) {
        htmlDescription += `
<div class="responsibilities">
  <h2>${response.responsibilities_heading || "Key Responsibilities"}</h2>
  <ul>
    ${response.responsibilities.map((item: string) => `<li>${item}</li>`).join("\n    ")}
  </ul>
</div>`
      }

      if (response.requirements && response.requirements.length > 0) {
        htmlDescription += `
<div class="requirements">
  <h2>${response.requirements_heading || "Requirements"}</h2>
  <ul>
    ${response.requirements.map((item: string) => `<li>${item}</li>`).join("\n    ")}
  </ul>
</div>`
      }

      if (response.preferred_qualifications && response.preferred_qualifications.length > 0) {
        htmlDescription += `
<div class="preferred-qualifications">
  <h2>${response.preferred_qualifications_heading || "Preferred Qualifications"}</h2>
  <ul>
    ${response.preferred_qualifications.map((item: string) => `<li>${item}</li>`).join("\n    ")}
  </ul>
</div>`
      }

      form.setValue("description", htmlDescription)
      toast.success("Job description generated successfully")
    } catch (error: any) {
      toast.error(error.message || "Failed to generate job description")
    } finally {
      setIsGeneratingDescription(false)
    }
  }

  return (
    <Card className="mx-auto w-full">
      <CardHeader>
        <CardTitle className="text-left text-2xl font-bold">{pageTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Job Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter job title" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter job location" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <FormField
                control={form.control}
                name="salaryMin"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Minimum Salary</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="Enter minimum salary" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="salaryMax"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Maximum Salary</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="Enter maximum salary" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <FormField
                control={form.control}
                name="jobType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Job Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select job type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {JOB_TYPE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="jobCategory"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {JOB_CATEGORY_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="jobIndustry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select industry" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {JOB_INDUSTRY_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <FormField
                control={form.control}
                name="maxEducation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Required Education</FormLabel>
                    <Select
                      onValueChange={(value) => field.onChange(Number.parseInt(value))}
                      defaultValue={field.value.toString()}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select education level" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {EDUCATION_LEVEL_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value.toString()}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="joiningDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Joining Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                          >
                            {field.value ? formatDate(field.value) : <span>Pick a date</span>}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="expiryDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Expiry Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button
                            variant={"outline"}
                            className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                          >
                            {field.value ? formatDate(field.value) : <span>Pick a date</span>}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="totalOpening"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total Openings</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="Enter number of openings" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="skills"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Skills Required</FormLabel>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {field.value.map((skill) => (
                      <Badge key={skill} variant="secondary" className="text-sm">
                        {skill}
                        <button
                          type="button"
                          className="ml-1 text-muted-foreground hover:text-foreground"
                          onClick={() => removeSkill(skill)}
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add a skill"
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          addSkill()
                        }
                      }}
                    />
                    <Button type="button" onClick={addSkill} variant="outline">
                      Add
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Job Description</FormLabel>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleGenerateDescription}
                      disabled={isGeneratingDescription}
                    >
                      {isGeneratingDescription ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="mr-2 h-4 w-4" />
                          Generate with AI
                        </>
                      )}
                    </Button>
                  </div>
                  <FormControl>
                    <HTMLEditor
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Write job description in HTML format..."
                      minHeight="300px"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" disabled={isSubmitting} className="w-full md:w-auto">
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {initialData ? "Updating..." : "Creating..."}
                </>
              ) : (
                <>{initialData ? "Update Job" : "Create Job"}</>
              )}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  )
}