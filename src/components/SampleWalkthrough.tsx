import React from 'react';
import { NavTab, Role } from '../types';

interface SampleWalkthroughProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: NavTab, role?: Role) => void;
}

const STEPS: Array<{
  num: number;
  title: string;
  desc: string;
  actionLabel: string;
  tab: NavTab;
  role: Role;
}> = [
  {
    num: 1,
    title: 'Visitor: Spot & Report Fishing Net',
    desc: 'Open Report Pollution, click "Entangled Fishing Net in Mangrove Roots" (Demo), inspect the prepared sample boxes, and submit.',
    actionLabel: 'Go to Report Wizard →',
    tab: 'report',
    role: 'visitor',
  },
  {
    num: 2,
    title: 'Caretaker: Prioritize & Assign Crew',
    desc: 'Switch to Caretaker Dashboard, select your new case, review the marked photo, and click "Approve & Assign".',
    actionLabel: 'Open Caretaker Queue →',
    tab: 'operations',
    role: 'caretaker',
  },
  {
    num: 3,
    title: 'Cleanup Crew: Upload After Photo',
    desc: 'In Cleanup Crew Field Mode, start cleanup on the assigned case, then click "Demo: Use Clean After Photo" to submit the example for caretaker review.',
    actionLabel: 'Open Crew Field Mode →',
    tab: 'operations',
    role: 'crew',
  },
  {
    num: 4,
    title: 'Caretaker: Verify & Update Insights',
    desc: 'Return to Caretaker Dashboard, inspect the side-by-side comparison, click "Verify Removal", then view Live Map & Insights.',
    actionLabel: 'View Live Insights →',
    tab: 'insights',
    role: 'authority',
  },
];

export const SampleWalkthrough: React.FC<SampleWalkthroughProps> = ({
  open,
  onClose,
  onNavigate,
}) => {
  if (!open) return null;

  return (
    <div className="walkthrough-banner">
      <div className="walkthrough-banner__head">
        <div>
          <span className="pill-badge pill-green">2-Minute Judge Walkthrough</span>
          <h3>Try a Sample Case — End-to-End Closed Loop</h3>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Dismiss guide">
          ✕
        </button>
      </div>
      <div className="walkthrough-steps">
        {STEPS.map((s) => (
          <div key={s.num} className="walkthrough-step-card">
            <span className="step-num">Step {s.num}</span>
            <strong>{s.title}</strong>
            <p>{s.desc}</p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onNavigate(s.tab, s.role)}
            >
              {s.actionLabel}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
