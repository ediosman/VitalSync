import axios from 'axios';

const api = axios.create({ baseURL: 'http://localhost:8080/api' });

api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('vs_token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) {
    localStorage.removeItem('vs_token');
    window.location.href = '/';
  }
  return Promise.reject(err);
});

// ── AUTH ──────────────────────────────────────────────────────────────────────
export const authApi = {
  register:      (d: any)                          => api.post('/auth/register', d).then(r => r.data),
  login:         (e: string, p: string, otp?: string) => api.post('/auth/login', { email: e, password: p, otp }).then(r => r.data),
  resendOtp:     (email: string)                   => api.post('/auth/resend-otp', { email }).then(r => r.data),
  me:            ()                                => api.get('/auth/me').then(r => r.data),
  updateProfile: (d: any)                          => api.put('/auth/profile', d).then(r => r.data),
  uploadPhoto:   (f: FormData)                     => api.post('/auth/profile/photo', f).then(r => r.data),
  uploadVerificationDoc: (f: FormData)             => api.post('/auth/verification/upload', f).then(r => r.data),
  auditLog:      ()                                => api.get('/auth/audit-log').then(r => r.data),
};

// ── PATIENT ───────────────────────────────────────────────────────────────────
export const patientApi = {
  getRecords:        ()                            => api.get('/patient/records').then(r => r.data),
  updateRecords:     (d: any)                      => api.put('/patient/records', d).then(r => r.data),
  getMedications:    ()                            => api.get('/patient/medications').then(r => r.data),
  addMedication:     (d: any)                      => api.post('/patient/medications', d).then(r => r.data),
  toggleMed:         (id: string)                  => api.patch(`/patient/medications/${id}/toggle`).then(r => r.data),
  deleteMed:         (id: string)                  => api.delete(`/patient/medications/${id}`).then(r => r.data),
  whatsappMed:       (id: string)                  => api.post(`/patient/medications/${id}/whatsapp`).then(r => r.data),
  getVitals:         (type?: string, days?: number)=> api.get('/patient/vitals', { params: { type, days } }).then(r => r.data),
  addVital:          (d: any)                      => api.post('/patient/vitals', d).then(r => r.data),
  deleteVital:       (id: string)                  => api.delete(`/patient/vitals/${id}`).then(r => r.data),
  getAppointments:   ()                            => api.get('/patient/appointments').then(r => r.data),
  bookAppointment:   (d: any)                      => api.post('/patient/appointments/book', d).then(r => r.data),
  cancelAppointment: (id: string)                  => api.patch(`/patient/appointments/${id}/cancel`).then(r => r.data),
  whatsappAppt:      (id: string)                  => api.post(`/patient/appointments/${id}/whatsapp`).then(r => r.data),
  getPrescriptions:  ()                            => api.get('/patient/prescriptions').then(r => r.data),
  getLabResults:     ()                            => api.get('/patient/lab-results').then(r => r.data),
  uploadLabResult:   (f: FormData)                 => api.post('/patient/lab-results/upload', f).then(r => r.data),
  checkSymptoms:     (d: any)                      => api.post('/patient/symptoms/check', d).then(r => r.data),
  getSymptomHistory: ()                            => api.get('/patient/symptoms/history').then(r => r.data),
  getDoctors:        ()                            => api.get('/patient/doctors').then(r => r.data),
  getAvailability:   (docId: string, date: string) => api.get(`/patient/doctors/${docId}/availability`, { params: { date } }).then(r => r.data),
  getNotifications:  ()                            => api.get('/patient/notifications').then(r => r.data),
  markNotifRead:     (id: string)                  => api.patch(`/patient/notifications/${id}/read`).then(r => r.data),
  markAllRead:       ()                            => api.patch('/patient/notifications/read-all').then(r => r.data),
};

// ── DOCTOR ────────────────────────────────────────────────────────────────────
export const doctorApi = {
  getAppointments:      ()                         => api.get('/doctor/appointments').then(r => r.data),
  getTodayAppointments: ()                         => api.get('/doctor/appointments/today').then(r => r.data),
  updateApptStatus:     (id: string, status: string) => api.patch(`/doctor/appointments/${id}/status`, { status }).then(r => r.data),
  saveVisitNote:        (id: string, note: string) => api.put(`/doctor/appointments/${id}/note`, { visitNote: note }).then(r => r.data),
  whatsappAppt:         (id: string)               => api.post(`/doctor/appointments/${id}/whatsapp`).then(r => r.data),
  getPatients:          ()                         => api.get('/doctor/patients').then(r => r.data),
  getPrescriptions:     ()                         => api.get('/doctor/prescriptions').then(r => r.data),
  createPrescription:   (d: any)                   => api.post('/doctor/prescriptions', d).then(r => r.data),
  getPrescriptionPdfUrl:(id: string)               => `http://localhost:8080/api/doctor/prescriptions/${id}/pdf`,
  getLabResults:        (patientId: string)        => api.get(`/doctor/lab-results/${patientId}`).then(r => r.data),
  annotateLabResult:    (id: string, annotation: string) => api.put(`/doctor/lab-results/${id}/annotate`, { annotation }).then(r => r.data),
  getAvailability:      ()                         => api.get('/doctor/availability').then(r => r.data),
  setAvailability:      (d: any)                   => api.post('/doctor/availability', d).then(r => r.data),
  deleteAvailability:   (id: string)               => api.delete(`/doctor/availability/${id}`).then(r => r.data),
  getAnalytics:         ()                         => api.get('/doctor/analytics').then(r => r.data),
  getNotifications:     ()                         => api.get('/doctor/notifications').then(r => r.data),
  markNotifRead:        (id: string)               => api.patch(`/doctor/notifications/${id}/read`).then(r => r.data),
  markAllRead:          ()                         => api.patch('/doctor/notifications/read-all').then(r => r.data),
};

// ── ADMIN ─────────────────────────────────────────────────────────────────────
export const adminApi = {
  getStats:          ()                            => api.get('/admin/stats').then(r => r.data),
  getPendingDoctors: ()                            => api.get('/admin/doctors/pending').then(r => r.data),
  getAllDoctors:      ()                            => api.get('/admin/doctors/all').then(r => r.data),
  approveDoctor:     (id: string, notes?: string)  => api.post(`/admin/doctors/${id}/approve`, { notes }).then(r => r.data),
  rejectDoctor:      (id: string, notes: string)   => api.post(`/admin/doctors/${id}/reject`, { notes }).then(r => r.data),
  deleteDoctor:      (id: string)                  => api.delete(`/admin/doctors/${id}`).then(r => r.data),
  getNotifications:  ()                            => api.get('/admin/notifications').then(r => r.data),
  markAllRead:       ()                            => api.patch('/admin/notifications/read-all').then(r => r.data),
};

export default api;
