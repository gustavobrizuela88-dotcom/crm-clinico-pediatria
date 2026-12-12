"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import OwnerSaasWorkspace, {
  OWNER_THEMES,
  statusBadgeClass,
  ThemeKey,
} from "@/components/OwnerSaasWorkspace";

interface ClinicalNavItem {
  name: string;
  icon: string;
  subtitle: string;
}

interface SheetsApiResponse {
  headers?: string[];
  records?: Record<string, string>[];
  error?: string;
}

const CLINICAL_NAV: ClinicalNavItem[] = [
  {
    name: "Agenda",
    icon: "📅",
    subtitle: "Citas programadas, horarios y estados de atención",
  },
  {
    name: "Pacientes",
    icon: "👶",
    subtitle: "Expediente base, representantes y datos pediátricos",
  },
  {
    name: "Consultas",
    icon: "🩺",
    subtitle: "Evoluciones clínicas, diagnósticos y seguimiento",
  },
  {
    name: "Vacunación",
    icon: "💉",
    subtitle: "Esquema de inmunizaciones, dosis y refuerzos",
  },
  {
    name: "Farmacia y Órdenes",
    icon: "📋",
    subtitle: "Récipes, órdenes médicas, laboratorio e imagenología",
  },
  {
    name: "Presupuestos y Caja",
    icon: "💳",
    subtitle: "Control de cobros, presupuestos y movimiento diario",
  },
  {
    name: "Inventario Vacunas e Insumos",
    icon: "📦",
    subtitle: "Existencias de vacunas, insumos y alertas de stock",
  },
  {
    name: "Médicos",
    icon: "👩‍⚕️",
    subtitle: "Especialistas habilitados y turnos de atención",
  },
  {
    name: "CIE10",
    icon: "📖",
    subtitle: "Catálogo de códigos diagnósticos estandarizados",
  },
  {
    name: "Configuracion",
    icon: "⚙️",
    subtitle: "Parámetros del consultorio y preferencias del sistema",
  },
];

const ROLE_STORAGE_KEY = "crm_role";
const THEME_STORAGE_KEY = "crm_theme";

function normalizeRole(rawRole: string | null | undefined): string {
  return (rawRole || "").trim().toLowerCase();
}

export default function HomePage() {
  const [role, setRole] = useState<string>("propietario");
  const [roleInitialized, setRoleInitialized] = useState<boolean>(false);
  const [themeKey, setThemeKey] = useState<ThemeKey>("zafiro");
  const [activeTab, setActiveTab] = useState<string>("Agenda");
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  const [headers, setHeaders] = useState<string[]>([]);
  const [records, setRecords] = useState<Record<string, string>[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [filterBadge, setFilterBadge] = useState<string>("Todos");

  const isOwner = normalizeRole(role) === "propietario";
  const theme = OWNER_THEMES[themeKey] || OWNER_THEMES.zafiro;

  const activeNavMeta = useMemo(
    () =>
      CLINICAL_NAV.find((item) => item.name === activeTab) || CLINICAL_NAV[0],
    [activeTab]
  );

  // Inicializa rol y tema desde URL o almacenamiento local de forma segura
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlRole = params.get("rol") || params.get("role");
      const savedRole =
        urlRole ||
        window.localStorage.getItem(ROLE_STORAGE_KEY) ||
        window.sessionStorage.getItem(ROLE_STORAGE_KEY);

      if (savedRole && savedRole.trim().length > 0) {
        setRole(savedRole.trim());
      }

      const savedTheme = window.localStorage.getItem(
        THEME_STORAGE_KEY
      ) as ThemeKey | null;
      if (savedTheme && savedTheme in OWNER_THEMES) {
        setThemeKey(savedTheme);
      }
    } catch {
      // Mantiene valores por defecto si el entorno restringe storage
    } finally {
      setRoleInitialized(true);
    }
  }, []);

  const persistRole = useCallback((nextRole: string) => {
    const clean = nextRole.trim() || "medico";
    setRole(clean);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, clean);
      window.sessionStorage.setItem(ROLE_STORAGE_KEY, clean);
    } catch {
      // Ignora si no hay acceso a storage
    }
  }, []);

  const persistTheme = useCallback((nextTheme: ThemeKey) => {
    setThemeKey(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignora si no hay acceso a storage
    }
  }, []);

  // Carga datos clínicos desde /api/sheets solo cuando NO es rol propietario
  const fetchClinicalSheet = useCallback(
    async (sheetName: string, signal?: AbortSignal) => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/sheets?sheet=${encodeURIComponent(sheetName)}`,
          {
            signal,
            cache: "no-store",
          }
        );

        const data: SheetsApiResponse = await response.json();

        if (!response.ok || data.error) {
          throw new Error(
            data.error || `Error al consultar la hoja "${sheetName}".`
          );
        }

        setHeaders(Array.isArray(data.headers) ? data.headers : []);
        setRecords(Array.isArray(data.records) ? data.records : []);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }
        const message =
          err instanceof Error
            ? err.message
            : "No se pudo conectar con /api/sheets.";
        setError(message);
        setHeaders([]);
        setRecords([]);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!roleInitialized || isOwner) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    void fetchClinicalSheet(activeTab, controller.signal);

    return () => {
      controller.abort();
    };
  }, [roleInitialized, isOwner, activeTab, fetchClinicalSheet]);

  const filteredRecords = useMemo(() => {
    const normalizedQuery = searchTerm.trim().toLowerCase();
    const normalizedFilter = filterBadge.trim().toLowerCase();

    return records.filter((row) => {
      const rowValues = Object.values(row).map((val) =>
        String(val ?? "").toLowerCase()
      );
      const combined = rowValues.join(" ");

      const matchesSearch =
        !normalizedQuery || combined.includes(normalizedQuery);
      if (!matchesSearch) {
        return false;
      }

      if (normalizedFilter === "todos") {
        return true;
      }

      return combined.includes(normalizedFilter);
    });
  }, [records, searchTerm, filterBadge]);

  const pendingCount = useMemo(() => {
    return filteredRecords.filter((row) => {
      const text = Object.values(row)
        .map((v) => String(v ?? "").toLowerCase())
        .join(" ");
      return text.includes("pendiente") || text.includes("seguimiento");
    }).length;
  }, [filteredRecords]);

  // Aislamiento estricto del rol "propietario": no monta módulos clínicos directos
  if (isOwner) {
    return (
      <OwnerSaasWorkspace
        role={role}
        themeKey={themeKey}
        onChangeThemeKey={persistTheme}
        onExitOwnerRole={() => persistRole("medico")}
      />
    );
  }

  const visibleColumns =
    headers.length > 0
      ? headers.slice(0, 7)
      : ["Hora", "Paciente", "Motivo", "Estado"];

  return (
    <div className={`min-h-screen transition-colors ${theme.pageClass}`}>
      {/* Menú lateral móvil / colapsable */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-slate-950/50"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[85vw] bg-slate-900 text-slate-100 min-h-screen flex flex-col border-r border-slate-800 shadow-xl">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-widest text-slate-400 font-semibold">
                  Pediatría &amp; Puericultura
                </span>
                <h2 className="text-sm font-bold text-white mt-0.5">
                  Módulos Clínicos
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg px-2.5 py-1 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Cerrar menú"
              >
                ✕
              </button>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {CLINICAL_NAV.map((item) => {
                const isActive = activeTab === item.name;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.name);
                      setSearchTerm("");
                      setFilterBadge("Todos");
                      setDrawerOpen(false);
                    }}
                    style={
                      isActive ? { backgroundColor: theme.accentHex } : undefined
                    }
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                      isActive
                        ? "text-white font-semibold"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span className="truncate">{item.name}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  persistRole("propietario");
                }}
                className="w-full rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition"
              >
                Panel Propietario (SaaS)
              </button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-h-screen">
        {/* Menú lateral fijo en escritorio */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-slate-900 text-slate-100 border-r border-slate-800">
          <div className="px-5 py-5 border-b border-slate-800">
            <span className="text-[11px] uppercase tracking-widest text-slate-400 font-semibold">
              Pediatría &amp; Puericultura
            </span>
            <h2 className="text-base font-bold text-white mt-0.5">
              Operación Clínica
            </h2>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {CLINICAL_NAV.map((item) => {
              const isActive = activeTab === item.name;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.name);
                    setSearchTerm("");
                    setFilterBadge("Todos");
                  }}
                  style={
                    isActive ? { backgroundColor: theme.accentHex } : undefined
                  }
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? "text-white font-semibold"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <span>{item.icon}</span>
                  <span className="truncate">{item.name}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-slate-800">
            <button
              type="button"
              onClick={() => persistRole("propietario")}
              className="w-full rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition"
            >
              Panel Propietario (SaaS)
            </button>
          </div>
        </aside>

        {/* Área principal de trabajo clínico */}
        <main className="flex-1 max-w-7xl mx-auto p-4 md:p-6 space-y-5">
          {/* Barra superior con buscador rápido, filtros y acciones */}
          <header
            className={`border rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs ${theme.cardClass}`}
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden h-10 w-10 rounded-xl border border-slate-200 flex items-center justify-center text-base font-bold"
                aria-label="Abrir menú"
              >
                ☰
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <span>{activeNavMeta.icon}</span>
                  <h1 className="text-lg md:text-xl font-bold">{activeTab}</h1>
                </div>
                <p className={`text-xs ${theme.mutedClass}`}>
                  {activeNavMeta.subtitle} · Rol actual: {role}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Buscar en tiempo real..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-48 sm:w-60 rounded-xl border px-3 py-1.5 text-xs ${
                  theme.isDark
                    ? "border-slate-700 bg-slate-800 text-white placeholder-slate-400"
                    : "border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400"
                }`}
              />

              <select
                aria-label="Filtrar por estado o motivo"
                value={filterBadge}
                onChange={(e) => setFilterBadge(e.target.value)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                  theme.isDark
                    ? "border-slate-700 bg-slate-800 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-800"
                }`}
              >
                <option value="Todos">Todos</option>
                <option value="Control">Control</option>
                <option value="Vacunación">Vacunación</option>
                <option value="Seguimiento">Seguimiento</option>
                <option value="Confirmada">Confirmada</option>
                <option value="Pendiente">Pendiente</option>
              </select>

              <select
                aria-label="Seleccionar tema visual"
                value={themeKey}
                onChange={(e) => persistTheme(e.target.value as ThemeKey)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                  theme.isDark
                    ? "border-slate-700 bg-slate-800 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-800"
                }`}
              >
                {Object.values(OWNER_THEMES).map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => void fetchClinicalSheet(activeTab)}
                style={{ backgroundColor: theme.accentHex }}
                className="rounded-xl px-3.5 py-2 text-xs font-bold text-white hover:opacity-95 transition"
              >
                Actualizar Hoja
              </button>
            </div>
          </header>

          {/* Tarjetas de KPI clínicas superiores */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className={`border rounded-xl p-5 shadow-2xs ${theme.cardClass}`}>
              <p className={`text-xs font-semibold ${theme.mutedClass}`}>
                Citas de Hoy
              </p>
              <p className="text-2xl font-extrabold mt-1">
                {activeTab === "Agenda" ? filteredRecords.length : records.length}
              </p>
              <p className={`text-xs mt-1 ${theme.mutedClass}`}>
                Registros en {activeTab}
              </p>
            </div>

            <div className={`border rounded-xl p-5 shadow-2xs ${theme.cardClass}`}>
              <p className={`text-xs font-semibold ${theme.mutedClass}`}>
                Pacientes / Registros
              </p>
              <p className="text-2xl font-extrabold mt-1">
                {filteredRecords.length}
              </p>
              <p className={`text-xs mt-1 ${theme.mutedClass}`}>
                Total en hoja: {records.length}
              </p>
            </div>

            <div className={`border rounded-xl p-5 shadow-2xs ${theme.cardClass}`}>
              <p className={`text-xs font-semibold ${theme.mutedClass}`}>
                Consultas / Pendientes
              </p>
              <p className="text-2xl font-extrabold mt-1">{pendingCount}</p>
              <p className={`text-xs mt-1 ${theme.mutedClass}`}>
                Pendientes o en seguimiento
              </p>
            </div>
          </section>

          {/* Tabla principal y bloque lateral de próximas citas o resumen */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div
              className={`lg:col-span-2 border rounded-xl p-5 shadow-2xs ${theme.cardClass}`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-bold">
                  Listado de {activeTab} ({filteredRecords.length})
                </h2>
                <span className={`text-xs ${theme.mutedClass}`}>
                  Sincronizado con Google Sheets
                </span>
              </div>

              {loading ? (
                <div
                  className={`py-10 text-center text-xs ${theme.mutedClass}`}
                >
                  Cargando registros de {activeTab}...
                </div>
              ) : error ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-3">
                  <span>{error}</span>
                  <button
                    type="button"
                    onClick={() => void fetchClinicalSheet(activeTab)}
                    className="rounded-lg bg-rose-700 px-3 py-1.5 text-white font-semibold"
                  >
                    Reintentar
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs text-left">
                    <thead
                      className={`border-b uppercase ${
                        theme.isDark
                          ? "border-slate-800 text-slate-400"
                          : "border-slate-200 text-slate-500"
                      }`}
                    >
                      <tr>
                        {visibleColumns.map((col) => (
                          <th key={col} className="py-2.5 pr-4 whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70">
                      {filteredRecords.length === 0 ? (
                        <tr>
                          <td
                            colSpan={Math.max(visibleColumns.length, 1)}
                            className={`py-8 text-center ${theme.mutedClass}`}
                          >
                            No hay registros que coincidan con el filtro actual.
                          </td>
                        </tr>
                      ) : (
                        filteredRecords.map((row, rowIndex) => (
                          <tr key={rowIndex}>
                            {visibleColumns.map((col) => {
                              const rawVal = row[col] ?? "";
                              const displayVal =
                                String(rawVal).trim() !== ""
                                  ? String(rawVal)
                                  : "—";
                              const lowerCol = col.toLowerCase();
                              const isBadgeField =
                                lowerCol.includes("estado") ||
                                lowerCol.includes("motivo");

                              return (
                                <td
                                  key={col}
                                  className="py-2.5 pr-4 whitespace-nowrap"
                                >
                                  {isBadgeField && displayVal !== "—" ? (
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusBadgeClass(
                                        displayVal
                                      )}`}
                                    >
                                      {displayVal}
                                    </span>
                                  ) : (
                                    displayVal
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <aside
              className={`border rounded-xl p-5 shadow-2xs space-y-3 ${theme.cardClass}`}
            >
              <h2 className="text-sm font-bold">Próximas Citas / Resumen</h2>

              {filteredRecords.length === 0 ? (
                <p className={`text-xs ${theme.mutedClass}`}>
                  Sin entradas visibles para mostrar en el resumen lateral.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {filteredRecords.slice(0, 5).map((item, idx) => {
                    const patientTitle =
                      item["Paciente"] ||
                      item["Nombre del Paciente"] ||
                      item["Nombre"] ||
                      `Registro #${idx + 1}`;
                    const detailText =
                      item["Hora"] ||
                      item["Motivo"] ||
                      item["Diagnóstico"] ||
                      item["Diagnostico"] ||
                      "Detalle registrado";
                    const badgeLabel =
                      item["Estado"] || item["Motivo"] || "Control";

                    return (
                      <div
                        key={idx}
                        className={`border rounded-xl p-3 text-xs flex items-center justify-between gap-2 ${theme.softClass}`}
                      >
                        <div className="min-w-0">
                          <p className="font-bold truncate">{patientTitle}</p>
                          <p className={`truncate ${theme.mutedClass}`}>
                            {detailText}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-full border text-[11px] font-semibold ${statusBadgeClass(
                            badgeLabel
                          )}`}
                        >
                          {badgeLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}
