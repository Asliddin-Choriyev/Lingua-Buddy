import { useState } from 'react';
import { LANGUAGES } from '../languages';

export default function ProfileSetup({ onSubmit, error }) {
  const [name, setName] = useState('');
  const [nativeLang, setNativeLang] = useState('en');
  const [targetLang, setTargetLang] = useState('es');
  const [localError, setLocalError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (nativeLang === targetLang) {
      setLocalError('Pick two different languages so there is something to exchange.');
      return;
    }
    setLocalError('');
    onSubmit({ name: name.trim() || 'Anonymous', nativeLang, targetLang });
  }

  return (
    <div className="screen center">
      <div className="card profile-card">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <h1>Lingua Buddy</h1>
        </div>
        <p className="subtitle">Two mics, two languages, one conversation. Set up your exchange.</p>

        <form onSubmit={handleSubmit} className="profile-form">
          <label className="field">
            <span className="field-label">Nickname</span>
            <input
              type="text"
              maxLength={30}
              placeholder="e.g. Asliddin"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <div className="lang-row">
            <label className="field field-native">
              <span className="field-label">
                <span className="dot dot-native" aria-hidden="true" /> I speak
              </span>
              <select value={nativeLang} onChange={(e) => setNativeLang(e.target.value)}>
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="lang-arrow" aria-hidden="true">
              ⇄
            </div>

            <label className="field field-target">
              <span className="field-label">
                <span className="dot dot-target" aria-hidden="true" /> I'm practicing
              </span>
              <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)}>
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {(localError || error) && <p className="error-text">{localError || error}</p>}

          <button type="submit" className="btn-primary btn-block">
            Find a partner
          </button>
        </form>
      </div>
    </div>
  );
}
