"use client";

import { useState } from "react";
import {
  Cable,
  Camera,
  Edit3,
  Eye,
  MapPin,
  Navigation,
  Ruler,
  Server,
} from "lucide-react";
import CameraFullDetailModal from "@/components/camera/CameraFullDetailModal";
import RouteFullDetailModal from "@/components/route/RouteFullDetailModal";
import {
  formatDistance,
  getCableTypeLabel,
  getPhaseLabel,
} from "@/lib/constants";
import type { CameraItem, RouteItem } from "@/lib/types";

interface ListViewProps {
  items: CameraItem[];
  routes?: RouteItem[];
  onSelectOnMap: (camera: CameraItem) => void;
  onEdit: (camera: CameraItem) => void;
  onSelectRouteOnMap?: (route: RouteItem) => void;
  onEditRoute?: (route: RouteItem) => void;
  onDeletedRoute?: () => void;
}

export default function ListView({
  items,
  routes = [],
  onSelectOnMap,
  onEdit,
  onSelectRouteOnMap,
  onEditRoute,
  onDeletedRoute,
}: ListViewProps) {
  const [detailCamera, setDetailCamera] = useState<CameraItem | null>(null);
  const [detailRoute, setDetailRoute] = useState<RouteItem | null>(null);

  const totalCount = items.length + routes.length;

  return (
    <div className="h-full overflow-y-auto p-4 md:p-6 pb-24 md:pb-8">
      <div className="w-full md:w-[90%] mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              รายการอุปกรณ์และแนวสายสัญญาณ
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              แสดงทั้งหมด {totalCount} รายการ (อุปกรณ์ {items.length} · แนวสาย {routes.length})
            </p>
          </div>
        </div>

        {totalCount === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-12 text-center text-sm text-slate-400">
            ไม่พบข้อมูลที่ตรงกับเงื่อนไขการค้นหาหรือตัวกรอง
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
            {/* Desktop Table Header */}
            <div className="hidden lg:grid lg:grid-cols-[400px_1fr_140px_170px_280px] gap-4 px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <div>รหัส / ประเภท</div>
              <div>จุดติดตั้ง / รายละเอียด</div>
              <div>เฟส</div>
              <div>พิกัด GPS / ระยะทาง</div>
              <div className="text-right">จัดการ</div>
            </div>

            {/* List Rows */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {/* Signal Cable Routes Rows */}
              {routes.map((route) => {
                const startPt = route.path[0] || [0, 0];
                const routeMapsUrl = `https://www.google.com/maps/search/?api=1&query=${startPt[0]},${startPt[1]}`;

                return (
                <div
                  key={route.id}
                  className="px-4 py-3 hover:bg-orange-50/40 dark:hover:bg-orange-950/15 transition flex flex-col gap-3 lg:grid lg:grid-cols-[400px_1fr_140px_170px_280px] lg:gap-4 lg:items-center"
                >
                  {/* Column 1: Cable Icon + Name */}
                  <button
                    type="button"
                    onClick={() => onSelectRouteOnMap?.(route)}
                    title="คลิกเพื่อดูแนวสายบนแผนที่"
                    className="flex items-center gap-3 min-w-0 text-left group"
                  >
                    <div
                      style={{
                        backgroundColor: `${route.color || "#f97316"}20`,
                        color: route.color || "#f97316",
                      }}
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    >
                      <Cable className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate group-hover:text-orange-600 dark:group-hover:text-orange-400">
                        {route.name}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <span
                          style={{ color: route.color || "#f97316" }}
                          className="font-semibold"
                        >
                          {getCableTypeLabel(route.cableType)}
                        </span>
                        <span>·</span>
                        <span className="font-mono">{route.id}</span>
                      </div>
                      {/* Mobile/Tablet inline summary */}
                      <div className="lg:hidden mt-1 flex items-center gap-2 text-[10px] text-slate-400">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                          {getPhaseLabel(route.phase)}
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                          <Ruler className="w-3 h-3 text-orange-500" />
                          {formatDistance(route.lengthMeters)} ({route.path.length} จุด)
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Column 2: Details (Desktop) */}
                  <button
                    type="button"
                    onClick={() => onSelectRouteOnMap?.(route)}
                    className="hidden lg:block min-w-0 text-left group"
                  >
                    <div className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate group-hover:text-orange-600 dark:group-hover:text-orange-400">
                      {route.details || `แนวสายสัญญาณ (${route.path.length} จุดหักมุม)`}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {route.lineStyle === "dashed" ? "เส้นประ" : "เส้นทึบ"} · ผู้บันทึก: {route.recorder || "-"}
                    </div>
                  </button>

                  {/* Column 3: Phase (Desktop) */}
                  <div className="hidden lg:flex items-center">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 truncate">
                      {getPhaseLabel(route.phase)}
                    </span>
                  </div>

                  {/* Column 4: Length (Desktop) */}
                  <div className="hidden lg:flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    <Ruler className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                    <span>{formatDistance(route.lengthMeters)}</span>
                    <span className="text-[10px] font-normal text-slate-400">
                      ({route.path.length} จุด)
                    </span>
                  </div>

                  {/* Column 5: Actions */}
                  <div className="flex items-center lg:justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDetailRoute(route)}
                      className="flex-1 lg:flex-initial py-1.5 px-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      ดูรายละเอียด
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditRoute?.(route)}
                      className="flex-1 lg:flex-initial py-1.5 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      แก้ไข
                    </button>

                    <a
                      href={routeMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 lg:flex-initial py-1.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      นำทาง
                    </a>
                  </div>
                </div>
                );
              })}

              {/* Camera & Node Rows */}
              {items.map((item) => {
                const isCctv = item.type === "cctv";
                const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lng}`;

                return (
                  <div
                    key={item.id}
                    className="px-4 py-3 hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition flex flex-col gap-3 lg:grid lg:grid-cols-[400px_1fr_140px_170px_280px] lg:gap-4 lg:items-center"
                  >
                    {/* Column 1: Icon + Device ID */}
                    <button
                      type="button"
                      onClick={() => onSelectOnMap(item)}
                      title="คลิกเพื่อดูบนแผนที่"
                      className="flex items-center gap-3 min-w-0 text-left group"
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isCctv
                            ? "bg-lime-100 text-lime-700 dark:bg-lime-900/40 dark:text-lime-300"
                            : "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300"
                        }`}
                      >
                        {isCctv ? (
                          <Camera className="w-4 h-4" />
                        ) : (
                          <Server className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white whitespace-nowrap group-hover:text-sky-600 dark:group-hover:text-sky-400">
                          {item.deviceId}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                          <span
                            className={`font-semibold ${
                              isCctv
                                ? "text-lime-600 dark:text-lime-400"
                                : "text-sky-600 dark:text-sky-400"
                            }`}
                          >
                            {isCctv ? "CCTV" : "Node"}
                          </span>
                          <span>·</span>
                          <span className="font-mono">{item.id}</span>
                        </div>
                        {/* Mobile/Tablet inline summary */}
                        <div className="lg:hidden mt-0.5 text-xs text-slate-700 dark:text-slate-200 font-medium truncate">
                          {item.locationName}
                        </div>
                        <div className="lg:hidden mt-1 flex items-center gap-2 text-[10px] text-slate-400">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                            {getPhaseLabel(item.phase)}
                          </span>
                          <span className="font-mono">
                            {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                          </span>
                        </div>
                      </div>
                    </button>

                    {/* Column 2: Location Name & Details (Desktop) */}
                    <button
                      type="button"
                      onClick={() => onSelectOnMap(item)}
                      className="hidden lg:block min-w-0 text-left group"
                    >
                      <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate group-hover:text-sky-600 dark:group-hover:text-sky-400">
                        {item.locationName}
                      </div>
                      {item.details && (
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {item.details}
                        </div>
                      )}
                    </button>

                    {/* Column 3: Phase (Desktop) */}
                    <div className="hidden lg:flex items-center">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 truncate">
                        {getPhaseLabel(item.phase)}
                      </span>
                    </div>

                    {/* Column 4: GPS (Desktop) */}
                    <div className="hidden lg:flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>
                        {item.lat.toFixed(5)}, {item.lng.toFixed(5)}
                      </span>
                    </div>

                    {/* Column 5: Actions */}
                    <div className="flex items-center lg:justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDetailCamera(item)}
                        className="flex-1 lg:flex-initial py-1.5 px-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        ดูรายละเอียด
                      </button>

                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="flex-1 lg:flex-initial py-1.5 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-slate-700 dark:text-slate-200 text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        แก้ไข
                      </button>

                      <a
                        href={googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 lg:flex-initial py-1.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        นำทาง
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <CameraFullDetailModal
        camera={detailCamera}
        onClose={() => setDetailCamera(null)}
        onEdit={onEdit}
        onViewOnMap={onSelectOnMap}
      />

      <RouteFullDetailModal
        route={detailRoute}
        onClose={() => setDetailRoute(null)}
        onEdit={(r) => onEditRoute?.(r)}
        onViewOnMap={onSelectRouteOnMap}
      />
    </div>
  );
}
