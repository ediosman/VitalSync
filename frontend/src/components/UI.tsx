import React from 'react';
import { Toast, ToastType } from '../hooks/useToast';
import { User } from '../types';

// ── TOAST ─────────────────────────────────────────────────────────────────────
const TC: Record<ToastType, { bg: string; border: string; text: string; icon: string }> = {
  success:  { bg: '#F0FDF9', border: '#10B981', text: '#065F46', icon: '✅' },
  error:    { bg: '#FEF2F2', border: '#EF4444', text: '#991B1B', icon: '❌' },
  info:     { bg: '#EFF6FF', border: '#0EA5E9', text: '#0369A1', icon: 'ℹ️' },
  whatsapp: { bg: '#F0FDF4', border: '#25D366', text: '#166534', icon: '💬' },
};

export function ToastContainer({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {toasts.map(t => {
        const c = TC[t.type];
        return (
          <div key={t.id} style={{ background: c.bg, border: `1.5px solid ${c.border}`, borderRadius: 12, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, minWidth: 300, maxWidth: 380, boxShadow: '0 8px 24px rgba(0,0,0,.12)', animation: 'slideInRight .3s ease' }}>
            <span style={{ fontSize: 18 }}>{c.icon}</span>
            <span style={{ flex: 1, color: c.text, fontSize: 13, fontWeight: 500 }}>{t.message}</span>
            <button onClick={() => onDismiss(t.id)} style={{ background: 'none', border: 'none', color: c.text, cursor: 'pointer', fontSize: 18, opacity: .6, padding: 0 }}>×</button>
          </div>
        );
      })}
    </div>
  );
}

// ── AVATAR ────────────────────────────────────────────────────────────────────
export function Avatar({ name, role, size = 36, photoUrl }: { name: string; role: string; size?: number; photoUrl?: string }) {
  if (photoUrl) return <img src={`http://localhost:8080${photoUrl}`} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />;
  const initials = name.split(' ').filter(w => !w.startsWith('Dr')).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const bg = role === 'doctor' ? 'linear-gradient(135deg,#0369A1,#0EA5E9)' : role === 'admin' ? 'linear-gradient(135deg,#7C3AED,#A78BFA)' : 'linear-gradient(135deg,#0EA5E9,#10B981)';
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: size * .36, flexShrink: 0 }}>
      {initials}
    </div>
  );
}

// ── SPINNER ───────────────────────────────────────────────────────────────────
export function Spinner() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
      <div className="spinner" />
    </div>
  );
}

// ── NAV ITEMS ─────────────────────────────────────────────────────────────────
const patientNav = [
  { id: 'dashboard',    icon: '⊞',  label: 'Dashboard'       },
  { id: 'medications',  icon: '💊', label: 'Medications'     },
  { id: 'vitals',       icon: '📈', label: 'Vitals Tracker'  },
  { id: 'appointments', icon: '📅', label: 'Appointments'    },
  { id: 'book',         icon: '🗓', label: 'Book Appointment'},
  { id: 'prescriptions',icon: '📄', label: 'Prescriptions'   },
  { id: 'labs',         icon: '🔬', label: 'Lab Results'     },
  { id: 'symptoms',     icon: '🩺', label: 'Symptom Checker' },
  { id: 'records',      icon: '📋', label: 'Health Records'  },
  { id: 'inbox',        icon: '🔔', label: 'Inbox'           },
  { id: 'profile',      icon: '👤', label: 'Profile'         },
];

const doctorNav = [
  { id: 'dashboard',    icon: '⊞',  label: 'Dashboard'      },
  { id: 'schedule',     icon: '📅', label: 'Schedule'       },
  { id: 'patients',     icon: '👥', label: 'My Patients'    },
  { id: 'prescriptions',icon: '📄', label: 'Prescriptions'  },
  { id: 'analytics',    icon: '📊', label: 'Analytics'      },
  { id: 'availability', icon: '🗓', label: 'Availability'   },
  { id: 'inbox',        icon: '🔔', label: 'Inbox'          },
  { id: 'profile',      icon: '👤', label: 'Profile'        },
];

const adminNav = [
  { id: 'admin', icon: '🛡️', label: 'Admin Panel' },
];

interface SidebarProps {
  user: User;
  activeTab: string;
  setActiveTab: (t: string) => void;
  onLogout: () => void;
  unreadCount: number;
}

export function Sidebar({ user, activeTab, setActiveTab, onLogout, unreadCount }: SidebarProps) {
  const nav = user.role === 'admin' ? adminNav : user.role === 'doctor' ? doctorNav : patientNav;

  return (
    <div style={{ width: 220, minHeight: '100vh', background: 'var(--white)', borderRight: '1.5px solid var(--border)', display: 'flex', flexDirection: 'column', flexShrink: 0, position: 'sticky', top: 0, height: '100vh' }}>
      {/* Logo */}
      <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 34, height: 34, background: 'linear-gradient(135deg,#0EA5E9,#0369A1)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, boxShadow: '0 4px 12px rgba(14,165,233,.3)' }}>⚕️</div>
          <div>
            <span style={{ fontFamily: "'Fraunces',serif", fontSize: 18, fontWeight: 800, color: 'var(--deep)', letterSpacing: -.5 }}>VitalSync</span>
            <p style={{ fontSize: 9, color: 'var(--text3)', fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase' }}>v3 Platform</p>
          </div>
        </div>
      </div>

      {/* User card */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', background: 'var(--ice)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar name={user.name} role={user.role} size={34} photoUrl={user.photoUrl} />
          <div style={{ overflow: 'hidden', flex: 1 }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text1)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</p>
            <p style={{ fontSize: 10, color: 'var(--sky)', fontWeight: 600 }}>
              {user.role === 'doctor' ? user.specialty : user.role === 'admin' ? '🛡️ Administrator' : 'Patient'}
            </p>
          </div>
        </div>
        {/* Verification status badge for doctors */}
        {user.role === 'doctor' && (
          <div style={{ marginTop: 8, padding: '4px 8px', borderRadius: 6, background: user.isVerified ? 'var(--green-10)' : 'var(--amber-10)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontSize: 10 }}>{user.isVerified ? '✅' : '⏳'}</span>
            <span style={{ fontSize: 10, fontWeight: 700, color: user.isVerified ? '#059669' : '#D97706' }}>
              {user.isVerified ? 'Verified Doctor' : 'Pending Verification'}
            </span>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '8px', overflowY: 'auto' }}>
        {nav.map(item => {
          const active = activeTab === item.id;
          return (
            <button key={item.id} onClick={() => setActiveTab(item.id)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, border: 'none', background: active ? 'var(--sky-10)' : 'transparent', color: active ? 'var(--deep)' : 'var(--text2)', cursor: 'pointer', fontSize: 12, fontWeight: active ? 700 : 500, marginBottom: 1, transition: 'all .18s', textAlign: 'left', position: 'relative' }}>
              {active && <div style={{ position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)', width: 3, height: 18, background: 'var(--sky)', borderRadius: '0 3px 3px 0' }} />}
              <span style={{ fontSize: 14 }}>{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.id === 'inbox' && unreadCount > 0 && (
                <span style={{ background: 'var(--red)', color: '#fff', fontSize: 9, fontWeight: 800, padding: '1px 5px', borderRadius: 10 }}>{unreadCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Logout */}
      <div style={{ padding: '8px', borderTop: '1px solid var(--border)' }}>
        <button onClick={onLogout}
          style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, border: 'none', background: 'transparent', color: 'var(--text3)', cursor: 'pointer', fontSize: 12, fontWeight: 500, transition: 'all .18s' }}
          onMouseOver={e => { (e.currentTarget as any).style.color = 'var(--red)'; (e.currentTarget as any).style.background = 'var(--red-10)'; }}
          onMouseOut={e => { (e.currentTarget as any).style.color = 'var(--text3)'; (e.currentTarget as any).style.background = 'transparent'; }}>
          <span>🚪</span> Sign Out
        </button>
      </div>
    </div>
  );
}
