import rawUsageData from "@/data/service-usage.json";

import { normalizeUsageData } from "./normalize";
import type { RawUsageRecord } from "./types";

export const usageData = normalizeUsageData(
  rawUsageData as RawUsageRecord[],
);
