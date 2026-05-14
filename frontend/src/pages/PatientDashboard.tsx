import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { patientApi } from '../services/api';
import { Medication, Appointment, Vitals, Notification } from '../types';
import { Spinner } from '../components/UI';

interface Props { showToast: (m: string, t?: any) => void; setTab: (t: string) => void; }

export default function PatientDashboard({ showToast, setTab }: Props) {
  const { user } = useAuth();
  const [meds,    setMeds]    = useState<Medication[]>([]);
  const [appts,   setAppts]   = useState<Appointment[]>([]);
  const [vitals,  setVitals]  = useState<Vitals[]>([]);
  const [notifs,  setNotifs]  = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      patientApi.getMedications(),
      patientApi.getAppointments(),
      patientApi.getVitals(undefined, 7),
      patientApi.getNotifications(),
    ]).then(([m, a, v, n]) => {
      setMeds(m); setAppts(a); setVitals(v); setNotifs(n);
    }).catch(() => showToast('Failed to load dashboard', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const toggleMed = async (id: string) => {
    try {
      const updated = await patientApi.toggleMed(id);
      setMeds(prev => prev.map(m => m.id === id ? updated : m));
    } catch {
      showToast('Failed to update medication', 'error');
    }
  };

  if (loading) return <Spinner />;

  const today         = new Date().toISOString().split('T')[0];
  const upcomingAppts = appts.filter(a => a.date >= today && a.status !== 'cancelled').slice(0, 3);
  const takenToday    = meds.filter(m => m.taken).length;
  const unread        = notifs.filter(n => !n.read).length;

  // Latest unique vital per type
  const latestVitals = Object.values(
    vitals.reduce((acc: Record<string, Vitals>, v) => { acc[v.type] = v; return acc; }, {})
  );

  return (
    <div style={{ animation: 'fadeIn .3s ease' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h2 className="section-title">Welcome back, {user?.name.split(' ')[0]} 👋</h2>
        <p className="section-sub">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>

      {/* Stats row */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        {[
          { label: 'Medications Today', value: `${takenToday}/${meds.length}`, icon: '💊', color: 'var(--sky)',   sub: takenToday === meds.length && meds.length > 0 ? '✅ All taken!' : 'taken' },
          { label: 'Upcoming Appts',    value: upcomingAppts.length,           icon: '📅', color: 'var(--deep)',  sub: 'scheduled' },
          { label: 'Unread Alerts',     value: unread,                          icon: '🔔', color: unread > 0 ? 'var(--amber)' : 'var(--green)', sub: 'notifications' },
          { label: 'Vitals Tracked',    value: vitals.length,                   icon: '📈', color: 'var(--green)', sub: 'last 7 days' },
        ].map(s => (
          <div key={s.label} className="card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 600, marginBottom: 6 }}>{s.label}</p>
                <p style={{ fontSize: 28, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</p>
                <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>{s.sub}</p>
              </div>
              <span style={{ fontSize: 22 }}>{s.icon}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid-2">
        {/* Today's Medications */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700 }}>💊 Today's Medications</h3>
            <button className="btn-ghost" style={{ fontSize: 11 }} onClick={() => setTab('medications')}>View All →</button>
          </div>
          {meds.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <p style={{ fontSize: 24, marginBottom: 8 }}>💊</p>
              <p style={{ color: 'var(--text3)', fontSize: 13 }}>No medications added.</p>
              <button className="btn-primary" style={{ marginTop: 10, fontSize: 12 }} onClick={() => setTab('medications')}>Add Medication</button>
            </div>
          ) : meds.slice(0, 5).map(med => (
            <div key={med.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: med.color, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 600 }}>{med.name} <span style={{ fontWeight: 400, color: 'var(--text3)' }}>{med.dosage}</span></p>
                <p style={{ fontSize: 11, color: 'var(--text3)' }}>{med.frequency} · Next: {med.nextDose}</p>
              </div>
              <button onClick={() => toggleMed(med.id)}
                style={{ padding: '5px 10px', borderRadius: 7, border: `1.5px solid ${med.taken ? 'var(--green)' : 'var(--border)'}`, background: med.taken ? 'var(--green-10)' : 'var(--white)', color: med.taken ? '#059669' : 'var(--text3)', fontSize: 11, fontWeight: 700, cursor: 'pointer', flexShrink: 0 }}>
                {med.taken ? '✓ Taken' : 'Take'}
              </button>
            </div>
          ))}
        </div>

        {/* Upcoming Appointments */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700 }}>📅 Upcoming Appointments</h3>
            <button className="btn-ghost" style={{ fontSize: 11 }} onClick={() => setTab('book')}>+ Book →</button>
          </div>
          {upcomingAppts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <p style={{ fontSize: 28, marginBottom: 8 }}>🗓</p>
              <p style={{ color: 'var(--text3)', fontSize: 13 }}>No upcoming appointments.</p>
              <button className="btn-primary" style={{ marginTop: 10, fontSize: 12 }} onClick={() => setTab('book')}>Book Now</button>
            </div>
          ) : upcomingAppts.map(appt => (
            <div key={appt.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 700 }}>{appt.doctorName}</p>
                  <p style={{ fontSize: 11, color: 'var(--text3)' }}>{appt.doctorSpecialty}</p>
                  <p style={{ fontSize: 12, color: 'var(--sky)', marginTop: 4 }}>📅 {appt.date} &nbsp;⏰ {appt.time}</p>
                </div>
                <span className={`badge ${appt.status === 'confirmed' ? 'badge-green' : appt.status === 'pending' ? 'badge-amber' : 'badge-slate'}`}>
                  {appt.status}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Recent Vitals */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700 }}>📈 Recent Vitals</h3>
            <button className="btn-ghost" style={{ fontSize: 11 }} onClick={() => setTab('vitals')}>Track →</button>
          </div>
          {latestVitals.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <p style={{ color: 'var(--text3)', fontSize: 13 }}>No vitals recorded yet.</p>
              <button className="btn-primary" style={{ marginTop: 10, fontSize: 12 }} onClick={() => setTab('vitals')}>Log Vitals</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {latestVitals.slice(0, 4).map(v => (
                <div key={v.id} style={{ padding: 12, background: 'var(--surface)', borderRadius: 10 }}>
                  <p style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 0.5 }}>{v.type.replace('_', ' ')}</p>
                  <p style={{ fontSize: 20, fontWeight: 800, color: 'var(--deep)', marginTop: 4 }}>{v.value}</p>
                  <p style={{ fontSize: 10, color: 'var(--text3)' }}>{v.unit}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>⚡ Quick Actions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { icon: '🗓', label: 'Book an Appointment',  tab: 'book'          },
              { icon: '🩺', label: 'Check Symptoms',       tab: 'symptoms'      },
              { icon: '📋', label: 'View Health Records',  tab: 'records'       },
              { icon: '📄', label: 'My Prescriptions',     tab: 'prescriptions' },
              { icon: '🔬', label: 'Lab Results',          tab: 'labs'          },
            ].map(a => (
              <button key={a.tab} onClick={() => setTab(a.tab)}
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 9, border: '1.5px solid var(--border)', background: 'var(--white)', cursor: 'pointer', textAlign: 'left', fontSize: 13, fontWeight: 600, color: 'var(--text1)', transition: 'all .15s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--sky)'; (e.currentTarget as HTMLButtonElement).style.background = 'var(--sky-10)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLButtonElement).style.background = 'var(--white)'; }}>
                <span style={{ fontSize: 16 }}>{a.icon}</span>{a.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
