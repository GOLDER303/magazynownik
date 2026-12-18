import { Route, Routes } from "react-router";
import { LoginPage } from "../auth/LoginPage";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
    </Routes>
  );
}
