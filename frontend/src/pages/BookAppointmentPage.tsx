import React, { useEffect, useState } from 'react';
import { patientApi } from '../services/api';
import { User } from '../types';
import { Spinner } from '../components/UI';

interface Props { showToast: (m: string, t?: any) => void; setTab: (t: string) => void; }

export default function BookAppointmentPage({ showToast, setTab }: Props) {
  const [doctors,      setDoctors]      = useState<User[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [selectedDoc,  setSelectedDoc]  = useState('');
  const [date,         setDate]         = useState('');
  const [slots,        setSlots]        = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedTime, setSelectedTime] = useState('');
  const [reason,       setReason]       = useState('');
  const [isRecurring,  setIsRecurring]  = useState(false);
  const [recurringWeeks, setRecurringWeeks] = useState(2);
  const [booking,      setBooking]      = useState(false);

  useEffect(() => {
    patientApi.getDoctors()
      .then(setDoctors)
      .catch(() => showToast('Failed to load doctors', 'error'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedDoc || !date) { setSlots([]); setSelectedTime(''); return; }
    setSlotsLoading(true);
    patientApi.getAvailability(selectedDoc, date)
      .then(s => { setSlots(s); setSelectedTime(''); })
      .catch(() => showToast('Failed to load availability', 'error'))
      .finally(() => setSlotsLoading(false));
  }, [selectedDoc, date]);

  const book = async () => {
    if (!selectedDoc || !date || !selectedTime || !reason.trim()) {
      showToast('Please fill in all fields', 'error'); return;
    }
    setBooking(true);
    try {
      await patientApi.bookAppointment({ doctorId: selectedDoc, date, time: selectedTime, reason: reason.trim(), isRecurring, recurringWeeks: isRecurring ? recurringWeeks : undefined });
      showToast('Appointment booked! 🎉', 'success');
      setTab('appointments');
    } catch (err: any) {
      showToast(err?.response?.data?.error || 'Booking failed', 'error');
    } finally { setBooking(false); }
  };

  const minDate = new Date().toISOString().split('T')[0];
  const doctor  = doctors.find(d => d.id === selectedDoc);

  if (loading) return <Spinner />;

  return (
    <div style={{ animation: 'fadeIn .3s ease' }}>
      <div style={{ marginBottom: 24 }}>
        <h2 className="section-title">🗓 Book Appointment</h2>
        <p className="section-sub">Schedule a visit with one of our verified doctors</p>
      </div>

      {doctors.length === 0 ? (
        <div className="card" style={{ padding: 60, textAlign: 'center' }}>
          <p style={{ fontSize: 36, marginBottom: 12 }}>👨‍⚕️</p>
          <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--text1)', marginBottom: 6 }}>No doctors available</p>
          <p style={{ color: 'var(--text3)', fontSize: 14 }}>No verified doctors are currently available. Please check back later.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Step 1 — Choose Doctor */}
          <div className="card" style={{ padding: 22 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>1️⃣ Choose a Doctor</h3>
            {doctors.map(doc => (
              <div key={doc.id} onClick={() => { setSelectedDoc(doc.id); setSlots([]); setSelectedTime(''); }}
                style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, borderRadius: 10, border: `2px solid ${selectedDoc === doc.id ? 'var(--sky)' : 'var(--border)'}`, background: selectedDoc === doc.id ? 'var(--sky-10)' : 'var(--white)', cursor: 'pointer', marginBottom: 10, transition: 'all .15s' }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'linear-gradient(135deg,#0369A1,#0EA5E9)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 16, flexShrink: 0 }}>
                  {doc.name.replace('Dr.', '').trim().split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text1)' }}>{doc.name}</p>
                  <p style={{ fontSize: 12, color: 'var(--sky)' }}>{doc.specialty}</p>
                </div>
                {selectedDoc === doc.id && <span style={{ color: 'var(--sky)', fontSize: 20, fontWeight: 700 }}>✓</span>}
              </div>
            ))}
          </div>

          {/* Steps 2 + 3 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Step 2 — Date & Time */}
            <div className="card" style={{ padding: 22 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>2️⃣ Select Date &amp; Time</h3>
              <div style={{ marginBottom: 14 }}>
                <label className="label-upper">Date</label>
                <input type="date" className="form-input" min={minDate} value={date} onChange={e => setDate(e.target.value)} disabled={!selectedDoc} />
                {!selectedDoc && <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>Select a doctor first</p>}
              </div>
              {date && selectedDoc && (
                <div>
                  <label className="label-upper">Available Slots</label>
                  {slotsLoading ? (
                    <p style={{ color: 'var(--text3)', fontSize: 13, padding: '8px 0' }}>⏳ Loading slots...</p>
                  ) : slots.length === 0 ? (
                    <div style={{ padding: 14, background: 'var(--surface)', borderRadius: 10, textAlign: 'center' }}>
                      <p style={{ color: 'var(--text3)', fontSize: 13 }}>No slots available on this date.</p>
                      <p style={{ color: 'var(--text3)', fontSize: 11, marginTop: 4 }}>Try a different date or doctor.</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                      {slots.map(slot => (
                        <button key={slot} onClick={() => setSelectedTime(slot)}
                          style={{ padding: '7px 14px', borderRadius: 8, border: `1.5px solid ${selectedTime === slot ? 'var(--sky)' : 'var(--border)'}`, background: selectedTime === slot ? 'var(--sky)' : 'var(--white)', color: selectedTime === slot ? '#fff' : 'var(--text1)', fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'all .15s', fontFamily: 'inherit' }}>
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Step 3 — Details */}
            <div className="card" style={{ padding: 22 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>3️⃣ Appointment Details</h3>
              <div style={{ marginBottom: 14 }}>
                <label className="label-upper">Reason for Visit *</label>
                <textarea className="form-input" placeholder="Describe your symptoms or reason for visit..." value={reason} onChange={e => setReason(e.target.value)} style={{ height: 90 }} />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', background: 'var(--surface)', borderRadius: 10, cursor: 'pointer', marginBottom: 14 }}>
                <input type="checkbox" checked={isRecurring} onChange={e => setIsRecurring(e.target.checked)} style={{ width: 16, height: 16, cursor: 'pointer' }} />
                <div>
                  <p style={{ fontSize: 13, fontWeight: 600 }}>Recurring appointment</p>
                  <p style={{ fontSize: 11, color: 'var(--text3)' }}>Automatically schedule follow-ups</p>
                </div>
              </label>

              {isRecurring && (
                <div style={{ marginBottom: 14 }}>
                  <label className="label-upper">Repeat every</label>
                  <select className="form-input" value={recurringWeeks} onChange={e => setRecurringWeeks(Number(e.target.value))}>
                    <option value={1}>1 week</option>
                    <option value={2}>2 weeks</option>
                    <option value={4}>4 weeks (monthly)</option>
                  </select>
                </div>
              )}

              {/* Summary box */}
              {selectedDoc && date && selectedTime && (
                <div style={{ padding: 14, background: 'var(--sky-10)', borderRadius: 10, border: '1.5px solid var(--sky-20)', marginBottom: 14 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--deep)', marginBottom: 8 }}>BOOKING SUMMARY</p>
                  <p style={{ fontSize: 13, color: 'var(--text1)', marginBottom: 4 }}>👨‍⚕️ {doctor?.name} · {doctor?.specialty}</p>
                  <p style={{ fontSize: 13, color: 'var(--text1)', marginBottom: 4 }}>📅 {date} &nbsp;⏰ {selectedTime}</p>
                  {isRecurring && <p style={{ fontSize: 12, color: 'var(--text3)' }}>🔄 Recurring every {recurringWeeks} week{recurringWeeks > 1 ? 's' : ''}</p>}
                </div>
              )}

              <button className="btn-primary" onClick={book}
                disabled={booking || !selectedDoc || !date || !selectedTime || !reason.trim()}
                style={{ width: '100%', justifyContent: 'center', padding: 13, fontSize: 14 }}>
                {booking ? '⏳ Booking...' : '✓ Confirm Appointment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
