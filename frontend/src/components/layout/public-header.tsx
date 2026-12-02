"use client"

import Link from "next/link"
import Image from "next/image"
import { ModeToggle } from "./ThemeToggle/theme-toggle"
import { useTheme } from "next-themes"
import { useEffect, useState } from "react"

export function PublicHeader() {
  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // Wait until mounted to prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Prevent flickering by not rendering the logo until theme is resolved
  if (!mounted) {
    return (
      <header className="border-b">
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Logo placeholder during hydration */}
            <Link href="/" className="flex items-center space-x-3">
              <div className="relative h-20 w-20 bg-transparent" />
            </Link>

            {/* Right side - Theme Toggle */}
            <div className="flex items-center space-x-4">
              <ModeToggle />
            </div>
          </div>
        </div>
      </header>
    )
  }

  const logoSrc = resolvedTheme === "dark" ? "/logo-dark.svg" : "/logo.svg"

  return (
    <header className="border-b">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo and Site Name */}
          <Link href="/" className="flex items-center space-x-3">
            <div className="relative h-20 w-20">
              <Image src={logoSrc} alt="hireflow.example.com" fill className="object-contain" priority />
            </div>
          </Link>

          {/* Right side - Theme Toggle */}
          <div className="flex items-center space-x-4">
            <ModeToggle />
          </div>
        </div>
      </div>
    </header>
  )
}
