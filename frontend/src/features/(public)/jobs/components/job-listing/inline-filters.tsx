"use client"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Search, MapPin, Briefcase, Tag, X, Calendar as CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import type { DateRange } from "react-day-picker"
import { useMemo, useCallback, useState, useEffect } from "react"
import { MetadataCombobox } from "@/components/ui/combobox/metadata-combobox"
import { LocationCombobox } from "@/components/ui/combobox/location-combobox"
import { fetchJobTypes, fetchJobCategories } from "@/lib/actions/metadata"
import { getCountries, getStates, getCities } from "@/lib/actions/location"

interface InlineFiltersProps {
  filters: {
    search: string
    location: string
    jobType: string
    jobCategory: string
    expiryDateFrom?: string
    expiryDateTo?: string
  }
  onFilterChange: (key: string, value: string) => void
  onClearAll: () => void
  activeFiltersCount: number
}

interface LocationOption {
  id: number
  name: string
  iso2?: string
}

export function InlineFilters({
  filters,
  onFilterChange,
  onClearAll,
  activeFiltersCount
}: InlineFiltersProps) {
  // State for location selection
  const [selectedCountry, setSelectedCountry] = useState<LocationOption | null>(null)
  const [selectedState, setSelectedState] = useState<LocationOption | null>(null)

  // Initialize location selections if filters already have values
  useEffect(() => {
    if (filters.location && !selectedCountry) {
      // This is a simplified initialization - in a real app you might want to parse the location string
      // and set the proper country/state/city selections
    }
  }, [filters.location, selectedCountry])

  // Memoized filter handlers for better performance
  const handleSelectChange = useCallback((key: string, value: string) => {
    // Convert "all" back to empty string for the API
    const apiValue = value === "all" ? "" : value
    onFilterChange(key, apiValue)
  }, [onFilterChange])

  const handleLocationChange = useCallback((location: string) => {
    onFilterChange("location", location)
  }, [onFilterChange])

  const handleCountryChange = useCallback((country: LocationOption | null) => {
    setSelectedCountry(country)
    setSelectedState(null)
    if (country) {
      handleLocationChange(country.name)
    } else {
      handleLocationChange("")
    }
  }, [handleLocationChange])

  const handleStateChange = useCallback((state: LocationOption | null) => {
    setSelectedState(state)
    if (state && selectedCountry) {
      handleLocationChange(`${state.name}, ${selectedCountry.name}`)
    } else if (selectedCountry) {
      handleLocationChange(selectedCountry.name)
    }
  }, [selectedCountry, handleLocationChange])

  const handleCityChange = useCallback((cityName: string) => {
    if (cityName && selectedState && selectedCountry) {
      handleLocationChange(`${cityName}, ${selectedState.name}, ${selectedCountry.name}`)
    } else if (selectedState && selectedCountry) {
      handleLocationChange(`${selectedState.name}, ${selectedCountry.name}`)
    } else if (selectedCountry) {
      handleLocationChange(selectedCountry.name)
    }
  }, [selectedCountry, selectedState, handleLocationChange])

  const fetchStatesForCountry = useCallback(async () => {
    if (!selectedCountry) return { data: [] }
    return getStates(selectedCountry.iso2 || '')
  }, [selectedCountry])

  const fetchCitiesForState = useCallback(async () => {
    if (!selectedCountry?.iso2 || !selectedState?.iso2) return { data: [] }
    return getCities(selectedCountry.iso2, selectedState.iso2)
  }, [selectedCountry, selectedState])

  const handleDateRangeChange = useCallback((range: DateRange | undefined) => {
    if (range?.from) {
      onFilterChange("expiryDateFrom", range.from.toISOString().split('T')[0])
    } else {
      onFilterChange("expiryDateFrom", "")
    }
    
    if (range?.to) {
      onFilterChange("expiryDateTo", range.to.toISOString().split('T')[0])
    } else {
      onFilterChange("expiryDateTo", "")
    }
  }, [onFilterChange])

  // Memoized computed values
  const getDateRangeDisplay = useMemo(() => {
    const from = filters.expiryDateFrom ? new Date(filters.expiryDateFrom) : undefined
    const to = filters.expiryDateTo ? new Date(filters.expiryDateTo) : undefined
    
    if (from && to) {
      return `${format(from, "MMM dd")} - ${format(to, "MMM dd")}`
    } else if (from) {
      return `From ${format(from, "MMM dd")}`
    } else if (to) {
      return `Until ${format(to, "MMM dd")}`
    }
    return "Select date range"
  }, [filters.expiryDateFrom, filters.expiryDateTo])

  const currentDateRange: DateRange | undefined = useMemo(() => ({
    from: filters.expiryDateFrom ? new Date(filters.expiryDateFrom) : undefined,
    to: filters.expiryDateTo ? new Date(filters.expiryDateTo) : undefined,
  }), [filters.expiryDateFrom, filters.expiryDateTo])

  return (
    <div className="space-y-4 w-full max-w-full overflow-x-hidden">
      {/* Filter Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full">
        {/* Location - Three-part location selection */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4" />
            Location
          </Label>
          <div className="space-y-2">
            {/* Country */}
            <LocationCombobox
              value={selectedCountry?.name || ""}
              onValueChange={(value) => {
                // Find the country option that matches the value
                // This is a simplified implementation
                if (!value) {
                  handleCountryChange(null)
                }
              }}
              onSelectionChange={handleCountryChange}
              placeholder="Select country"
              searchPlaceholder="Search countries..."
              fetchOptions={getCountries}
              allowDeselect={true}
            />
            
            {/* State/Province */}
            {selectedCountry && (
              <LocationCombobox
                value={selectedState?.name || ""}
                onValueChange={(value) => {
                  if (!value) {
                    handleStateChange(null)
                  }
                }}
                onSelectionChange={handleStateChange}
                placeholder="Select state/province"
                searchPlaceholder="Search states..."
                fetchOptions={fetchStatesForCountry}
                disabled={!selectedCountry}
                allowDeselect={true}
                key={selectedCountry.id}
              />
            )}
            
            {/* City */}
            {selectedState && (
              <LocationCombobox
                value=""
                onValueChange={handleCityChange}
                placeholder="Select city"
                searchPlaceholder="Search cities..."
                fetchOptions={fetchCitiesForState}
                disabled={!selectedState}
                key={selectedState.id}
              />
            )}
          </div>
        </div>

        {/* Job Type */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm">
            <Briefcase className="h-4 w-4" />
            Job Type
          </Label>
          <MetadataCombobox
            value={filters.jobType}
            onValueChange={(value) => handleSelectChange("jobType", value)}
            placeholder="Select job type"
            searchPlaceholder="Search job types..."
            fetchOptions={fetchJobTypes}
            allowDeselect={true}
          />
        </div>

        {/* Job Category */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm">
            <Tag className="h-4 w-4" />
            Category
          </Label>
          <MetadataCombobox
            value={filters.jobCategory}
            onValueChange={(value) => handleSelectChange("jobCategory", value)}
            placeholder="Select category"
            searchPlaceholder="Search categories..."
            fetchOptions={fetchJobCategories}
            allowDeselect={true}
          />
        </div>

        {/* Expiry Date Range */}
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm">
            <CalendarIcon className="h-4 w-4" />
            Expiry Date
          </Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !currentDateRange?.from && !currentDateRange?.to && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {getDateRangeDisplay}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                initialFocus
                mode="range"
                defaultMonth={currentDateRange?.from}
                selected={currentDateRange}
                onSelect={handleDateRangeChange}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Clear Filters Button Row */}
      <div className="flex justify-end">
        <Button
          variant="outline"
          onClick={onClearAll}
          disabled={activeFiltersCount === 0}
          size="sm"
        >
          Clear Filters
          {activeFiltersCount > 0 && (
            <Badge variant="secondary" className="ml-2">
              {activeFiltersCount}
            </Badge>
          )}
        </Button>
      </div>

      {/* Active Filters Summary */}
      {activeFiltersCount > 0 && (
        <>
          <Separator />
          <div className="space-y-3 w-full">
            <span className="text-sm text-muted-foreground">Active filters:</span>
            <div className="flex flex-wrap items-center gap-2 w-full">
              {filters.search && (
                <Badge variant="secondary" className="flex items-center gap-1 max-w-full">
                  <Search className="h-3 w-3 shrink-0" />
                  <span className="truncate">Search: {filters.search}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onFilterChange("search", "")}
                    className="h-4 w-4 p-0 ml-1 shrink-0"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              )}
              {filters.location && (
                <Badge variant="secondary" className="flex items-center gap-1 max-w-full">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{filters.location}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onFilterChange("location", "")
                      setSelectedCountry(null)
                      setSelectedState(null)
                    }}
                    className="h-4 w-4 p-0 ml-1 shrink-0"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              )}
              {filters.jobType && (
                <Badge variant="secondary" className="flex items-center gap-1 max-w-full">
                  <Briefcase className="h-3 w-3 shrink-0" />
                  <span className="truncate">{filters.jobType}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onFilterChange("jobType", "")}
                    className="h-4 w-4 p-0 ml-1 shrink-0"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              )}
              {filters.jobCategory && (
                <Badge variant="secondary" className="flex items-center gap-1 max-w-full">
                  <Tag className="h-3 w-3 shrink-0" />
                  <span className="truncate">{filters.jobCategory}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onFilterChange("jobCategory", "")}
                    className="h-4 w-4 p-0 ml-1 shrink-0"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              )}
              {(filters.expiryDateFrom || filters.expiryDateTo) && (
                <Badge variant="secondary" className="flex items-center gap-1 max-w-full">
                  <CalendarIcon className="h-3 w-3 shrink-0" />
                  <span className="truncate">Date: {getDateRangeDisplay}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onFilterChange("expiryDateFrom", "")
                      onFilterChange("expiryDateTo", "")
                    }}
                    className="h-4 w-4 p-0 ml-1 shrink-0"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
