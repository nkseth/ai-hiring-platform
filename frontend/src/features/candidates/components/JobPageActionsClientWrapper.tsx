"use client";
import { JobPageActions } from './job-page-actions';

export default function JobPageActionsClientWrapper(props: { job: any; jobId: string }) {
  return <JobPageActions {...props} />;
}
