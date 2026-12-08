import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AppointmentCard from '../components/AppointmentCard.jsx';

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const API = import.meta.env.VITE_API_URL;

  // Three states required by Task 2.
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Client-side filters - combined on the already-fetched array.
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(`${API}/api/v1/appointments/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          logout();
          navigate('/');
          return;
        }
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to load');
        if (!cancelled) setAppointments(json.data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [API, token, logout, navigate]);

  // Cancel: PATCH, then update THAT appointment in state (no re-fetch).
  async function handleCancel(appointmentNo) {
    const appt = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!appt) return;
    try {
      const res = await fetch(
        `${API}/api/v1/appointments/${appt._id}/cancel`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Cancel failed');

      // Merge only the status from the server response.
      // Keep the existing populated doctorId so the card still shows
      // the doctor name - the cancel endpoint returns an unpopulated doc.
      setAppointments((prev) =>
        prev.map((a) =>
          a._id === json.data._id ? { ...a, status: json.data.status } : a
        )
      );
    } catch (err) {
      setError(err.message);
    }
  }

  // Combined filter, applied in-memory (no new request).
  const visible = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (typeFilter === 'All' || a.visitType === typeFilter)
  );

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>My Appointments</h1>
          <p className="subtitle">Track and manage your clinic visits</p>
        </div>
      </div>

      {/* Quick summary chips */}
      {!loading && !error && appointments.length > 0 && (
        <div className="stats-bar">
          <div className="stat-chip"><strong>{appointments.length}</strong>Total</div>
          <div className="stat-chip"><strong>{appointments.filter(a => a.status === 'booked').length}</strong>Booked</div>
          <div className="stat-chip"><strong>{appointments.filter(a => a.status === 'completed').length}</strong>Completed</div>
          <div className="stat-chip"><strong>{appointments.filter(a => a.status === 'cancelled').length}</strong>Cancelled</div>
        </div>
      )}

      {/* Two filters */}
      <div className="filters">
        <label>
          Status
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'].map(
              (s) => (
                <option key={s} value={s}>{s}</option>
              )
            )}
          </select>
        </label>
        <label>
          Visit type
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            {['All', 'in-person', 'video'].map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>

      {loading && <div className="loading">Loading your appointments…</div>}

      {error && (
        <div className="alert alert-error">
          Unable to load your appointments. Please try again.
          <button className="btn btn-ghost" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && visible.length === 0 && (
        <p className="empty">No appointments match these filters.</p>
      )}

      <div className="card-grid">
        {visible.map((a) => (
          <AppointmentCard
            key={a._id}
            appointmentNo={a.appointmentNo}
            doctorName={a.doctorId ? `Dr. ${a.doctorId.name} (${a.doctorId.specialization})` : 'Doctor'}
            date={a.date}
            timeSlot={a.timeSlot}
            visitType={a.visitType}
            status={a.status}
            fee={a.fee}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </div>
  );
}
