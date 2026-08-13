import { useEffect, useState } from 'react';
import { api } from '../api';
import { money } from '../format';

const STATUS_LABELS = {
  publicado: 'Publicado',
  en_revision: 'En revisión',
  borrador: 'Borrador',
};

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [courses, setCourses] = useState([]);
  const [editing, setEditing] = useState(null); // copia editable del curso
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/stats').then(setStats).catch((e) => setError(e.message));
    api('/admin/courses').then(setCourses).catch((e) => setError(e.message));
  }, []);

  function startEdit(course) {
    setMessage('');
    setError('');
    setEditing({ ...course, price: course.price.toLocaleString('es-CO') });
  }

  async function save(e) {
    e.preventDefault();
    setError('');
    try {
      const updated = await api(`/admin/courses/${editing.id}`, {
        method: 'PUT',
        body: {
          title: editing.title,
          price: parseInt(editing.price, 10),
          capacity: Number(editing.capacity),
          status: editing.status,
        },
      });
      setCourses(courses.map((c) => (c.id === updated.id ? updated : c)));
      setMessage(`"${updated.title}" guardado.`);
      setEditing(null);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>Administración de cursos</h1>
      <p className="muted">Gestiona el catálogo, precios y cupos del programa.</p>

      {stats && (
        <div className="stats-row">
          <div className="card stat"><span className="muted small">Cursos</span><strong>{stats.courses}</strong></div>
          <div className="card stat"><span className="muted small">Instructores</span><strong>{stats.instructors}</strong></div>
          <div className="card stat"><span className="muted small">Inscripciones</span><strong>{stats.enrollments} / {stats.capacity}</strong></div>
          <div className="card stat"><span className="muted small">Ingresos</span><strong>{money(stats.revenue)}</strong></div>
        </div>
      )}

      {message && <p className="ok">{message}</p>}
      {error && <p className="error">{error}</p>}

      <div className="admin-layout">
        <table className="table">
          <thead>
            <tr>
              <th>Curso</th><th>Instructor</th><th>Nivel</th><th>Precio</th>
              <th>Inscritos</th><th>Estado</th><th></th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => (
              <tr key={c.id}>
                <td>{c.title}</td>
                <td className="muted">{c.instructor}</td>
                <td>{c.level}</td>
                <td>{money(c.price)}</td>
                <td>{c.enrolled}/{c.capacity}</td>
                <td><span className={`badge status-${c.status}`}>{STATUS_LABELS[c.status]}</span></td>
                <td><button className="link-btn" onClick={() => startEdit(c)}>Editar</button></td>
              </tr>
            ))}
          </tbody>
        </table>

        {editing && (
          <form className="card edit-panel" onSubmit={save}>
            <h3>Editar curso</h3>
            <label>
              Nombre
              <input
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              />
            </label>
            <label>
              Precio (COP)
              <input
                type="text"
                value={editing.price}
                onChange={(e) => setEditing({ ...editing, price: e.target.value })}
              />
            </label>
            <label>
              Cupos
              <input
                type="number"
                min="1"
                value={editing.capacity}
                onChange={(e) => setEditing({ ...editing, capacity: e.target.value })}
              />
            </label>
            <label>
              Estado
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value })}
              >
                {Object.entries(STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <div className="edit-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancelar</button>
              <button type="submit" className="btn">Guardar cambios</button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
