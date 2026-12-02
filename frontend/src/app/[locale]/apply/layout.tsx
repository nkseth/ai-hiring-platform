import { PublicFooter } from "@/components/layout/public-footer"
import { PublicPageContainer } from "@/components/layout/public-page-container"
import { ScrollArea } from "@/components/ui/scroll-area"
import type React from "react"
import type { ReactNode } from "react"

interface ApplyLayoutProps {
  children: ReactNode
}

const ApplyLayout: React.FC<ApplyLayoutProps> = ({ children }) => {
  return (
    <div className="h-screen flex flex-col">

      <ScrollArea className="flex-1 h-0">
        <main className="w-full">
         {children}
        </main>
      <PublicFooter />
      </ScrollArea>

    </div>
  )
}

export default ApplyLayout
