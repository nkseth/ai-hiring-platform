import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, Clock, Shield, DollarSign, FileText } from 'lucide-react';

export function VerificationStepperGuide() {
  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="text-center space-y-4">
        <Shield className="h-16 w-16 text-primary mx-auto" />
        <h1 className="text-3xl font-bold">Enhanced Verification Review Process</h1>
        <p className="text-muted-foreground text-lg">
          A step-by-step guide to the new verification workflow
        </p>
      </div>

      {/* Progress Overview */}
      <div className="bg-card border rounded-lg p-6 space-y-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-primary" />
          Stepper Process Overview
        </h2>
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Progress</span>
            <span>100% Complete</span>
          </div>
          <Progress value={100} className="h-2" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div className="border rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <span className="font-medium">Step 1: Document Review</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Review and approve/reject each uploaded document individually
            </p>
            <Badge variant="default" className="text-xs">
              Enhanced Review
            </Badge>
          </div>
          <div className="border rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-primary" />
              <span className="font-medium">Step 2: Currency Selection</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Choose the default currency for the organization
            </p>
            <Badge variant="default" className="text-xs">
              New Feature
            </Badge>
          </div>
          <div className="border rounded-lg p-4 space-y-2">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              <span className="font-medium">Step 3: Final Approval</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Review summary and confirm verification approval
            </p>
            <Badge variant="default" className="text-xs">
              Comprehensive
            </Badge>
          </div>
        </div>
      </div>

      {/* Key Features */}
      <div className="bg-card border rounded-lg p-6 space-y-4">
        <h2 className="text-xl font-semibold">Key Improvements</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="font-medium flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-600" />
              Enhanced Document Loading
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6">
              <li>• Proper document status tracking</li>
              <li>• Real-time status updates</li>
              <li>• Individual document approval/rejection</li>
              <li>• Document history view</li>
            </ul>
          </div>
          <div className="space-y-3">
            <h3 className="font-medium flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-blue-600" />
              Currency Management
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6">
              <li>• Default currency selection</li>
              <li>• Currency validation</li>
              <li>• Organization-specific settings</li>
              <li>• Financial operation setup</li>
            </ul>
          </div>
          <div className="space-y-3">
            <h3 className="font-medium flex items-center gap-2">
              <Shield className="h-4 w-4 text-purple-600" />
              Stepper Workflow
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6">
              <li>• Step-by-step process</li>
              <li>• Progress tracking</li>
              <li>• Conditional navigation</li>
              <li>• Validation at each step</li>
            </ul>
          </div>
          <div className="space-y-3">
            <h3 className="font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-600" />
              Smart Navigation
            </h3>
            <ul className="text-sm text-muted-foreground space-y-1 ml-6">
              <li>• Auto-refresh every 20 seconds</li>
              <li>• Confetti celebration on approval</li>
              <li>• Document upload callbacks</li>
              <li>• Status-based actions</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Usage Instructions */}
      <div className="bg-card border rounded-lg p-6 space-y-4">
        <h2 className="text-xl font-semibold">How to Use</h2>
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium">
              1
            </div>
            <div>
              <h3 className="font-medium">Access Verification Requests</h3>
              <p className="text-sm text-muted-foreground">
                Navigate to the verification requests table and look for the &quot;Review &amp; Approve&quot; action in the dropdown menu for pending requests.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium">
              2
            </div>
            <div>
              <h3 className="font-medium">Document Review Process</h3>
              <p className="text-sm text-muted-foreground">
                Review each document individually, view the files, and approve or reject them with proper rejection reasons if needed.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium">
              3
            </div>
            <div>
              <h3 className="font-medium">Currency Selection</h3>
              <p className="text-sm text-muted-foreground">
                Once all required documents are approved, select the default currency for the organization&apos;s financial operations.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium">
              4
            </div>
            <div>
              <h3 className="font-medium">Final Approval</h3>
              <p className="text-sm text-muted-foreground">
                Review the summary, add any additional comments, and complete the verification approval process.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
