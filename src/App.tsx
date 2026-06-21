import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import Layout from "@/components/Layout";
import Toast from "@/components/Toast";
import Dashboard from "@/pages/Dashboard";
import LeadImport from "@/pages/LeadImport";
import DedupRules from "@/pages/DedupRules";
import DuplicatePool from "@/pages/DuplicatePool";
import ManualConfirm from "@/pages/ManualConfirm";
import Attribution from "@/pages/Attribution";
import AssignmentRecords from "@/pages/AssignmentRecords";
import DailyReports from "@/pages/DailyReports";
import { useStore } from "@/store";

export default function App() {
  const init = useStore((s) => s.init);

  useEffect(() => {
    init();
  }, [init]);

  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/import" element={<LeadImport />} />
          <Route path="/rules" element={<DedupRules />} />
          <Route path="/duplicates" element={<DuplicatePool />} />
          <Route path="/confirm" element={<ManualConfirm />} />
          <Route path="/attribution" element={<Attribution />} />
          <Route path="/records" element={<AssignmentRecords />} />
          <Route path="/reports" element={<DailyReports />} />
        </Route>
      </Routes>
      <Toast />
    </Router>
  );
}
