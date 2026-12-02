"use client"

import type React from "react"
import { useLocaleRouter } from '@/hooks/use-locale-router';

import { AlertModal } from "@/components/modal/alert-modal"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { deleteOrganization } from "@/lib/actions/all-organization"
import { Edit, MoreVertical, Trash, Eye } from "lucide-react"

import { useState } from "react"
import { toast } from "sonner"

interface CellActionProps {
  data: any
}

export const CellAction: React.FC<CellActionProps> = ({ data }) => {
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const router = useLocaleRouter()

  const onConfirm = async () => {
    try {
      setLoading(true)
      await deleteOrganization(data.id)
      toast.success("Organization deleted successfully")
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || "Something went wrong")
    } finally {
      setLoading(false)
      setOpen(false)
    }
  }

  return (
    <>
      <AlertModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onConfirm={onConfirm}
        loading={loading}
        title="Delete Organization"
        description="Are you sure you want to delete this organization? This action cannot be undone."
      />
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-8 w-8 p-0">
            <span className="sr-only">Open menu</span>
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>

          <DropdownMenuItem onClick={() => router.push(`/dashboard/organizations/${data.id}/view`)}>
            <Eye className="mr-2 h-4 w-4" /> View
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => router.push(`/dashboard/organizations/${data.id}`)}>
            <Edit className="mr-2 h-4 w-4" /> Edit
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={() => setOpen(true)} className="text-destructive">
            <Trash className="mr-2 h-4 w-4" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
