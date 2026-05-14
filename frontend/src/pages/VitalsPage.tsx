import React, { useEffect, useState } from 'react';
import { patientApi } from '../services/api';
import { Vitals, VitalType } from '../types';
import { Spinner } from '../components/UI';

interface Props { showToast: (m: string, t?: any) => void; setTab: (t: string) => void; }

const CFG: Record<VitalType, { label: string; unit: string; icon: string; color: string; placeholder: string }> = {
  blood_pressure: { label: 'Blood Pressure', unit: 'mmHg',  icon: '❤️',  color: '#EF4444', placeholder: '120/80' },
  glucose:        { label: 'Blood Glucose',  unit: 'mg/dL', icon: '🩸',  color: '#F59E0B', placeholder: '100'    },
  weight:         { label: 'Weight',         unit: 'kg',    icon: '⚖️',  color: '#8B5CF6', placeholder: '70'     },
  heart_rate:     { label: 'Heart Rate',     unit: 'bpm',   icon: '💓',  color: '#EC4899', placeholder: '72'     },
  temperature:    { label: 'Temperature',    unit: '°C',    icon: '🌡️',  color: '#0EA5E9', placeholder: '37.0'   },
  oxygen:         { label: 'Oxygen Sat.',    unit: '%',     icon: '🫁',  color: '#10B981', placeholder: '98'     },
};
const TYPES = Object.keys(CFG) as VitalType[];

export default function VitalsPage({ showToast }: Props) {
  const [vitals,     setVitals]     = useState<Vitals[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [activeType, setActiveType] = useState<VitalType>('blood_pressure');
  const [days,       setDays]       = useState(30);
  const [showForm,   setShowForm]   = useState(false);
  const [form,       setForm]       = useState({ type: 'blood_pressure' as VitalType, value: '', note: '' });
  const [saving,     setSaving]     = useState(false);

  const load = () => {
    setLoading(true);
    patientApi.getVitals(undefined, days)
      .then(setVitals)
      .catch(() => showToast('Failed to load vitals', 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [days]);

  const changeType = (t: VitalType) => { setActiveType(t); setForm(f => ({ ...f, type: t })); };

  const addVital = async () => {
    if (!form.value.trim()) { showToast('Please enter a value', 'error'); return; }
    setSaving(true);
    try {
      const v = await patientApi.addVital({ type: form.type, value: form.value, unit: CFG[form.type].unit, note: form.note || undefined });
      setVitals(prev => [...prev, v]);
      setForm(f => ({ ...f, value: '', note: '' }));
      setShowForm(false);
      showToast('Vital recorded! 📈', 'success');
    } catch { showToast('Failed to save vital', 'error'); }
    finally { setSaving(false); }
  };

  const deleteVital = async (id: string) => {
    try {
      await patientApi.deleteVital(id);
      setVitals(prev => prev.filter(v => v.id !== id));
      showToast('Deleted', 'info');
    } catch { showToast('Delete failed', 'error'); }
  };

  const filtered = vitals
    .filter(v => v.type === activeType)
    .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());

  const cfg    = CFG[activeType];
  const latest = filtered[0];

  return (
    <div style={{ animation: 'fadeIn .3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h2 className="section-title">📈 Vitals Tracker</h2>
          <p className="section-sub">Monitor your health metrics over time</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <select value={days} onChange={e => setDays(Number(e.target.value))} className="form-input" style={{ width: 140 }}>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button className="btn-primary" onClick={() => setShowForm(s => !s)}>
            {showForm ? '✕ Cancel' : '+ Log Vital'}
          </button>
        </div>
      </div>

      {/* Add form */}
      {showForm && (
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Log New Vital Reading</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginBottom: 14 }}>
            <div>
              <label className="label-upper">Vital Type</label>
              <select className="form-input" value={form.type} onChange={e => changeType(e.target.value as VitalType)}>
                {TYPES.map(t => <option key={t} value={t}>{CFG[t].label}</option>)}
              </select>
            </div>
            <div>
              <label className="label-upper">Value ({CFG[form.type].unit})</label>
              <input className="form-input" placeholder={CFG[form.type].placeholder} value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))} onKeyDown={e => e.key === 'Enter' && addVital()} />
            </div>
            <div>
              <label className="label-upper">Note (optional)</label>
              <input className="form-input" placeholder="e.g. After exercise" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
            </div>
          </div>
          <button className="btn-primary" onClick={addVital} disabled={saving}>
            {saving ? '⏳ Saving...' : '💾 Save Reading'}
          </button>
        </div>
      )}

      {/* Type tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {TYPES.map(t => {
          const c     = CFG[t];
          const count = vitals.filter(v => v.type === t).length;
          const active = activeType === t;
          return (
            <button key={t} onClick={() => changeType(t)}
              style={{ padding: '8px 14px', borderRadius: 9, border: `1.5px solid ${active ? c.color : 'var(--border)'}`, background: active ? c.color + '18' : 'var(--white)', color: active ? c.color : 'var(--text2)', fontWeight: active ? 700 : 500, fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, transition: 'all .18s', fontFamily: 'inherit' }}>
              {c.icon} {c.label}
              {count > 0 && (
                <span style={{ background: active ? c.color : 'var(--surface)', color: active ? '#fff' : 'var(--text3)', borderRadius: 10, padding: '1px 6px', fontSize: 10, fontWeight: 700 }}>{count}</span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? <Spinner /> : (
        <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 20 }}>
          {/* Left: stats */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="card" style={{ padding: 20 }}>
              <p style={{ fontSize: 10, color: 'var(--text3)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: .8, marginBottom: 8 }}>Latest Reading</p>
              {latest ? (
                <>
                  <p style={{ fontSize: 34, fontWeight: 800, color: cfg.color, lineHeight: 1 }}>{latest.value}</p>
                  <p style={{ fontSize: 13, color: 'var(--text3)', marginTop: 4 }}>{cfg.unit}</p>
                  <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 8 }}>{new Date(latest.recordedAt).toLocaleString()}</p>
                  {latest.note && <p style={{ fontSize: 12, color: 'var(--text2)', marginTop: 6, fontStyle: 'italic' }}>"{latest.note}"</p>}
                </>
              ) : <p style={{ color: 'var(--text3)', fontSize: 13 }}>No readings yet.</p>}
            </div>
            <div className="card" style={{ padding: 16 }}>
              <p style={{ fontSize: 10, color: 'var(--text3)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: .8, marginBottom: 10 }}>Summary</p>
              <p style={{ fontSize: 13, color: 'var(--text2)' }}>Total: <strong>{filtered.length} readings</strong></p>
              {filtered.length > 1 && (
                <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 6 }}>
                  {new Date(filtered[filtered.length-1].recordedAt).toLocaleDateString()} → {new Date(filtered[0].recordedAt).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>

          {/* Right: history */}
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>{cfg.icon} {cfg.label} History</h3>
            {filtered.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <p style={{ fontSize: 36, marginBottom: 10 }}>{cfg.icon}</p>
                <p style={{ color: 'var(--text3)', fontSize: 13, marginBottom: 14 }}>No {cfg.label.toLowerCase()} readings yet.</p>
                <button className="btn-primary" onClick={() => setShowForm(true)}>Log First Reading</button>
              </div>
            ) : filtered.map(v => (
              <div key={v.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: cfg.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>{cfg.icon}</div>
                  <div>
                    <p style={{ fontSize: 16, fontWeight: 800, color: cfg.color }}>{v.value} <span style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 400 }}>{v.unit}</span></p>
                    <p style={{ fontSize: 11, color: 'var(--text3)' }}>{new Date(v.recordedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                    {v.note && <p style={{ fontSize: 11, color: 'var(--text2)', fontStyle: 'italic' }}>{v.note}</p>}
                  </div>
                </div>
                <button onClick={() => deleteVital(v.id)}
                  style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', fontSize: 16, padding: '4px 8px', borderRadius: 6, transition: 'color .15s' }}
                  onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.color = 'var(--red)'}
                  onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.color = 'var(--text3)'}>
                  🗑
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
