import Link from "next/link"

export function PublicFooter() {
  return (
    <footer className="w-full border-t border-border bg-background mt-auto">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          {/* Left side - Company Info */}
          <div className="flex flex-col md:flex-row items-center space-y-2 md:space-y-0 md:space-x-6">
            <span className="text-sm text-muted-foreground">
              © {new Date().getFullYear()} hireflow.example.com. All rights reserved.
            </span>
          </div>

          {/* Right side - Links */}
          <div className="flex items-center space-x-6">
            <Link href="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
