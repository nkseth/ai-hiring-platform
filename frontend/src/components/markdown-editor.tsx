"use client"
import ReactMarkdown from "react-markdown"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"

interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  minHeight?: string
}

export function MarkdownEditor({
  value,
  onChange,
  placeholder = "Write in markdown...",
  className = "",
  minHeight = "200px",
}: MarkdownEditorProps) {
  return (
    <Tabs defaultValue="write" className="w-full">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="write">Write</TabsTrigger>
        <TabsTrigger value="preview">Preview</TabsTrigger>
      </TabsList>
      <TabsContent value="write" className="mt-2">
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`font-mono ${className}`}
          style={{ minHeight }}
        />
      </TabsContent>
      <TabsContent value="preview" className="mt-2">
        <div
          className={`prose dark:prose-invert max-w-none border rounded-md p-4 overflow-auto ${className}`}
          style={{ minHeight }}
        >
          {value ? <ReactMarkdown>{value}</ReactMarkdown> : <p className="text-muted-foreground">Nothing to preview</p>}
        </div>
      </TabsContent>
    </Tabs>
  )
}
