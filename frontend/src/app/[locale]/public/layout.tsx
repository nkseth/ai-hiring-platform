import { PublicHeader } from "@/components/layout/public-header"
import { PublicFooter } from "@/components/layout/public-footer"
import { PublicPageContainer } from "@/components/layout/public-page-container"
import { ScrollArea } from "@/components/ui/scroll-area"
import type React from "react"
import type { ReactNode } from "react"

interface PublicLayoutProps {
  children: ReactNode
}

const PublicLayout: React.FC<PublicLayoutProps> = ({ children }) => {
  return (
    <div className="h-screen flex flex-col">

      <ScrollArea className="flex-1 h-0">
      <PublicHeader />
        <main className="w-full">
          <PublicPageContainer>{children}</PublicPageContainer>
        </main>
      <PublicFooter />
      </ScrollArea>

    </div>
  )
}

export default PublicLayout
