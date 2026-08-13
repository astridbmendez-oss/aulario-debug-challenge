import { NavLink } from 'react-router-dom';
import { useCart } from '../CartContext.jsx';

const LINKS = [
  ['/catalogo', 'Catálogo'],
  ['/inscripciones', 'Mis inscripciones'],
  ['/agenda', 'Agenda'],
  ['/administracion', 'Administración'],
  ['/ajustes', 'Ajustes'],
];

export default function TopNav() {
  const { items } = useCart();
  return (
    <header className="topnav">
      <NavLink to="/catalogo" className="brand">
        <span className="brand-dot" /> Aulario
      </NavLink>
      <nav>
        {LINKS.map(([to, label]) => (
          <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>
            {label}
          </NavLink>
        ))}
        <NavLink to="/carrito" className={({ isActive }) => `cart-link ${isActive ? 'active' : ''}`}>
          Carrito
          {items.length > 0 && <span className="cart-badge">{items.length}</span>}
        </NavLink>
      </nav>
      <div className="user-chip" title="Dani Rojas">DR</div>
    </header>
  );
}
