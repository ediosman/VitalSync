import React, { useEffect, useState } from 'react';
import { adminApi } from '../services/api';

interface DoctorUser {
  id: string; name: string; email: string; phone: string;
  specialty: string; isVerified: boolean; verificationStatus: string;
  verificationDocUrl?: string; verificationNotes?: string; createdAt: string;
}
interface Stats {
  totalPatients: number; totalDoctors: number; verifiedDoctors: number;
  pendingVerification: number; totalAppointments: number; todayAppointments: number; totalPrescriptions: number;
}

export default function AdminDashboard({ showToast }: any) {
  const [stats, setStats]     = useState<Stats|null>(null);
  const [pending, setPending] = useState<DoctorUser[]>([]);
  const [allDocs, setAllDocs] = useState<DoctorUser[]>([]);
  const [tab, setTab]         = useState<'pending'|'all'|'stats'>('pending');
  const [notes, setNotes]     = useState<Record<string,string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([adminApi.getStats(), adminApi.getPendingDoctors(), adminApi.getAllDoctors()])
      .then(([s, p, a]) => { setStats(s); setPending(p); setAllDocs(a); })
      .finally(() => setLoading(false));
  }, []);

  const approve = async (doctor: DoctorUser) => {
    try {
      await adminApi.approveDoctor(doctor.id, notes[doctor.id]);
      setPending(p => p.filter(d => d.id !== doctor.id));
      setAllDocs(p => p.map(d => d.id === doctor.id ? { ...d, isVerified: true, verificationStatus: 'approved' } : d));
      showToast(`✅ ${doctor.name} approved & notified`, 'success');
    } catch { showToast('Failed to approve', 'error'); }
  };

  const reject = async (doctor: DoctorUser) => {
    if (!notes[doctor.id]?.trim()) { showToast('Please add a rejection reason', 'error'); return; }
    try {
      await adminApi.rejectDoctor(doctor.id, notes[doctor.id]);
      setPending(p => p.filter(d => d.id !== doctor.id));
      setAllDocs(p => p.map(d => d.id === doctor.id ? { ...d, isVerified: false, verificationStatus: 'rejected' } : d));
      showToast(`${doctor.name} rejected & notified`, 'info');
    } catch { showToast('Failed to reject', 'error'); }
  };

  const STATUS_BADGE: Record<string, string> = {
    approved: 'badge-green', pending: 'badge-amber', rejected: 'badge-red', not_required: 'badge-slate',
  };

  const DoctorCard = ({ doctor, showActions }: { doctor: DoctorUser; showActions: boolean }) => (
    <div className="card" style={{ padding:22, marginBottom:12 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:14 }}>
        <div>
          <p style={{ fontSize:16, fontWeight:700, color:'var(--text1)' }}>{doctor.name}</p>
          <p style={{ fontSize:13, color:'var(--text3)', marginTop:2 }}>{doctor.specialty} · {doctor.email}</p>
          <p style={{ fontSize:12, color:'var(--text3)', marginTop:2 }}>📱 {doctor.phone || 'No phone'}</p>
        </div>
        <span className={`badge ${STATUS_BADGE[doctor.verificationStatus] || 'badge-slate'}`} style={{ textTransform:'capitalize' }}>
          {doctor.verificationStatus.replace('_',' ')}
        </span>
      </div>

      <div style={{ padding:'10px 12px', background:'var(--surface)', borderRadius:8, marginBottom:showActions?14:0 }}>
        <p style={{ fontSize:11, color:'var(--text3)' }}>Registered: {new Date(doctor.createdAt).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</p>
        {doctor.verificationDocUrl && (
          <a href={`http://localhost:8080${doctor.verificationDocUrl}`} target="_blank" rel="noreferrer"
            style={{ fontSize:12, color:'var(--sky)', fontWeight:600, display:'inline-flex', alignItems:'center', gap:4, marginTop:6, textDecoration:'none' }}>
            📄 View Uploaded Document →
          </a>
        )}
        {doctor.verificationNotes && <p style={{ fontSize:12, color:'var(--slate)', marginTop:6 }}><strong>Admin Note:</strong> {doctor.verificationNotes}</p>}
      </div>

      {showActions && (
        <>
          <div style={{ marginBottom:12 }}>
            <label className="label-upper">Admin Note / Rejection Reason</label>
            <textarea className="form-input" placeholder="Add a note (required for rejection)..."
              value={notes[doctor.id] || ''} onChange={e => setNotes(n => ({ ...n, [doctor.id]: e.target.value }))}
              style={{ height:70, resize:'vertical' }} />
          </div>
          <div style={{ display:'flex', gap:10 }}>
            <button className="btn-primary" style={{ flex:1, justifyContent:'center' }} onClick={() => approve(doctor)}>
              ✅ Approve & Notify
            </button>
            <button className="btn-danger" style={{ flex:1, justifyContent:'center' }} onClick={() => reject(doctor)}>
              ✕ Reject & Notify
            </button>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div style={{ minHeight:'100vh', background:'var(--surface)', fontFamily:"'Plus Jakarta Sans',sans-serif" }}>
      {/* Header */}
      <div style={{ background:'linear-gradient(135deg,#0369A1,#0EA5E9)', padding:'24px 32px', color:'#fff' }}>
        <div style={{ display:'flex', alignItems:'center', gap:14 }}>
          <div style={{ width:42, height:42, background:'rgba(255,255,255,0.2)', borderRadius:12, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20 }}>🛡️</div>
          <div>
            <h1 style={{ fontFamily:"'Fraunces',serif", fontSize:24, fontWeight:800, letterSpacing:-.5 }}>Admin Panel</h1>
            <p style={{ fontSize:13, opacity:.85, marginTop:2 }}>VitalSync Platform Management</p>
          </div>
          {pending.length > 0 && (
            <div style={{ marginLeft:'auto', background:'#EF4444', color:'#fff', padding:'6px 14px', borderRadius:20, fontSize:13, fontWeight:700 }}>
              {pending.length} pending verification{pending.length !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      </div>

      <div style={{ padding:'28px 32px', maxWidth:900 }}>
        {/* Tabs */}
        <div style={{ display:'flex', gap:8, marginBottom:24 }}>
          {([['pending','⏳ Pending',pending.length],['all','👥 All Doctors',allDocs.length],['stats','📊 Stats',null]] as any[]).map(([v,l,count]) => (
            <button key={v} onClick={()=>setTab(v)}
              style={{ padding:'8px 18px', borderRadius:8, border:`1.5px solid ${tab===v?'var(--sky)':'var(--border)'}`, background:tab===v?'var(--sky)':'var(--white)', color:tab===v?'#fff':'var(--text2)', fontWeight:tab===v?700:500, fontSize:13, cursor:'pointer', display:'flex', alignItems:'center', gap:8 }}>
              {l}
              {count !== null && <span style={{ background:tab===v?'rgba(255,255,255,.25)':'var(--surface)', padding:'1px 8px', borderRadius:10, fontSize:11, fontWeight:700 }}>{count}</span>}
            </button>
          ))}
        </div>

        {/* Pending */}
        {tab === 'pending' && (
          <>
            {pending.length === 0 ? (
              <div className="card" style={{ padding:60, textAlign:'center' }}>
                <p style={{ fontSize:40, marginBottom:12 }}>✅</p>
                <p style={{ fontSize:16, fontWeight:700, color:'var(--text1)', marginBottom:6 }}>All caught up!</p>
                <p style={{ color:'var(--text3)', fontSize:14 }}>No doctors pending verification.</p>
              </div>
            ) : (
              <>
                <div style={{ padding:'14px 18px', background:'#FFFBEB', border:'1.5px solid #FCD34D', borderRadius:10, marginBottom:20 }}>
                  <p style={{ fontSize:13, color:'#92400E', fontWeight:500 }}>
                    ⚠️ <strong>{pending.length} doctor account{pending.length !== 1 ? 's' : ''}</strong> awaiting your review. Approved doctors will be notified by email and WhatsApp automatically.
                  </p>
                </div>
                {pending.map(doc => <DoctorCard key={doc.id} doctor={doc} showActions={true} />)}
              </>
            )}
          </>
        )}

        {/* All Doctors */}
        {tab === 'all' && (
          <div>
            {allDocs.map(doc => <DoctorCard key={doc.id} doctor={doc} showActions={false} />)}
          </div>
        )}

        {/* Stats */}
        {tab === 'stats' && stats && (
          <div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))', gap:14 }}>
              {[
                { label:'Total Patients',       value: stats.totalPatients,       icon:'🧑', color:'var(--sky)'   },
                { label:'Total Doctors',         value: stats.totalDoctors,         icon:'👨‍⚕️', color:'var(--deep)'  },
                { label:'Verified Doctors',      value: stats.verifiedDoctors,      icon:'✅', color:'var(--green)' },
                { label:'Pending Verification',  value: stats.pendingVerification,  icon:'⏳', color:'var(--amber)' },
                { label:'Total Appointments',    value: stats.totalAppointments,    icon:'📅', color:'var(--deep)'  },
                { label:'Today\'s Appointments', value: stats.todayAppointments,    icon:'🗓', color:'var(--sky)'   },
                { label:'Prescriptions',         value: stats.totalPrescriptions,   icon:'📄', color:'#8B5CF6'      },
              ].map(s => (
                <div key={s.label} className="card" style={{ padding:18 }}>
                  <p style={{ fontSize:22, marginBottom:8 }}>{s.icon}</p>
                  <p style={{ fontSize:26, fontWeight:800, color:s.color, lineHeight:1 }}>{s.value}</p>
                  <p style={{ fontSize:11, color:'var(--text3)', marginTop:4 }}>{s.label}</p>
                </div>
              ))}
            </div>

            <div className="card" style={{ padding:22, marginTop:20 }}>
              <h3 style={{ fontSize:14, fontWeight:700, marginBottom:16 }}>🔑 Doctor Invite Codes</h3>
              <p style={{ fontSize:13, color:'var(--text2)', marginBottom:12 }}>Share these codes with medical staff. Without a valid code, no one can create a doctor account.</p>
              {['VITALSYNC-DOC-2024','VS-MEDICAL-STAFF','DOCTOR-ACCESS-9X7K'].map(code => (
                <div key={code} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'10px 14px', background:'var(--surface)', borderRadius:8, marginBottom:8 }}>
                  <code style={{ fontSize:14, fontWeight:700, letterSpacing:2, color:'var(--deep)' }}>{code}</code>
                  <button onClick={()=>{navigator.clipboard.writeText(code);showToast('Copied!','success');}} className="btn-ghost" style={{ fontSize:11, padding:'5px 10px' }}>📋 Copy</button>
                </div>
              ))}
              <p style={{ fontSize:11, color:'var(--text3)', marginTop:10 }}>To add/change invite codes, edit <code>backend/src/data/database.ts</code> → <code>DOCTOR_INVITE_CODES</code></p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
