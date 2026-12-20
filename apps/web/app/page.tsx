import Dashboard from "./dashboard";

import { buildUsageReport } from "@/lib/usage";

export default function Home() {
  return <Dashboard initialData={buildUsageReport()} />;
}
