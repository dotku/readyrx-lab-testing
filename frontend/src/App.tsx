import { Routes, Route, Navigate } from "react-router-dom";
import { DashboardPage } from "@/pages/DashboardPage";
import { AdminLayout } from "@/pages/admin/AdminLayout";
import { AdminLabsPage } from "@/pages/admin/AdminLabsPage";
import { AdminBiomarkersPage } from "@/pages/admin/AdminBiomarkersPage";
import { AdminLabTestsPage } from "@/pages/admin/AdminLabTestsPage";
import { AdminTreatmentOptionsPage } from "@/pages/admin/AdminTreatmentOptionsPage";
import { AdminOrdersPage } from "@/pages/admin/AdminOrdersPage";
import { AdminResultsPage } from "@/pages/admin/AdminResultsPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="/admin/labs" replace />} />
        <Route path="labs" element={<AdminLabsPage />} />
        <Route path="biomarkers" element={<AdminBiomarkersPage />} />
        <Route path="lab-tests" element={<AdminLabTestsPage />} />
        <Route path="treatment-options" element={<AdminTreatmentOptionsPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="results" element={<AdminResultsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
