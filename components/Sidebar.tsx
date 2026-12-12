"use client";

import { PROPIETARIO_DATA } from "./ClinicEnhancements";

interface SidebarProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  collapsed?: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const MENU_ITEMS = [
  "Pacientes",
  "Agenda",
  "Consultas",
  "Vacunación",
  "Farmacia y Órdenes",
  "Presupuestos y Caja",
  "Inventario Vacunas e Insumos",
  "Médicos",
  "CIE10",
  "Configuracion",
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  collapsed = false,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (tab: string) => {
    onSelectTab(tab);
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/50 md:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`bg-[#2d3e50] text-white min-h-screen flex flex-col transition-all duration-200 ${
          collapsed ? "md:w-20" : "md:w-64"
        } ${
          mobileOpen
            ? "fixed inset-y-0 left-0 z-50 w-64 translate-x-0"
            : "hidden md:flex"
        }`}
      >
        <div className="p-5 border-b border-slate-700 flex items-start justify-between gap-2">
          <div className={collapsed ? "md:hidden" : ""}>
            <span className="text-xs uppercase tracking-wider text-orange-400 font-semibold">
              CRM Clínico
            </span>
            <h1 className="text-lg font-bold mt-1">Pediatría &amp; Puericultura</h1>
          </div>
          {collapsed && (
            <div className="hidden md:flex h-8 w-8 mx-auto items-center justify-center rounded-md bg-[#ff7a59] text-xs font-bold">
              CP
            </div>
          )}
          {mobileOpen && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="md:hidden rounded px-2 py-1 text-xs text-slate-300 hover:bg-slate-700"
              aria-label="Cerrar menú"
            >
              ✕
            </button>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {MENU_ITEMS.map((item) => {
            const isActive = activeTab === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => handleSelect(item)}
                title={item}
                className={`w-full text-left px-3 py-2.5 rounded-md text-sm font-medium transition flex items-center gap-2.5 ${
                  isActive
                    ? "bg-[#ff7a59] text-white"
                    : "text-slate-200 hover:bg-slate-700"
                }`}
              >
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-white/10 text-[11px] font-bold">
                  {item.charAt(0).toUpperCase()}
                </span>
                <span className={collapsed ? "md:hidden truncate" : "truncate"}>
                  {item}
                </span>
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-700">
            <button
              type="button"
              onClick={() => handleSelect("Admin y Planes")}
              title="Admin y Planes"
              className={`w-full text-left px-3 py-2.5 rounded-md text-sm font-medium transition flex items-center gap-2.5 ${
                activeTab === "Admin y Planes"
                  ? "bg-[#ff7a59] text-white"
                  : "text-amber-300 hover:bg-slate-700"
              }`}
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-amber-400/20 text-[11px] font-bold text-amber-300">
                ★
              </span>
              <span className={collapsed ? "md:hidden truncate" : "truncate"}>
                Admin y Planes
              </span>
            </button>
          </div>
        </nav>

        <div
          className={`p-4 border-t border-slate-700 text-xs text-slate-300 ${
            collapsed ? "md:hidden" : ""
          }`}
        >
          <p className="font-semibold text-white truncate">{PROPIETARIO_DATA.nombre}</p>
          <p className="text-[11px] text-slate-400 truncate">
            BCV: Bs. {PROPIETARIO_DATA.tasaBcv.toFixed(2)} ({PROPIETARIO_DATA.fechaBcv})
          </p>
        </div>
      </aside>
    </>
  );
}
