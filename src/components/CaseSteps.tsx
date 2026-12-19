import React from 'react';
import { ReportStatus } from '../types';

const STEPS = ['Reported', 'Crew assigned', 'Cleaning', 'Photo check', 'Closed'];

/** Where a case is, and whose turn it is. `step` is the index of the current step. */
const NOW: Partial<Record<ReportStatus, [step: number, next: string]>> = {
  Reported: [0, 'Caretaker: check the report, then assign a crew.'],
  'Under Review': [0, 'Caretaker: check whether this is a duplicate, then assign a crew.'],
  Approved: [0, 'Caretaker: assign a crew.'],
  Reopened: [0, 'Caretaker: the debris is still there. Assign a crew again.'],
  Inaccessible: [0, 'Caretaker: the crew could not reach it. Assign a crew again when access is safe.'],
  Assigned: [1, 'Crew: open Cleanup Crew Field Mode and press Start Cleanup.'],
  'In Progress': [2, 'Crew: remove the debris, then upload an after photo.'],
  'Awaiting Verification': [3, 'Caretaker: compare both photos, then verify or reopen.'],
  Verified: [4, 'Nothing left to do. The caretaker confirmed the removal.'],
};

export const CaseSteps: React.FC<{ status: ReportStatus }> = ({ status }) => {
  const now = NOW[status];
  if (!now) return null;
  const [step, next] = now;
  return (
    <div className="case-steps">
      <ol aria-label="Cleanup progress">
        {STEPS.map((name, i) => (
          <li
            key={name}
            className={i < step || status === 'Verified' ? 'is-done' : i === step ? 'is-now' : ''}
            aria-current={i === step ? 'step' : undefined}
          >
            {name}
          </li>
        ))}
      </ol>
      <p><strong>Next:</strong> {next}</p>
    </div>
  );
};
