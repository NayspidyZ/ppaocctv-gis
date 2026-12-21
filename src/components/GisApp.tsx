"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Cable,
  Camera,
  List,
  Map as MapIcon,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Server,
  Settings,
  Sun,
} from "lucide-react";
import { APP_CONFIG, PHASE_OPTIONS } from "@/lib/constants";
import type { CameraItem, DeviceType, RouteItem } from "@/lib/types";
import CameraFormModal from "./camera/CameraFormModal";
import ListView from "./dashboard/ListView";
import ReportView from "./dashboard/ReportView";
import SettingsView from "./dashboard/SettingsView";
import LongdoMap from "./map/LongdoMap";
import RouteFormModal from "./route/RouteFormModal";
import BrandLogo from "./ui/BrandLogo";

type TabType = "map" | "list" | "report" | "settings";

interface GisAppProps {
  initialUser: {
    username: string;
    name: string;
    role: string;
  };
}

export default function GisApp({ initialUser }: GisAppProps) {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<TabType>("map");
  const [items, setItems] = useState<CameraItem[]>([]);
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [showCctv, setShowCctv] = useState(true);
  const [showNode, setShowNode] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [phaseFilter, setPhaseFilter] = useState("all");

  const [selectedCamera, setSelectedCamera] = useState<CameraItem | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<RouteItem | null>(null);
  const [focusTarget, setFocusTarget] = useState<{ lat: number; lng: number } | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCamera, setEditingCamera] = useState<CameraItem | null>(null);
  const [newCameraType, setNewCameraType] = useState<DeviceType>("cctv");
  const [routeFormOpen, setRouteFormOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteItem | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  // Dark mode sync with <html>
  useEffect(() => {
    const saved = localStorage.getItem("cctv_theme");
    if (saved === "dark") {
      setDarkMode(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("cctv_theme", next ? "dark" : "light");
      return next;
    });
  };

  // Ctrl+K / Cmd+K shortcut for Quick Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const fetchCameras = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/cameras", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const json = (await res.json()) as {
        success: boolean;
        data?: CameraItem[];
        error?: { message?: string };
      };

      if (!res.ok || !json.success || !json.data) {
        setError(json.error?.message || "ไม่สามารถโหลดข้อมูลจากเซิร์ฟเวอร์ได้");
      } else {
        setItems(json.data);
        setSelectedCamera((prev) =>
          prev ? json.data?.find((i) => i.id === prev.id) || null : null
        );
      }
    } catch {
      setError("การเชื่อมต่อเซิร์ฟเวอร์ขัดข้อง");
    } finally {
      setLoading(false);
    }
  }, [router]);

  const fetchRoutes = useCallback(async (focusLatest = false) => {
    try {
      const res = await fetch("/api/v1/routes", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        success: boolean;
        data?: RouteItem[];
      };
      if (json.success && Array.isArray(json.data)) {
        setRoutes(json.data);
        setSelectedRoute((prev) =>
          prev ? json.data?.find((r) => r.id === prev.id) || null : null
        );
        if (focusLatest && json.data.length > 0) {
          const latest = json.data[json.data.length - 1];
          if (latest.path && latest.path.length > 0) {
            const mid = latest.path[Math.floor(latest.path.length / 2)];
            setShowRoutes(true);
            setFocusTarget({ lat: mid[0], lng: mid[1] });
          }
        }
      }
    } catch {
      // Keep map functional even if SignalLines sheet/GAS hasn't been redeployed yet
    }
  }, []);

  const fetchAllData = useCallback(async () => {
    await Promise.all([fetchCameras(), fetchRoutes()]);
  }, [fetchCameras, fetchRoutes]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (item.type === "cctv" && !showCctv) return false;
      if (item.type === "node" && !showNode) return false;
      if (phaseFilter !== "all" && item.phase !== phaseFilter) return false;
      if (q) {
        const hay = `${item.id} ${item.deviceId} ${item.locationName} ${item.details} ${item.phase}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, showCctv, showNode, phaseFilter, searchQuery]);

  const totalCctvCount = useMemo(
    () => items.filter((i) => i.type === "cctv").length,
    [items]
  );
  const totalNodeCount = useMemo(
    () => items.filter((i) => i.type === "node").length,
    [items]
  );
  const allLayersOn = showCctv && showNode && showRoutes;

  const handleToggleAllLayers = () => {
    const next = !allLayersOn;
    setShowCctv(next);
    setShowNode(next);
    setShowRoutes(next);
  };

  const filteredRoutes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return routes.filter((route) => {
      if (phaseFilter !== "all" && route.phase !== phaseFilter) return false;
      if (q) {
        const hay = `${route.id} ${route.name} ${route.details} ${route.phase} ${route.cableType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [routes, phaseFilter, searchQuery]);

  const cctvFilteredCount = useMemo(
    () => filteredItems.filter((i) => i.type === "cctv").length,
    [filteredItems]
  );
  const nodeFilteredCount = useMemo(
    () => filteredItems.filter((i) => i.type === "node").length,
    [filteredItems]
  );

  const handleOpenAddCamera = (type: DeviceType) => {
    setAddMenuOpen(false);
    setEditingCamera(null);
    setNewCameraType(type);
    setFormOpen(true);
  };

  const handleOpenEdit = (camera: CameraItem) => {
    setEditingCamera(camera);
    setFormOpen(true);
  };

  const handleOpenAddRoute = () => {
    setAddMenuOpen(false);
    setEditingRoute(null);
    setRouteFormOpen(true);
  };

  const handleOpenEditRoute = (route: RouteItem) => {
    setEditingRoute(route);
    setRouteFormOpen(true);
  };

  const handleSelectOnMap = (camera: CameraItem) => {
    setSelectedRoute(null);
    setSelectedCamera(camera);
    setFocusTarget({ lat: camera.lat, lng: camera.lng });
    setActiveTab("map");
  };

  const handleSelectRouteOnMap = (route: RouteItem) => {
    setShowRoutes(true);
    setSelectedCamera(null);
    setSelectedRoute(route);
    if (route.path && route.path.length > 0) {
      const mid = route.path[Math.floor(route.path.length / 2)];
      setFocusTarget({ lat: mid[0], lng: mid[1] });
    }
    setActiveTab("map");
  };

  const handleLogout = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Unified Topbar */}
      <header className="relative z-30 flex-shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-3 sm:px-5 py-2.5">
        <div className="flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo className="w-9 h-9 shrink-0 rounded-xl shadow-sm" />
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                {APP_CONFIG.appTitle}
              </h1>
              <p className="text-[11px] font-medium text-sky-600 dark:text-sky-400 truncate">
                {APP_CONFIG.organizationName}
              </p>
            </div>
          </div>

          {/* Desktop Quick Search + Actions */}
          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center relative w-64 lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาจุดติดตั้ง, รหัสกล้อง... (Ctrl+K)"
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-transparent focus:border-sky-500 focus:bg-white dark:focus:bg-slate-900 text-xs outline-none transition"
              />
            </div>

            <button
              onClick={fetchAllData}
              title="รีเฟรชข้อมูล"
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-sky-600 transition"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            <button
              onClick={toggleDarkMode}
              title="สลับโหมดสว่าง/มืด"
              className="hidden sm:flex p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-sky-600 transition"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Search + Filter Strip */}
        {(activeTab === "map" || activeTab === "list") && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <div className="md:hidden relative flex-1 min-w-[160px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหารหัส / สถานที่..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={handleToggleAllLayers}
                aria-pressed={allLayersOn}
                className={`px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 border transition ${
                  allLayersOn
                    ? "bg-slate-900 dark:bg-white border-slate-900 dark:border-white text-white dark:text-slate-900 shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    allLayersOn ? "bg-emerald-400 dark:bg-emerald-500" : "bg-slate-400/60"
                  }`}
                />
                <span>ทั้งหมด</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCctv((prev) => !prev)}
                aria-pressed={showCctv}
                className={`px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 border transition ${
                  showCctv
                    ? "bg-lime-500 border-lime-500 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>CCTV ({totalCctvCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setShowNode((prev) => !prev)}
                aria-pressed={showNode}
                className={`px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 border transition ${
                  showNode
                    ? "bg-sky-600 border-sky-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                <Server className="w-3.5 h-3.5" />
                <span>Node ({totalNodeCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setShowRoutes((prev) => !prev)}
                aria-pressed={showRoutes}
                className={`px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 border transition ${
                  showRoutes
                    ? "bg-orange-500 border-orange-500 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 text-slate-500 dark:text-slate-400"
                }`}
              >
                <Cable className="w-3.5 h-3.5" />
                <span>แนวสาย ({filteredRoutes.length})</span>
              </button>
            </div>

            <select
              value={phaseFilter}
              onChange={(e) => setPhaseFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 outline-none"
            >
              <option value="all">ทุกเฟส</option>
              {PHASE_OPTIONS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </header>

      {/* Main Workspace: Desktop Sidebar + Content */}
      <div className="flex-1 min-h-0 flex relative">
        {/* Desktop Slim Sidebar */}
        <aside className="hidden md:flex flex-col items-center justify-between w-16 py-4 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 z-20 shrink-0">
          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => setActiveTab("map")}
              title="แผนที่ GIS"
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition ${
                activeTab === "map"
                  ? "bg-sky-600 text-white shadow-md shadow-sky-600/25"
                  : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
              }`}
            >
              <MapIcon className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab("list")}
              title="รายการอุปกรณ์"
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition ${
                activeTab === "list"
                  ? "bg-sky-600 text-white shadow-md shadow-sky-600/25"
                  : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
              }`}
            >
              <List className="w-5 h-5" />
            </button>
            <button
              onClick={() => setAddMenuOpen((prev) => !prev)}
              title="เพิ่มจุดติดตั้งใหม่"
              className={`w-11 h-11 my-1 rounded-2xl bg-lime-500 hover:bg-lime-600 text-white flex items-center justify-center shadow-md shadow-lime-500/25 active:scale-95 transition ${
                addMenuOpen ? "rotate-45 bg-slate-900 hover:bg-slate-800" : ""
              }`}
            >
              <Plus className="w-5 h-5" />
            </button>
            <button
              onClick={() => setActiveTab("report")}
              title="รายงานสรุป"
              className={`w-11 h-11 rounded-2xl flex items-center justify-center transition ${
                activeTab === "report"
                  ? "bg-sky-600 text-white shadow-md shadow-sky-600/25"
                  : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
              }`}
            >
              <BarChart3 className="w-5 h-5" />
            </button>
          </div>

          <button
            onClick={() => setActiveTab("settings")}
            title="ตั้งค่า"
            className={`w-11 h-11 rounded-2xl flex items-center justify-center transition ${
              activeTab === "settings"
                ? "bg-sky-600 text-white shadow-md shadow-sky-600/25"
                : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700"
            }`}
          >
            <Settings className="w-5 h-5" />
          </button>
        </aside>

        {/* Active View Area */}
        <main className="flex-1 min-w-0 min-h-0 relative">
          {error && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-medium shadow-lg">
              {error}
            </div>
          )}

          {activeTab === "map" && (
            <div className="relative w-full h-full">
              <LongdoMap
                items={filteredItems}
                routes={filteredRoutes}
                showRoutes={showRoutes}
                selectedCamera={selectedCamera}
                selectedRoute={selectedRoute}
                onSelectCamera={(cam) => {
                  setSelectedCamera(cam);
                  if (cam) {
                    setSelectedRoute(null);
                    setFocusTarget({ lat: cam.lat, lng: cam.lng });
                  }
                }}
                onSelectRoute={(route) => {
                  setSelectedRoute(route);
                  if (route) {
                    setSelectedCamera(null);
                  }
                }}
                onEditCamera={handleOpenEdit}
                onEditRoute={handleOpenEditRoute}
                onDeletedCamera={fetchCameras}
                onDeletedRoute={fetchRoutes}
                focusTarget={focusTarget}
              />

              {/* Floating KPI Strip */}
              <div className="hidden sm:flex absolute top-4 left-4 items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-md z-10 text-xs">
                <span className="font-bold text-slate-800 dark:text-white">
                  แสดง {filteredItems.length} จุด
                </span>
                <span className="text-slate-300 dark:text-slate-600">|</span>
                <span className="inline-flex items-center gap-1 text-lime-700 dark:text-lime-400 font-semibold">
                  <Camera className="w-3.5 h-3.5" />
                  {cctvFilteredCount}
                </span>
                <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-semibold">
                  <Server className="w-3.5 h-3.5" />
                  {nodeFilteredCount}
                </span>
                {showRoutes && (
                  <>
                    <span className="text-slate-300 dark:text-slate-600">|</span>
                    <span className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 font-semibold">
                      <Cable className="w-3.5 h-3.5" />
                      {filteredRoutes.length} เส้น
                    </span>
                  </>
                )}
              </div>
            </div>
          )}

          {activeTab === "list" && (
            <ListView
              items={filteredItems}
              routes={showRoutes ? filteredRoutes : []}
              onSelectOnMap={handleSelectOnMap}
              onEdit={handleOpenEdit}
              onSelectRouteOnMap={handleSelectRouteOnMap}
              onEditRoute={handleOpenEditRoute}
              onDeletedRoute={fetchRoutes}
            />
          )}

          {activeTab === "report" && <ReportView items={items} routes={routes} />}

          {activeTab === "settings" && (
            <SettingsView
              user={initialUser}
              darkMode={darkMode}
              onToggleDarkMode={toggleDarkMode}
              onRefreshData={fetchAllData}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 items with center Add action) */}
      <nav className="md:hidden relative z-30 flex-shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around">
        <button
          onClick={() => setActiveTab("map")}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold ${
            activeTab === "map" ? "text-sky-600 dark:text-sky-400" : "text-slate-400"
          }`}
        >
          <MapIcon className="w-5 h-5" />
          <span>แผนที่</span>
        </button>

        <button
          onClick={() => setActiveTab("list")}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold ${
            activeTab === "list" ? "text-sky-600 dark:text-sky-400" : "text-slate-400"
          }`}
        >
          <List className="w-5 h-5" />
          <span>รายการ</span>
        </button>

        <button
          onClick={() => setAddMenuOpen((prev) => !prev)}
          className="-mt-6 flex flex-col items-center gap-0.5"
        >
          <div
            className={`w-12 h-12 rounded-2xl bg-gradient-to-br from-lime-500 to-emerald-600 text-white flex items-center justify-center shadow-lg shadow-lime-500/30 ring-4 ring-white dark:ring-slate-900 active:scale-95 transition ${
              addMenuOpen ? "rotate-45 from-slate-800 to-slate-900" : ""
            }`}
          >
            <Plus className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200">
            เพิ่มจุด
          </span>
        </button>

        <button
          onClick={() => setActiveTab("report")}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold ${
            activeTab === "report" ? "text-sky-600 dark:text-sky-400" : "text-slate-400"
          }`}
        >
          <BarChart3 className="w-5 h-5" />
          <span>รายงาน</span>
        </button>

        <button
          onClick={() => setActiveTab("settings")}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-semibold ${
            activeTab === "settings" ? "text-sky-600 dark:text-sky-400" : "text-slate-400"
          }`}
        >
          <Settings className="w-5 h-5" />
          <span>ตั้งค่า</span>
        </button>
      </nav>

      {/* Unified Add Sub-Menu (1. กล้อง CCTV, 2. ตู้ Node, 3. แนวสาย) */}
      {addMenuOpen && (
        <div
          onClick={() => setAddMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-popup-enter fixed bottom-24 left-1/2 -translate-x-1/2 md:bottom-auto md:top-36 md:left-20 md:translate-x-0 w-64 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-2 space-y-1"
          >
            <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              เลือกประเภทที่ต้องการเพิ่ม
            </div>

            <button
              type="button"
              onClick={() => handleOpenAddCamera("cctv")}
              className="w-full px-3 py-2.5 rounded-xl hover:bg-lime-50 dark:hover:bg-lime-950/30 flex items-center gap-3 text-left transition group"
            >
              <div className="w-9 h-9 rounded-xl bg-lime-100 dark:bg-lime-900/40 text-lime-600 dark:text-lime-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                <Camera className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  1. กล้อง CCTV
                </div>
                <div className="text-[10px] text-slate-400">
                  เพิ่มจุดติดตั้งกล้องวงจรปิด
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleOpenAddCamera("node")}
              className="w-full px-3 py-2.5 rounded-xl hover:bg-sky-50 dark:hover:bg-sky-950/30 flex items-center gap-3 text-left transition group"
            >
              <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-900/40 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                <Server className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  2. ตู้ Node
                </div>
                <div className="text-[10px] text-slate-400">
                  เพิ่มจุดติดตั้งตู้กระจายสัญญาณ
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={handleOpenAddRoute}
              className="w-full px-3 py-2.5 rounded-xl hover:bg-orange-50 dark:hover:bg-orange-950/30 flex items-center gap-3 text-left transition group"
            >
              <div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                <Cable className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  3. แนวสาย
                </div>
                <div className="text-[10px] text-slate-400">
                  วาดเส้นหรือนำเข้า KML / KMZ
                </div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit Camera Modal */}
      <CameraFormModal
        open={formOpen}
        editingCamera={editingCamera}
        initialDeviceType={newCameraType}
        onClose={() => setFormOpen(false)}
        onSaved={fetchCameras}
      />

      {/* Add / Edit Signal Route Modal (Draw + Import KML/GeoJSON) */}
      <RouteFormModal
        open={routeFormOpen}
        editingRoute={editingRoute}
        referenceCameras={items}
        onClose={() => setRouteFormOpen(false)}
        onSaved={() => fetchRoutes(true)}
      />
    </div>
  );
}
