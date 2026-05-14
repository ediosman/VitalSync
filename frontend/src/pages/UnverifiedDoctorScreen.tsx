import React, { useState } from 'react';
import { authApi } from '../services/api';
import { User } from '../types';

interface Props {
  user: User;
  onLogout: () => void;
  showToast: (msg: string, type?: any) => void;
}

export default function UnverifiedDoctorScreen({ user, onLogout, showToast }: Props) {
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded]   = useState(!!user.verificationDocUrl);

  const uploadDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('document', file);
      await authApi.uploadVerificationDoc(fd);
      setUploaded(true);
      showToast('Document uploaded! Admin will review shortly.', 'success');
    } catch {
      showToast('Upload failed. Please try again.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const isRejected = user.verificationStatus === 'rejected';

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg,#EFF6FF,#F0F9FF)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: "'Plus Jakarta Sans',sans-serif" }}>
      <div style={{ maxWidth: 520, width: '100%' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 60, height: 60, background: 'linear-gradient(135deg,#0EA5E9,#0369A1)', borderRadius: 18, fontSize: 26, marginBottom: 14, boxShadow: '0 8px 24px rgba(14,165,233,.3)' }}>⚕️</div>
          <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 26, fontWeight: 800, color: '#0369A1', marginBottom: 4 }}>VitalSync</h1>
        </div>

        <div style={{ background: '#fff', borderRadius: 20, padding: 36, boxShadow: '0 8px 40px rgba(14,165,233,.1)', border: '1.5px solid #E2E8F0' }}>
          {/* Status banner */}
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: isRejected ? '#FEF2F2' : '#FFFBEB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, margin: '0 auto 14px' }}>
              {isRejected ? '❌' : '⏳'}
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text1)', marginBottom: 6 }}>
              {isRejected ? 'Verification Not Approved' : 'Account Pending Verification'}
            </h2>
            <p style={{ fontSize: 14, color: 'var(--text3)', lineHeight: 1.6 }}>
              Hello, <strong style={{ color: 'var(--text1)' }}>{user.name}</strong>.<br />
              {isRejected
                ? 'Your doctor account verification was not approved. Please review the notes below and resubmit your documents.'
                : 'Your doctor account is under review. Our admin team will verify your credentials and notify you by email once approved.'}
            </p>
          </div>

          {/* Rejection notes */}
          {isRejected && user.verificationNotes && (
            <div style={{ padding: '14px 16px', background: '#FEF2F2', border: '1.5px solid #FCA5A5', borderRadius: 10, marginBottom: 20 }}>
              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--red)', marginBottom: 4 }}>Admin Note:</p>
              <p style={{ fontSize: 13, color: '#991B1B', lineHeight: 1.5 }}>{user.verificationNotes}</p>
            </div>
          )}

          {/* Steps */}
          <div style={{ marginBottom: 24 }}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', color: 'var(--text3)', marginBottom: 14 }}>Verification Process</p>
            {[
              { step: 1, label: 'Account Created',            done: true  },
              { step: 2, label: 'Documents Submitted',         done: uploaded },
              { step: 3, label: 'Admin Review',                done: false },
              { step: 4, label: 'Access Granted',              done: false },
            ].map(s => (
              <div key={s.step} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: s.done ? 'var(--green)' : 'var(--surface)', border: `2px solid ${s.done ? 'var(--green)' : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {s.done ? <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><path d="M2.5 6.5l3 3 5-5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg> : <span style={{ fontSize: 10, color: 'var(--text3)', fontWeight: 700 }}>{s.step}</span>}
                </div>
                <p style={{ fontSize: 13, fontWeight: s.done ? 600 : 400, color: s.done ? 'var(--green)' : 'var(--text3)' }}>{s.label}</p>
              </div>
            ))}
          </div>

          {/* Document upload */}
          <div style={{ marginBottom: 20 }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text1)', marginBottom: 8 }}>
              📄 {uploaded ? 'Update Your Documents' : 'Upload Verification Documents'}
            </p>
            <p style={{ fontSize: 12, color: 'var(--text3)', marginBottom: 12, lineHeight: 1.5 }}>
              Upload your medical license, diploma, or any credential that confirms your doctor status. Accepted formats: PDF, JPG, PNG (max 10MB).
            </p>
            {uploaded && (
              <div style={{ padding: '10px 14px', background: 'var(--green-10)', borderRadius: 8, border: '1px solid #A7F3D0', marginBottom: 12 }}>
                <p style={{ fontSize: 12, color: '#059669', fontWeight: 600 }}>✅ Document already submitted. You can upload a new one to replace it.</p>
              </div>
            )}
            <label style={{ display: 'block', cursor: uploading ? 'not-allowed' : 'pointer' }}>
              <div style={{ padding: '20px', border: '2px dashed var(--border)', borderRadius: 12, textAlign: 'center', background: 'var(--surface)', transition: 'all .18s' }}
                onMouseOver={e => (e.currentTarget as any).style.borderColor = 'var(--sky)'}
                onMouseOut={e => (e.currentTarget as any).style.borderColor = 'var(--border)'}>
                <p style={{ fontSize: 24, marginBottom: 6 }}>📁</p>
                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text2)' }}>{uploading ? 'Uploading...' : 'Click to upload document'}</p>
                <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>PDF, JPG, PNG up to 10MB</p>
              </div>
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={uploadDoc} style={{ display: 'none' }} disabled={uploading} />
            </label>
          </div>

          {/* Info box */}
          <div style={{ padding: '12px 16px', background: '#EFF6FF', borderRadius: 10, border: '1px solid #BAE6FD', marginBottom: 20 }}>
            <p style={{ fontSize: 12, color: '#0369A1', lineHeight: 1.6 }}>
              📧 You will receive an <strong>email notification</strong> and <strong>WhatsApp message</strong> once your account has been reviewed. Typical review time is 1–2 business days.
            </p>
          </div>

          <button onClick={onLogout} style={{ width: '100%', padding: '12px', background: 'transparent', border: '1.5px solid var(--border)', borderRadius: 10, color: 'var(--text2)', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: "'Plus Jakarta Sans',sans-serif" }}>
            🚪 Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
