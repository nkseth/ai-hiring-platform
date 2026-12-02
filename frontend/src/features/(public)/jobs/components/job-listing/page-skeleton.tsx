"use client"

import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { Grid3X3, List, Table } from "lucide-react"

export function PageSkeleton() {
  return (
    <div className="w-full max-w-full space-y-6 overflow-x-hidden">
      {/* Header with Search and Controls */}
      <div className="flex flex-col gap-4 w-full">
        {/* Search and View Toggle Row */}
        <div className="flex flex-col lg:flex-row gap-4 w-full items-start lg:items-center">
          {/* Search Input */}
          <div className="relative flex-1 min-w-0 order-2 lg:order-1">
            <Skeleton className="h-10 w-full" />
          </div>
          
          {/* Controls Row */}
          <div className="flex items-center justify-between lg:justify-end gap-4 w-full lg:w-auto order-1 lg:order-2">
            {/* Refresh Button */}
            <Skeleton className="h-9 w-20" />
            
            {/* View Mode Toggle */}
            <div className="flex rounded-md border bg-background">
              <Button
                variant="ghost"
                size="sm"
                className="rounded-r-none border-r-0"
                disabled
              >
                <Grid3X3 className="h-4 w-4" />
                <span className="hidden sm:ml-2 sm:inline">Grid</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="sm:rounded-l-none md:rounded-none"
                disabled
              >
                <List className="h-4 w-4" />
                <span className="hidden sm:ml-2 sm:inline">List</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="rounded-l-none hidden md:flex"
                disabled
              >
                <Table className="h-4 w-4" />
                <span className="hidden sm:ml-2 sm:inline">Table</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Filters Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full">
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>

        {/* Clear Filters Button */}
        <div className="flex justify-end">
          <Skeleton className="h-9 w-24" />
        </div>
      </div>

      {/* Error Banner Skeleton */}
      <Skeleton className="h-16 w-full" />

      {/* Results Summary Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
        <Skeleton className="h-4 w-40" />
        <div className="flex items-center gap-2 justify-center sm:justify-end">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-16" />
        </div>
      </div>

      {/* Job Items Skeleton */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 auto-rows-fr">
        {Array.from({ length: 12 }, (_, i) => (
          <Card key={i} className="h-full">
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-6 w-3/4" />
                </div>
                <Skeleton className="h-6 w-16" />
              </div>
              
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-32" />
              </div>

              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-24" />
              </div>

              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-16" />
              </div>

              <div className="space-y-2">
                <Skeleton className="h-3 w-12" />
                <div className="flex flex-wrap gap-1">
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-5 w-20" />
                  <Skeleton className="h-5 w-14" />
                </div>
              </div>

              <div className="space-y-1">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-3 w-3" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-3 w-3" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>

              <Skeleton className="h-10 w-full" />
            </div>
          </Card>
        ))}
      </div>

      {/* Pagination Skeleton */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 w-full">
        <Skeleton className="h-4 w-24" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-10" />
          <Skeleton className="h-9 w-20" />
          <div className="hidden sm:flex items-center gap-1">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-9 w-10" />
            ))}
          </div>
          <Skeleton className="h-9 w-16" />
          <Skeleton className="h-9 w-10" />
        </div>
      </div>
    </div>
  )
}
