import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { money, formatDayMonth } from '../format';
import { useCart } from '../CartContext.jsx';

const LEVELS = ['Inicial', 'Intermedio', 'Avanzado'];

export default function Catalog() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0, limit: 6 });
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');
  const { add } = useCart();

  useEffect(() => {
    api('/courses/categories').then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ q, category, level, page: String(page) });
    api(`/courses?${params}`)
      .then((d) => { setData(d); setError(''); })
      .catch((e) => setError(e.message));
  }, [q, level, page]);

  const totalPages = Math.max(1, Math.ceil(data.total / data.limit));

  function changeFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  async function handleAdd(course) {
    try {
      await add(course.id);
    } catch (e) {
      alert(e.message);
    }
  }

  return (
    <section>
      <h1>Catálogo de cursos</h1>
      <p className="muted">Explora los cursos abiertos y reserva tu cupo.</p>

      <div className="filters">
        <input
          type="search"
          placeholder="Buscar cursos…"
          value={q}
          onChange={(e) => changeFilter(setQ, e.target.value)}
        />
        <div className="chips">
          <button
            className={`chip ${category === '' ? 'chip-active' : ''}`}
            onClick={() => changeFilter(setCategory, '')}
          >
            Todos
          </button>
          {categories.map((c) => (
            <button
              key={c}
              className={`chip ${category === c ? 'chip-active' : ''}`}
              onClick={() => changeFilter(setCategory, c)}
            >
              {c}
            </button>
          ))}
        </div>
        <select value={level} onChange={(e) => changeFilter(setLevel, e.target.value)}>
          <option value="">Todos los niveles</option>
          {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="course-grid">
        {data.items.map((course) => (
          <article key={course.id} className="card course-card">
            <div className="card-top">
              <span className="badge">{course.category}</span>
              <span className="badge badge-soft">{course.level}</span>
            </div>
            <h3><Link to={`/cursos/${course.id}`}>{course.title}</Link></h3>
            <p className="muted small">{course.instructor}</p>
            <p className="small clamp">{course.description}</p>
            <div className="card-meta small muted">
              <span>{course.session_count} sesiones</span>
              <span>{course.enrolled}/{course.capacity} inscritos</span>
              {course.next_session_at && <span>Próxima: {formatDayMonth(course.next_session_at)}</span>}
            </div>
            <div className="card-footer">
              <strong>{money(course.price)}</strong>
              <button className="btn" onClick={() => handleAdd(course)}>Agregar al carrito</button>
            </div>
          </article>
        ))}
      </div>
      {data.items.length === 0 && !error && <p className="muted">No hay cursos que coincidan con la búsqueda.</p>}

      <div className="pagination">
        <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Anterior</button>
        <span className="muted small">Página {page} de {totalPages}</span>
        <button className="btn btn-ghost" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Siguiente</button>
      </div>
    </section>
  );
}
