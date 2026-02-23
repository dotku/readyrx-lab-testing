import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import type { Patient, Lab, Biomarker, LabTest, LabOrder, LabResult, TreatmentOption } from "@/types/lab";
import { fetchPatient, fetchBiomarkerHistory, fetchOrders, fetchLabs, fetchBiomarkers, fetchLabTests, fetchTreatmentOptions } from "@/lib/api";
import { getTrendFromResults } from "@/data/trendHelpers";
import { LabOrdersSection } from "@/components/dashboard/LabOrdersSection";
import { RecentLabResults } from "@/components/dashboard/RecentLabResults";
import { BiomarkerTrendChart } from "@/components/dashboard/BiomarkerTrendChart";
import { EmptyTrendChartPlaceholder } from "@/components/dashboard/EmptyTrendChartPlaceholder";
import { AITreatmentSuggestion } from "@/components/dashboard/AITreatmentSuggestion";
import { Button } from "@/components/ui/button";
import {
  mockPatient,
  mockLabs,
  mockBiomarkers,
  mockLabTests,
  mockOrders,
  mockResults,
  mockTreatmentOptions,
} from "@/data/mockData";

const DEFAULT_PATIENT_ID = "patient-001";

export function DashboardPage() {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [results, setResults] = useState<LabResult[]>([]);
  const [orders, setOrders] = useState<LabOrder[]>([]);
  const [labs, setLabs] = useState<Lab[]>([]);
  const [biomarkers, setBiomarkers] = useState<Biomarker[]>([]);
  const [labTests, setLabTests] = useState<LabTest[]>([]);
  const [treatmentOptions, setTreatmentOptions] = useState<TreatmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useMock, setUseMock] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, r, o, l, b, t, to] = await Promise.all([
        fetchPatient(DEFAULT_PATIENT_ID),
        fetchBiomarkerHistory(DEFAULT_PATIENT_ID),
        fetchOrders(DEFAULT_PATIENT_ID),
        fetchLabs(),
        fetchBiomarkers(),
        fetchLabTests(),
        fetchTreatmentOptions(),
      ]);
      if (p !== null) {
        setPatient(p);
        setUseMock(false);
      } else {
        setPatient(mockPatient);
        setUseMock(true);
      }
      setResults(Array.isArray(r) ? r : r ? [r] : mockResults);
      setOrders(Array.isArray(o) ? o : o ? [o] : mockOrders);
      setLabs(Array.isArray(l) ? l : l ? [l] : mockLabs);
      setBiomarkers(Array.isArray(b) ? b : b ? [b] : mockBiomarkers);
      setLabTests(Array.isArray(t) ? t : t ? [t] : mockLabTests);
      setTreatmentOptions(Array.isArray(to) ? to : to ? [to] : mockTreatmentOptions);
    } catch (err) {
      setError(String(err));
      setPatient(mockPatient);
      setResults(mockResults);
      setOrders(mockOrders);
      setLabs(mockLabs);
      setBiomarkers(mockBiomarkers);
      setLabTests(mockLabTests);
      setTreatmentOptions(mockTreatmentOptions);
      setUseMock(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleOrdersChange = useCallback(() => {
    fetchOrders(DEFAULT_PATIENT_ID).then((o) =>
      setOrders(Array.isArray(o) ? o : [])
    );
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen p-6 flex justify-center">
        <div className="w-full max-w-5xl space-y-6">
          <div className="h-8 w-48 rounded bg-muted animate-pulse" />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-48 rounded-lg bg-muted animate-pulse" />
            <div className="h-48 rounded-lg bg-muted animate-pulse" />
          </div>
          <div className="h-64 rounded-lg bg-muted animate-pulse" />
        </div>
      </div>
    );
  }

  const sortedResults = [...results].sort(
    (a, b) => new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime()
  );

  const biomarkerIdsInResults = new Set<string>();
  for (const res of results) {
    const values = Array.isArray(res.values) ? res.values : [];
    for (const v of values) biomarkerIdsInResults.add(v.biomarkerId);
  }
  const biomarkersToChart = biomarkers.filter((b) => biomarkerIdsInResults.has(b.id));
  const biomarkersWithCharts =
    biomarkersToChart.length > 0
      ? biomarkersToChart
      : biomarkers.slice(0, 4);

  const displayOrders =
    useMock && orders.length === 0 ? mockOrders : orders;

  return (
    <div className="min-h-screen p-6 flex justify-center">
      <div className="w-full max-w-5xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">ReadyRX</h1>
          <p className="text-muted-foreground">
            Welcome{patient ? `, ${patient.firstName} ${patient.lastName}` : ""}.
          </p>
        </div>
        <Link to="/admin">
          <Button variant="outline" className="cursor-pointer">
            Admin
          </Button>
        </Link>
      </header>

      {useMock && (
        <p className="text-sm text-amber-600 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400 rounded-md px-3 py-2">
          Using mock data. Connect the API to load real data.
        </p>
      )}
      {error && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
          {error}
        </p>
      )}

      <LabOrdersSection
        patientId={DEFAULT_PATIENT_ID}
        orders={displayOrders}
        labs={labs}
        labTests={labTests}
        onOrdersChange={handleOrdersChange}
      />

      <RecentLabResults
        results={sortedResults}
        labs={labs}
        biomarkers={biomarkers}
        maxResults={5}
      />

      <section>
        <h2 className="text-lg font-semibold mb-3">Biomarker trends</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {biomarkersWithCharts.map((bio) => (
            <BiomarkerTrendChart
              key={bio.id}
              biomarkerId={bio.id}
              data={getTrendFromResults(results, bio.id)}
              biomarkers={biomarkers}
            />
          ))}
          {biomarkersWithCharts.length === 0 && <EmptyTrendChartPlaceholder />}
        </div>
        {biomarkersToChart.length === 0 && biomarkers.length > 0 && (
          <p className="text-sm text-muted-foreground mt-2">
            Add lab results to see trends over time.
          </p>
        )}
      </section>

      <AITreatmentSuggestion
        suggestions={treatmentOptions}
        disclaimer="Suggestions are for informational purposes only. Discuss with your provider."
      />
      </div>
    </div>
  );
}
