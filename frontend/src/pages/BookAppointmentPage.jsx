import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30',
];

// Scenario fee rule: video = 80% of the doctor's fee, rounded.
function computePayableFee(doctor, visitType) {
  if (!doctor) return 0;
  return visitType === 'video'
    ? Math.round(doctor.consultationFee * 0.8)
    : doctor.consultationFee;
}

export default function BookAppointmentPage() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Controlled form inputs.
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [result, setResult] = useState(null);
  const [bookingError, setBookingError] = useState('');
  const [busy, setBusy] = useState(false);

  const API = import.meta.env.VITE_API_URL;

  // Doctor list comes from GET /api/v1/doctors.
  useEffect(() => {
    fetch(`${API}/api/v1/doctors`)
      .then((r) => r.json())
      .then((json) => setDoctors(json.data))
      .catch(() => setError('Could not load doctors'))
      .finally(() => setLoading(false));
  }, [API]);

  const selectedDoctor = doctors.find((d) => d._id === doctorId);

  // Payable fee is DERIVED during render — not stored in state.
  const payableFee = computePayableFee(selectedDoctor, visitType);

  async function handleBook(e) {
    e.preventDefault();
    setBookingError('');
    setResult(null);
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/v1/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Booking failed');
      setResult(json.data);
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const minDate = new Date().toISOString().slice(0, 10);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Book an Appointment</h1>
          <p className="subtitle">Pick a doctor, date and slot — video visits are 20% off</p>
        </div>
      </div>

      {loading && <div className="loading">Loading doctors…</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {!loading && (
        <form className="card" onSubmit={handleBook}>
          <label>
            Doctor
            <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
              <option value="" disabled>Select a doctor</option>
              {doctors.map((d) => (
                <option key={d._id} value={d._id} disabled={!d.isAvailable}>
                  Dr. {d.name} — {d.specialization} (₹{d.consultationFee})
                  {d.isAvailable ? '' : ' — unavailable'}
                </option>
              ))}
            </select>
          </label>

          <label>
            Date
            <input
              type="date"
              value={date}
              min={minDate}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </label>

          <label>
            Time slot
            <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
              {TIME_SLOTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>

          <label>
            Visit type
            <select value={visitType} onChange={(e) => setVisitType(e.target.value)}>
              <option value="in-person">In-person</option>
              <option value="video">Video (20% off)</option>
            </select>
          </label>

          {/* Live fee, derived from selected doctor + visit type */}
          <div className="fee-banner">
            <span>Payable fee</span>
            <strong>₹{payableFee}</strong>
          </div>

          <button className="btn btn-primary" type="submit" disabled={busy || !doctorId || !date}>
            {busy ? 'Booking…' : 'Book Appointment'}
          </button>
        </form>
      )}

      {bookingError && (
        <div className="alert alert-error">{String(bookingError)}</div>
      )}

      {result && (
        <div className="book-success">
          <h3>✅ Appointment booked</h3>
          <p className="appt-no-big">{result.appointmentNo}</p>
          <p>
            Dr. {result.doctorName} — {result.timeSlot} on {result.date} ({result.visitType}) — Fee ₹{result.fee}
          </p>
          <div>
            <button className="btn btn-primary" onClick={() => navigate('/my-appointments')}>
              View My Appointments →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
