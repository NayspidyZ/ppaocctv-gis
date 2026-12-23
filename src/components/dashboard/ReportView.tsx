"use client";

import { useMemo, useState } from "react";
import {
  Cable,
  Camera,
  Download,
  Filter,
  Layers,
  Printer,
  Server,
} from "lucide-react";
import LayerMultiSelect from "@/components/ui/LayerMultiSelect";
import {
  APP_CONFIG,
  CABLE_TYPE_OPTIONS,
  formatDistance,
  getPhaseLabel,
  PHASE_OPTIONS,
} from "@/lib/constants";
import type { CameraItem, RouteItem } from "@/lib/types";

interface ReportViewProps {
  items: CameraItem[];
  routes?: RouteItem[];
}

export default function ReportView({ items, routes = [] }: ReportViewProps) {
  const [selectedPhase, setSelectedPhase] = useState("all");
  const [showCctv, setShowCctv] = useState(true);
  const [showNode, setShowNode] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);

  const phaseItems = useMemo(
    () =>
      selectedPhase === "all"
        ? items
        : items.filter((i) => i.phase === selectedPhase),
    [items, selectedPhase]
  );

  const phaseRoutes = useMemo(
    () =>
      selectedPhase === "all"
        ? routes
        : routes.filter((r) => r.phase === selectedPhase),
    [routes, selectedPhase]
  );

  const phaseCctvCount = useMemo(
    () => phaseItems.filter((i) => i.type === "cctv").length,
    [phaseItems]
  );
  const phaseNodeCount = useMemo(
    () => phaseItems.filter((i) => i.type === "node").length,
    [phaseItems]
  );

  const filteredItems = useMemo(
    () =>
      phaseItems.filter((i) => {
        if (i.type === "cctv" && !showCctv) return false;
        if (i.type === "node" && !showNode) return false;
        return true;
      }),
    [phaseItems, showCctv, showNode]
  );

  const filteredRoutes = useMemo(
    () => (showRoutes ? phaseRoutes : []),
    [phaseRoutes, showRoutes]
  );

  const allTypesOn = showCctv && showNode && showRoutes;
  const handleToggleAllTypes = () => {
    const next = !allTypesOn;
    setShowCctv(next);
    setShowNode(next);
    setShowRoutes(next);
  };

  const selectedTypesLabel = useMemo(() => {
    if (allTypesOn) return "ทุกประเภท";
    const labels: string[] = [];
    if (showCctv) labels.push("กล้อง CCTV");
    if (showNode) labels.push("ตู้ Node");
    if (showRoutes) labels.push("แนวสายสัญญาณ");
    return labels.length > 0 ? labels.join(", ") : "ไม่ได้เลือกประเภท";
  }, [allTypesOn, showCctv, showNode, showRoutes]);

  const cctvCount = useMemo(
    () => filteredItems.filter((i) => i.type === "cctv").length,
    [filteredItems]
  );
  const nodeCount = useMemo(
    () => filteredItems.filter((i) => i.type === "node").length,
    [filteredItems]
  );
  const totalRouteMeters = useMemo(
    () => filteredRoutes.reduce((acc, r) => acc + (r.lengthMeters || 0), 0),
    [filteredRoutes]
  );

  // Breakdown by Phase (for devices)
  const phaseEntries = useMemo(() => {
    const phaseMap = new Map<
      string,
      { cctv: number; node: number; routes: number; routeMeters: number; total: number }
    >();

    filteredItems.forEach((item) => {
      const key = item.phase || "ไม่ระบุ";
      const cur = phaseMap.get(key) || {
        cctv: 0,
        node: 0,
        routes: 0,
        routeMeters: 0,
        total: 0,
      };
      if (item.type === "node") cur.node++;
      else cur.cctv++;
      cur.total++;
      phaseMap.set(key, cur);
    });

    filteredRoutes.forEach((route) => {
      const key = route.phase || "ไม่ระบุ";
      const cur = phaseMap.get(key) || {
        cctv: 0,
        node: 0,
        routes: 0,
        routeMeters: 0,
        total: 0,
      };
      cur.routes++;
      cur.routeMeters += route.lengthMeters || 0;
      phaseMap.set(key, cur);
    });

    return Array.from(phaseMap.entries()).sort((a, b) => b[1].total - a[1].total);
  }, [filteredItems, filteredRoutes]);

  // Breakdown by Cable Type (for chart)
  const cableTypeStats = useMemo(() => {
    const stats = CABLE_TYPE_OPTIONS.map((opt) => {
      const matching = filteredRoutes.filter((r) => r.cableType === opt.value);
      const meters = matching.reduce((acc, r) => acc + (r.lengthMeters || 0), 0);
      return {
        value: opt.value,
        label: opt.label,
        color: opt.defaultColor,
        count: matching.length,
        meters,
      };
    });
    return stats;
  }, [filteredRoutes]);

  // SVG Donut chart segments (by total length, fallback to count if length is 0)
  const donutSegments = useMemo(() => {
    const useMeters = totalRouteMeters > 0;
    const totalBase = useMeters ? totalRouteMeters : filteredRoutes.length;
    if (totalBase === 0) return [];

    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offsetAcc = 0;

    return cableTypeStats
      .filter((s) => (useMeters ? s.meters > 0 : s.count > 0))
      .map((s) => {
        const value = useMeters ? s.meters : s.count;
        const fraction = value / totalBase;
        const dashLength = fraction * circumference;
        const seg = {
          ...s,
          pct: Math.round(fraction * 100),
          dashArray: `${dashLength} ${circumference - dashLength}`,
          dashOffset: -offsetAcc,
        };
        offsetAcc += dashLength;
        return seg;
      });
  }, [cableTypeStats, totalRouteMeters, filteredRoutes.length]);

  const handleExportCsv = () => {
    const headers = [
      "ID",
      "ประเภท",
      "รหัสอุปกรณ์",
      "ชื่อจุดติดตั้ง",
      "รายละเอียด",
      "เฟส",
      "ละติจูด",
      "ลองจิจูด",
      "ผู้บันทึก",
      "เวลาบันทึก",
    ];
    const rows = filteredItems.map((i) =>
      [
        i.id,
        i.type,
        i.deviceId,
        i.locationName,
        i.details,
        getPhaseLabel(i.phase),
        i.lat,
        i.lng,
        i.recorder,
        i.timestamp,
      ]
        .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
    const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const phaseSuffix = selectedPhase === "all" ? "all" : selectedPhase;
    a.download = `cctv-gis-report-${phaseSuffix}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const selectedPhaseLabel =
    selectedPhase === "all" ? "ทุกเฟสโครงการ" : getPhaseLabel(selectedPhase);

  return (
    <div className="print-container h-full overflow-y-auto p-4 md:p-6 pb-24 md:pb-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Formal Print-Only Header */}
        <div className="hidden print-only border-b-2 border-slate-900 pb-3 mb-4">
          <h1 className="text-lg font-bold text-slate-900">{APP_CONFIG.appTitle}</h1>
          <p className="text-sm text-slate-700">{APP_CONFIG.organizationName}</p>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>
              ขอบเขตข้อมูล: {selectedPhaseLabel} · ประเภท: {selectedTypesLabel}
            </span>
            <span>
              พิมพ์เมื่อ:{" "}
              {new Date().toLocaleDateString("th-TH", {
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        </div>

        {/* Interactive Screen Header + Filter + Export/Print */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              รายงานสรุปข้อมูลสารสนเทศภูมิศาสตร์
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ขอบเขตข้อมูล:{" "}
              <span className="font-semibold text-sky-600 dark:text-sky-400">
                {selectedPhaseLabel}
              </span>{" "}
              · ประเภท:{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {selectedTypesLabel}
              </span>
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            {/* Device Type Multi-Select Filter */}
            <LayerMultiSelect
              showCctv={showCctv}
              showNode={showNode}
              showRoutes={showRoutes}
              cctvCount={phaseCctvCount}
              nodeCount={phaseNodeCount}
              routeCount={phaseRoutes.length}
              onToggleCctv={() => setShowCctv((prev) => !prev)}
              onToggleNode={() => setShowNode((prev) => !prev)}
              onToggleRoutes={() => setShowRoutes((prev) => !prev)}
              onToggleAll={handleToggleAllTypes}
            />

            {/* Phase Filter */}
            <div className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedPhase}
                onChange={(e) => setSelectedPhase(e.target.value)}
                className="bg-transparent text-[11px] font-semibold text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
              >
                <option value="all">ทุกเฟส</option>
                {PHASE_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-sky-400 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-xs transition"
            >
              <Download className="w-3.5 h-3.5 text-sky-600" />
              ส่งออก CSV
            </button>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-sm transition"
            >
              <Printer className="w-3.5 h-3.5" />
              พิมพ์ / บันทึก PDF
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 print-break-avoid">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">อุปกรณ์ทั้งหมด</span>
              <Layers className="w-4 h-4 text-slate-400" />
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {filteredItems.length}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">จุดติดตั้งในระบบ</div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">กล้อง CCTV</span>
              <Camera className="w-4 h-4 text-lime-500" />
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-bold text-lime-600 dark:text-lime-400">
              {cctvCount}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              คิดเป็น {filteredItems.length ? Math.round((cctvCount / filteredItems.length) * 100) : 0}% ของทั้งหมด
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">ตู้ Node</span>
              <Server className="w-4 h-4 text-sky-500" />
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-bold text-sky-600 dark:text-sky-400">
              {nodeCount}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              คิดเป็น {filteredItems.length ? Math.round((nodeCount / filteredItems.length) * 100) : 0}% ของทั้งหมด
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">แนวสายสัญญาณ</span>
              <Cable className="w-4 h-4 text-orange-500" />
            </div>
            <div className="mt-2 text-2xl sm:text-3xl font-bold text-orange-600 dark:text-orange-400">
              {filteredRoutes.length}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              ความยาวรวม {formatDistance(totalRouteMeters)}
            </div>
          </div>
        </div>

        {/* Phase Breakdown */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 print-break-avoid">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
            จำนวนอุปกรณ์และแนวสายแยกตามเฟส
          </h3>
          {phaseEntries.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              ไม่มีข้อมูลในเฟสที่เลือก
            </div>
          ) : (
            <div className="space-y-4">
              {phaseEntries.map(([phase, counts]) => {
                const routesOnly = filteredItems.length === 0 && filteredRoutes.length > 0;
                const pct = filteredItems.length
                  ? Math.round((counts.total / filteredItems.length) * 100)
                  : filteredRoutes.length
                    ? Math.round((counts.routes / filteredRoutes.length) * 100)
                    : 0;
                return (
                  <div key={phase}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {getPhaseLabel(phase)}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {!routesOnly && (
                          <>CCTV {counts.cctv} · Node {counts.node} (รวม {counts.total})</>
                        )}
                        {counts.routes > 0 && (
                          <span className="text-orange-600 dark:text-orange-400 font-medium">
                            {!routesOnly ? " · " : ""}
                            แนวสาย {counts.routes} เส้น ({formatDistance(counts.routeMeters)})
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          routesOnly
                            ? "bg-gradient-to-r from-orange-500 to-amber-400"
                            : "bg-gradient-to-r from-lime-500 to-sky-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Chart: Breakdown by Signal Cable Type */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 print-break-avoid">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                กราฟสรุปแนวสายสัญญาณแยกตามประเภทสาย
              </h3>
              <p className="text-[11px] text-slate-400">
                สัดส่วนความยาวรวมและจำนวนเส้นของสายแต่ละประเภท
              </p>
            </div>
            <span className="text-xs font-bold text-orange-600 dark:text-orange-400">
              รวม {formatDistance(totalRouteMeters)}
            </span>
          </div>

          {filteredRoutes.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              ยังไม่มีข้อมูลแนวสายสัญญาณในเฟสที่เลือก
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6 items-center">
              {/* SVG Donut Chart */}
              <div className="relative flex items-center justify-center">
                <svg viewBox="0 0 140 140" className="w-40 h-40 -rotate-90">
                  <circle
                    cx="70"
                    cy="70"
                    r="52"
                    fill="none"
                    stroke="currentColor"
                    className="text-slate-100 dark:text-slate-800"
                    strokeWidth="18"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.value}
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="18"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-lg font-bold text-slate-900 dark:text-white">
                    {filteredRoutes.length}
                  </span>
                  <span className="text-[10px] text-slate-400">เส้นทั้งหมด</span>
                </div>
              </div>

              {/* Horizontal Bar Chart & Legend */}
              <div className="space-y-3.5">
                {cableTypeStats.map((stat) => {
                  const pct =
                    totalRouteMeters > 0
                      ? Math.round((stat.meters / totalRouteMeters) * 100)
                      : filteredRoutes.length > 0
                        ? Math.round((stat.count / filteredRoutes.length) * 100)
                        : 0;
                  return (
                    <div key={stat.value}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="inline-flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                          <span
                            style={{ backgroundColor: stat.color }}
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                          />
                          {stat.label}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          <strong className="text-slate-800 dark:text-slate-100">
                            {stat.count} เส้น
                          </strong>{" "}
                          · {formatDistance(stat.meters)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          style={{
                            width: `${pct}%`,
                            backgroundColor: stat.color,
                          }}
                          className="h-full rounded-full transition-all duration-300"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
