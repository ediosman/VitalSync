import React, { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import { useToast } from './hooks/useToast';
import { ToastContainer, Sidebar } from './components/UI';
import { patientApi, doctorApi, adminApi } from './services/api';

import LoginPage            from './pages/LoginPage';
import AdminDashboard       from './pages/AdminDashboard';
import UnverifiedDoctorScreen from './pages/UnverifiedDoctorScreen';

// Patient pages
import PatientDashboard     from './pages/PatientDashboard';
import VitalsPage           from './pages/VitalsPage';
import BookAppointmentPage  from './pages/BookAppointmentPage';
import SymptomCheckerPage   from './pages/SymptomCheckerPage';
import PrescriptionsPage    from './pages/PrescriptionsPage';
import LabResultsPage       from './pages/LabResultsPage';
import ProfilePage          from './pages/ProfilePage';
import AnalyticsPage        from './pages/AnalyticsPage';

// Doctor pages
import DoctorDashboard      from './pages/DoctorDashboard';

// Shared pages
import {
  MedicationsPage,
  AppointmentsPage,
  HealthRecordsPage,
  InboxPage,
  DoctorSchedule,
  DoctorPatientsPage,
  DoctorAvailabilityPage,
} from './pages/Pages';

export default function App() {
  const { user, logout, loading } = useAuth();
  const { toasts, showToast, dismiss } = useToast();
  const [tab, setTab]             = useState('dashboard');
  const [unreadCount, setUnreadCount] = useState(0);

  // Poll notifications every 30s
  useEffect(() => {
    if (!user) return;
    const fetchNotifs = () => {
      const api = user.role === 'doctor' ? doctorApi : user.role === 'admin' ? adminApi : patientApi;
      api.getNotifications()
        .then((n: any[]) => setUnreadCount(n.filter((x: any) => !x.read).length))
        .catch(() => {});
    };
    fetchNotifs();
    const iv = setInterval(fetchNotifs, 30000);
    return () => clearInterval(iv);
  }, [user]);

  useEffect(() => { setTab('dashboard'); }, [user]);

  // ── Loading screen ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--ice)' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 40, height: 40, border: '3px solid var(--sky-20)', borderTopColor: 'var(--sky)', borderRadius: '50%', animation: 'spin .8s linear infinite', margin: '0 auto 14px' }} />
          <p style={{ color: 'var(--text3)', fontSize: 14, fontWeight: 500 }}>Loading VitalSync...</p>
        </div>
      </div>
    );
  }

  // ── Not logged in ───────────────────────────────────────────────────────────
  if (!user) {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismiss} />
        <LoginPage />
      </>
    );
  }

  // ── Admin portal ────────────────────────────────────────────────────────────
  if (user.role === 'admin') {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismiss} />
        <AdminDashboard showToast={showToast} onLogout={logout} />
      </>
    );
  }

  // ── Unverified doctor gate ──────────────────────────────────────────────────
  if (user.role === 'doctor' && (!user.isVerified || user.verificationStatus !== 'approved')) {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismiss} />
        <UnverifiedDoctorScreen user={user} onLogout={logout} showToast={showToast} />
      </>
    );
  }

  const handleTab = (t: string) => { setTab(t); if (t === 'inbox') setUnreadCount(0); };

  // ── Page renderer ───────────────────────────────────────────────────────────
  const renderPage = () => {
    const props = { showToast, setTab: handleTab };

    if (user.role === 'patient') {
      switch (tab) {
        case 'dashboard':    return <PatientDashboard    {...props} />;
        case 'medications':  return <MedicationsPage     {...props} />;
        case 'vitals':       return <VitalsPage          {...props} />;
        case 'appointments': return <AppointmentsPage    {...props} />;
        case 'book':         return <BookAppointmentPage {...props} />;
        case 'prescriptions':return <PrescriptionsPage   {...props} />;
        case 'labs':         return <LabResultsPage      {...props} />;
        case 'symptoms':     return <SymptomCheckerPage  {...props} />;
        case 'records':      return <HealthRecordsPage   {...props} />;
        case 'inbox':        return <InboxPage />;
        case 'profile':      return <ProfilePage         {...props} />;
        default:             return <PatientDashboard    {...props} />;
      }
    }

    if (user.role === 'doctor') {
      switch (tab) {
        case 'dashboard':    return <DoctorDashboard     {...props} />;
        case 'schedule':     return <DoctorSchedule      {...props} />;
        case 'patients':     return <DoctorPatientsPage  {...props} />;
        case 'prescriptions':return <PrescriptionsPage   {...props} />;
        case 'analytics':    return <AnalyticsPage />;
        case 'availability': return <DoctorAvailabilityPage {...props} />;
        case 'inbox':        return <InboxPage />;
        case 'profile':      return <ProfilePage         {...props} />;
        default:             return <DoctorDashboard     {...props} />;
      }
    }

    return null;
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--surface)' }}>
      <ToastContainer toasts={toasts} onDismiss={dismiss} />

      <Sidebar
        user={user}
        activeTab={tab}
        setActiveTab={handleTab}
        onLogout={logout}
        unreadCount={unreadCount}
      />

      <main style={{ flex: 1, overflowY: 'auto', maxHeight: '100vh' }}>
        {/* WhatsApp bot banner */}
        <div style={{ background: '#F0FDF4', borderBottom: '1px solid #A7F3D0', padding: '8px 24px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 14 }}>🤖</span>
          <p style={{ fontSize: 11, color: '#065F46' }}>
            <strong>Automated WhatsApp Bots:</strong> Set <code style={{ background: '#DCFCE7', padding: '1px 4px', borderRadius: 3 }}>TWILIO_ACCOUNT_SID</code> + <code style={{ background: '#DCFCE7', padding: '1px 4px', borderRadius: 3 }}>TWILIO_AUTH_TOKEN</code> in <code style={{ background: '#DCFCE7', padding: '1px 4px', borderRadius: 3 }}>backend/.env</code> to enable real messages. Currently logging to console.
          </p>
        </div>

        <div className="page-wrap">
          {renderPage()}
        </div>
      </main>
    </div>
  );
}
