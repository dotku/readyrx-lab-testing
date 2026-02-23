import { Outlet, Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/admin/labs", label: "Labs" },
  { to: "/admin/biomarkers", label: "Biomarkers" },
  { to: "/admin/lab-tests", label: "Lab tests" },
  { to: "/admin/treatment-options", label: "Treatment options" },
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/results", label: "Results" },
];

export function AdminLayout() {
  const location = useLocation();

  return (
    <div className="flex min-h-screen">
      <aside className="w-56 border-r bg-card flex flex-col">
        <div className="p-4 border-b">
          <h2 className="font-semibold">Manage data</h2>
        </div>
        <nav className="p-2 flex flex-col gap-1">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "px-3 py-2 rounded-md text-sm cursor-pointer transition-colors",
                location.pathname === item.to
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted"
              )}
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/"
            className="px-3 py-2 rounded-md text-sm cursor-pointer hover:bg-muted mt-4"
          >
            ← Dashboard
          </Link>
        </nav>
      </aside>
      <main className="flex-1 p-6 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
