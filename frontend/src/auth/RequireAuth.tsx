import { Navigate, Outlet } from "react-router";
import { describeError } from "../api/errors";
import { Button } from "../ui/Button";
import { Spinner } from "../ui/Spinner";
import { useAuth } from "./authContext";

// Renders child routes only for a signed in user with a loaded profile.
export function RequireAuth() {
  const { token, user, userError, isSessionExpired, logout } = useAuth();

  if (!token) return <Navigate to={isSessionExpired ? "/login?reason=expired" : "/login"} replace />;
  if (userError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p role="alert" className="text-sm text-danger">
          {describeError(userError)}
        </p>
        <Button variant="secondary" onClick={logout}>
          Wyloguj
        </Button>
      </div>
    );
  }
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }
  return <Outlet />;
}
