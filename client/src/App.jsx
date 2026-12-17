import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Products from './pages/Products.jsx';
import Donations from './pages/Donations.jsx';
import DonationForm from './pages/DonationForm.jsx';
import Deliveries from './pages/Deliveries.jsx';
import DeliveryForm from './pages/DeliveryForm.jsx';
import Families from './pages/Families.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="estoque" element={<Products />} />
        <Route path="doacoes" element={<Donations />} />
        <Route path="doacoes/nova" element={<DonationForm />} />
        <Route path="entregas" element={<Deliveries />} />
        <Route path="entregas/nova" element={<DeliveryForm />} />
        <Route path="familias" element={<Families />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
