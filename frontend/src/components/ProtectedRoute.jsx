import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const ProtectedRoute = ({ children }) => {
  const { user, isAuthenticated, isLoading, clearAuth } = useAuth();
  const location = useLocation();

  // Show loading while checking auth
  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '100vh' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <span className="ms-2">Checking authentication...</span>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return (
      <Navigate 
        to={`/auth/sign-in?redirectTo=${encodeURIComponent(location.pathname)}`} 
        replace 
      />
    );
  }

  if (!["admin", "superadmin", "boss"].includes(user.role)) {
    return <main className="container py-5">
      <h1>Staff access required</h1>
      <p>Sign in with a staff account to use the CRM dashboard.</p>
      <button type="button" className="btn btn-primary" onClick={clearAuth}>Sign out</button>
    </main>;
  }
  return children;
};

export default ProtectedRoute;
