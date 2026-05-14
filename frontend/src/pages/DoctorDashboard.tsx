import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { doctorApi } from '../services/api';
import { Appointment, DoctorAnalytics } from '../types';
import { Spinner } from '../components/UI';

interface Props { showToast: (m: string, t?: any) => void; setTab: (t: string) => void; }

export default function DoctorDashboard({ showToast, setTab }: Props) {
  const { user }       = useAuth();
  const [todayAppts,   setTodayAppts]   = useState<Appointment[]>([]);
  const [analytics,    setAnalytics]    = useState<DoctorAnalytics | null>(null);
  const [loading,      setLoading]      = useState(true);
  const [updatingId,   setUpdatingId]   = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      doctorApi.getTodayAppointments(),
      doctorApi.getAnalytics(),
    ]).then(([appts, ana]) => {
      setTodayAppts(appts);
      setAnalytics(ana);
    }).catch(() => showToast('Failed to load dashboard', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const updateStatus = async (id: string, status: string) => {
    setUpdatingId(id);
    try {
      const updated = await doctorApi.updateApptStatus(id, status);
      setTodayAppts(prev => prev.map(a => a.id === id ? { ...a, ...updated } : a));
      showToast(`Appointment ${status}`, 'success');
    } catch { showToast('Update failed', 'error'); }
    finally { setUpdatingId(null); }
  };

  if (loading) return <Spinner />;

  const now = new Date();
  return (
    <div style={{ animation: 'fadeIn .3s ease' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h2 className="section-title">Good {now.getHours() < 12 ? 'morning' : now.getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name.replace('Dr.', 'Dr.')} 👨‍⚕️</h2>
        <p className="section-sub">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
      </div>

      {/* Stats */}
      {analytics && (
        <div className="grid-4" style={{ marginBottom: 24 }}>
          {[
            { label: "Today's Appointments", value: analytics.todayAppointments, icon: '📅', color: 'var(--sky)'   },
            { label: 'Total Patients',        value: analytics.totalPatients,     icon: '👥', color: 'var(--deep)'  },
            { label: 'Prescriptions Issued',  value: analytics.totalPrescriptions,icon: '📄', color: 'var(--green)' },
            { label: 'Completed',             value: analytics.completedAppointments, icon: '✅', color: 'var(--amber)' },
          ].map(s => (
            <div key={s.label} className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 600, marginBottom: 6 }}>{s.label}</p>
                  <p style={{ fontSize: 28, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</p>
                </div>
                <span style={{ fontSize: 22 }}>{s.icon}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid-2">
        {/* Today's Schedule */}
        <div className="card" style={{ padding: 20, gridColumn: '1 / -1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700 }}>📅 Today's Schedule</h3>
            <button className="btn-ghost" style={{ fontSize: 11 }} onClick={() => setTab('schedule')}>Full Schedule →</button>
          </div>

          {todayAppts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 0' }}>
              <p style={{ fontSize: 30, marginBottom: 10 }}>🗓</p>
              <p style={{ color: 'var(--text3)', fontSize: 14 }}>No appointments today — a quiet day!</p>
              <button className="btn-ghost" style={{ marginTop: 12 }} onClick={() => setTab('availability')}>Set Availability</button>
            </div>
          ) : (
            <div>
              {todayAppts.map(appt => (
                <div key={appt.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
                  {/* Time */}
                  <div style={{ width: 60, textAlign: 'center', flexShrink: 0 }}>
                    <p style={{ fontSize: 15, fontWeight: 800, color: 'var(--deep)' }}>{appt.time}</p>
                  </div>

                  {/* Patient info */}
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,#0EA5E9,#10B981)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                    {(appt.patientName || '?').split(' ').map(w => w[0]).join('').slice(0, 2)}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 700 }}>{appt.patientName}</p>
                    <p style={{ fontSize: 11, color: 'var(--text3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{appt.reason}</p>
                    {appt.visitNote && <p style={{ fontSize: 11, color: 'var(--sky)', marginTop: 2 }}>📝 Note saved</p>}
                  </div>

                  {/* Status badge */}
                  <span className={`badge ${appt.status === 'confirmed' ? 'badge-green' : appt.status === 'completed' ? 'badge-slate' : appt.status === 'cancelled' ? 'badge-red' : 'badge-amber'}`}>
                    {appt.status}
                  </span>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {appt.status === 'pending' && (
                      <button onClick={() => updateStatus(appt.id, 'confirmed')} disabled={updatingId === appt.id}
                        style={{ padding: '5px 10px', borderRadius: 7, border: '1.5px solid var(--green)', background: 'var(--green-10)', color: '#059669', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                        ✓ Confirm
                      </button>
                    )}
                    {(appt.status === 'confirmed' || appt.status === 'pending') && (
                      <button onClick={() => updateStatus(appt.id, 'cancelled')} disabled={updatingId === appt.id}
                        style={{ padding: '5px 10px', borderRadius: 7, border: '1.5px solid var(--border)', background: 'var(--white)', color: 'var(--text3)', fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                        Cancel
                      </button>
                    )}
                    {appt.status === 'confirmed' && (
                      <button onClick={() => setTab('schedule')}
                        style={{ padding: '5px 10px', borderRadius: 7, border: '1.5px solid var(--sky)', background: 'var(--sky-10)', color: 'var(--deep)', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                        Start
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick actions */}
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>⚡ Quick Actions</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { icon: '👥', label: 'View My Patients',     tab: 'patients'      },
              { icon: '📄', label: 'Write Prescription',   tab: 'prescriptions' },
              { icon: '📊', label: 'View Analytics',       tab: 'analytics'     },
              { icon: '🗓', label: 'Manage Availability',  tab: 'availability'  },
            ].map(a => (
              <button key={a.tab} onClick={() => setTab(a.tab)}
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 9, border: '1.5px solid var(--border)', background: 'var(--white)', cursor: 'pointer', textAlign: 'left', fontSize: 13, fontWeight: 600, color: 'var(--text1)', transition: 'all .15s', fontFamily: 'inherit' }}
                onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--sky)'; (e.currentTarget as HTMLButtonElement).style.background = 'var(--sky-10)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)'; (e.currentTarget as HTMLButtonElement).style.background = 'var(--white)'; }}>
                <span style={{ fontSize: 16 }}>{a.icon}</span>{a.label}
              </button>
            ))}
          </div>
        </div>

        {/* Analytics summary */}
        {analytics && (
          <div className="card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>📊 This Month at a Glance</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {Object.entries(analytics.byStatus).map(([status, count]) => {
                const colors: Record<string, string> = { confirmed: 'var(--green)', pending: 'var(--amber)', cancelled: 'var(--red)', completed: 'var(--sky)' };
                return (
                  <div key={status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'var(--surface)', borderRadius: 8 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', textTransform: 'capitalize' }}>{status}</span>
                    <span style={{ fontSize: 14, fontWeight: 800, color: colors[status] || 'var(--text1)' }}>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
