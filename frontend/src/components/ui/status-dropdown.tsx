"use client"

import { Check, ChevronsUpDown } from "lucide-react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

interface StatusDropdownProps {
  id: number
  currentStatus: boolean
  updateFn: (id: number, data: any) => Promise<any>
  entityData: any
  entityName: string
}

export function StatusDropdown({ id, currentStatus, updateFn, entityData, entityName }: StatusDropdownProps) {
  const [open, setOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [status, setStatus] = useState(currentStatus)
  const router = useRouter()

  const statuses = [
    { value: true, label: "Active" },
    { value: false, label: "Inactive" },
  ]

  const handleStatusChange = async (newStatus: boolean) => {
    if (newStatus === status) return

    setIsLoading(true)
    try {
      await updateFn(id, {
        ...entityData,
        isActive: newStatus,
      })
      setStatus(newStatus)
      toast.success(`${entityName} ${newStatus ? "activated" : "deactivated"} successfully`)
      router.refresh()
    } catch (error) {
      toast.error(`Failed to update ${entityName} status`)
      console.error(error)
    } finally {
      setIsLoading(false)
      setOpen(false)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={isLoading}
          className={cn(
            "w-[130px] justify-between",
            status
              ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100 hover:text-green-800"
              : "bg-red-50 text-red-700 border-red-200 hover:bg-red-100 hover:text-red-800",
          )}
        >
          {status ? "Active" : "Inactive"}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[130px] p-0">
        <Command>
          <CommandInput placeholder="Change status..." className="h-9" />
          <CommandList>
            <CommandEmpty>No status found.</CommandEmpty>
            <CommandGroup>
              {statuses.map((statusOption) => (
                <CommandItem
                  key={String(statusOption.value)}
                  value={String(statusOption.value)}
                  onSelect={() => handleStatusChange(statusOption.value)}
                >
                  <Check className={cn("mr-2 h-4 w-4", status === statusOption.value ? "opacity-100" : "opacity-0")} />
                  {statusOption.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

// Before


// After - Remove or implement proper logging
// Consider using a logging service instead
