import {
  buildUsageReport,
  getUsageAvailability,
} from "@/lib/usage";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;

  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function badRequest(message: string, details?: Record<string, unknown>) {
  return Response.json(
    { error: { code: "INVALID_FILTER", message, ...details } },
    { status: 400 },
  );
}

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const service = searchParams.get("service") || undefined;
  const from = searchParams.get("from") || undefined;
  const to = searchParams.get("to") || undefined;
  const availableFilters = getUsageAvailability();
  const availableServices = availableFilters.services;
  const datasetFrom = availableFilters.dateRange.from;
  const datasetTo = availableFilters.dateRange.to;

  if (service && !availableServices.includes(service)) {
    return badRequest(`Unknown service: ${service}`, { availableServices });
  }

  if (from && !isValidIsoDate(from)) {
    return badRequest("The from parameter must be a valid date in YYYY-MM-DD format.");
  }

  if (to && !isValidIsoDate(to)) {
    return badRequest("The to parameter must be a valid date in YYYY-MM-DD format.");
  }

  if ((from && (from < datasetFrom || from > datasetTo)) ||
      (to && (to < datasetFrom || to > datasetTo))) {
    return badRequest("Date filters must fall within the available date range.", {
      dateRange: { from: datasetFrom, to: datasetTo },
    });
  }

  const effectiveFrom = from ?? datasetFrom;
  const effectiveTo = to ?? datasetTo;

  if (effectiveFrom > effectiveTo) {
    return badRequest("The from date must be on or before the to date.");
  }

  return Response.json(
    buildUsageReport({ service, from: effectiveFrom, to: effectiveTo }),
  );
}
