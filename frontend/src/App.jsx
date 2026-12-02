import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './toast.jsx';
import { OpcionesProvider } from './opciones.jsx';
import { AccountProvider } from './account.jsx';
import { CartProvider } from './cart.jsx';
import { StoreLayout } from './layout.jsx';
import Home from './pages/Home.jsx';
import Shop from './pages/Shop.jsx';
import Product from './pages/Product.jsx';
import Cart from './pages/Cart.jsx';
import { About, Contact } from './pages/Static.jsx';
import { Login, Register, Recover, Reset } from './pages/Auth.jsx';
import Profile from './pages/Profile.jsx';
import AdminLayout from './admin/AdminLayout.jsx';
import Dashboard from './admin/Dashboard.jsx';
import Inventory from './admin/Inventory.jsx';
import PrendaForm from './admin/PrendaForm.jsx';
import Sales from './admin/Sales.jsx';
import Catalogs from './admin/Catalogs.jsx';
import Staff from './admin/Staff.jsx';

export default function App() {
  return (
    <ToastProvider>
      <OpcionesProvider>
        <AccountProvider>
          <CartProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<StoreLayout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/tienda" element={<Shop />} />
                  <Route path="/prenda/:id" element={<Product />} />
                  <Route path="/nosotros" element={<About />} />
                  <Route path="/contacto" element={<Contact />} />
                  <Route path="/carrito" element={<Cart />} />
                  <Route path="/perfil" element={<Profile />} />
                </Route>
                <Route path="/ingresar" element={<Login />} />
                <Route path="/registro" element={<Register />} />
                <Route path="/recuperar" element={<Recover />} />
                <Route path="/recuperar/:token" element={<Reset />} />
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="inventario" element={<Inventory />} />
                  <Route path="inventario/nueva" element={<PrendaForm />} />
                  <Route path="inventario/:id" element={<PrendaForm />} />
                  <Route path="ventas" element={<Sales />} />
                  <Route path="catalogos" element={<Catalogs />} />
                  <Route path="personal" element={<Staff />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </CartProvider>
        </AccountProvider>
      </OpcionesProvider>
    </ToastProvider>
  );
}
