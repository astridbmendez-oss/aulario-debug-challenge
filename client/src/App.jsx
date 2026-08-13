import { Routes, Route, Navigate } from 'react-router-dom';
import TopNav from './components/TopNav.jsx';
import { CartProvider } from './CartContext.jsx';
import Catalog from './pages/Catalog.jsx';
import CourseDetail from './pages/CourseDetail.jsx';
import Cart from './pages/Cart.jsx';
import Enrollments from './pages/Enrollments.jsx';
import Agenda from './pages/Agenda.jsx';
import Classroom from './pages/Classroom.jsx';
import Admin from './pages/Admin.jsx';
import Settings from './pages/Settings.jsx';

export default function App() {
  return (
    <CartProvider>
      <TopNav />
      <main className="page">
        <Routes>
          <Route path="/" element={<Navigate to="/catalogo" replace />} />
          <Route path="/catalogo" element={<Catalog />} />
          <Route path="/cursos/:id" element={<CourseDetail />} />
          <Route path="/carrito" element={<Cart />} />
          <Route path="/inscripciones" element={<Enrollments />} />
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/aula/:courseId" element={<Classroom />} />
          <Route path="/administracion" element={<Admin />} />
          <Route path="/ajustes" element={<Settings />} />
        </Routes>
      </main>
    </CartProvider>
  );
}
