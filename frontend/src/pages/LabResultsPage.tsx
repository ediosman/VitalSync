import React, { useEffect, useRef, useState } from 'react';
import { patientApi } from '../services/api';
import { LabResult } from '../types';
import { Spinner } from '../components/UI';

interface Props { showToast: (m: string, t?: any) => void; }

const BACKEND = 'http://localhost:8080';

export default function LabResultsPage({ showToast }: Props) {
  const [labs,      setLabs]      = useState<LabResult[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [uploading, setUploading] = useState(false);
  const [title,     setTitle]     = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    patientApi.getLabResults()
      .then(setLabs)
      .catch(() => showToast('Failed to load lab results', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!title.trim()) { showToast('Please enter a title first', 'error'); e.target.value = ''; return; }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', title.trim());
      const result = await patientApi.uploadLabResult(fd);
      setLabs(prev => [result, ...prev]);
      setTitle('');
      if (fileRef.current) fileRef.current.value = '';
      showToast('Lab result uploaded! 🔬', 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Upload failed', 'error');
    } finally { setUploading(false); }
  };

  const icon = (type: string) => {
    if (type?.includes('pdf'))   return '📑';
    if (type?.includes('image')) return '🖼️';
    return '📄';
  };

  if (loading) return <Spinner />;

  return (
    <div style={{ animation: 'fadeIn .3s ease' }}>
      <div style={{ marginBottom: 24 }}>
        <h2 className="section-title">🔬 Lab Results</h2>
        <p className="section-sub">Upload and manage your laboratory reports</p>
      </div>

      {/* Upload card */}
      <div className="card" style={{ padding: 22, marginBottom: 24 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>📤 Upload New Lab Result</h3>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <label className="label-upper">Title / Label *</label>
            <input className="form-input" placeholder="e.g. Complete Blood Count — May 2025" value={title} onChange={e => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="label-upper">File</label>
            <label style={{ cursor: title.trim() && !uploading ? 'pointer' : 'not-allowed' }}>
              <span className={title.trim() && !uploading ? 'btn-primary' : 'btn-ghost'}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, opacity: uploading ? 0.6 : 1, pointerEvents: 'none' }}>
                {uploading ? '⏳ Uploading...' : '📁 Choose File'}
              </span>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.gif"
                onChange={handleUpload}
                disabled={!title.trim() || uploading}
                style={{ display: 'none' }}
              />
            </label>
          </div>
        </div>
        <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 10 }}>
          Accepted formats: PDF, JPG, PNG, GIF · Max 10MB · Your doctor can review and annotate uploaded results
        </p>
      </div>

      {/* Results list */}
      {labs.length === 0 ? (
        <div className="card" style={{ padding: 60, textAlign: 'center' }}>
          <p style={{ fontSize: 40, marginBottom: 12 }}>🔬</p>
          <p style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>No lab results yet</p>
          <p style={{ color: 'var(--text3)', fontSize: 14 }}>Upload your first lab report using the form above.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {labs.map(lab => (
            <div key={lab.id} className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                  <div style={{ width: 46, height: 46, background: 'var(--sky-10)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
                    {icon(lab.fileType)}
                  </div>
                  <div>
                    <p style={{ fontSize: 15, fontWeight: 700 }}>{lab.title}</p>
                    <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2 }}>
                      Uploaded: {new Date(lab.uploadedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                    {lab.doctorName ? (
                      <p style={{ fontSize: 12, color: 'var(--sky)', marginTop: 2 }}>👨‍⚕️ Reviewed by {lab.doctorName}</p>
                    ) : (
                      <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2 }}>⏳ Awaiting doctor review</p>
                    )}
                  </div>
                </div>
                <a href={`${BACKEND}${lab.fileUrl}`} target="_blank" rel="noreferrer" className="btn-ghost" style={{ fontSize: 12, textDecoration: 'none', flexShrink: 0 }}>
                  👁 View File
                </a>
              </div>

              {lab.annotation && (
                <div style={{ marginTop: 14, padding: '12px 16px', background: 'var(--sky-10)', borderRadius: 10, border: '1.5px solid var(--sky-20)' }}>
                  <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--deep)', letterSpacing: .8, marginBottom: 6 }}>DOCTOR'S ANNOTATION</p>
                  <p style={{ fontSize: 13, color: 'var(--text1)', lineHeight: 1.7 }}>{lab.annotation}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
