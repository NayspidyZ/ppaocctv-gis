"use client";

import { Code2, LogOut, Moon, RefreshCw, Shield, Sun, User } from "lucide-react";
import { APP_CONFIG } from "@/lib/constants";

interface SettingsViewProps {
  user: { username: string; name: string; role: string };
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onRefreshData: () => void;
  onLogout: () => void;
}

export default function SettingsView({
  user,
  darkMode,
  onToggleDarkMode,
  onRefreshData,
  onLogout,
}: SettingsViewProps) {
  return (
    <div className="h-full overflow-y-auto p-4 md:p-6 pb-24 md:pb-8">
      <div className="max-w-2xl mx-auto space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          ตั้งค่าระบบและบัญชีผู้ใช้
        </h2>

        {/* User Card */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-sky-100 dark:bg-sky-900/40 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {user.name}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
              <Shield className="w-3.5 h-3.5 text-emerald-500" />
              <span>
                @{user.username} · {user.role === "admin" ? "ผู้ดูแลระบบ" : "ผู้ใช้งานทั่วไป"}
              </span>
            </div>
          </div>
        </div>

        {/* Appearance & Sync */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {darkMode ? (
                <Moon className="w-5 h-5 text-sky-400" />
              ) : (
                <Sun className="w-5 h-5 text-amber-500" />
              )}
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  โหมดมืด (Dark Mode)
                </div>
                <div className="text-xs text-slate-400">
                  เหมาะสำหรับเปิดบนจอมอนิเตอร์ศูนย์ควบคุม
                </div>
              </div>
            </div>
            <button
              onClick={onToggleDarkMode}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                darkMode
                  ? "bg-sky-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {darkMode ? "เปิดอยู่" : "ปิดอยู่"}
            </button>
          </div>

          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <RefreshCw className="w-5 h-5 text-emerald-500" />
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  ซิงค์ข้อมูลล่าสุดจาก Google Sheets
                </div>
                <div className="text-xs text-slate-400">
                  ดึงข้อมูลพิกัดกล้องและตู้ Node ใหม่ทั้งหมด
                </div>
              </div>
            </div>
            <button
              onClick={onRefreshData}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              ซิงค์ทันที
            </button>
          </div>
        </div>

        {/* External API Info */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Code2 className="w-4 h-4 text-sky-500" />
            <span>REST API Endpoints (สำหรับเชื่อมต่อเว็บแอปอื่น)</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ส่ง Header <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">x-api-key</code> เพื่อเรียกใช้งานข้อมูลจากภายนอก:
          </p>
          <div className="text-[11px] font-mono bg-slate-50 dark:bg-slate-800/80 rounded-xl p-3 space-y-1 text-slate-600 dark:text-slate-300">
            <div>GET /api/v1/cameras</div>
            <div>GET /api/v1/stats</div>
            <div>POST /api/v1/cameras</div>
          </div>
          <p className="text-[11px] text-slate-400 pt-1">
            {APP_CONFIG.appTitle} · {APP_CONFIG.organizationName}
          </p>
        </div>

        <button
          onClick={onLogout}
          className="w-full py-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition"
        >
          <LogOut className="w-4 h-4" />
          ออกจากระบบ
        </button>
      </div>
    </div>
  );
}
