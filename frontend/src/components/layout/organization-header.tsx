"use client"

import Image from "next/image"
import { ModeToggle } from "./ThemeToggle/theme-toggle"
import { LanguageSwitcher } from "../language-switcher"
import { Building2 } from "lucide-react"

interface OrganizationHeaderProps {
  organizationName?: string
  organizationLogo?: string
  size?: "sm" | "md" | "lg"
}

const sizeClasses = {
  sm: "h-10 w-10",
  md: "h-14 w-14",
  lg: "h-20 w-20"
}

export function OrganizationHeader({ 
  organizationName, 
  organizationLogo,
  size = "md" 
}: OrganizationHeaderProps) {
  return (
    <header className="border-b">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo and Organization Name */}
          <div className="flex items-center space-x-3 min-w-0 flex-1">
            {/* Logo */}
            <div className={`relative ${sizeClasses[size]} flex-shrink-0`}>
              {organizationLogo ? (
                <div className="h-full w-full relative">
                  <Image 
                    src={organizationLogo} 
                    alt={organizationName || "Organization"} 
                    fill 
                    className="object-contain" 
                    priority 
                  />
                </div>
              ) : (
                <div className="h-full w-full rounded bg-muted/50 flex items-center justify-center">
                  <Building2 className="h-1/2 w-1/2 text-muted-foreground" />
                </div>
              )}
            </div>

            {/* Organization Name */}
            {organizationName && (
              <h1 className="text-lg sm:text-xl font-semibold truncate">
                {organizationName}
              </h1>
            )}
          </div>

          {/* Right side - Theme Toggle */}
          <div className="flex items-center space-x-4 flex-shrink-0">
            <LanguageSwitcher />
            <ModeToggle />
          </div>
        </div>
      </div>
    </header>
  )
}
