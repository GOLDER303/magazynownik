import { Outlet } from "react-router";

export function AppShell() {
  return (
    <main className="min-h-screen px-6 py-6">
      <Outlet />
    </main>
  );
}
