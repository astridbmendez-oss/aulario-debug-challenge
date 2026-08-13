import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { money, formatDate, formatTime } from '../format';
import { useCart } from '../CartContext.jsx';

export default function CourseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  const [course, setCourse] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/courses/${id}`).then(setCourse).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="error">{error}</p>;
  if (!course) return <p className="muted">Cargando…</p>;

  const spotsLeft = course.capacity - course.enrolled;

  async function addToCart(goToCart) {
    try {
      await add(course.id);
      setCourse({ ...course, in_cart: true });
      if (goToCart) navigate('/carrito');
    } catch (e) {
      alert(e.message);
    }
  }

  return (
    <section className="detail-layout">
      <div>
        <p className="muted small">
          <Link to="/catalogo">Catálogo</Link> / {course.category}
        </p>
        <h1>{course.title}</h1>
        <p className="muted">
          {course.instructor} · {course.level} · {course.sessions.length} sesiones
        </p>
        <p>{course.description}</p>

        <h2>Sesiones programadas</h2>
        <ul className="session-list">
          {course.sessions.map((s) => (
            <li key={s.id} className="session-row">
              <div className="session-date">
                <strong>{formatDate(s.starts_at)}</strong>
                <span className="muted small">{formatTime(s.starts_at)} – {formatTime(s.ends_at)}</span>
              </div>
              <div>
                <strong>{s.title}</strong>
                <p className="muted small">{s.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <aside className="card buy-card">
        <h2>{money(course.price)}</h2>
        <p className="muted small">Pago único · IVA no incluido</p>
        <p className={spotsLeft <= 5 ? 'error small' : 'small'}>
          {spotsLeft > 0 ? `${spotsLeft} cupos disponibles de ${course.capacity}` : 'Sin cupos disponibles'}
        </p>
        {course.is_enrolled ? (
          <>
            <p className="ok">Ya estás inscrito en este curso.</p>
            <Link className="btn btn-block" to={`/aula/${course.id}`}>Ir al aula</Link>
          </>
        ) : (
          <>
            <button
              className="btn btn-block"
              disabled={spotsLeft <= 0}
              onClick={() => addToCart(true)}
            >
              Inscribirme
            </button>
            <button
              className="btn btn-ghost btn-block"
              disabled={course.in_cart || spotsLeft <= 0}
              onClick={() => addToCart(false)}
            >
              {course.in_cart ? 'Ya está en el carrito' : 'Agregar al carrito'}
            </button>
          </>
        )}
        <ul className="perks small muted">
          <li>Certificado al completar</li>
          <li>Acceso a grabaciones por 12 meses</li>
          <li>Materiales y plantillas descargables</li>
        </ul>
      </aside>
    </section>
  );
}
