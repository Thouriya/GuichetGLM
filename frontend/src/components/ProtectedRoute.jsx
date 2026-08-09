import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Tableau de bord "par défaut" de chaque rôle, utilisé quand quelqu'un
// atterrit sur une route qui ne correspond pas à son rôle.
const ROLE_HOME = {
  user: "/dashboard",
  fonctionnaire: "/fonctionnaire",
  admin: "/admin",
};

// Protège une route : redirige vers /login si non connecté, et vers le
// tableau de bord correspondant à son propre rôle si le rôle ne correspond pas.
// `role` accepte soit une chaîne ("fonctionnaire") soit un tableau.
export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="center-msg">Chargement...</div>;
  if (!user) return <Navigate to="/login" replace />;

  if (role) {
    const allowed = Array.isArray(role) ? role : [role];
    if (!allowed.includes(user.role)) {
      return <Navigate to={ROLE_HOME[user.role] || "/login"} replace />;
    }
  }

  return children;
}
