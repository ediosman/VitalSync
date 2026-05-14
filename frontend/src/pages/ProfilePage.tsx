import React, { useEffect, useState } from 'react';
import { authApi } from '../services/api';
import { AuditLog } from '../types';
import { Avatar, Spinner } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage({ showToast }: any) {
  const { user, setUser } = useAuth();
  const [form, setForm]       = useState({ name: user?.name || '', phone: user?.phone || '', specialty: user?.specialty || '' });
  const [saving, setSaving]   = useState(false);
  const [auditLog, setAuditLog] = useState<AuditLog[]>([]);
  const [logLoading, setLogLoading] = useState(true);
  const [tab, setTab]         = useState<'profile' | 'security' | 'audit'>('profile');
  const [uploading, setUploading] = useState(false);
  const [docUploading, setDocUploading] = useState(false);

  useEffect(() => {
    authApi.auditLog().then(setAuditLog).finally(() => setLogLoading(false));
  }, []);

  const saveProfile = async () => {
    setSaving(true);
    try {
      const updated = await authApi.updateProfile(form);
      setUser({ ...user!, ...updated });
      showToast('Profile updated', 'success');
    } catch { showToast('Update failed', 'error'); }
    finally { setSaving(false); }
  };

  const uploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData(); fd.append('photo', file);
      const res = await authApi.uploadPhoto(fd);
      setUser({ ...user!, photoUrl: res.photoUrl });
      showToast('Profile photo updated', 'success');
    } catch { showToast('Upload failed', 'error'); }
    finally { setUploading(false); }
  };

  const uploadVerificationDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setDocUploading(true);
    try {
      const fd = new FormData(); fd.append('document', file);
      await authApi.uploadVerificationDoc(fd);
      showToast('Verification document uploaded. Admin will review shortly.', 'success');
    } catch { showToast('Upload failed', 'error'); }
    finally { setDocUploading(false); }
  };

  if (!user) return <Spinner />;

  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <h2 className="section-title">Profile & Settings</h2>
        <p className="section-sub">Manage your account information and security</p>
      </div>

      {/* Tab switcher */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 22 }}>
        {(['profile', 'security', 'audit'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{ padding: '8px 18px', borderRadius: 8, border: `1.5px solid ${tab === t ? 'var(--sky)' : 'var(--border)'}`, background: tab === t ? 'var(--sky)' : 'var(--white)', color: tab === t ? '#fff' : 'var(--text2)', fontWeight: tab === t ? 700 : 500, fontSize: 13, cursor: 'pointer' }}>
            {t === 'profile' ? '👤 Profile' : t === 'security' ? '🔐 Security' : '📋 Activity Log'}
          </button>
        ))}
      </div>

      {/* ── PROFILE TAB ────────────────────────────────────────────────────── */}
      {tab === 'profile' && (
        <div className="grid-2" style={{ gap: 20 }}>
          {/* Photo */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 20 }}>Profile Photo</h3>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
              <Avatar name={user.name} role={user.role} size={80} photoUrl={user.photoUrl} />
              <label style={{ cursor: 'pointer' }}>
                <span className="btn-ghost" style={{ fontSize: 12, pointerEvents: 'none' }}>
                  {uploading ? '⏳ Uploading...' : '📷 Change Photo'}
                </span>
                <input type="file" accept="image/*" onChange={uploadPhoto} style={{ display: 'none' }} disabled={uploading} />
              </label>
              <div style={{ textAlign: 'center' }}>
                <p style={{ fontSize: 16, fontWeight: 800, color: 'var(--text1)' }}>{user.name}</p>
                <p style={{ fontSize: 12, color: 'var(--sky)', fontWeight: 600 }}>{user.role === 'doctor' ? user.specialty : 'Patient'}</p>
                <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>{user.email}</p>
              </div>
            </div>
          </div>

          {/* Edit form */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 20 }}>Edit Information</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="label-upper">Full Name</label>
                <input className="form-input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="label-upper">Phone Number</label>
                <input className="form-input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="+1234567890" />
              </div>
              {user.role === 'doctor' && (
                <div>
                  <label className="label-upper">Specialty</label>
                  <input className="form-input" value={form.specialty} onChange={e => setForm({ ...form, specialty: e.target.value })} />
                </div>
              )}
              <button className="btn-primary" onClick={saveProfile} disabled={saving}>
                {saving ? '⏳ Saving...' : '💾 Save Changes'}
              </button>
            </div>
          </div>

          {/* Account info */}
          <div className="card" style={{ padding: 24, gridColumn: '1 / -1' }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Account Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {[
                { label: 'Email',          value: user.email },
                { label: 'Role',           value: user.role },
                { label: 'Member Since',   value: new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) },
                { label: 'Account ID',     value: user.id.slice(0, 8) + '...' },
                { label: 'Phone',          value: user.phone || 'Not set' },
                { label: 'Verification',   value: user.role === 'doctor' ? (user.isVerified ? '✅ Verified' : '⏳ Pending') : 'N/A' },
              ].map(i => (
                <div key={i.label} style={{ padding: 14, background: 'var(--surface)', borderRadius: 10 }}>
                  <p style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: .5, marginBottom: 4 }}>{i.label}</p>
                  <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text1)' }}>{i.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── SECURITY TAB ───────────────────────────────────────────────────── */}
      {tab === 'security' && (
        <div style={{ maxWidth: 600 }}>
          {/* Doctor 2FA info */}
          {user.role === 'doctor' && (
            <div className="card" style={{ padding: 24, marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 700 }}>🔐 Two-Factor Authentication</h3>
                  <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>Email OTP verification is required for all doctor accounts</p>
                </div>
                <span className="badge badge-green">Active</span>
              </div>
              <div style={{ padding: '14px', background: 'var(--green-10)', borderRadius: 10, border: '1.5px solid #A7F3D0' }}>
                <p style={{ fontSize: 13, color: '#065F46', lineHeight: 1.6 }}>
                  ✅ Your account is protected with <strong>Email OTP 2FA</strong>. Every login requires a 6-digit code sent to <strong>{user.email}</strong>. This cannot be disabled for security compliance.
                </p>
              </div>
            </div>
          )}

          {/* Patient security info */}
          {user.role === 'patient' && (
            <div className="card" style={{ padding: 24, marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>🔐 Account Security</h3>
              <div style={{ padding: '14px', background: 'var(--sky-10)', borderRadius: 10, border: '1.5px solid #BAE6FD' }}>
                <p style={{ fontSize: 13, color: '#0369A1', lineHeight: 1.6 }}>
                  Your patient account is secured with a password. Keep your password strong and unique. Never share it with anyone.
                </p>
              </div>
            </div>
          )}

          {/* Doctor verification document upload */}
          {user.role === 'doctor' && (
            <div className="card" style={{ padding: 24, marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>📄 Verification Documents</h3>
              <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 14, lineHeight: 1.5 }}>
                Upload your medical license, hospital ID, or professional credentials for admin review.
              </p>
              <label style={{ cursor: 'pointer', display: 'block' }}>
                <div style={{ padding: 20, border: '2px dashed var(--border)', borderRadius: 12, textAlign: 'center', background: 'var(--surface)' }}>
                  <p style={{ fontSize: 20, marginBottom: 6 }}>📁</p>
                  <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)' }}>{docUploading ? '⏳ Uploading...' : 'Click to upload document'}</p>
                  <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>PDF, JPG, PNG up to 10MB</p>
                </div>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={uploadVerificationDoc} style={{ display: 'none' }} disabled={docUploading} />
              </label>
            </div>
          )}

          {/* Session */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>🔑 Session</h3>
            <div style={{ padding: 14, background: 'var(--surface)', borderRadius: 10 }}>
              <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6 }}>Your session token expires after 24 hours. Sign out and back in to refresh it. Always sign out when using shared or public devices.</p>
            </div>
          </div>
        </div>
      )}

      {/* ── AUDIT LOG TAB ──────────────────────────────────────────────────── */}
      {tab === 'audit' && (
        <div className="card" style={{ padding: 22 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Recent Account Activity</h3>
          {logLoading ? <Spinner /> : auditLog.length === 0 ? (
            <p style={{ color: 'var(--text3)', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>No activity logged yet.</p>
          ) : auditLog.map(log => (
            <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', gap: 12 }}>
                <span style={{ fontSize: 18 }}>
                  {log.action === 'LOGIN' ? '🔓' : log.action === 'REGISTER' ? '✨' : log.action.includes('OTP') ? '📧' : log.action.includes('UPDATE') ? '✏️' : log.action.includes('CREATE') ? '➕' : '📋'}
                </span>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text1)' }}>{log.action.replace(/_/g, ' ')}</p>
                  <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>Resource: {log.resource}</p>
                </div>
              </div>
              <p style={{ fontSize: 11, color: 'var(--text3)', flexShrink: 0 }}>
                {new Date(log.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
