import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { formatDate } from '../format';

const TABS = [
  ['todas', 'Todas'],
  ['en_curso', 'En curso'],
  ['completadas', 'Completadas'],
];

export default function Enrollments() {
  const [rows, setRows] = useState(null);
  const [tab, setTab] = useState('todas');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/enrollments').then(setRows).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!rows) return <p className="muted">Cargando…</p>;

  const withPercent = rows.map((r) => ({
    ...r,
    percent: r.total_sessions > 0
      ? Math.round(r.completed_sessions / r.total_sessions) * 100
      : 0,
  }));

  const visible = withPercent.filter((r) => {
    if (tab === 'en_curso') return r.percent < 100;
    if (tab === 'completadas') return r.percent === 100;
    return true;
  });

  return (
    <section>
      <h1>Mis inscripciones</h1>
      <p className="muted">{rows.length} inscripciones activas</p>

      <div className="chips">
        {TABS.map(([value, label]) => (
          <button
            key={value}
            className={`chip ${tab === value ? 'chip-active' : ''}`}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="cart-list">
        {visible.map((r) => (
          <li key={r.id} className="card enrollment-row">
            <div className="enrollment-info">
              <strong><Link to={`/aula/${r.course_id}`}>{r.title}</Link></strong>
              <p className="muted small">
                {r.instructor} · {r.category} · Inscrito el {formatDate(r.enrolled_at)}
              </p>
              <div className="meter">
                <div className="meter-fill" style={{ width: `${r.percent}%` }} />
              </div>
              <p className="muted small">
                {r.completed_sessions} de {r.total_sessions} sesiones · {r.percent}%
              </p>
            </div>
            <div className="enrollment-actions">
              {r.next_session_at && (
                <span className="badge badge-soft">Próxima: {formatDate(r.next_session_at)}</span>
              )}
              <Link className="btn" to={`/aula/${r.course_id}`}>Continuar</Link>
            </div>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p className="muted">No hay cursos en esta pestaña.</p>}
    </section>
  );
}
