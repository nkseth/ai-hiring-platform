import type { ReactNode } from "react"

interface PublicPageContainerProps {
  children: ReactNode
  className?: string
}

export function PublicPageContainer({ children, className = "" }: PublicPageContainerProps) {
  return <div className={`w-full ${className}`}>{children}</div>
}
