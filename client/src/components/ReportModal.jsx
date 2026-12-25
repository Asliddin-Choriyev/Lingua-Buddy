import { useState } from 'react';

const REASONS = [
  'Inappropriate behavior',
  'Harassment or hate speech',
  'Nudity or sexual content',
  'Spam or scam',
  'Other',
];

export default function ReportModal({ onClose, onSubmit }) {
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit({ reason, details });
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <h3>Report this partner</h3>
        <p className="modal-subtitle">Your report goes to the Lingua Buddy safety log for review.</p>
        <form onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Reason</span>
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Details (optional)</span>
            <textarea
              maxLength={500}
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Anything that would help us review this."
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-danger">
              Submit report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
