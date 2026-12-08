// Presentational component: receives data + an onCancel callback.
// It never calls the API itself.

// Colour map for the status pill badge.
const STATUS_COLORS = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'grey',
};

// DD/MM/YYYY formatting.
function formatDate(dateStr) {
  const d = new Date(dateStr);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const pillColor = STATUS_COLORS[status] || 'grey';

  return (
    <div className="appt-card">
      <div className="appt-head">
        <span className="appt-no">#{appointmentNo}</span>
        <span className={`pill pill-${pillColor}`}>{status}</span>
      </div>

      <div className="appt-body">
        <p><strong>Doctor:</strong> {doctorName}</p>
        <p><strong>Date:</strong> {formatDate(date)} <strong>at</strong> {timeSlot}</p>
        <p>
          <strong>Fee:</strong> ₹{fee}
          {visitType === 'video' && <span className="tag tag-video">VIDEO</span>}
        </p>
      </div>

      {status === 'booked' && (
        <button className="btn btn-danger" onClick={() => onCancel(appointmentNo)}>
          Cancel
        </button>
      )}
    </div>
  );
}
