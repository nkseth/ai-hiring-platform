"use client"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Plus } from "lucide-react"
import { useState, useTransition, useEffect } from "react"
import { linkQuestionnairesToJob, getQuestionnaires } from "@/lib/actions/questionare"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { Questionnaire } from "@/types/questionnaire"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"

interface LinkQuestionnaireDialogProps {
  jobId: number
}

export function LinkQuestionnaireDialog({ jobId }: LinkQuestionnaireDialogProps) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [isLoading, setIsLoading] = useState(false)
  const [questionnaires, setQuestionnaires] = useState<Questionnaire[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const router = useRouter()

  // Fetch available questionnaires when dialog opens
  useEffect(() => {
    if (open) {
      setIsLoading(true)
      getQuestionnaires({ isActive: true, pageSize: 100 })
        .then((result) => {
          if (result.success && result.data) {
            setQuestionnaires(result.data)
          }
        })
        .finally(() => setIsLoading(false))
    }
  }, [open])

  // Get unique categories for filtering
  const categories = Array.from(
    new Set(questionnaires.map((q) => q.category).filter(Boolean))
  ) as string[]

  // Filter questionnaires based on search and filters
  const filteredQuestionnaires = questionnaires.filter((q) => {
    const matchesSearch = q.question.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = typeFilter === "all" || q.questionType === typeFilter
    const matchesCategory = categoryFilter === "all" || q.category === categoryFilter
    return matchesSearch && matchesType && matchesCategory
  })

  const toggleQuestion = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  const handleLink = () => {
    if (selectedIds.length === 0) {
      toast.error("Please select at least one question")
      return
    }

    startTransition(async () => {
      try {
        const result = await linkQuestionnairesToJob(jobId, {
          questionnaireIds: selectedIds,
          isRequired: true,
        })

        if (result.success) {
          toast.success(`${selectedIds.length} question(s) linked successfully`)
          setOpen(false)
          setSelectedIds([])
          setSearchTerm("")
          setTypeFilter("all")
          setCategoryFilter("all")
          router.refresh()
        } else {
          toast.error(result.error || "Failed to link questions")
        }
      } catch (error) {
        toast.error("An error occurred")
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Link Questions
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Link Questions to Job</DialogTitle>
          <DialogDescription>
            Select questions from your question bank to add to this job
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search and Filters */}
          <div className="grid grid-cols-3 gap-2">
            <Input
              placeholder="Search questions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="col-span-3"
            />
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="TEXT">Text</SelectItem>
                <SelectItem value="NUMBER">Number</SelectItem>
                <SelectItem value="BOOLEAN">Yes/No</SelectItem>
                <SelectItem value="DATE">Date</SelectItem>
                <SelectItem value="SINGLE_CHOICE">Single Choice</SelectItem>
                <SelectItem value="MULTIPLE_CHOICE">Multiple Choice</SelectItem>
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="text-sm text-muted-foreground flex items-center">
              {selectedIds.length} selected
            </div>
          </div>

          {/* Questions List */}
          <ScrollArea className="h-[400px] rounded-md border p-4">
            {isLoading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : filteredQuestionnaires.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                No questions found. Try adjusting your filters.
              </div>
            ) : (
              <div className="space-y-2">
                {filteredQuestionnaires.map((q) => (
                  <div
                    key={q.id}
                    className="flex items-start gap-3 p-3 rounded-lg border hover:bg-accent cursor-pointer"
                    onClick={() => toggleQuestion(q.id)}
                  >
                    <Checkbox
                      checked={selectedIds.includes(q.id)}
                      onCheckedChange={() => toggleQuestion(q.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-medium leading-none">{q.question}</p>
                      <div className="flex gap-2 items-center">
                        <Badge variant="outline" className="text-xs">
                          {q.questionType}
                        </Badge>
                        {q.category && (
                          <Badge variant="secondary" className="text-xs">
                            {q.category}
                          </Badge>
                        )}
                        {q.weightage && q.weightage > 1 && (
                          <span className="text-xs text-muted-foreground">
                            Weightage: {q.weightage}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleLink} disabled={isPending || selectedIds.length === 0}>
            {isPending ? "Linking..." : `Link ${selectedIds.length} Question(s)`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
