import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/admin/Dashboard';
import BookingSystem from './pages/admin/BookingSystem';
import PaymentFares from './pages/admin/PaymentFares';
import CRMSystem from './pages/admin/CRMSystem';
import GPSTracking from './pages/admin/GPSTracking';
import Analytics from './pages/admin/Analytics';
import SOPCompliance from './pages/admin/SOPCompliance';
import PassengerDashboard from './pages/passenger/Dashboard';
import PassengerBooking from './pages/passenger/Booking';
import PassengerTrips from './pages/passenger/Trips';
import PassengerProfile from './pages/passenger/Profile';
import PassengerPayments from './pages/passenger/Payments';
import PassengerHistory from './pages/passenger/History';
import PassengerTracking from './pages/passenger/Tracking';
import PassengerFeedback from './pages/passenger/Feedback';
import PassengerRatings from './pages/passenger/Ratings';
import PassengerChatWidget from './components/PassengerChatWidget';
import AdminChatWidget from './components/AdminChatWidget';

function ProtectedRoute({ children, requiredRole }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/passenger'} replace />;
  }
  return children;
}

function ChatWidgets() {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role === 'passenger') return <PassengerChatWidget />;
  if (user.role === 'admin') return <AdminChatWidget />;
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<RootRedirect />} />

          <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/bookings" element={<ProtectedRoute requiredRole="admin"><BookingSystem /></ProtectedRoute>} />
          <Route path="/admin/payments" element={<ProtectedRoute requiredRole="admin"><PaymentFares /></ProtectedRoute>} />
          <Route path="/admin/crm" element={<ProtectedRoute requiredRole="admin"><CRMSystem /></ProtectedRoute>} />
          <Route path="/admin/gps" element={<ProtectedRoute requiredRole="admin"><GPSTracking /></ProtectedRoute>} />
          <Route path="/admin/analytics" element={<ProtectedRoute requiredRole="admin"><Analytics /></ProtectedRoute>} />
          <Route path="/admin/sop" element={<ProtectedRoute requiredRole="admin"><SOPCompliance /></ProtectedRoute>} />

          <Route path="/passenger" element={<ProtectedRoute requiredRole="passenger"><PassengerDashboard /></ProtectedRoute>} />
          <Route path="/passenger/book" element={<ProtectedRoute requiredRole="passenger"><PassengerBooking /></ProtectedRoute>} />
          <Route path="/passenger/trips" element={<ProtectedRoute requiredRole="passenger"><PassengerTrips /></ProtectedRoute>} />
          <Route path="/passenger/profile" element={<ProtectedRoute requiredRole="passenger"><PassengerProfile /></ProtectedRoute>} />
          <Route path="/passenger/payments" element={<ProtectedRoute requiredRole="passenger"><PassengerPayments /></ProtectedRoute>} />
          <Route path="/passenger/history" element={<ProtectedRoute requiredRole="passenger"><PassengerHistory /></ProtectedRoute>} />
          <Route path="/passenger/tracking" element={<ProtectedRoute requiredRole="passenger"><PassengerTracking /></ProtectedRoute>} />
          <Route path="/passenger/feedback" element={<ProtectedRoute requiredRole="passenger"><PassengerFeedback /></ProtectedRoute>} />
          <Route path="/passenger/ratings" element={<ProtectedRoute requiredRole="passenger"><PassengerRatings /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        <ChatWidgets />
      </BrowserRouter>
    </AuthProvider>
  );
}

function RootRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/passenger'} replace />;
}
