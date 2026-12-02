"use client";
import { columns } from './candidates-table/columns';
import { CandidatesTable } from './candidates-table';
import { CandidateFilterSync } from './candidate-filter-sync';

export default function CandidatesTableClient({ candidates, totalItems, jobId }: { candidates: any[], totalItems: number, jobId: string }) {
  return (
    <>
      <CandidateFilterSync jobId={jobId} />
      <CandidatesTable
        data={candidates}
        totalItems={totalItems}
        columns={columns}
        jobId={jobId}
      />
    </>
  );
}
