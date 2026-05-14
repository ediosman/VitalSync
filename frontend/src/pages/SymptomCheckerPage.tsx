import React, { useEffect, useState } from 'react';
import { patientApi } from '../services/api';
import { SymptomCheck, UrgencyLevel } from '../types';
import { Spinner } from '../components/UI';

interface Props { showToast: (m: string, t?: any) => void; setTab: (t: string) => void; }

const COMMON = [
  'Fever', 'Headache', 'Cough', 'Fatigue', 'Nausea', 'Vomiting',
  'Dizziness', 'Chest pain', 'Shortness of breath', 'Sore throat',
  'Body aches', 'Chills', 'Loss of appetite', 'Abdominal pain',
  'High fever', 'Severe headache', 'Difficulty breathing', 'Runny nose',
];

const URGENCY: Record<UrgencyLevel, { bg: string; border: string; text: string; label: string }> = {
  low:       { bg: '#ECFDF5', border: '#10B981', text: '#065F46', label: '✅ LOW CONCERN'     },
  medium:    { bg: '#FFFBEB', border: '#F59E0B', text: '#92400E', label: '📋 MODERATE'         },
  high:      { bg: '#FEF3C7', border: '#F97316', text: '#9A3412', label: '⚠️ HIGH PRIORITY'    },
  emergency: { bg: '#FEF2F2', border: '#EF4444', text: '#991B1B', label: '🚨 EMERGENCY'         },
};

export default function SymptomCheckerPage({ showToast, setTab }: Props) {
  const [view,         setView]         = useState<'check' | 'history'>('check');
  const [symptoms,     setSymptoms]     = useState<string[]>([]);
  const [custom,       setCustom]       = useState('');
  const [severity,     setSeverity]     = useState('mild');
  const [checking,     setChecking]     = useState(false);
  const [result,       setResult]       = useState<SymptomCheck | null>(null);
  const [history,      setHistory]      = useState<SymptomCheck[]>([]);
  const [histLoading,  setHistLoading]  = useState(true);

  useEffect(() => {
    patientApi.getSymptomHistory()
      .then(setHistory)
      .finally(() => setHistLoading(false));
  }, []);

  const toggle = (s: string) => setSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

  const addCustom = () => {
    const s = custom.trim();
    if (!s || symptoms.includes(s)) return;
    setSymptoms(prev => [...prev, s]);
    setCustom('');
  };

  const check = async () => {
    if (symptoms.length === 0) { showToast('Select at least one symptom', 'error'); return; }
    setChecking(true);
    try {
      const res = await patientApi.checkSymptoms({ symptoms, severity });
      setResult(res);
      setHistory(prev => [res, ...prev]);
    } catch { showToast('Check failed. Please try again.', 'error'); }
    finally { setChecking(false); }
  };

  const reset = () => { setResult(null); setSymptoms([]); setSeverity('mild'); };

  return (
    <div style={{ animation: 'fadeIn .3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h2 className="section-title">🩺 Symptom Checker</h2>
          <p className="section-sub">AI-powered health assessment based on your symptoms</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {(['check', 'history'] as const).map(v => (
            <button key={v} onClick={() => setView(v)}
              style={{ padding: '8px 18px', borderRadius: 8, border: `1.5px solid ${view === v ? 'var(--sky)' : 'var(--border)'}`, background: view === v ? 'var(--sky)' : 'var(--white)', color: view === v ? '#fff' : 'var(--text2)', fontWeight: view === v ? 700 : 500, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
              {v === 'check' ? '🩺 Check Now' : `📋 History (${history.length})`}
            </button>
          ))}
        </div>
      </div>

      {view === 'check' && (
        result ? (
          /* Result screen */
          <div style={{ maxWidth: 680 }}>
            {(() => {
              const s = URGENCY[result.urgencyLevel];
              return (
                <div className="card" style={{ padding: 28, border: `2px solid ${s.border}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <h3 style={{ fontSize: 18, fontWeight: 800 }}>Assessment Result</h3>
                    <span style={{ padding: '5px 14px', borderRadius: 20, background: s.bg, color: s.text, fontWeight: 800, fontSize: 12 }}>{s.label}</span>
                  </div>
                  <div style={{ padding: 18, background: s.bg, borderRadius: 12, border: `1.5px solid ${s.border}`, marginBottom: 20 }}>
                    <p style={{ fontSize: 14, color: s.text, lineHeight: 1.75 }}>{result.aiAnalysis}</p>
                  </div>
                  <div style={{ marginBottom: 18 }}>
                    <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', marginBottom: 8 }}>SYMPTOMS REPORTED ({result.symptoms.length})</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {result.symptoms.map(sym => (
                        <span key={sym} style={{ padding: '4px 10px', borderRadius: 14, background: 'var(--surface)', fontSize: 12, color: 'var(--text2)' }}>{sym}</span>
                      ))}
                    </div>
                  </div>
                  <p style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 16 }}>Checked: {new Date(result.checkedAt).toLocaleString()}</p>
                  {(result.urgencyLevel === 'high' || result.urgencyLevel === 'emergency') && (
                    <button className="btn-primary" onClick={() => setTab('book')} style={{ width: '100%', justifyContent: 'center', marginBottom: 10, padding: 13, background: 'linear-gradient(135deg,#EF4444,#DC2626)', boxShadow: '0 4px 12px rgba(239,68,68,.3)' }}>
                      📅 Book Emergency Appointment
                    </button>
                  )}
                  <button className="btn-ghost" onClick={reset} style={{ width: '100%', justifyContent: 'center' }}>← Check Again</button>
                </div>
              );
            })()}
          </div>
        ) : (
          /* Check form */
          <div style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card" style={{ padding: 22 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Select your symptoms</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                {COMMON.map(s => (
                  <button key={s} onClick={() => toggle(s)}
                    style={{ padding: '7px 14px', borderRadius: 20, border: `1.5px solid ${symptoms.includes(s) ? 'var(--sky)' : 'var(--border)'}`, background: symptoms.includes(s) ? 'var(--sky)' : 'var(--white)', color: symptoms.includes(s) ? '#fff' : 'var(--text2)', fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'all .15s', fontFamily: 'inherit' }}>
                    {symptoms.includes(s) && '✓ '}{s}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <input className="form-input" placeholder="Add other symptom..." value={custom} onChange={e => setCustom(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCustom()} />
                <button className="btn-ghost" onClick={addCustom}>+ Add</button>
              </div>
              {symptoms.length > 0 && (
                <div style={{ marginTop: 14, padding: 12, background: 'var(--sky-10)', borderRadius: 10 }}>
                  <p style={{ fontSize: 10, color: 'var(--deep)', fontWeight: 700, marginBottom: 8 }}>SELECTED ({symptoms.length})</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {symptoms.map(s => (
                      <span key={s} onClick={() => toggle(s)}
                        style={{ padding: '4px 10px', borderRadius: 14, background: 'var(--sky)', color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
                        {s} ✕
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 22 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>How severe do you feel?</h3>
              <div style={{ display: 'flex', gap: 10 }}>
                {[['mild', '😊 Mild', 'Manageable, not disrupting daily life'], ['moderate', '😟 Moderate', 'Affecting daily activities'], ['severe', '😣 Severe', 'Cannot function normally']].map(([v, l, sub]) => (
                  <button key={v} onClick={() => setSeverity(v)}
                    style={{ flex: 1, padding: '14px 12px', borderRadius: 10, border: `2px solid ${severity === v ? 'var(--sky)' : 'var(--border)'}`, background: severity === v ? 'var(--sky-10)' : 'var(--white)', cursor: 'pointer', transition: 'all .15s', fontFamily: 'inherit', textAlign: 'center' }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: severity === v ? 'var(--deep)' : 'var(--text1)', marginBottom: 4 }}>{l}</p>
                    <p style={{ fontSize: 11, color: 'var(--text3)' }}>{sub}</p>
                  </button>
                ))}
              </div>
            </div>

            <button className="btn-primary" onClick={check} disabled={checking || symptoms.length === 0}
              style={{ width: '100%', justifyContent: 'center', padding: 14, fontSize: 14 }}>
              {checking ? '⏳ Analyzing...' : '🔍 Analyze Symptoms'}
            </button>
          </div>
        )
      )}

      {view === 'history' && (
        histLoading ? <Spinner /> : history.length === 0 ? (
          <div className="card" style={{ padding: 60, textAlign: 'center' }}>
            <p style={{ fontSize: 36, marginBottom: 12 }}>🩺</p>
            <p style={{ color: 'var(--text3)', fontSize: 14 }}>No symptom checks yet.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {history.map(h => {
              const s = URGENCY[h.urgencyLevel];
              return (
                <div key={h.id} className="card" style={{ padding: 20, borderLeft: `4px solid ${s.border}` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {h.symptoms.slice(0, 5).map(sym => (
                        <span key={sym} style={{ padding: '3px 10px', borderRadius: 12, background: 'var(--surface)', fontSize: 11, color: 'var(--text2)' }}>{sym}</span>
                      ))}
                      {h.symptoms.length > 5 && <span style={{ fontSize: 11, color: 'var(--text3)' }}>+{h.symptoms.length - 5} more</span>}
                    </div>
                    <span style={{ padding: '3px 10px', borderRadius: 12, background: s.bg, color: s.text, fontSize: 11, fontWeight: 700, flexShrink: 0, marginLeft: 10 }}>{s.label}</span>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6 }}>{h.aiAnalysis}</p>
                  <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 8 }}>{new Date(h.checkedAt).toLocaleString()}</p>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
