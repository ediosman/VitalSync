import React, { useEffect, useState } from 'react';
import { patientApi, doctorApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Medication, Appointment, HealthRecord, Notification, DoctorAvailability } from '../types';
import { Spinner } from '../components/UI';

interface Props { showToast?: (m: string, t?: any) => void; setTab?: (t: string) => void; }
const noop = () => {};

// ─────────────────────────────────────────────────────────────────────────────
// MEDICATIONS PAGE
// ─────────────────────────────────────────────────────────────────────────────
export function MedicationsPage({ showToast = noop }: Props) {
  const [meds,    setMeds]    = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [form, setForm] = useState({
    name: '', dosage: '', frequency: 'Once daily',
    nextDose: '08:00', color: '#0EA5E9', supply: '', refillAt: '',
  });

  const FREQ   = ['Once daily','Twice daily','Three times daily','Every 4 hours','Every 6 hours','As needed','Weekly'];
  const COLORS = ['#0EA5E9','#10B981','#F59E0B','#EF4444','#8B5CF6','#EC4899','#0369A1','#059669'];

  useEffect(() => {
    patientApi.getMedications().then(setMeds).finally(() => setLoading(false));
  }, []);

  const add = async () => {
    if (!form.name.trim() || !form.dosage.trim()) { showToast('Name and dosage are required', 'error'); return; }
    setSaving(true);
    try {
      const med = await patientApi.addMedication({
        name: form.name.trim(), dosage: form.dosage.trim(), frequency: form.frequency,
        nextDose: form.nextDose, color: form.color,
        supply:  form.supply  ? Number(form.supply)  : undefined,
        refillAt: form.refillAt ? Number(form.refillAt) : undefined,
      });
      setMeds(p => [...p, med]);
      setForm({ name:'', dosage:'', frequency:'Once daily', nextDose:'08:00', color:'#0EA5E9', supply:'', refillAt:'' });
      setShowAdd(false);
      showToast('Medication added! 💊', 'success');
    } catch { showToast('Failed to add medication', 'error'); }
    finally { setSaving(false); }
  };

  const toggle = async (id: string) => {
    try {
      const u = await patientApi.toggleMed(id);
      setMeds(p => p.map(m => m.id === id ? u : m));
    } catch { showToast('Update failed', 'error'); }
  };

  const remove = async (id: string) => {
    try {
      await patientApi.deleteMed(id);
      setMeds(p => p.filter(m => m.id !== id));
      showToast('Medication removed', 'info');
    } catch { showToast('Delete failed', 'error'); }
  };

  const whatsapp = async (id: string) => {
    try { await patientApi.whatsappMed(id); showToast('WhatsApp reminder sent! 💬', 'success'); }
    catch { showToast('WhatsApp failed', 'error'); }
  };

  if (loading) return <Spinner />;

  const taken = meds.filter(m => m.taken).length;

  return (
    <div style={{ animation: 'fadeIn .3s ease' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24 }}>
        <div>
          <h2 className="section-title">💊 Medications</h2>
          <p className="section-sub">{taken}/{meds.length} taken today{meds.length > 0 && taken === meds.length ? ' — Great job! ✅' : ''}</p>
        </div>
        <button className="btn-primary" onClick={() => setShowAdd(s => !s)}>
          {showAdd ? '✕ Cancel' : '+ Add Medication'}
        </button>
      </div>

      {showAdd && (
        <div className="card" style={{ padding:22, marginBottom:24 }}>
          <h3 style={{ fontSize:14, fontWeight:700, marginBottom:16 }}>Add New Medication</h3>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:14, marginBottom:14 }}>
            <div>
              <label className="label-upper">Drug Name *</label>
              <input className="form-input" placeholder="e.g. Lisinopril" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className="label-upper">Dosage *</label>
              <input className="form-input" placeholder="e.g. 10mg" value={form.dosage} onChange={e => setForm(f => ({ ...f, dosage: e.target.value }))} />
            </div>
            <div>
              <label className="label-upper">Frequency</label>
              <select className="form-input" value={form.frequency} onChange={e => setForm(f => ({ ...f, frequency: e.target.value }))}>
                {FREQ.map(f => <option key={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="label-upper">Next Dose Time</label>
              <input type="time" className="form-input" value={form.nextDose} onChange={e => setForm(f => ({ ...f, nextDose: e.target.value }))} />
            </div>
            <div>
              <label className="label-upper">Supply (doses left)</label>
              <input type="number" className="form-input" placeholder="e.g. 30" value={form.supply} onChange={e => setForm(f => ({ ...f, supply: e.target.value }))} />
            </div>
            <div>
              <label className="label-upper">Refill Alert At</label>
              <input type="number" className="form-input" placeholder="e.g. 7" value={form.refillAt} onChange={e => setForm(f => ({ ...f, refillAt: e.target.value }))} />
            </div>
          </div>
          <div style={{ marginBottom:16 }}>
            <label className="label-upper">Color Tag</label>
            <div style={{ display:'flex', gap:8, marginTop:6 }}>
              {COLORS.map(c => (
                <button key={c} onClick={() => setForm(f => ({ ...f, color: c }))}
                  style={{ width:26, height:26, borderRadius:'50%', background:c, border: form.color===c ? '3px solid var(--text1)' : '2px solid transparent', cursor:'pointer', padding:0, flexShrink:0 }} />
              ))}
            </div>
          </div>
          <button className="btn-primary" onClick={add} disabled={saving}>
            {saving ? '⏳ Adding...' : '💊 Add Medication'}
          </button>
        </div>
      )}

      {meds.length === 0 ? (
        <div className="card" style={{ padding:60, textAlign:'center' }}>
          <p style={{ fontSize:40, marginBottom:12 }}>💊</p>
          <p style={{ fontSize:16, fontWeight:700, marginBottom:6 }}>No medications yet</p>
          <p style={{ color:'var(--text3)', fontSize:14, marginBottom:16 }}>Add your first medication to start tracking.</p>
          <button className="btn-primary" onClick={() => setShowAdd(true)}>+ Add Medication</button>
        </div>
      ) : meds.map(med => (
        <div key={med.id} className="card" style={{ padding:18, marginBottom:12, borderLeft:`4px solid ${med.color}` }}>
          <div style={{ display:'flex', alignItems:'center', gap:14 }}>
            <div style={{ width:44, height:44, borderRadius:12, background:med.color+'18', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0 }}>💊</div>
            <div style={{ flex:1 }}>
              <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:3 }}>
                <p style={{ fontSize:15, fontWeight:700 }}>{med.name}</p>
                <span style={{ fontSize:12, color:'var(--text3)' }}>{med.dosage}</span>
                {med.streak > 0 && <span style={{ fontSize:11, color:'var(--amber)', fontWeight:700 }}>🔥 {med.streak} day streak</span>}
              </div>
              <p style={{ fontSize:12, color:'var(--text3)' }}>{med.frequency} · Next: {med.nextDose}</p>
              {med.supply !== undefined && (
                <p style={{ fontSize:11, color: med.supply <= (med.refillAt||7) ? 'var(--red)' : 'var(--text3)', marginTop:3 }}>
                  {med.supply <= (med.refillAt||7) ? '⚠️' : '📦'} {med.supply} doses remaining
                </p>
              )}
            </div>
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={() => whatsapp(med.id)}
                style={{ padding:'6px 10px', borderRadius:7, border:'1.5px solid #25D366', background:'#F0FDF4', color:'#166534', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                💬
              </button>
              <button onClick={() => toggle(med.id)}
                style={{ padding:'7px 14px', borderRadius:8, border:`1.5px solid ${med.taken ? 'var(--green)' : 'var(--border)'}`, background: med.taken ? 'var(--green-10)' : 'var(--white)', color: med.taken ? '#059669' : 'var(--text2)', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                {med.taken ? '✓ Taken' : 'Mark Taken'}
              </button>
              <button onClick={() => remove(med.id)}
                style={{ background:'none', border:'none', color:'var(--text3)', cursor:'pointer', fontSize:17, padding:'4px 6px', borderRadius:6, fontFamily:'inherit' }}
                onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.color='var(--red)'}
                onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.color='var(--text3)'}>
                🗑
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// APPOINTMENTS PAGE (patient view)
// ─────────────────────────────────────────────────────────────────────────────
export function AppointmentsPage({ showToast = noop, setTab }: Props) {
  const [appts,   setAppts]   = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState<'upcoming'|'all'|'past'>('upcoming');

  useEffect(() => {
    patientApi.getAppointments().then(setAppts).finally(() => setLoading(false));
  }, []);

  const cancel = async (id: string) => {
    try {
      const updated = await patientApi.cancelAppointment(id);
      setAppts(p => p.map(a => a.id === id ? { ...a, ...updated } : a));
      showToast('Appointment cancelled', 'info');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Cancel failed', 'error');
    }
  };

  const whatsapp = async (id: string) => {
    try { await patientApi.whatsappAppt(id); showToast('WhatsApp reminder sent! 💬', 'success'); }
    catch { showToast('WhatsApp failed', 'error'); }
  };

  const today = new Date().toISOString().split('T')[0];
  const filtered = appts.filter(a => {
    if (filter === 'upcoming') return a.date >= today && a.status !== 'cancelled';
    if (filter === 'past')     return a.date < today || a.status === 'completed' || a.status === 'cancelled';
    return true;
  }).sort((a,b) => a.date.localeCompare(b.date));

  if (loading) return <Spinner />;

  return (
    <div style={{ animation:'fadeIn .3s ease' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24 }}>
        <div>
          <h2 className="section-title">📅 My Appointments</h2>
          <p className="section-sub">{appts.filter(a => a.date >= today && a.status !== 'cancelled').length} upcoming</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          {(['upcoming','all','past'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              style={{ padding:'7px 14px', borderRadius:8, border:`1.5px solid ${filter===f ? 'var(--sky)' : 'var(--border)'}`, background: filter===f ? 'var(--sky)' : 'var(--white)', color: filter===f ? '#fff' : 'var(--text2)', fontSize:12, fontWeight:600, cursor:'pointer', fontFamily:'inherit', textTransform:'capitalize' }}>
              {f}
            </button>
          ))}
          {setTab && <button className="btn-primary" onClick={() => setTab('book')}>+ Book New</button>}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ padding:60, textAlign:'center' }}>
          <p style={{ fontSize:36, marginBottom:12 }}>🗓</p>
          <p style={{ color:'var(--text3)', fontSize:14 }}>No {filter !== 'all' ? filter : ''} appointments found.</p>
          {setTab && filter === 'upcoming' && <button className="btn-primary" style={{ marginTop:14 }} onClick={() => setTab('book')}>Book Appointment</button>}
        </div>
      ) : filtered.map(appt => (
        <div key={appt.id} className="card" style={{ padding:20, marginBottom:12 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
            <div style={{ display:'flex', gap:14 }}>
              <div style={{ width:50, height:50, borderRadius:12, background:'var(--sky-10)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', flexShrink:0, border:'1.5px solid var(--sky-20)' }}>
                <p style={{ fontSize:10, fontWeight:700, color:'var(--sky)', textTransform:'uppercase' }}>
                  {new Date(appt.date+'T12:00:00').toLocaleDateString('en-US',{ month:'short' })}
                </p>
                <p style={{ fontSize:18, fontWeight:800, color:'var(--deep)', lineHeight:1 }}>
                  {new Date(appt.date+'T12:00:00').getDate()}
                </p>
              </div>
              <div>
                <p style={{ fontSize:14, fontWeight:700 }}>{appt.doctorName}</p>
                <p style={{ fontSize:12, color:'var(--sky)' }}>{appt.doctorSpecialty}</p>
                <p style={{ fontSize:12, color:'var(--text3)', marginTop:3 }}>⏰ {appt.time} &nbsp;·&nbsp; {appt.reason}</p>
                {appt.isRecurring && <span style={{ fontSize:11, color:'var(--purple)', fontWeight:600 }}>🔄 Recurring</span>}
                {appt.visitNote && (
                  <div style={{ marginTop:8, padding:'8px 12px', background:'var(--sky-10)', borderRadius:8 }}>
                    <p style={{ fontSize:10, fontWeight:700, color:'var(--deep)', marginBottom:3 }}>VISIT NOTE</p>
                    <p style={{ fontSize:12, color:'var(--text2)' }}>{appt.visitNote}</p>
                  </div>
                )}
              </div>
            </div>
            <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:8 }}>
              <span className={`badge ${appt.status==='confirmed' ? 'badge-green' : appt.status==='completed' ? 'badge-slate' : appt.status==='cancelled' ? 'badge-red' : 'badge-amber'}`}>
                {appt.status}
              </span>
              <div style={{ display:'flex', gap:6 }}>
                <button onClick={() => whatsapp(appt.id)}
                  style={{ padding:'5px 10px', borderRadius:7, border:'1.5px solid #25D366', background:'#F0FDF4', color:'#166534', fontSize:11, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                  💬
                </button>
                {(appt.status==='pending'||appt.status==='confirmed') && (
                  <button onClick={() => cancel(appt.id)} className="btn-ghost" style={{ fontSize:11, color:'var(--red)', borderColor:'var(--red)' }}>
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HEALTH RECORDS PAGE
// ─────────────────────────────────────────────────────────────────────────────
export function HealthRecordsPage({ showToast = noop }: Props) {
  const [record,  setRecord]  = useState<HealthRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [form, setForm] = useState({ bloodType:'', weight:'', height:'', allergies:'', conditions:'' });

  useEffect(() => {
    patientApi.getRecords().then(r => {
      setRecord(r);
      if (r) setForm({ bloodType:r.bloodType, weight:r.weight, height:r.height, allergies:r.allergies.join(', '), conditions:r.conditions.join(', ') });
    }).finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const updated = await patientApi.updateRecords({
        bloodType:  form.bloodType,
        weight:     form.weight,
        height:     form.height,
        allergies:  form.allergies.split(',').map(s => s.trim()).filter(Boolean),
        conditions: form.conditions.split(',').map(s => s.trim()).filter(Boolean),
      });
      setRecord(updated);
      setEditing(false);
      showToast('Health record updated! 📋', 'success');
    } catch { showToast('Save failed', 'error'); }
    finally { setSaving(false); }
  };

  const BLOOD = ['A+','A-','B+','B-','AB+','AB-','O+','O-','Unknown'];

  if (loading) return <Spinner />;

  return (
    <div style={{ animation:'fadeIn .3s ease' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24 }}>
        <div>
          <h2 className="section-title">📋 Health Records</h2>
          <p className="section-sub">Your personal medical profile</p>
        </div>
        <button className={editing ? 'btn-ghost' : 'btn-primary'} onClick={() => setEditing(e => !e)}>
          {editing ? '✕ Cancel' : '✏️ Edit Record'}
        </button>
      </div>

      {editing ? (
        <div className="card" style={{ padding:24 }}>
          <h3 style={{ fontSize:14, fontWeight:700, marginBottom:20 }}>Update Health Record</h3>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:14, marginBottom:14 }}>
            <div>
              <label className="label-upper">Blood Type</label>
              <select className="form-input" value={form.bloodType} onChange={e => setForm(f => ({ ...f, bloodType:e.target.value }))}>
                <option value="">— Select —</option>
                {BLOOD.map(b => <option key={b}>{b}</option>)}
              </select>
            </div>
            <div>
              <label className="label-upper">Weight</label>
              <input className="form-input" placeholder="e.g. 70 kg" value={form.weight} onChange={e => setForm(f => ({ ...f, weight:e.target.value }))} />
            </div>
            <div>
              <label className="label-upper">Height</label>
              <input className="form-input" placeholder="e.g. 175 cm" value={form.height} onChange={e => setForm(f => ({ ...f, height:e.target.value }))} />
            </div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14, marginBottom:20 }}>
            <div>
              <label className="label-upper">Allergies (comma-separated)</label>
              <input className="form-input" placeholder="e.g. Penicillin, Pollen" value={form.allergies} onChange={e => setForm(f => ({ ...f, allergies:e.target.value }))} />
            </div>
            <div>
              <label className="label-upper">Conditions (comma-separated)</label>
              <input className="form-input" placeholder="e.g. Hypertension, Asthma" value={form.conditions} onChange={e => setForm(f => ({ ...f, conditions:e.target.value }))} />
            </div>
          </div>
          <button className="btn-primary" onClick={save} disabled={saving}>{saving ? '⏳ Saving...' : '💾 Save Record'}</button>
        </div>
      ) : record ? (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
          {[
            { label:'Blood Type', value:record.bloodType||'—', icon:'🩸', color:'var(--red)'    },
            { label:'Weight',     value:record.weight||'—',    icon:'⚖️',  color:'var(--purple)' },
            { label:'Height',     value:record.height||'—',    icon:'📏', color:'var(--sky)'    },
            { label:'Last Updated', value:new Date(record.updatedAt).toLocaleDateString(), icon:'🕒', color:'var(--text3)' },
          ].map(f => (
            <div key={f.label} className="card" style={{ padding:20 }}>
              <div style={{ display:'flex', gap:14, alignItems:'center' }}>
                <div style={{ width:44, height:44, borderRadius:12, background:f.color+'18', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>{f.icon}</div>
                <div>
                  <p style={{ fontSize:10, color:'var(--text3)', fontWeight:700, textTransform:'uppercase', letterSpacing:.6 }}>{f.label}</p>
                  <p style={{ fontSize:20, fontWeight:800, color:f.color }}>{f.value}</p>
                </div>
              </div>
            </div>
          ))}
          <div className="card" style={{ padding:20 }}>
            <p style={{ fontSize:10, color:'var(--text3)', fontWeight:700, textTransform:'uppercase', letterSpacing:.6, marginBottom:10 }}>⚠️ Allergies</p>
            {record.allergies.length === 0
              ? <p style={{ color:'var(--text3)', fontSize:13 }}>None recorded</p>
              : <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                  {record.allergies.map(a => <span key={a} className="badge badge-red">{a}</span>)}
                </div>}
          </div>
          <div className="card" style={{ padding:20 }}>
            <p style={{ fontSize:10, color:'var(--text3)', fontWeight:700, textTransform:'uppercase', letterSpacing:.6, marginBottom:10 }}>🏥 Conditions</p>
            {record.conditions.length === 0
              ? <p style={{ color:'var(--text3)', fontSize:13 }}>None recorded</p>
              : <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                  {record.conditions.map(c => <span key={c} className="badge badge-amber">{c}</span>)}
                </div>}
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding:60, textAlign:'center' }}>
          <p style={{ fontSize:36, marginBottom:12 }}>📋</p>
          <p style={{ fontSize:16, fontWeight:700, marginBottom:6 }}>No health record yet</p>
          <p style={{ color:'var(--text3)', fontSize:14, marginBottom:16 }}>Create your medical profile to share with doctors.</p>
          <button className="btn-primary" onClick={() => setEditing(true)}>Create Health Record</button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// INBOX (patient + doctor)
// ─────────────────────────────────────────────────────────────────────────────
export function InboxPage() {
  const { user }  = useAuth();
  const [notifs,  setNotifs]  = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const isDoctor = user?.role === 'doctor';
  const api      = isDoctor ? doctorApi : patientApi;

  useEffect(() => {
    (api as any).getNotifications().then(setNotifs).finally(() => setLoading(false));
  }, []);

  const markAll = async () => {
    await (api as any).markAllRead();
    setNotifs(p => p.map(n => ({ ...n, read:true })));
  };
  const markOne = async (id: string) => {
    await (api as any).markNotifRead(id);
    setNotifs(p => p.map(n => n.id===id ? { ...n, read:true } : n));
  };

  const TYPE_ICON: Record<string,string> = { med:'💊', appt:'📅', note:'📝', system:'🔔', lab:'🔬', refill:'⚠️', verification:'✅' };
  const unread = notifs.filter(n => !n.read).length;

  if (loading) return <Spinner />;

  return (
    <div style={{ animation:'fadeIn .3s ease' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24 }}>
        <div>
          <h2 className="section-title">🔔 Inbox</h2>
          <p className="section-sub">{unread} unread notification{unread!==1?'s':''}</p>
        </div>
        {unread > 0 && <button className="btn-ghost" onClick={markAll}>✓ Mark All Read</button>}
      </div>

      {notifs.length === 0 ? (
        <div className="card" style={{ padding:60, textAlign:'center' }}>
          <p style={{ fontSize:36, marginBottom:12 }}>🔔</p>
          <p style={{ fontSize:16, fontWeight:700, marginBottom:6 }}>All caught up!</p>
          <p style={{ color:'var(--text3)', fontSize:14 }}>No notifications yet.</p>
        </div>
      ) : notifs.map(n => (
        <div key={n.id} onClick={() => !n.read && markOne(n.id)}
          style={{ padding:'14px 18px', borderRadius:12, border:`1.5px solid ${n.read ? 'var(--border)' : 'var(--sky-20)'}`, background: n.read ? 'var(--white)' : 'var(--sky-10)', cursor: n.read ? 'default' : 'pointer', display:'flex', alignItems:'flex-start', gap:14, marginBottom:8, transition:'all .15s' }}>
          <span style={{ fontSize:20, flexShrink:0, marginTop:2 }}>{TYPE_ICON[n.type]||'🔔'}</span>
          <div style={{ flex:1 }}>
            <p style={{ fontSize:13, fontWeight: n.read ? 500 : 700, color:'var(--text1)', lineHeight:1.6 }}>{n.message}</p>
            <p style={{ fontSize:11, color:'var(--text3)', marginTop:4 }}>{new Date(n.createdAt).toLocaleString()}</p>
          </div>
          {!n.read && <div style={{ width:8, height:8, borderRadius:'50%', background:'var(--sky)', flexShrink:0, marginTop:6 }} />}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DOCTOR SCHEDULE
// ─────────────────────────────────────────────────────────────────────────────
export function DoctorSchedule({ showToast = noop }: Props) {
  const [appts,      setAppts]      = useState<Appointment[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [filter,     setFilter]     = useState<'today'|'pending'|'all'>('today');
  const [noteId,     setNoteId]     = useState<string|null>(null);
  const [noteText,   setNoteText]   = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    doctorApi.getAppointments().then(setAppts).finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id: string, status: string) => {
    try {
      const updated = await doctorApi.updateApptStatus(id, status);
      setAppts(p => p.map(a => a.id===id ? { ...a, ...updated } : a));
      showToast(`Appointment ${status}`, 'success');
    } catch { showToast('Update failed', 'error'); }
  };

  const saveNote = async (id: string) => {
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      await doctorApi.saveVisitNote(id, noteText);
      setAppts(p => p.map(a => a.id===id ? { ...a, visitNote:noteText, status:'completed' as any } : a));
      setNoteId(null); setNoteText('');
      showToast('Visit note saved! ✅', 'success');
    } catch { showToast('Save failed', 'error'); }
    finally { setSavingNote(false); }
  };

  const today = new Date().toISOString().split('T')[0];
  const filtered = appts.filter(a => {
    if (filter==='today')   return a.date===today;
    if (filter==='pending') return a.status==='pending';
    return true;
  }).sort((a,b) => a.date.localeCompare(b.date)||a.time.localeCompare(b.time));

  if (loading) return <Spinner />;

  return (
    <div style={{ animation:'fadeIn .3s ease' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:24 }}>
        <div>
          <h2 className="section-title">📅 Schedule</h2>
          <p className="section-sub">{appts.filter(a=>a.date===today).length} appointments today</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          {(['today','pending','all'] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)}
              style={{ padding:'7px 14px', borderRadius:8, border:`1.5px solid ${filter===f?'var(--sky)':'var(--border)'}`, background:filter===f?'var(--sky)':'var(--white)', color:filter===f?'#fff':'var(--text2)', fontSize:12, fontWeight:600, cursor:'pointer', fontFamily:'inherit', textTransform:'capitalize' }}>
              {f} {f==='pending' ? `(${appts.filter(a=>a.status==='pending').length})` : ''}
            </button>
          ))}
        </div>
      </div>

      {filtered.length===0 ? (
        <div className="card" style={{ padding:60, textAlign:'center' }}>
          <p style={{ fontSize:36, marginBottom:12 }}>📅</p>
          <p style={{ color:'var(--text3)', fontSize:14 }}>No {filter!=='all'?filter:''} appointments.</p>
        </div>
      ) : filtered.map(appt => (
        <div key={appt.id} className="card" style={{ padding:20, marginBottom:14 }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
            <div style={{ display:'flex', gap:14 }}>
              <div style={{ width:50, height:50, borderRadius:12, background:'var(--sky-10)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', flexShrink:0, border:'1.5px solid var(--sky-20)' }}>
                <p style={{ fontSize:10, fontWeight:700, color:'var(--sky)', textTransform:'uppercase' }}>
                  {new Date(appt.date+'T12:00:00').toLocaleDateString('en-US',{month:'short'})}
                </p>
                <p style={{ fontSize:18, fontWeight:800, color:'var(--deep)', lineHeight:1 }}>
                  {new Date(appt.date+'T12:00:00').getDate()}
                </p>
              </div>
              <div>
                <p style={{ fontSize:14, fontWeight:700 }}>{appt.patientName}</p>
                <p style={{ fontSize:12, color:'var(--text3)' }}>⏰ {appt.time} &nbsp;·&nbsp; {appt.reason}</p>
                {appt.isRecurring && <span style={{ fontSize:11, color:'var(--purple)', fontWeight:600 }}>🔄 Recurring</span>}
              </div>
            </div>
            <span className={`badge ${appt.status==='confirmed'?'badge-green':appt.status==='completed'?'badge-slate':appt.status==='cancelled'?'badge-red':'badge-amber'}`}>
              {appt.status}
            </span>
          </div>

          {appt.status!=='cancelled' && appt.status!=='completed' && (
            <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom: noteId===appt.id ? 12 : 0 }}>
              {appt.status==='pending' && (
                <button onClick={() => updateStatus(appt.id,'confirmed')}
                  style={{ padding:'6px 14px', borderRadius:8, border:'1.5px solid var(--green)', background:'var(--green-10)', color:'#059669', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                  ✓ Confirm
                </button>
              )}
              {appt.status==='confirmed' && (
                <button onClick={() => { setNoteId(appt.id); setNoteText(appt.visitNote||''); }}
                  style={{ padding:'6px 14px', borderRadius:8, border:'1.5px solid var(--sky)', background:'var(--sky-10)', color:'var(--deep)', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'inherit' }}>
                  📝 Add Visit Note
                </button>
              )}
              <button onClick={() => updateStatus(appt.id,'cancelled')}
                style={{ padding:'6px 12px', borderRadius:8, border:'1.5px solid var(--border)', background:'var(--white)', color:'var(--text3)', fontSize:12, cursor:'pointer', fontFamily:'inherit' }}>
                Cancel
              </button>
            </div>
          )}

          {appt.visitNote && noteId!==appt.id && (
            <div style={{ marginTop:10, padding:'10px 14px', background:'var(--sky-10)', borderRadius:8 }}>
              <p style={{ fontSize:10, fontWeight:700, color:'var(--deep)', marginBottom:3 }}>VISIT NOTE</p>
              <p style={{ fontSize:13, color:'var(--text2)' }}>{appt.visitNote}</p>
            </div>
          )}

          {noteId===appt.id && (
            <div>
              <label className="label-upper">Visit Note</label>
              <textarea className="form-input" placeholder="Enter visit observations, diagnosis, treatment plan..." value={noteText} onChange={e => setNoteText(e.target.value)} style={{ height:100, marginBottom:10 }} />
              <div style={{ display:'flex', gap:8 }}>
                <button className="btn-primary" onClick={() => saveNote(appt.id)} disabled={savingNote}>
                  {savingNote ? '⏳ Saving...' : '💾 Save & Complete'}
                </button>
                <button className="btn-ghost" onClick={() => { setNoteId(null); setNoteText(''); }}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DOCTOR PATIENTS PAGE
// ─────────────────────────────────────────────────────────────────────────────
export function DoctorPatientsPage({ showToast = noop }: Props) {
  const [patients,   setPatients]   = useState<any[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [selected,   setSelected]   = useState<string|null>(null);
  const [labsMap,    setLabsMap]    = useState<Record<string,any[]>>({});
  const [annotating, setAnnotating] = useState<string|null>(null);
  const [annotation, setAnnotation] = useState('');
  const [saving,     setSaving]     = useState(false);

  useEffect(() => {
    doctorApi.getPatients().then(setPatients).finally(() => setLoading(false));
  }, []);

  const loadLabs = async (patientId: string) => {
    if (labsMap[patientId] !== undefined) return;
    try {
      const labs = await doctorApi.getLabResults(patientId);
      setLabsMap(p => ({ ...p, [patientId]: labs }));
    } catch { setLabsMap(p => ({ ...p, [patientId]: [] })); }
  };

  const annotate = async (labId: string) => {
    if (!annotation.trim()) return;
    setSaving(true);
    try {
      const updated = await doctorApi.annotateLabResult(labId, annotation);
      setLabsMap(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(pid => {
          next[pid] = next[pid].map((l: any) => l.id===labId ? updated : l);
        });
        return next;
      });
      setAnnotating(null); setAnnotation('');
      showToast('Annotation saved! 🔬', 'success');
    } catch { showToast('Save failed', 'error'); }
    finally { setSaving(false); }
  };

  if (loading) return <Spinner />;

  return (
    <div style={{ animation:'fadeIn .3s ease' }}>
      <div style={{ marginBottom:24 }}>
        <h2 className="section-title">👥 My Patients</h2>
        <p className="section-sub">{patients.length} patient{patients.length!==1?'s':''} with appointments</p>
      </div>

      {patients.length===0 ? (
        <div className="card" style={{ padding:60, textAlign:'center' }}>
          <p style={{ fontSize:36, marginBottom:12 }}>👥</p>
          <p style={{ fontSize:16, fontWeight:700, marginBottom:6 }}>No patients yet</p>
          <p style={{ color:'var(--text3)', fontSize:14 }}>Patients who book appointments with you will appear here.</p>
        </div>
      ) : patients.map(patient => {
        const isOpen = selected===patient.id;
        const labs   = labsMap[patient.id] || [];
        return (
          <div key={patient.id} className="card" style={{ marginBottom:14 }}>
            <div style={{ padding:20, display:'flex', justifyContent:'space-between', alignItems:'center', cursor:'pointer' }}
              onClick={() => { const next = isOpen ? null : patient.id; setSelected(next); if (next) loadLabs(next); }}>
              <div style={{ display:'flex', gap:14, alignItems:'center' }}>
                <div style={{ width:44, height:44, borderRadius:'50%', background:'linear-gradient(135deg,#0EA5E9,#10B981)', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:800, fontSize:16, flexShrink:0 }}>
                  {patient.name.split(' ').map((w:string) => w[0]).join('').slice(0,2)}
                </div>
                <div>
                  <p style={{ fontSize:14, fontWeight:700 }}>{patient.name}</p>
                  <p style={{ fontSize:12, color:'var(--text3)' }}>{patient.email} &nbsp;·&nbsp; {patient.appointments?.length||0} appointments</p>
                </div>
              </div>
              <div style={{ display:'flex', gap:10, alignItems:'center' }}>
                {patient.record?.bloodType && <span className="badge badge-red">{patient.record.bloodType}</span>}
                <span style={{ fontSize:16, color:'var(--text3)' }}>{isOpen ? '▲' : '▼'}</span>
              </div>
            </div>

            {isOpen && (
              <div style={{ borderTop:'1px solid var(--border)', padding:20 }}>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20, marginBottom:20 }}>
                  <div>
                    <p style={{ fontSize:10, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:.8, marginBottom:10 }}>Health Record</p>
                    {patient.record ? (
                      <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                        {[['Blood Type',patient.record.bloodType],['Weight',patient.record.weight],['Height',patient.record.height]].map(([l,v]) => (
                          <div key={l} style={{ display:'flex', justifyContent:'space-between', padding:'6px 10px', background:'var(--surface)', borderRadius:7 }}>
                            <span style={{ fontSize:12, color:'var(--text3)' }}>{l}</span>
                            <span style={{ fontSize:12, fontWeight:700 }}>{v||'—'}</span>
                          </div>
                        ))}
                        {patient.record.allergies?.length>0 && (
                          <div style={{ marginTop:4 }}>
                            <p style={{ fontSize:10, color:'var(--text3)', marginBottom:4 }}>ALLERGIES</p>
                            <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                              {patient.record.allergies.map((a:string) => <span key={a} className="badge badge-red">{a}</span>)}
                            </div>
                          </div>
                        )}
                        {patient.record.conditions?.length>0 && (
                          <div style={{ marginTop:4 }}>
                            <p style={{ fontSize:10, color:'var(--text3)', marginBottom:4 }}>CONDITIONS</p>
                            <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                              {patient.record.conditions.map((c:string) => <span key={c} className="badge badge-amber">{c}</span>)}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : <p style={{ color:'var(--text3)', fontSize:13 }}>No health record on file.</p>}
                  </div>
                  <div>
                    <p style={{ fontSize:10, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:.8, marginBottom:10 }}>Current Medications</p>
                    {patient.medications?.length>0 ? patient.medications.map((m:any) => (
                      <div key={m.id} style={{ display:'flex', gap:8, alignItems:'center', marginBottom:8 }}>
                        <div style={{ width:8, height:8, borderRadius:'50%', background:m.color, flexShrink:0 }} />
                        <p style={{ fontSize:13 }}>{m.name} <span style={{ color:'var(--text3)', fontSize:11 }}>{m.dosage} · {m.frequency}</span></p>
                      </div>
                    )) : <p style={{ color:'var(--text3)', fontSize:13 }}>No medications on file.</p>}
                  </div>
                </div>

                <div>
                  <p style={{ fontSize:10, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:.8, marginBottom:10 }}>Lab Results</p>
                  {labs.length===0 ? (
                    <p style={{ color:'var(--text3)', fontSize:13 }}>No lab results uploaded.</p>
                  ) : labs.map((lab:any) => (
                    <div key={lab.id} style={{ padding:14, background:'var(--surface)', borderRadius:10, marginBottom:10, border:'1px solid var(--border)' }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
                        <div>
                          <p style={{ fontSize:13, fontWeight:700 }}>{lab.title}</p>
                          <p style={{ fontSize:11, color:'var(--text3)' }}>{new Date(lab.uploadedAt).toLocaleDateString()}</p>
                        </div>
                        <div style={{ display:'flex', gap:8 }}>
                          <a href={`http://localhost:8080${lab.fileUrl}`} target="_blank" rel="noreferrer" className="btn-ghost" style={{ fontSize:11, textDecoration:'none' }}>👁 View</a>
                          <button className="btn-ghost" style={{ fontSize:11 }} onClick={() => { setAnnotating(annotating===lab.id?null:lab.id); setAnnotation(lab.annotation||''); }}>
                            {annotating===lab.id ? 'Cancel' : '✏️ Annotate'}
                          </button>
                        </div>
                      </div>
                      {lab.annotation && annotating!==lab.id && (
                        <div style={{ padding:'8px 12px', background:'var(--sky-10)', borderRadius:8 }}>
                          <p style={{ fontSize:10, fontWeight:700, color:'var(--deep)', marginBottom:3 }}>ANNOTATION</p>
                          <p style={{ fontSize:12, color:'var(--text2)' }}>{lab.annotation}</p>
                        </div>
                      )}
                      {annotating===lab.id && (
                        <div style={{ marginTop:8 }}>
                          <textarea className="form-input" placeholder="Write your annotation..." value={annotation} onChange={e => setAnnotation(e.target.value)} style={{ height:80, marginBottom:8 }} />
                          <button className="btn-primary" style={{ fontSize:12 }} onClick={() => annotate(lab.id)} disabled={saving}>
                            {saving ? '⏳ Saving...' : '💾 Save Annotation'}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DOCTOR AVAILABILITY PAGE
// ─────────────────────────────────────────────────────────────────────────────
export function DoctorAvailabilityPage({ showToast = noop }: Props) {
  const [avail,   setAvail]   = useState<DoctorAvailability[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);
  const [form, setForm] = useState({ dayOfWeek:1, startTime:'09:00', endTime:'17:00', slotDuration:30 });

  const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

  useEffect(() => {
    doctorApi.getAvailability().then(setAvail).finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const entry = await doctorApi.setAvailability(form);
      setAvail(prev => {
        const idx = prev.findIndex(a => a.dayOfWeek===form.dayOfWeek);
        return idx>=0 ? prev.map((a,i) => i===idx ? entry : a) : [...prev, entry];
      });
      showToast('Availability updated! 🗓', 'success');
    } catch { showToast('Save failed', 'error'); }
    finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    try {
      await doctorApi.deleteAvailability(id);
      setAvail(p => p.filter(a => a.id!==id));
      showToast('Removed', 'info');
    } catch { showToast('Delete failed', 'error'); }
  };

  if (loading) return <Spinner />;

  return (
    <div style={{ animation:'fadeIn .3s ease' }}>
      <div style={{ marginBottom:24 }}>
        <h2 className="section-title">🗓 Manage Availability</h2>
        <p className="section-sub">Set days and hours you accept appointments</p>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
        <div className="card" style={{ padding:22 }}>
          <h3 style={{ fontSize:14, fontWeight:700, marginBottom:18 }}>Add / Update Slot</h3>
          <div style={{ marginBottom:14 }}>
            <label className="label-upper">Day of Week</label>
            <select className="form-input" value={form.dayOfWeek} onChange={e => setForm(f => ({ ...f, dayOfWeek:Number(e.target.value) }))}>
              {DAYS.map((d,i) => <option key={d} value={i}>{d}</option>)}
            </select>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:14 }}>
            <div>
              <label className="label-upper">Start Time</label>
              <input type="time" className="form-input" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime:e.target.value }))} />
            </div>
            <div>
              <label className="label-upper">End Time</label>
              <input type="time" className="form-input" value={form.endTime} onChange={e => setForm(f => ({ ...f, endTime:e.target.value }))} />
            </div>
          </div>
          <div style={{ marginBottom:18 }}>
            <label className="label-upper">Appointment Duration</label>
            <select className="form-input" value={form.slotDuration} onChange={e => setForm(f => ({ ...f, slotDuration:Number(e.target.value) }))}>
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>1 hour</option>
            </select>
          </div>
          <button className="btn-primary" onClick={save} disabled={saving} style={{ width:'100%', justifyContent:'center' }}>
            {saving ? '⏳ Saving...' : '💾 Save Availability'}
          </button>
        </div>

        <div className="card" style={{ padding:22 }}>
          <h3 style={{ fontSize:14, fontWeight:700, marginBottom:18 }}>Current Schedule</h3>
          {avail.length===0 ? (
            <div style={{ textAlign:'center', padding:'30px 0' }}>
              <p style={{ fontSize:30, marginBottom:10 }}>📅</p>
              <p style={{ color:'var(--text3)', fontSize:13 }}>No availability set yet.</p>
              <p style={{ color:'var(--text3)', fontSize:12, marginTop:4 }}>Patients can't book until you add slots.</p>
            </div>
          ) : [...avail].sort((a,b) => a.dayOfWeek-b.dayOfWeek).map(a => (
            <div key={a.id} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 14px', background:'var(--surface)', borderRadius:10, border:'1px solid var(--border)', marginBottom:10 }}>
              <div>
                <p style={{ fontSize:13, fontWeight:700 }}>{DAYS[a.dayOfWeek]}</p>
                <p style={{ fontSize:12, color:'var(--text3)' }}>{a.startTime} – {a.endTime} &nbsp;·&nbsp; {a.slotDuration}min slots</p>
              </div>
              <button onClick={() => remove(a.id)}
                style={{ background:'none', border:'none', color:'var(--text3)', cursor:'pointer', fontSize:17, padding:'4px 6px', borderRadius:6, fontFamily:'inherit' }}
                onMouseEnter={e => (e.currentTarget as HTMLButtonElement).style.color='var(--red)'}
                onMouseLeave={e => (e.currentTarget as HTMLButtonElement).style.color='var(--text3)'}>
                🗑
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
