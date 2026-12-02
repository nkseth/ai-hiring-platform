"use client"

import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  Download,
  RefreshCw
} from 'lucide-react'
import { UsageTable } from './usage-table'
import { usageColumns, type UsageTransaction } from './usage-table/columns'
import { toast } from 'sonner'

// Mock data for demonstration - replace with actual API call
const mockUsageData: UsageTransaction[] = [
  {
    id: "1",
    service: "ASSESSMENT",
    description: "Frontend Developer Assessment - React Skills",
    creditsUsed: 150,
    status: "COMPLETED",
    userId: "user_1",
    userName: "John Doe",
    timestamp: "2025-01-01T10:30:00Z",
    metadata: { assessmentId: "assessment_123", jobId: "job_456" }
  },
  {
    id: "2",
    service: "INTERVIEW",
    description: "Technical Interview - AI Screening",
    creditsUsed: 200,
    status: "PROCESSING",
    userId: "user_2",
    userName: "Jane Smith",
    timestamp: "2025-01-01T09:15:00Z",
    metadata: { candidateId: "candidate_789" }
  },
  {
    id: "3",
    service: "JOB_POSTING",
    description: "Senior Software Engineer - Remote Position",
    creditsUsed: 75,
    status: "COMPLETED",
    userId: "user_1",
    userName: "John Doe",
    timestamp: "2024-12-31T16:45:00Z",
    metadata: { jobId: "job_123" }
  },
  {
    id: "4",
    service: "CANDIDATE_SEARCH",
    description: "Talent Search for Python Developers",
    creditsUsed: 100,
    status: "COMPLETED",
    userId: "user_3",
    userName: "Mike Johnson",
    timestamp: "2024-12-31T14:20:00Z",
  },
  {
    id: "5",
    service: "EMAIL_CAMPAIGN",
    description: "Recruitment Campaign - Q1 2025",
    creditsUsed: 50,
    status: "FAILED",
    userId: "user_2",
    userName: "Jane Smith",
    timestamp: "2024-12-30T11:00:00Z",
  }
]

export default function UsageAnalyticsView() {
  const [data, setData] = useState<UsageTransaction[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Simulate API call
    const loadData = async () => {
      try {
        setLoading(true)
        
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        // Load usage data
        setData(mockUsageData)
      } catch (error) {
        toast.error('Failed to load usage analytics')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [])

  const handleRefresh = () => {
    // Re-fetch data
    setLoading(true)
    setTimeout(() => setLoading(false), 1000)
  }

  const handleExport = () => {
    toast.success('Usage data exported successfully')
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader className="animate-pulse">
            <div className="h-6 w-48 bg-muted rounded"></div>
          </CardHeader>
          <CardContent>
            <div className="h-64 bg-muted rounded animate-pulse"></div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Usage Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Usage History</CardTitle>
            <CardDescription>
              Detailed breakdown of your credit usage and service transactions
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <UsageTable
            data={data}
            totalItems={data.length}
            columns={usageColumns}
          />
        </CardContent>
      </Card>
    </div>
  )
}
