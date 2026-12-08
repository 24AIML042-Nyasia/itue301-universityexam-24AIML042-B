// DoctorPanel — lazy-loaded via React.lazy in App.jsx.
// Only doctors reach this page (ProtectedRoute roles=['doctor']).
import { useAuth } from '../context/AuthContext.jsx';

export default function DoctorPanel() {
  const { user } = useAuth();

  return (
    <div className="page">
      <h1>Doctor Panel</h1>
      <p className="subtitle">Welcome, Dr. {user?.name}</p>

      <div className="card">
        <h2>Patient visit workflow</h2>
        <p>Move each appointment forward one step:</p>
        <ol>
          <li><strong>booked</strong> → patient's appointment appears in the queue</li>
          <li><strong>checked-in</strong> → patient arrived at the clinic</li>
          <li><strong>in-consultation</strong> → consultation started</li>
          <li><strong>completed</strong> → visit finished</li>
        </ol>

        {/* Placeholder for live status updates */}
        <div className="placeholder-box">
          🕓 Appointment queue and status-update controls coming soon.
          <br />
          Uses <code>PATCH /api/v1/appointments/:id/status</code> (doctor role).
        </div>
      </div>
    </div>
  );
}
