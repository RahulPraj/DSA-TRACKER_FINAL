import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login       from './pages/Login';
import Register    from './pages/Register';
import Dashboard   from './pages/Dashboard';
import Questions   from './pages/Questions';
import Favourites  from './pages/Favourites';
import WeeklyTest  from './pages/WeeklyTest';
import TestHistory from './pages/TestHistory';
import Layout      from './components/Layout';

const Spinner = () => (
  <div className="min-h-screen bg-bg-base flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="w-10 h-10 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
      <p className="text-ink-muted text-sm font-mono">loading...</p>
    </div>
  </div>
);

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/dashboard" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
      <Route element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route path="/dashboard"    element={<Dashboard />} />
        <Route path="/questions"    element={<Questions />} />
        <Route path="/favourites"   element={<Favourites />} />
        <Route path="/weekly-test"  element={<WeeklyTest />} />
        <Route path="/test-history" element={<TestHistory />} />
      </Route>
    </Routes>
  );
}
