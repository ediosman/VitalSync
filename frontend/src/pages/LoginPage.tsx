import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';

const DEMO_ACCOUNTS = [
  { label: '🧑 Elena (Patient)',        email: 'elena@vitalsync.health'   },
  { label: '🧑 Marcus (Patient)',       email: 'marcus@vitalsync.health'  },
  { label: '👨‍⚕️ Dr. Sarah (Verified)',   email: 'doctor@vitalsync.health'  },
  { label: '👨‍⚕️ Dr. James (Verified)',   email: 'doctor2@vitalsync.health' },
  { label: '👨‍⚕️ Dr. Pending (Unverified)',email: 'pending@vitalsync.health' },
  { label: '🛡️ Admin',                  email: 'admin@vitalsync.health'   },
];

type LoginStep = 'credentials' | 'otp';
type Tab = 'login' | 'register';

export default function LoginPage() {
  const { login } = useAuth();
  const [tab, setTab]         = useState<Tab>('login');

  // Login state
  const [email, setEmail]     = useState('elena@vitalsync.health');
  const [password, setPassword] = useState('pass');
  const [step, setStep]       = useState<LoginStep>('credentials');
  const [otp, setOtp]         = useState('');
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const [otpMessage, setOtpMessage] = useState('');

  // Register state
  const [reg, setReg] = useState({ name:'', email:'', password:'', confirmPassword:'', role:'patient', phone:'', specialty:'', inviteCode:'' });
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');

  // ── LOGIN ───────────────────────────────────────────────────────────────────
  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = await login(email, password);
      if (res?.requires2FA) {
        setStep('otp');
        setOtpMessage(res.message || 'Verification code sent to your email.');
      }
      // If no requires2FA, login() already set the user → App re-renders
    } catch (err: any) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Invalid credentials');
    } finally { setLoading(false); }
  };

  const handleOtp = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      await login(email, password, otp);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Invalid or expired code');
    } finally { setLoading(false); }
  };

  const resendOtp = async () => {
    setError('');
    try {
      await authApi.resendOtp(email);
      setOtpMessage('New code sent! Check your email.');
    } catch { setError('Failed to resend. Please try again.'); }
  };

  const resetLogin = () => { setStep('credentials'); setOtp(''); setError(''); };

  // ── REGISTER ────────────────────────────────────────────────────────────────
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault(); setRegError(''); setRegSuccess(''); setLoading(true);
    if (reg.password !== reg.confirmPassword) { setRegError('Passwords do not match'); setLoading(false); return; }
    try {
      const res = await authApi.register(reg);
      if (res.requiresVerification) {
        setRegSuccess('Account created! Your doctor account is pending admin verification. You will be notified by email once approved.');
      } else {
        localStorage.setItem('vs_token', res.token);
        window.location.reload();
      }
    } catch (err: any) {
      setRegError(err.response?.data?.error || 'Registration failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(135deg,#EFF6FF 0%,#F0F9FF 50%,#ECFDF5 100%)', display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div style={{ width:'100%', maxWidth:460 }}>
        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:28 }}>
          <div style={{ display:'inline-flex', alignItems:'center', justifyContent:'center', width:58, height:58, background:'linear-gradient(135deg,#0EA5E9,#0369A1)', borderRadius:18, fontSize:26, marginBottom:14, boxShadow:'0 8px 24px rgba(14,165,233,.3)' }}>⚕️</div>
          <h1 style={{ fontFamily:"'Fraunces',serif", fontSize:28, fontWeight:800, color:'#0369A1', letterSpacing:-1, marginBottom:4 }}>VitalSync</h1>
          <p style={{ color:'#64748B', fontSize:13 }}>Unified Health Management Platform</p>
        </div>

        <div style={{ background:'#fff', borderRadius:20, padding:32, boxShadow:'0 8px 40px rgba(14,165,233,.1)', border:'1.5px solid #E2E8F0' }}>

          {/* Tab switcher */}
          <div style={{ display:'flex', background:'var(--surface)', borderRadius:10, padding:4, marginBottom:24 }}>
            {(['login','register'] as Tab[]).map(t => (
              <button key={t} onClick={()=>{setTab(t);setError('');setRegError('');setRegSuccess('');resetLogin();}}
                style={{ flex:1, padding:'8px', borderRadius:8, border:'none', background:tab===t?'#fff':'transparent', color:tab===t?'var(--deep)':'var(--text3)', fontWeight:tab===t?700:500, fontSize:13, cursor:'pointer', boxShadow:tab===t?'var(--sh-sm)':'none', transition:'all .18s' }}>
                {t === 'login' ? '🔑 Sign In' : '📝 Create Account'}
              </button>
            ))}
          </div>

          {/* ── LOGIN ─────────────────────────────────────────────────────── */}
          {tab === 'login' && step === 'credentials' && (
            <>
              <div style={{ marginBottom:18 }}>
                <p style={{ fontSize:10, fontWeight:700, letterSpacing:1, textTransform:'uppercase', color:'#94A3B8', marginBottom:10 }}>Quick Login</p>
                <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                  {DEMO_ACCOUNTS.map(a => (
                    <button key={a.email} onClick={()=>{setEmail(a.email);setPassword(a.email==='admin@vitalsync.health'?'admin123':'pass');setError('');}}
                      style={{ padding:'5px 10px', borderRadius:7, border:`1.5px solid ${email===a.email?'#0EA5E9':'#E2E8F0'}`, background:email===a.email?'#EFF6FF':'#fff', color:email===a.email?'#0369A1':'#64748B', fontSize:11, fontWeight:600, cursor:'pointer' }}>
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleCredentials}>
                <div style={{ marginBottom:14 }}>
                  <label className="label-upper">Email</label>
                  <input className="form-input" type="email" value={email} onChange={e=>setEmail(e.target.value)} />
                </div>
                <div style={{ marginBottom:20 }}>
                  <label className="label-upper">Password</label>
                  <input className="form-input" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
                </div>

                <div style={{ padding:'10px 14px', background:'#EFF6FF', borderRadius:8, border:'1px solid #BAE6FD', marginBottom:16 }}>
                  <p style={{ fontSize:12, color:'#0369A1', fontWeight:500 }}>
                    🔐 <strong>Doctors:</strong> After entering your password, a 6-digit verification code will be emailed to you.
                  </p>
                </div>

                {error && <div style={{ background:'#FEF2F2', border:'1px solid #FCA5A5', borderRadius:8, padding:'10px 14px', marginBottom:14 }}><p style={{ color:'#991B1B', fontSize:13 }}>⚠️ {error}</p></div>}

                <button type="submit" className="btn-primary" style={{ width:'100%', justifyContent:'center', padding:'13px', fontSize:14 }} disabled={loading}>
                  {loading ? '⏳ Verifying...' : '→ Sign In'}
                </button>
              </form>
            </>
          )}

          {/* ── OTP STEP (doctors) ────────────────────────────────────────── */}
          {tab === 'login' && step === 'otp' && (
            <form onSubmit={handleOtp}>
              <div style={{ textAlign:'center', marginBottom:24 }}>
                <div style={{ width:60, height:60, background:'#EFF6FF', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:28, margin:'0 auto 14px' }}>📧</div>
                <h3 style={{ fontSize:17, fontWeight:700, color:'var(--text1)', marginBottom:6 }}>Check your email</h3>
                <p style={{ fontSize:13, color:'var(--text3)', lineHeight:1.6 }}>{otpMessage}</p>
                <p style={{ fontSize:12, color:'var(--text3)', marginTop:6 }}>Sent to <strong style={{ color:'var(--deep)' }}>{email}</strong></p>
              </div>

              <div style={{ marginBottom:20 }}>
                <label className="label-upper">6-Digit Verification Code</label>
                <input className="form-input" value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,''))} maxLength={6}
                  placeholder="000000" style={{ textAlign:'center', fontSize:28, letterSpacing:10, fontWeight:800, height:60 }} autoFocus />
              </div>

              {error && <div style={{ background:'#FEF2F2', border:'1px solid #FCA5A5', borderRadius:8, padding:'10px 14px', marginBottom:14 }}><p style={{ color:'#991B1B', fontSize:13 }}>⚠️ {error}</p></div>}

              <button type="submit" className="btn-primary" style={{ width:'100%', justifyContent:'center', padding:'13px', fontSize:14, marginBottom:10 }} disabled={loading || otp.length !== 6}>
                {loading ? '⏳ Verifying...' : '✓ Verify & Sign In'}
              </button>

              <div style={{ display:'flex', justifyContent:'space-between', gap:10 }}>
                <button type="button" className="btn-ghost" style={{ flex:1, justifyContent:'center', fontSize:12 }} onClick={resetLogin}>← Back</button>
                <button type="button" className="btn-ghost" style={{ flex:1, justifyContent:'center', fontSize:12 }} onClick={resendOtp}>🔄 Resend Code</button>
              </div>

              <p style={{ fontSize:11, color:'var(--text3)', textAlign:'center', marginTop:12 }}>⚠️ Code expires in 10 minutes</p>
            </form>
          )}

          {/* ── REGISTER ──────────────────────────────────────────────────── */}
          {tab === 'register' && (
            <>
              {regSuccess ? (
                <div style={{ textAlign:'center', padding:'20px 0' }}>
                  <p style={{ fontSize:40, marginBottom:14 }}>{reg.role === 'doctor' ? '⏳' : '🎉'}</p>
                  <h3 style={{ fontSize:16, fontWeight:700, color:'var(--text1)', marginBottom:10 }}>
                    {reg.role === 'doctor' ? 'Application Submitted' : 'Account Created!'}
                  </h3>
                  <div style={{ background:'#F0FDF9', border:'1.5px solid #A7F3D0', borderRadius:10, padding:'14px 18px', textAlign:'left' }}>
                    <p style={{ fontSize:13, color:'#065F46', lineHeight:1.6 }}>{regSuccess}</p>
                  </div>
                  <button className="btn-ghost" style={{ marginTop:16, width:'100%', justifyContent:'center' }} onClick={()=>{setRegSuccess('');setTab('login');}}>← Back to Sign In</button>
                </div>
              ) : (
                <form onSubmit={handleRegister}>
                  <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                    <div>
                      <label className="label-upper">Full Name *</label>
                      <input className="form-input" placeholder="Your full name" value={reg.name} onChange={e=>setReg({...reg,name:e.target.value})} />
                    </div>
                    <div>
                      <label className="label-upper">Email *</label>
                      <input className="form-input" type="email" placeholder="you@example.com" value={reg.email} onChange={e=>setReg({...reg,email:e.target.value})} />
                    </div>
                    <div className="grid-2" style={{ gap:10 }}>
                      <div>
                        <label className="label-upper">Password *</label>
                        <input className="form-input" type="password" placeholder="Min 6 chars" value={reg.password} onChange={e=>setReg({...reg,password:e.target.value})} />
                      </div>
                      <div>
                        <label className="label-upper">Confirm Password *</label>
                        <input className="form-input" type="password" placeholder="Repeat password" value={reg.confirmPassword} onChange={e=>setReg({...reg,confirmPassword:e.target.value})} />
                      </div>
                    </div>
                    <div>
                      <label className="label-upper">Phone</label>
                      <input className="form-input" placeholder="+1234567890" value={reg.phone} onChange={e=>setReg({...reg,phone:e.target.value})} />
                    </div>
                    <div>
                      <label className="label-upper">Account Type *</label>
                      <div style={{ display:'flex', gap:10 }}>
                        {[['patient','🧑 Patient'],['doctor','👨‍⚕️ Doctor']] .map(([v,l]) => (
                          <button key={v} type="button" onClick={()=>setReg({...reg,role:v,inviteCode:'',specialty:''})}
                            style={{ flex:1, padding:'10px', borderRadius:9, border:`2px solid ${reg.role===v?'var(--sky)':'var(--border)'}`, background:reg.role===v?'#EFF6FF':'var(--white)', color:reg.role===v?'var(--deep)':'var(--text2)', fontWeight:reg.role===v?700:500, fontSize:13, cursor:'pointer' }}>
                            {l}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Doctor-only fields */}
                    {reg.role === 'doctor' && (
                      <>
                        <div style={{ padding:'12px 14px', background:'#FFFBEB', border:'1.5px solid #FCD34D', borderRadius:8 }}>
                          <p style={{ fontSize:12, color:'#92400E', fontWeight:500, lineHeight:1.5 }}>
                            👨‍⚕️ <strong>Doctor accounts</strong> require an invite code from your administrator and are subject to verification before access is granted.
                          </p>
                        </div>
                        <div>
                          <label className="label-upper">Medical Specialty *</label>
                          <input className="form-input" placeholder="e.g. Cardiologist, GP, Surgeon" value={reg.specialty} onChange={e=>setReg({...reg,specialty:e.target.value})} />
                        </div>
                        <div>
                          <label className="label-upper">Doctor Invite Code *</label>
                          <input className="form-input" placeholder="Contact your admin for this code" value={reg.inviteCode} onChange={e=>setReg({...reg,inviteCode:e.target.value})} style={{ letterSpacing:2, fontWeight:600 }} />
                          <p style={{ fontSize:11, color:'var(--text3)', marginTop:4 }}>This code is provided by your hospital or clinic administrator.</p>
                        </div>
                      </>
                    )}
                  </div>

                  {regError && <div style={{ background:'#FEF2F2', border:'1px solid #FCA5A5', borderRadius:8, padding:'10px 14px', marginTop:14 }}><p style={{ color:'#991B1B', fontSize:13 }}>⚠️ {regError}</p></div>}

                  <button type="submit" className="btn-primary" style={{ width:'100%', justifyContent:'center', padding:'13px', fontSize:14, marginTop:16 }} disabled={loading}>
                    {loading ? '⏳ Creating...' : reg.role === 'doctor' ? '📝 Submit Doctor Application' : '✓ Create Patient Account'}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
        <p style={{ textAlign:'center', color:'#94A3B8', fontSize:12, marginTop:16 }}>Demo accounts use password <strong style={{ color:'#475569' }}>pass</strong> · Admin uses <strong style={{ color:'#475569' }}>admin123</strong></p>
      </div>
    </div>
  );
}
