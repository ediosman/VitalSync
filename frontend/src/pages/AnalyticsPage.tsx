import React, { useEffect, useState } from 'react';
import { doctorApi, patientApi } from '../services/api';
import { DoctorAnalytics } from '../types';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/UI';

const DAYS   = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const STATUS_COLOR: Record<string, string> = { confirmed: '#10B981', pending: '#F59E0B', cancelled: '#EF4444', completed: '#0EA5E9' };

export default function AnalyticsPage() {
  const { user }   = useAuth();
  const [data,     setData]    = useState<DoctorAnalytics | null>(null);
  const [loading,  setLoading] = useState(true);

  useEffect(() => {
    doctorApi.getAnalytics()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;
  if (!data)   return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Failed to load analytics.</div>;

  const maxDow   = Math.max(...data.byDayOfWeek, 1);
  const max30    = Math.max(...data.last30Days.map(d => d.count), 1);
  const totalStatus = Object.values(data.byStatus).reduce((a, b) => a + b, 0) || 1;

  return (
    <div style={{ animation: 'fadeIn .3s ease' }}>
      <div style={{ marginBottom: 24 }}>
        <h2 className="section-title">📊 Practice Analytics</h2>
        <p className="section-sub">Overview of your appointments, patients, and activity</p>
      </div>

      {/* KPI row */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        {[
          { label: 'Total Patients',      value: data.totalPatients,         icon: '👥', color: 'var(--sky)'   },
          { label: 'Total Appointments',  value: data.totalAppointments,     icon: '📅', color: 'var(--deep)'  },
          { label: 'Today',               value: data.todayAppointments,     icon: '🗓', color: 'var(--amber)' },
          { label: 'Prescriptions',       value: data.totalPrescriptions,    icon: '📄', color: 'var(--green)' },
        ].map(k => (
          <div key={k.label} className="card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 600, marginBottom: 6 }}>{k.label}</p>
                <p style={{ fontSize: 30, fontWeight: 800, color: k.color, lineHeight: 1 }}>{k.value}</p>
              </div>
              <span style={{ fontSize: 22 }}>{k.icon}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        {/* By day of week */}
        <div className="card" style={{ padding: 22 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 18 }}>📅 Appointments by Day</h3>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120 }}>
            {DAYS.map((day, i) => {
              const count = data.byDayOfWeek[i] || 0;
              const pct   = (count / maxDow) * 100;
              return (
                <div key={day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--sky)' }}>{count > 0 ? count : ''}</span>
                  <div style={{ width: '100%', display: 'flex', alignItems: 'flex-end', height: 80 }}>
                    <div style={{ width: '100%', height: `${Math.max(pct, 4)}%`, background: 'linear-gradient(180deg,#0EA5E9,#0369A1)', borderRadius: '4px 4px 0 0', minHeight: 4, transition: 'height .4s ease' }} />
                  </div>
                  <span style={{ fontSize: 10, color: 'var(--text3)', fontWeight: 600 }}>{day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* By status */}
        <div className="card" style={{ padding: 22 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 18 }}>📋 Appointment Status</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {Object.entries(data.byStatus).map(([status, count]) => {
              const pct = Math.round((count / totalStatus) * 100);
              return (
                <div key={status}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', textTransform: 'capitalize' }}>{status}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: STATUS_COLOR[status] }}>{count} ({pct}%)</span>
                  </div>
                  <div style={{ height: 8, background: 'var(--surface)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${pct}%`, background: STATUS_COLOR[status], borderRadius: 4, transition: 'width .4s ease' }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 20, padding: 14, background: 'var(--green-10)', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 24 }}>✅</span>
            <div>
              <p style={{ fontSize: 13, fontWeight: 700, color: '#059669' }}>Completion Rate</p>
              <p style={{ fontSize: 22, fontWeight: 800, color: '#059669' }}>
                {data.totalAppointments > 0 ? Math.round((data.completedAppointments / data.totalAppointments) * 100) : 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Last 30 days chart */}
      <div className="card" style={{ padding: 22 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 6 }}>📈 Last 30 Days — Daily Appointments</h3>
        <p style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 18 }}>Activity trend over the past month</p>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 100, padding: '0 4px' }}>
          {data.last30Days.map((d, i) => {
            const pct = (d.count / max30) * 100;
            return (
              <div key={i} title={`${d.date}: ${d.count} appt${d.count !== 1 ? 's' : ''}`}
                style={{ flex: 1, height: `${Math.max(pct, 3)}%`, background: d.count === 0 ? 'var(--border)' : 'linear-gradient(180deg,#0EA5E9,#0369A1)', borderRadius: '3px 3px 0 0', minHeight: 3, cursor: 'default', transition: 'height .3s ease' }} />
            );
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--text3)' }}>{data.last30Days[0]?.date}</span>
          <span style={{ fontSize: 11, color: 'var(--text3)' }}>Today</span>
        </div>
      </div>
    </div>
  );
}
