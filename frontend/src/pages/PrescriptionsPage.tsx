import React, { useEffect, useState } from 'react';
import { patientApi, doctorApi } from '../services/api';
import { Prescription } from '../types';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/UI';

interface Props { showToast: (m: string, t?: any) => void; setTab?: (t: string) => void; }

export default function PrescriptionsPage({ showToast }: Props) {
  const { user } = useAuth();
  const isDoctor = user?.role === 'doctor';

  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading,        setLoading]       = useState(true);
  const [expanded,       setExpanded]      = useState<string | null>(null);
  const [showCreate,     setShowCreate]    = useState(false);
  const [patients,       setPatients]      = useState<any[]>([]);
  const [saving,         setSaving]        = useState(false);
  const [form, setForm] = useState({
    patientId:   '',
    diagnosis:   '',
    notes:       '',
    medications: [{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }],
  });

  useEffect(() => {
    const api = isDoctor ? doctorApi : patientApi;
    api.getPrescriptions()
      .then(setPrescriptions)
      .catch(() => showToast('Failed to load prescriptions', 'error'))
      .finally(() => setLoading(false));

    if (isDoctor) doctorApi.getPatients().then(setPatients).catch(() => {});
  }, [isDoctor]);

  const addMedRow    = () => setForm(f => ({ ...f, medications: [...f.medications, { name: '', dosage: '', frequency: '', duration: '', instructions: '' }] }));
  const removeMedRow = (i: number) => setForm(f => ({ ...f, medications: f.medications.filter((_, idx) => idx !== i) }));
  const updateMed    = (i: number, field: string, val: string) => setForm(f => ({ ...f, medications: f.medications.map((m, idx) => idx === i ? { ...m, [field]: val } : m) }));

  const createRx = async () => {
    if (!form.patientId || !form.diagnosis.trim()) { showToast('Patient and diagnosis are required', 'error'); return; }
    if (form.medications.some(m => !m.name.trim() || !m.dosage.trim())) { showToast('Fill in all medication names and dosages', 'error'); return; }
    setSaving(true);
    try {
      const rx = await doctorApi.createPrescription(form);
      const pat = patients.find(p => p.id === form.patientId);
      setPrescriptions(prev => [{ ...rx, patientName: pat?.name }, ...prev]);
      setShowCreate(false);
      setForm({ patientId: '', diagnosis: '', notes: '', medications: [{ name: '', dosage: '', frequency: '', duration: '', instructions: '' }] });
      showToast('Prescription created! 📄', 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Failed to create prescription', 'error');
    } finally { setSaving(false); }
  };

  if (loading) return <Spinner />;

  return (
    <div style={{ animation: 'fadeIn .3s ease' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h2 className="section-title">📄 Prescriptions</h2>
          <p className="section-sub">{isDoctor ? 'Prescriptions you have issued' : 'Your medication prescriptions from doctors'}</p>
        </div>
        {isDoctor && (
          <button className="btn-primary" onClick={() => setShowCreate(s => !s)}>
            {showCreate ? '✕ Cancel' : '+ New Prescription'}
          </button>
        )}
      </div>

      {/* Doctor create form */}
      {isDoctor && showCreate && (
        <div className="card" style={{ padding: 24, marginBottom: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 18 }}>Create New Prescription</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
            <div>
              <label className="label-upper">Patient *</label>
              <select className="form-input" value={form.patientId} onChange={e => setForm(f => ({ ...f, patientId: e.target.value }))}>
                <option value="">— Select Patient —</option>
                {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              {patients.length === 0 && <p style={{ fontSize: 11, color: 'var(--amber)', marginTop: 4 }}>⚠️ Only patients with appointments are shown.</p>}
            </div>
            <div>
              <label className="label-upper">Diagnosis *</label>
              <input className="form-input" placeholder="e.g. Stage 1 Hypertension" value={form.diagnosis} onChange={e => setForm(f => ({ ...f, diagnosis: e.target.value }))} />
            </div>
          </div>

          <div style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <label className="label-upper" style={{ margin: 0 }}>Medications *</label>
              <button className="btn-ghost" style={{ fontSize: 11 }} onClick={addMedRow}>+ Add Row</button>
            </div>
            {form.medications.map((med, i) => (
              <div key={i} style={{ padding: 14, background: 'var(--surface)', borderRadius: 10, marginBottom: 10, border: '1px solid var(--border)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 10, marginBottom: 10 }}>
                  <div>
                    <label className="label-upper">Drug Name *</label>
                    <input className="form-input" placeholder="e.g. Lisinopril" value={med.name} onChange={e => updateMed(i, 'name', e.target.value)} />
                  </div>
                  <div>
                    <label className="label-upper">Dosage *</label>
                    <input className="form-input" placeholder="e.g. 10mg" value={med.dosage} onChange={e => updateMed(i, 'dosage', e.target.value)} />
                  </div>
                  <div>
                    <label className="label-upper">Frequency</label>
                    <input className="form-input" placeholder="e.g. Once daily" value={med.frequency} onChange={e => updateMed(i, 'frequency', e.target.value)} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: 10, alignItems: 'flex-end' }}>
                  <div>
                    <label className="label-upper">Duration</label>
                    <input className="form-input" placeholder="e.g. 30 days" value={med.duration} onChange={e => updateMed(i, 'duration', e.target.value)} />
                  </div>
                  <div>
                    <label className="label-upper">Instructions</label>
                    <input className="form-input" placeholder="e.g. Take with food" value={med.instructions} onChange={e => updateMed(i, 'instructions', e.target.value)} />
                  </div>
                  {form.medications.length > 1 && (
                    <button onClick={() => removeMedRow(i)} style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', fontSize: 18, padding: '8px', marginBottom: 2 }}>🗑</button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginBottom: 16 }}>
            <label className="label-upper">Additional Notes</label>
            <textarea className="form-input" placeholder="Any extra instructions..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} style={{ height: 70 }} />
          </div>

          <button className="btn-primary" onClick={createRx} disabled={saving}>
            {saving ? '⏳ Creating...' : '📄 Create Prescription'}
          </button>
        </div>
      )}

      {/* List */}
      {prescriptions.length === 0 ? (
        <div className="card" style={{ padding: 60, textAlign: 'center' }}>
          <p style={{ fontSize: 40, marginBottom: 12 }}>📄</p>
          <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>No prescriptions yet</p>
          <p style={{ color: 'var(--text3)', fontSize: 14 }}>{isDoctor ? 'Create your first prescription above.' : 'Your doctor will add prescriptions here after your visits.'}</p>
        </div>
      ) : prescriptions.map(rx => (
        <div key={rx.id} className="card" style={{ padding: 22, marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
            <div>
              <p style={{ fontSize: 16, fontWeight: 700 }}>{rx.diagnosis}</p>
              <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 3 }}>
                {isDoctor ? `Patient: ${rx.patientName}` : `By: ${rx.doctorName}`} &nbsp;·&nbsp;
                {new Date(rx.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {isDoctor && (
                <a href={doctorApi.getPrescriptionPdfUrl(rx.id)} target="_blank" rel="noreferrer" className="btn-ghost" style={{ fontSize: 12, textDecoration: 'none' }}>
                  ⬇ PDF
                </a>
              )}
              <button className="btn-ghost" style={{ fontSize: 12 }} onClick={() => setExpanded(expanded === rx.id ? null : rx.id)}>
                {expanded === rx.id ? '▲ Less' : '▼ Details'}
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {rx.medications.map((m, i) => (
              <span key={i} style={{ padding: '4px 12px', borderRadius: 14, background: 'var(--sky-10)', color: 'var(--deep)', fontSize: 12, fontWeight: 600 }}>
                💊 {m.name} {m.dosage}
              </span>
            ))}
          </div>
          {expanded === rx.id && (
            <div style={{ marginTop: 16, padding: 16, background: 'var(--surface)', borderRadius: 10, border: '1px solid var(--border)' }}>
              {rx.medications.map((m, i) => (
                <div key={i} style={{ marginBottom: 12, paddingBottom: 12, borderBottom: i < rx.medications.length - 1 ? '1px solid var(--border)' : 'none' }}>
                  <p style={{ fontSize: 14, fontWeight: 700 }}>{m.name} — {m.dosage}</p>
                  <p style={{ fontSize: 12, color: 'var(--text2)' }}>Frequency: {m.frequency || '—'} &nbsp;·&nbsp; Duration: {m.duration || '—'}</p>
                  {m.instructions && <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>📝 {m.instructions}</p>}
                </div>
              ))}
              {rx.notes && <p style={{ fontSize: 13, color: 'var(--text2)' }}><strong>Notes:</strong> {rx.notes}</p>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
