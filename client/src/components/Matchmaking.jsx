import { LANGUAGES } from '../languages';

function langName(code) {
  return LANGUAGES.find((l) => l.code === code)?.name || code?.toUpperCase();
}

export default function Matchmaking({ profile, onCancel }) {
  return (
    <div className="screen center">
      <div className="card matchmaking-card">
        <div className="tuning-bar" aria-hidden="true">
          <div className="tuning-sweep" />
        </div>
        <h2>Tuning in to a partner…</h2>
        <p className="subtitle">
          Matching {profile?.name} — native <strong>{langName(profile?.nativeLang)}</strong>, practicing{' '}
          <strong>{langName(profile?.targetLang)}</strong>
        </p>
        <button className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
