"use client";

import React, { useEffect, useState } from "react";

export type OwnerMenuSection =
  | "Métricas del Negocio"
  | "Clientes SaaS (Tenants)"
  | "Planes y Cobranza"
  | "Seguridad y Health Check"
  | "Temas y Apariencia";

export type ThemePresetId = "zafiro" | "esmeralda" | "indigo" | "oscuro";

export interface ThemePreset {
  id: ThemePresetId;
  name: string;
  accentHex: string;
  canvasClass: string;
  cardClass: string;
  mutedClass: string;
  subCardClass: string;
  isDark: boolean;
}

export const OWNER_THEMES: Record<ThemePresetId, ThemePreset> = {
  zafiro: {
    id: "zafiro",
    name: "Zafiro Clínico",
    accentHex: "#0284c7",
    canvasClass: "bg-slate-100 text-slate-900",
    cardClass: "bg-white border-slate-200 text-slate-900",
    mutedClass: "text-slate-500",
    subCardClass: "bg-slate-50 border-slate-200",
    isDark: false,
  },
  esmeralda: {
    id: "esmeralda",
    name: "Esmeralda Médico",
    accentHex: "#059669",
    canvasClass: "bg-emerald-50/60 text-slate-900",
    cardClass: "bg-white border-emerald-200 text-slate-900",
    mutedClass: "text-slate-600",
    subCardClass: "bg-emerald-50/70 border-emerald-200",
    isDark: false,
  },
  indigo: {
    id: "indigo",
    name: "Índigo Corporativo",
    accentHex: "#4f46e5",
    canvasClass: "bg-indigo-50/50 text-slate-900",
    cardClass: "bg-white border-indigo-200 text-slate-900",
    mutedClass: "text-slate-600",
    subCardClass: "bg-indigo-50/70 border-indigo-200",
    isDark: false,
  },
  oscuro: {
    id: "oscuro",
    name: "Oscuro Ejecutivo",
    accentHex: "#38bdf8",
    canvasClass: "bg-slate-950 text-slate-100",
    cardClass: "bg-slate-900 border-slate-800 text-slate-100",
    mutedClass: "text-slate-400",
    subCardClass: "bg-slate-800/80 border-slate-700",
    isDark: true,
  },
};

export const OWNER_NAV_ITEMS: OwnerMenuSection[] = [
  "Métricas del Negocio",
  "Clientes SaaS (Tenants)",
  "Planes y Cobranza",
  "Seguridad y Health Check",
  "Temas y Apariencia",
];

export interface ClienteSaasRow {
  id: string;
  clinica: string;
  responsable: string;
  correo: string;
  spreadsheetId: string;
  plan: "Básico" | "Pro" | "Multi-consultorio";
  limiteUsuarios: number;
  estado: "Activo" | "Suspendido" | "Prueba";
  vencimiento: string;
  sheetsHealth: "Conectado" | "Latencia" | "Desconectado";
  ultimoAcceso: string;
}

const INITIAL_CLIENTES_SAAS: ClienteSaasRow[] = [
  {
    id: "TEN-001",
    clinica: "Centro Pediátrico Central",
    responsable: "Dirección Médica",
    correo: "admin@pediatricacentral.com",
    spreadsheetId: "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0",
    plan: "Multi-consultorio",
    limiteUsuarios: 15,
    estado: "Activo",
    vencimiento: "12/01/2027",
    sheetsHealth: "Conectado",
    ultimoAcceso: "12/12/2026 14:20",
  },
  {
    id: "TEN-002",
    clinica: "Consultorio Infantil Norte",
    responsable: "Coordinación Operativa",
    correo: "soporte@infantilnorte.com",
    spreadsheetId: "1A2b3C4d5E6f7G8h9I0jKlMnOpQrStUvWxYz012345",
    plan: "Pro",
    limiteUsuarios: 6,
    estado: "Activo",
    vencimiento: "28/12/2026",
    sheetsHealth: "Conectado",
    ultimoAcceso: "12/12/2026 11:05",
  },
  {
    id: "TEN-003",
    clinica: "Unidad Pediátrica Sur",
    responsable: "Administración",
    correo: "cuentas@pediatricasur.com",
    spreadsheetId: "1Z9y8X7w6V5u4T3s2R1qPoNmLkJiHgFeDcBa987654",
    plan: "Básico",
    limiteUsuarios: 2,
    estado: "Suspendido",
    vencimiento: "05/12/2026",
    sheetsHealth: "Latencia",
    ultimoAcceso: "04/12/2026 19:40",
  },
];

const PLAN_PRICES_USD: Record<ClienteSaasRow["plan"], number> = {
  Básico: 19,
  Pro: 35,
  "Multi-consultorio": 59,
};

interface OwnerSaasWorkspaceProps {
  role?: string;
  onExitOwnerRole?: () => void;
}

export default function OwnerSaasWorkspace({
  role = "propietario",
  onExitOwnerRole,
}: OwnerSaasWorkspaceProps) {
  const isOwner = role.toLowerCase() === "propietario";

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeSection, setActiveSection] =
    useState<OwnerMenuSection>("Métricas del Negocio");
  const [themeId, setThemeId] = useState<ThemePresetId>("zafiro");
  const [clientes, setClientes] = useState<ClienteSaasRow[]>(
    INITIAL_CLIENTES_SAAS
  );
  const [preciosPlanes, setPreciosPlanes] = useState(PLAN_PRICES_USD);
  const [tasaBcv, setTasaBcv] = useState<number>(48.5);
  const [brandName, setBrandName] = useState<string>(
    "Gustavo Brizuela · Super Admin SaaS"
  );
  const [feedbackMsg, setFeedbackMsg] = useState<string>("");

  // Alta rápida en Clientes_SaaS
  const [nuevaClinica, setNuevaClinica] = useState("");
  const [nuevoResponsable, setNuevoResponsable] = useState("");
  const [nuevoCorreo, setNuevoCorreo] = useState("");
  const [nuevoSpreadsheetId, setNuevoSpreadsheetId] = useState("");
  const [nuevoPlan, setNuevoPlan] =
    useState<ClienteSaasRow["plan"]>("Pro");
  const [nuevoLimiteUsuarios, setNuevoLimiteUsuarios] = useState<number>(6);

  useEffect(() => {
    if (isOwner) {
      setActiveSection("Métricas del Negocio");
    }
  }, [isOwner]);

  if (!isOwner) {
    return null;
  }

  const theme = OWNER_THEMES[themeId];

  const cuentasActivas = clientes.filter((c) => c.estado === "Activo").length;
  const cuentasSuspendidas = clientes.filter(
    (c) => c.estado === "Suspendido"
  ).length;
  const mrrUsd = clientes
    .filter((c) => c.estado !== "Suspendido")
    .reduce((acc, c) => acc + (preciosPlanes[c.plan] || 0), 0);
  const hojasConectadas = clientes.filter(
    (c) => c.sheetsHealth === "Conectado"
  ).length;

  const handleCrearClienteSaas = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevaClinica.trim() || !nuevoSpreadsheetId.trim()) return;

    const creado: ClienteSaasRow = {
      id: `TEN-00${clientes.length + 1}`,
      clinica: nuevaClinica.trim(),
      responsable: nuevoResponsable.trim() || "Responsable asignado",
      correo: nuevoCorreo.trim() || "acceso@cliente.com",
      spreadsheetId: nuevoSpreadsheetId.trim(),
      plan: nuevoPlan,
      limiteUsuarios: Math.max(1, Number(nuevoLimiteUsuarios) || 1),
      estado: "Activo",
      vencimiento: "12/01/2027",
      sheetsHealth: "Conectado",
      ultimoAcceso: "12/12/2026 · Alta nueva",
    };

    setClientes((prev) => [creado, ...prev]);
    setNuevaClinica("");
    setNuevoResponsable("");
    setNuevoCorreo("");
    setNuevoSpreadsheetId("");
    setFeedbackMsg(`Cuenta ${creado.clinica} registrada en Clientes_SaaS.`);
  };

  const toggleEstadoCuenta = (id: string) => {
    setClientes((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const nextEstado: ClienteSaasRow["estado"] =
          c.estado === "Activo" ? "Suspendido" : "Activo";
        return { ...c, estado: nextEstado };
      })
    );
  };

  const cambiarLimiteUsuarios = (id: string, limite: number) => {
    setClientes((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, limiteUsuarios: Math.max(1, limite || 1) } : c
      )
    );
  };

  const restablecerPassword = (cliente: ClienteSaasRow) => {
    setFeedbackMsg(
      `Enlace de restablecimiento de contraseña enviado a ${cliente.correo} (${cliente.clinica}).`
    );
  };

  const verificarHealthCheck = (id: string) => {
    setClientes((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              sheetsHealth: "Conectado",
              ultimoAcceso: "12/12/2026 · Health Check OK",
            }
          : c
      )
    );
    setFeedbackMsg("Health Check completado: conexión con Google Sheets verificada.");
  };

  const inputStyle = theme.isDark
    ? "w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white placeholder-slate-400"
    : "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400";

  return (
    <div className={`min-h-screen transition-colors ${theme.canvasClass}`}>
      {/* Menú lateral exclusivo para rol "propietario" */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-slate-950/60"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-slate-900 text-slate-100 min-h-screen flex flex-col border-r border-slate-800 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-slate-400 font-semibold">
                  ROL: PROPIETARIO
                </p>
                <h2 className="text-base font-bold text-white mt-0.5">
                  Super Admin SaaS
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-md px-2.5 py-1 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                ✕
              </button>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1.5">
              {OWNER_NAV_ITEMS.map((item) => {
                const active = activeSection === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setActiveSection(item);
                      setDrawerOpen(false);
                    }}
                    style={active ? { backgroundColor: theme.accentHex } : undefined}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                      active
                        ? "text-white font-semibold"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </nav>

            {onExitOwnerRole && (
              <div className="p-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onExitOwnerRole();
                  }}
                  className="w-full rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  Cambiar de rol
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-5">
        {/* Cabecera superior con acceso al menú exclusivo de propietario y selector de tema */}
        <header
          style={{ borderTopWidth: "4px", borderTopColor: theme.accentHex }}
          className={`border rounded-xl p-4 md:p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs ${theme.cardClass}`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menú de propietario"
              style={{ backgroundColor: theme.accentHex }}
              className="h-10 w-10 rounded-lg text-white font-bold text-lg flex items-center justify-center hover:opacity-95 transition"
            >
              ☰
            </button>
            <div>
              <p className={`text-xs font-semibold uppercase tracking-wider ${theme.mutedClass}`}>
                {brandName}
              </p>
              <h1 className="text-xl font-bold">{activeSection}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {OWNER_NAV_ITEMS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setActiveSection(sec)}
                style={
                  activeSection === sec
                    ? { backgroundColor: theme.accentHex }
                    : undefined
                }
                className={`hidden xl:inline-flex px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeSection === sec
                    ? "text-white"
                    : theme.isDark
                    ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {sec}
              </button>
            ))}

            <select
              aria-label="Selector de tema visual"
              value={themeId}
              onChange={(e) => setThemeId(e.target.value as ThemePresetId)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                theme.isDark
                  ? "border-slate-700 bg-slate-800 text-white"
                  : "border-slate-300 bg-slate-50 text-slate-800"
              }`}
            >
              {Object.values(OWNER_THEMES).map((t) => (
                <option key={t.id} value={t.id}>
                  Tema: {t.name}
                </option>
              ))}
            </select>
          </div>
        </header>

        {feedbackMsg && (
          <div
            className={`border rounded-xl px-4 py-3 text-xs font-semibold flex items-center justify-between ${theme.cardClass}`}
          >
            <span>{feedbackMsg}</span>
            <button
              type="button"
              onClick={() => setFeedbackMsg("")}
              className={theme.mutedClass}
            >
              Cerrar
            </button>
          </div>
        )}

        {/* 1. MÉTRICAS DEL NEGOCIO */}
        {activeSection === "Métricas del Negocio" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`border rounded-xl p-5 shadow-xs ${theme.cardClass}`}>
              <p className={`text-xs font-semibold ${theme.mutedClass}`}>
                MRR Mensual (USD)
              </p>
              <p className="text-2xl font-extrabold mt-1">${mrrUsd.toFixed(2)}</p>
              <p className={`text-xs mt-1 ${theme.mutedClass}`}>
                Ref. Bs. {(mrrUsd * tasaBcv).toFixed(2)} (BCV {tasaBcv})
              </p>
            </div>

            <div className={`border rounded-xl p-5 shadow-xs ${theme.cardClass}`}>
              <p className={`text-xs font-semibold ${theme.mutedClass}`}>
                Cuentas Activas vs. Suspendidas
              </p>
              <p className="text-2xl font-extrabold mt-1">
                {cuentasActivas} / {cuentasSuspendidas}
              </p>
              <p className={`text-xs mt-1 ${theme.mutedClass}`}>
                Total tenants: {clientes.length}
              </p>
            </div>

            <div className={`border rounded-xl p-5 shadow-xs ${theme.cardClass}`}>
              <p className={`text-xs font-semibold ${theme.mutedClass}`}>
                Conexión Google Sheets
              </p>
              <p className="text-2xl font-extrabold mt-1">
                {hojasConectadas} / {clientes.length} OK
              </p>
              <p className={`text-xs mt-1 ${theme.mutedClass}`}>
                Estado de hojas vinculadas
              </p>
            </div>

            <div className={`border rounded-xl p-5 shadow-xs ${theme.cardClass}`}>
              <p className={`text-xs font-semibold ${theme.mutedClass}`}>
                Capacidad Total de Usuarios
              </p>
              <p className="text-2xl font-extrabold mt-1">
                {clientes.reduce((sum, c) => sum + c.limiteUsuarios, 0)}
              </p>
              <p className={`text-xs mt-1 ${theme.mutedClass}`}>
                Cupos asignados por plan
              </p>
            </div>
          </div>
        )}

        {/* 2. CLIENTES SAAS (TENANTS) — GESTIÓN DE TABLA Clientes_SaaS */}
        {activeSection === "Clientes SaaS (Tenants)" && (
          <div className="space-y-5">
            <form
              onSubmit={handleCrearClienteSaas}
              className={`border rounded-xl p-5 shadow-xs space-y-3 ${theme.cardClass}`}
            >
              <h2 className="text-sm font-bold">
                Alta de Cuenta en tabla Clientes_SaaS
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Nombre de clínica / consultorio"
                  value={nuevaClinica}
                  onChange={(e) => setNuevaClinica(e.target.value)}
                  className={inputStyle}
                  required
                />
                <input
                  type="text"
                  placeholder="Responsable"
                  value={nuevoResponsable}
                  onChange={(e) => setNuevoResponsable(e.target.value)}
                  className={inputStyle}
                />
                <input
                  type="email"
                  placeholder="Correo de acceso"
                  value={nuevoCorreo}
                  onChange={(e) => setNuevoCorreo(e.target.value)}
                  className={inputStyle}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Spreadsheet ID de Google Sheets"
                  value={nuevoSpreadsheetId}
                  onChange={(e) => setNuevoSpreadsheetId(e.target.value)}
                  className={`${inputStyle} md:col-span-2`}
                  required
                />
                <select
                  value={nuevoPlan}
                  onChange={(e) =>
                    setNuevoPlan(e.target.value as ClienteSaasRow["plan"])
                  }
                  className={inputStyle}
                >
                  <option value="Básico">Básico</option>
                  <option value="Pro">Pro</option>
                  <option value="Multi-consultorio">Multi-consultorio</option>
                </select>
                <input
                  type="number"
                  min={1}
                  placeholder="Límite de usuarios"
                  value={nuevoLimiteUsuarios}
                  onChange={(e) =>
                    setNuevoLimiteUsuarios(Number(e.target.value) || 1)
                  }
                  className={inputStyle}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-lg px-4 py-2 text-xs font-bold text-white hover:opacity-95 transition"
                >
                  Guardar en Clientes_SaaS
                </button>
              </div>
            </form>

            <div className={`border rounded-xl p-5 shadow-xs space-y-3 ${theme.cardClass}`}>
              <h2 className="text-sm font-bold">
                Directorio Clientes_SaaS ({clientes.length})
              </h2>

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
                      <th className="py-2.5 pr-4">Cuenta / Tenant</th>
                      <th className="py-2.5 pr-4">Spreadsheet ID</th>
                      <th className="py-2.5 pr-4">Plan</th>
                      <th className="py-2.5 pr-4">Límite Usuarios</th>
                      <th className="py-2.5 pr-4">Estado</th>
                      <th className="py-2.5">Acciones</th>
                    </tr>
                  </thead>
                  <tbody
                    className={`divide-y ${
                      theme.isDark ? "divide-slate-800" : "divide-slate-100"
                    }`}
                  >
                    {clientes.map((c) => (
                      <tr key={c.id}>
                        <td className="py-3 pr-4">
                          <div className="font-bold">{c.clinica}</div>
                          <div className={theme.mutedClass}>
                            {c.responsable} · {c.correo}
                          </div>
                        </td>
                        <td className="py-3 pr-4 font-mono text-[11px]">
                          <a
                            href={`https://docs.google.com/spreadsheets/d/${c.spreadsheetId}/edit`}
                            target="_blank"
                            rel="noreferrer"
                            className="underline"
                          >
                            {c.spreadsheetId}
                          </a>
                        </td>
                        <td className="py-3 pr-4 font-semibold">{c.plan}</td>
                        <td className="py-3 pr-4">
                          <input
                            type="number"
                            min={1}
                            value={c.limiteUsuarios}
                            onChange={(e) =>
                              cambiarLimiteUsuarios(
                                c.id,
                                Number(e.target.value) || 1
                              )
                            }
                            className={`w-16 rounded border px-2 py-1 text-xs ${
                              theme.isDark
                                ? "border-slate-700 bg-slate-800 text-white"
                                : "border-slate-300 bg-white text-slate-900"
                            }`}
                          />
                        </td>
                        <td className="py-3 pr-4">
                          <span className="font-semibold">{c.estado}</span>
                          <div className={`text-[11px] ${theme.mutedClass}`}>
                            Vence: {c.vencimiento}
                          </div>
                        </td>
                        <td className="py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleEstadoCuenta(c.id)}
                              style={{ backgroundColor: theme.accentHex }}
                              className="rounded-md px-2.5 py-1 text-[11px] font-bold text-white"
                            >
                              {c.estado === "Activo" ? "Suspender" : "Activar"}
                            </button>
                            <button
                              type="button"
                              onClick={() => restablecerPassword(c)}
                              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                                theme.isDark
                                  ? "border-slate-700 bg-slate-800 text-slate-200"
                                  : "border-slate-300 bg-slate-50 text-slate-800"
                              }`}
                            >
                              Restablecer clave
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 3. PLANES Y COBRANZA */}
        {activeSection === "Planes y Cobranza" && (
          <div className={`border rounded-xl p-5 shadow-xs space-y-4 ${theme.cardClass}`}>
            <h2 className="text-sm font-bold">
              Tarifas de Planes SaaS y Control de Cobranza
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(["Básico", "Pro", "Multi-consultorio"] as const).map(
                (nombrePlan) => (
                  <div
                    key={nombrePlan}
                    className={`border rounded-xl p-4 space-y-2 ${theme.subCardClass}`}
                  >
                    <h3 className="font-bold text-sm">Plan {nombrePlan}</h3>
                    <div className="flex items-center gap-2 text-xs">
                      <label className="font-semibold">USD / mes:</label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={preciosPlanes[nombrePlan]}
                        onChange={(e) =>
                          setPreciosPlanes((prev) => ({
                            ...prev,
                            [nombrePlan]: parseFloat(e.target.value) || 0,
                          }))
                        }
                        className={`w-24 rounded border px-2 py-1 font-bold ${
                          theme.isDark
                            ? "border-slate-700 bg-slate-900 text-white"
                            : "border-slate-300 bg-white text-slate-900"
                        }`}
                      />
                    </div>
                    <p className={`text-xs ${theme.mutedClass}`}>
                      Equivalente: Bs.{" "}
                      {(preciosPlanes[nombrePlan] * tasaBcv).toFixed(2)}
                    </p>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* 4. SEGURIDAD Y HEALTH CHECK */}
        {activeSection === "Seguridad y Health Check" && (
          <div className={`border rounded-xl p-5 shadow-xs space-y-3 ${theme.cardClass}`}>
            <h2 className="text-sm font-bold">
              Seguridad, Restablecimiento de Acceso y Health Check de Hojas
            </h2>
            <div className="space-y-2.5">
              {clientes.map((c) => (
                <div
                  key={c.id}
                  className={`border rounded-xl p-4 text-xs flex flex-wrap items-center justify-between gap-3 ${theme.subCardClass}`}
                >
                  <div>
                    <p className="font-bold text-sm">
                      {c.clinica} · {c.correo}
                    </p>
                    <p className={theme.mutedClass}>
                      Sheets: <strong>{c.sheetsHealth}</strong> · Último registro:{" "}
                      {c.ultimoAcceso}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => verificarHealthCheck(c.id)}
                      style={{ backgroundColor: theme.accentHex }}
                      className="rounded-lg px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Health Check
                    </button>
                    <button
                      type="button"
                      onClick={() => restablecerPassword(c)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                        theme.isDark
                          ? "border-slate-700 bg-slate-900 text-slate-200"
                          : "border-slate-300 bg-white text-slate-800"
                      }`}
                    >
                      Restablecer contraseña
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. TEMAS Y APARIENCIA */}
        {activeSection === "Temas y Apariencia" && (
          <div className={`border rounded-xl p-5 shadow-xs space-y-4 ${theme.cardClass}`}>
            <h2 className="text-sm font-bold">
              Temas Visuales, Marca del Proveedor y Tasa Referencial
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">
                  Marca / Encabezado del Propietario
                </label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className={inputStyle}
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Tasa de Cambio Referencial (Bs./USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={tasaBcv}
                  onChange={(e) => setTasaBcv(parseFloat(e.target.value) || 0)}
                  className={inputStyle}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              {Object.values(OWNER_THEMES).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setThemeId(preset.id)}
                  style={{ backgroundColor: preset.accentHex }}
                  className={`rounded-lg px-4 py-2 text-xs font-bold text-white transition ${
                    themeId === preset.id
                      ? "ring-2 ring-offset-2 ring-slate-400"
                      : "opacity-85 hover:opacity-100"
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
