import { Outlet } from "react-router-dom";
import { Header } from "./Header";

export function Layout() {
  return (
    <div className="page">
      <Header />
      <main style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <Outlet />
      </main>
    </div>
  );
}
