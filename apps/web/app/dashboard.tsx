"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import type { UsageReport, UsageServiceSummary } from "@/lib/usage";

const compactNumber = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const wholeNumber = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const percentage = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const dateFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function formatDate(value: string): string {
  return dateFormatter.format(new Date(`${value}T00:00:00.000Z`));
}

function formatService(value: string): string {
  return value.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

function formatChange(value: number | null): string {
  if (value === null) return "—";
  return `${value >= 0 ? "+" : ""}${wholeNumber.format(value)}%`;
}

function ActivityIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5"><path d="M3 12h4l2.2-6 4.1 12 2.2-6H21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function GaugeIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5"><path d="M4.4 18a8 8 0 1 1 15.2 0M12 12l3.6-3.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><path d="M7 18h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
}

function CostIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5"><path d="M12 3v18m4-14.5H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function AlertIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5 shrink-0"><path d="M12 8v5m0 3.5v.1M10.2 4.7 2.9 17.3A2 2 0 0 0 4.6 20h14.8a2 2 0 0 0 1.7-2.7L13.8 4.7a2 2 0 0 0-3.6 0Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function KpiCard({ label, value, helper, icon, accent }: { label: string; value: string; helper: string; icon: ReactNode; accent: "red" | "blue" | "green" }) {
  const accentClasses = {
    red: "bg-rose-50 text-rose-700 ring-rose-100",
    blue: "bg-sky-50 text-sky-700 ring-sky-100",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  };

  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-slate-950 tabular-nums">{value}</p></div>
        <span className={`grid size-10 place-items-center rounded-xl ring-1 ${accentClasses[accent]}`}>{icon}</span>
      </div>
      <p className="mt-4 text-sm leading-5 text-slate-500">{helper}</p>
    </article>
  );
}

function ServiceStatus({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-200"><span className="size-1.5 rounded-full bg-amber-500" />Deteriorating</span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500"><span className="size-1.5 rounded-full bg-emerald-500" />No trend alert</span>
  );
}

function ServiceCards({ rows, alertService }: { rows: UsageServiceSummary[]; alertService?: string }) {
  return (
    <div className="divide-y divide-slate-100 md:hidden">
      {rows.map((row) => (
        <article key={row.service} className="px-5 py-5">
          <div className="flex items-start justify-between gap-3">
            <div><h3 className="font-semibold text-slate-950">{formatService(row.service)}</h3><p className="mt-1 text-xs text-slate-500">{row.recordCount} daily records</p></div>
            <ServiceStatus active={row.service === alertService} />
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
            <div><dt className="text-slate-500">Requests</dt><dd className="mt-1 font-semibold tabular-nums text-slate-900">{compactNumber.format(row.requests)}</dd></div>
            <div><dt className="text-slate-500">Error rate</dt><dd className="mt-1 font-semibold tabular-nums text-slate-900">{row.errorRate === null ? "—" : percentage.format(row.errorRate)}</dd></div>
            <div><dt className="text-slate-500">Weighted p95</dt><dd className="mt-1 font-semibold tabular-nums text-slate-900">{row.weightedDailyP95Ms === null ? "—" : `${wholeNumber.format(row.weightedDailyP95Ms)} ms`}</dd></div>
            <div><dt className="text-slate-500">Cost</dt><dd className="mt-1 font-semibold tabular-nums text-slate-900">{row.costUsd === null ? "—" : currency.format(row.costUsd)}</dd></div>
          </dl>
        </article>
      ))}
    </div>
  );
}

export default function Dashboard({ initialData }: { initialData: UsageReport }) {
  const [data, setData] = useState(initialData);
  const [service, setService] = useState(initialData.filters.service ?? "");
  const [from, setFrom] = useState(initialData.filters.from);
  const [to, setTo] = useState(initialData.filters.to);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (from > to) return;

    const controller = new AbortController();
    const params = new URLSearchParams({ from, to });
    if (service) params.set("service", service);

    async function updateDashboard() {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/usage?${params}`, { signal: controller.signal });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error?.message ?? "Could not update the dashboard.");
        setData(body as UsageReport);
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(caught instanceof Error ? caught.message : "Could not update the dashboard.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void updateDashboard();
    return () => controller.abort();
  }, [from, service, to]);

  const serviceRows = useMemo(() => [...data.services].sort((left, right) => (right.errorRate ?? -1) - (left.errorRate ?? -1)), [data.services]);
  const dateRange = data.availableFilters.dateRange;
  const filteredLabel = data.filters.service ? formatService(data.filters.service) : "All services";
  const dateError = from > to ? "The start date must be before the end date." : null;
  const isUpdating = isLoading && !dateError;

  function resetFilters() {
    setService("");
    setFrom(dateRange.from);
    setTo(dateRange.to);
  }

  return (
    <main className="min-h-screen bg-[#f6f7f9] text-slate-950">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-slate-950 text-white shadow-sm"><ActivityIcon /></span><div><p className="text-sm font-semibold tracking-tight text-slate-950">Service Pulse</p><p className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">Operations</p></div></div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><span className="size-2 rounded-full bg-emerald-500 ring-4 ring-emerald-50" />Data loaded</div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12">
        <section className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div><p className="text-sm font-semibold text-sky-700">Operational overview</p><h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-4xl">Service health</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">A decision-ready view of reliability, response time, and spend across your services.</p></div>
          <p className="text-sm text-slate-500">Data through <span className="font-medium text-slate-700">{formatDate(dateRange.to)}</span></p>
        </section>

        <section aria-label="Dashboard filters" className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.35fr)_minmax(170px,1fr)_minmax(170px,1fr)_auto] lg:items-end">
            <label className="block"><span className="mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Service</span><select value={service} onChange={(event) => setService(event.target.value)} className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100"><option value="">All services</option>{data.availableFilters.services.map((item) => <option key={item} value={item}>{formatService(item)}</option>)}</select></label>
            <label className="block"><span className="mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">From</span><input type="date" value={from} min={dateRange.from} max={dateRange.to} onChange={(event) => setFrom(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100" /></label>
            <label className="block"><span className="mb-2 block text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">To</span><input type="date" value={to} min={dateRange.from} max={dateRange.to} onChange={(event) => setTo(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-100" /></label>
            <button type="button" onClick={resetFilters} className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-slate-100">Reset</button>
          </div>
          {dateError ?? error ? <p role="alert" className="mt-3 text-sm font-medium text-rose-700">{dateError ?? error}</p> : null}
        </section>

        <div className={`transition-opacity ${isUpdating ? "opacity-55" : "opacity-100"}`} aria-busy={isUpdating}>
          <section aria-label="Key performance indicators" className="mt-6 grid gap-4 md:grid-cols-3">
            <KpiCard label="Error rate" value={data.summary.errorRate === null ? "—" : percentage.format(data.summary.errorRate)} helper={`${compactNumber.format(data.summary.errors)} errors across ${compactNumber.format(data.summary.requests)} requests`} icon={<ActivityIcon />} accent="red" />
            <KpiCard label="Weighted daily p95" value={data.summary.weightedDailyP95Ms === null ? "—" : `${wholeNumber.format(data.summary.weightedDailyP95Ms)} ms`} helper={`${data.summary.validLatencyRecords} of ${data.summary.recordCount} daily measurements available`} icon={<GaugeIcon />} accent="blue" />
            <KpiCard label="Recorded cost" value={data.summary.costUsd === null ? "—" : currency.format(data.summary.costUsd)} helper={`${data.summary.validCostRecords} valid cost records in this range`} icon={<CostIcon />} accent="green" />
          </section>

          {data.insight ? (
            <section aria-labelledby="attention-heading" className="mt-6 overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/80"><div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"><div className="flex items-start gap-3 text-amber-950"><span className="mt-0.5 grid size-9 place-items-center rounded-xl bg-amber-100 text-amber-800"><AlertIcon /></span><div><p className="text-xs font-bold uppercase tracking-[0.1em] text-amber-700">Needs attention</p><h2 id="attention-heading" className="mt-1 text-lg font-semibold tracking-tight">{formatService(data.insight.service)} is deteriorating</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-amber-900/75">{data.insight.message}</p></div></div><div className="flex shrink-0 gap-3 sm:border-l sm:border-amber-200 sm:pl-6"><div><p className="text-xs text-amber-700">Errors</p><p className="mt-1 text-lg font-semibold tabular-nums text-amber-950">{formatChange(data.insight.comparison.errorRateChangePercent)}</p></div><div className="border-l border-amber-200 pl-3"><p className="text-xs text-amber-700">Latency</p><p className="mt-1 text-lg font-semibold tabular-nums text-amber-950">{formatChange(data.insight.comparison.weightedDailyP95ChangePercent)}</p></div></div></div></section>
          ) : (
            <section className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-900"><span className="size-2 rounded-full bg-emerald-500" />No material deterioration was detected for this selection.</section>
          )}

          <section aria-labelledby="services-heading" className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-end sm:px-6"><div><h2 id="services-heading" className="text-lg font-semibold tracking-tight text-slate-950">Service breakdown</h2><p className="mt-1 text-sm text-slate-500">{filteredLabel} · {formatDate(data.filters.from)}–{formatDate(data.filters.to)}</p></div><p className="text-xs font-medium text-slate-400">Highest error rate first</p></div>
            {serviceRows.length > 0 ? <><div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[900px] border-collapse text-left"><thead><tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-[0.06em] text-slate-500"><th className="px-6 py-3.5">Service</th><th className="px-5 py-3.5 text-right">Requests</th><th className="px-5 py-3.5 text-right">Errors</th><th className="px-5 py-3.5 text-right">Error rate</th><th className="px-5 py-3.5 text-right">Weighted p95</th><th className="px-5 py-3.5 text-right">Cost</th><th className="px-6 py-3.5">Trend</th></tr></thead><tbody className="divide-y divide-slate-100">{serviceRows.map((row) => <tr key={row.service} className="transition hover:bg-slate-50/70"><td className="px-6 py-4"><p className="font-semibold text-slate-900">{formatService(row.service)}</p><p className="mt-0.5 text-xs text-slate-400">{row.recordCount} daily records</p></td><td className="px-5 py-4 text-right text-sm font-medium tabular-nums text-slate-700">{compactNumber.format(row.requests)}</td><td className="px-5 py-4 text-right text-sm tabular-nums text-slate-600">{compactNumber.format(row.errors)}</td><td className="px-5 py-4 text-right text-sm font-semibold tabular-nums text-slate-900">{row.errorRate === null ? "—" : percentage.format(row.errorRate)}</td><td className="px-5 py-4 text-right text-sm font-medium tabular-nums text-slate-700">{row.weightedDailyP95Ms === null ? "—" : `${wholeNumber.format(row.weightedDailyP95Ms)} ms`}</td><td className="px-5 py-4 text-right text-sm font-medium tabular-nums text-slate-700">{row.costUsd === null ? "—" : currency.format(row.costUsd)}</td><td className="px-6 py-4"><ServiceStatus active={row.service === data.insight?.service} /></td></tr>)}</tbody></table></div><ServiceCards rows={serviceRows} alertService={data.insight?.service} /></> : <p className="px-6 py-12 text-center text-sm text-slate-500">No service data is available for this range.</p>}
          </section>
        </div>

        <footer className="mt-6 flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs leading-5 text-slate-400 sm:flex-row"><p>Data quality: {data.dataQuality.duplicateRowsRemoved} duplicate removed · {data.dataQuality.serviceLabelsRepaired} label repaired · {data.dataQuality.invalidCostsNullified} invalid cost omitted · {data.dataQuality.invalidLatenciesNullified} missing latencies omitted</p><p>{isUpdating ? "Updating dashboard…" : `${data.summary.recordCount} records in view`}</p></footer>
      </div>
    </main>
  );
}
