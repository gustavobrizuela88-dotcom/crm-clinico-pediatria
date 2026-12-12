"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";

type OwnerSection =
  | "Métricas y Resumen"
  | "Clientes SaaS"
  | "Módulos por Cliente"
  | "Temas y Apariencia";

type ThemeKey = "zafiro" | "esmeralda" | "indigo" | "oscuro";

interface ThemeConfig {
  id: ThemeKey;
  label: string;
  accentHex: string;
  pageClass: string;
  cardClass: string;
  mutedClass: string;
  softClass: string;
  isDark: boolean;
}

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

interface ClienteSaasRecord {
  id: string;
  clinica: string;
  medicoTitular: string;
  correo: string;
  spreadsheetId: string;
  plan: "Básico" | "Pro" | "Multi-consultorio";
  precioMensualUsd: number;
  estado: "Activo" | "Suspendido" | "Pendiente" | "Confirmada";
  fechaVencimiento: string;
  limiteUsuarios: number;
  permiteSubUsuarios: boolean;
  ultimoAcceso: string;
  estadoConexion: "Conectado" | "Pendiente" | "Suspendido";
}

const OWNER_THEMES: Record<ThemeKey, ThemeConfig> = {
  zafiro: {
    id: "zafiro",
    label: "Zafiro Clínico (Claro)",
    accentHex: "#0284c7",
    pageClass: "bg-[#f5f8fa] text-slate-900",
    cardClass: "bg-white border-slate-200 text-slate-900",
    mutedClass: "text-slate-500",
    softClass: "bg-slate-50 border-slate-200",
    isDark: false,
  },
  esmeralda: {
    id: "esmeralda",
    label: "Esmeralda Médico (Claro)",
    accentHex: "#059669",
    pageClass: "bg-[#f5f8fa] text-slate-900",
    cardClass: "bg-white border-slate-200 text-slate-900",
    mutedClass: "text-slate-500",
    softClass: "bg-emerald-50/60 border-emerald-200/80",
    isDark: false,
  },
  indigo: {
    id: "indigo",
    label: "Índigo Corporativo (Claro)",
    accentHex: "#4f46e5",
    pageClass: "bg-[#f8fafc] text-slate-900",
    cardClass: "bg-white border-slate-200 text-slate-900",
    mutedClass: "text-slate-500",
    softClass: "bg-indigo-50/50 border-indigo-200/80",
    isDark: false,
  },
  oscuro: {
    id: "oscuro",
    label: "Oscuro Ejecutivo",
    accentHex: "#38bdf8",
    pageClass: "bg-slate-950 text-slate-100",
    cardClass: "bg-slate-900 border-slate-800 text-slate-100",
    mutedClass: "text-slate-400",
    softClass: "bg-slate-800/70 border-slate-700",
    isDark: true,
  },
};

const OWNER_MENU_ITEMS: { id: OwnerSection; icon: string }[] = [
  { id: "Métricas y Resumen", icon: "📊" },
  { id: "Clientes SaaS", icon: "🏥" },
  { id: "Módulos por Cliente", icon: "🧩" },
  { id: "Temas y Apariencia", icon: "🎨" },
];

const CLINICAL_MODULES_CATALOG: {
  name: string;
  description: string;
  keyColumns: string[];
}[] = [
  {
    name: "Pacientes",
    description:
      "Directorio de pacientes pediátricos, representante, edad/peso, teléfono y antecedentes base.",
    keyColumns: ["Paciente", "Representante", "Edad", "Peso", "Teléfono"],
  },
  {
    name: "Agenda",
    description:
      "Programación de citas diarias, horarios, motivo de consulta y estado (Control, Vacunación, Seguimiento).",
    keyColumns: ["Hora", "Paciente", "Motivo", "Médico", "Estado"],
  },
  {
    name: "Consultas",
    description:
      "Registro clínico de evoluciones, signos vitales, impresión diagnóstica y conductas médicas.",
    keyColumns: ["Fecha", "Paciente", "Motivo", "Diagnóstico", "Estado"],
  },
  {
    name: "Vacunación",
    description:
      "Esquema de inmunizaciones aplicado, dosis, lote y fecha de próximo refuerzo.",
    keyColumns: ["Paciente", "Vacuna", "Dosis", "Fecha", "Estado"],
  },
  {
    name: "Farmacia y Órdenes",
    description:
      "Emisión y control de récipes, órdenes de laboratorio, estudios de imagen y justificativos.",
    keyColumns: ["Paciente", "Tipo Orden", "Indicaciones", "Fecha", "Estado"],
  },
  {
    name: "Presupuestos y Caja",
    description:
      "Cobros de consulta, presupuestos y movimiento diario en USD y bolívares referenciales.",
    keyColumns: ["Fecha", "Concepto", "Monto USD", "Monto Bs.", "Estado"],
  },
  {
    name: "Inventario Vacunas e Insumos",
    description:
      "Existencias de biológicos, insumos médicos, alertas de reposición y vencimiento.",
    keyColumns: ["Insumo / Vacuna", "Stock", "Mínimo", "Vencimiento", "Estado"],
  },
  {
    name: "Médicos",
    description:
      "Equipo médico habilitado por consultorio o clínica, especialidad y registro profesional.",
    keyColumns: ["Médico", "Especialidad", "Registro", "Turno", "Estado"],
  },
  {
    name: "CIE10",
    description:
      "Catálogo de códigos diagnósticos CIE-10 para estandarizar consultas e informes.",
    keyColumns: ["Código", "Descripción", "Categoría", "Estado"],
  },
  {
    name: "Configuracion",
    description:
      "Parámetros de cabecera médica, datos del consultorio, formato de impresión y preferencias.",
    keyColumns: ["Parámetro", "Valor", "Actualización", "Estado"],
  },
];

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

const INITIAL_CLIENTS: ClienteSaasRecord[] = [
  {
    id: "CLI-01",
    clinica: "Centro Pediátrico Valencia",
    medicoTitular: "Dra. Mariana Mendoza",
    correo: "direccion@pediatricavalencia.com",
    spreadsheetId: "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0",
    plan: "Multi-consultorio",
    precioMensualUsd: 59,
    estado: "Activo",
    fechaVencimiento: "12/01/2027",
    limiteUsuarios: 12,
    permiteSubUsuarios: true,
    ultimoAcceso: "12/12/2026 14:10",
    estadoConexion: "Conectado",
  },
  {
    id: "CLI-02",
    clinica: "Consultorio Infantil Naguanagua",
    medicoTitular: "Dr. Carlos Rivas",
    correo: "consultorio@infantilnaguanagua.com",
    spreadsheetId: "1A2b3C4d5E6f7G8h9I0jKlMnOpQrStUvWxYz012345",
    plan: "Pro",
    precioMensualUsd: 35,
    estado: "Confirmada",
    fechaVencimiento: "27/12/2026",
    limiteUsuarios: 5,
    permiteSubUsuarios: true,
    ultimoAcceso: "12/12/2026 10:45",
    estadoConexion: "Conectado",
  },
  {
    id: "CLI-03",
    clinica: "Unidad Pediátrica del Este",
    medicoTitular: "Dra. Laura Castellanos",
    correo: "admin@pediatricadeleste.com",
    spreadsheetId: "1Z9y8X7w6V5u4T3s2R1qPoNmLkJiHgFeDcBa987654",
    plan: "Básico",
    precioMensualUsd: 19,
    estado: "Suspendido",
    fechaVencimiento: "04/12/2026",
    limiteUsuarios: 2,
    permiteSubUsuarios: false,
    ultimoAcceso: "04/12/2026 18:20",
    estadoConexion: "Suspendido",
  },
];

const ROLE_STORAGE_KEY = "crm_role";
const THEME_STORAGE_KEY = "crm_theme";

function normalizeRole(rawRole: string | null | undefined): string {
  return (rawRole || "").trim().toLowerCase();
}

function statusBadgeClass(estado: string): string {
  const normalized = estado.trim().toLowerCase();
  if (
    normalized.includes("activo") ||
    normalized.includes("confirmada") ||
    normalized.includes("conectado") ||
    normalized.includes("control")
  ) {
    return "bg-emerald-100 text-emerald-800 border-emerald-200";
  }
  if (
    normalized.includes("vacun") ||
    normalized.includes("seguim") ||
    normalized.includes("pro")
  ) {
    return "bg-sky-100 text-sky-800 border-sky-200";
  }
  if (
    normalized.includes("suspend") ||
    normalized.includes("vencid") ||
    normalized.includes("error")
  ) {
    return "bg-rose-100 text-rose-800 border-rose-200";
  }
  return "bg-amber-100 text-amber-800 border-amber-200";
}

export default function HomePage() {
  const [role, setRole] = useState<string>("propietario");
  const [roleInitialized, setRoleInitialized] = useState<boolean>(false);
  const [themeKey, setThemeKey] = useState<ThemeKey>("zafiro");
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);

  // Estados vista clínica
  const [activeTab, setActiveTab] = useState<string>("Agenda");
  const [headers, setHeaders] = useState<string[]>([]);
  const [records, setRecords] = useState<Record<string, string>[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [filterBadge, setFilterBadge] = useState<string>("Todos");

  // Estados vista propietario (Super Admin SaaS)
  const [ownerSection, setOwnerSection] =
    useState<OwnerSection>("Métricas y Resumen");
  const [ownerSearch, setOwnerSearch] = useState<string>("");
  const [ownerStatusFilter, setOwnerStatusFilter] = useState<string>("Todos");
  const [clients, setClients] = useState<ClienteSaasRecord[]>(INITIAL_CLIENTS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string>("");

  const [clinica, setClinica] = useState("");
  const [medicoTitular, setMedicoTitular] = useState("");
  const [correo, setCorreo] = useState("");
  const [spreadsheetId, setSpreadsheetId] = useState("");
  const [plan, setPlan] = useState<ClienteSaasRecord["plan"]>("Pro");
  const [precioMensualUsd, setPrecioMensualUsd] = useState<number>(35);
  const [estado, setEstado] =
    useState<ClienteSaasRecord["estado"]>("Activo");
  const [fechaVencimiento, setFechaVencimiento] = useState("12/01/2027");
  const [limiteUsuarios, setLimiteUsuarios] = useState<number>(5);
  const [permiteSubUsuarios, setPermiteSubUsuarios] = useState<boolean>(true);

  const [inspectedClientId, setInspectedClientId] = useState<string>(
    INITIAL_CLIENTS[0].id
  );
  const [selectedModuleName, setSelectedModuleName] =
    useState<string>("Pacientes");
  const [moduleSearch, setModuleSearch] = useState("");
  const [moduleRecords, setModuleRecords] = useState<
    Record<string, string>[]
  >([]);
  const [moduleHeaders, setModuleHeaders] = useState<string[]>([]);
  const [moduleLoading, setModuleLoading] = useState(false);
  const [moduleError, setModuleError] = useState("");

  const isOwner = normalizeRole(role) === "propietario";
  const theme = OWNER_THEMES[themeKey] || OWNER_THEMES.zafiro;

  const activeNavMeta = useMemo(
    () =>
      CLINICAL_NAV.find((item) => item.name === activeTab) || CLINICAL_NAV[0],
    [activeTab]
  );

  const inspectedClient = useMemo(
    () => clients.find((c) => c.id === inspectedClientId) || clients[0],
    [clients, inspectedClientId]
  );

  const activeModuleMeta = useMemo(
    () =>
      CLINICAL_MODULES_CATALOG.find((m) => m.name === selectedModuleName) ||
      CLINICAL_MODULES_CATALOG[0],
    [selectedModuleName]
  );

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

  useEffect(() => {
    if (isOwner) {
      setOwnerSection("Métricas y Resumen");
    }
  }, [isOwner]);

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

  useEffect(() => {
    if (!isOwner || ownerSection !== "Módulos por Cliente" || !inspectedClient) {
      return;
    }

    let cancelled = false;
    setModuleLoading(true);
    setModuleError("");

    fetch(
      `/api/sheets?sheet=${encodeURIComponent(
        selectedModuleName
      )}&spreadsheetId=${encodeURIComponent(inspectedClient.spreadsheetId)}`,
      { cache: "no-store" }
    )
      .then((res) => res.json())
      .then((data: SheetsApiResponse) => {
        if (cancelled) return;
        if (data.error) {
          setModuleError(data.error);
          setModuleHeaders([]);
          setModuleRecords([]);
        } else {
          setModuleHeaders(Array.isArray(data.headers) ? data.headers : []);
          setModuleRecords(Array.isArray(data.records) ? data.records : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setModuleError(
            "No se pudieron consultar registros de la hoja para este módulo."
          );
          setModuleHeaders([]);
          setModuleRecords([]);
        }
      })
      .finally(() => {
        if (!cancelled) setModuleLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOwner, ownerSection, inspectedClient, selectedModuleName]);

  const filteredRecords = useMemo(() => {
    const normalizedQuery = searchTerm.trim().toLowerCase();
    const normalizedFilter = filterBadge.trim().toLowerCase();

    return records.filter((row) => {
      const combined = Object.values(row)
        .map((val) => String(val ?? "").toLowerCase())
        .join(" ");

      const matchesSearch =
        !normalizedQuery || combined.includes(normalizedQuery);
      if (!matchesSearch) return false;

      if (normalizedFilter === "todos") return true;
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

  const activeAccounts = clients.filter(
    (c) => c.estado === "Activo" || c.estado === "Confirmada"
  ).length;
  const suspendedAccounts = clients.filter(
    (c) => c.estado === "Suspendido"
  ).length;
  const mrrEstimado = clients
    .filter((c) => c.estado !== "Suspendido")
    .reduce((acc, c) => acc + (Number(c.precioMensualUsd) || 0), 0);
  const totalModulosActivos = clients.length * CLINICAL_MODULES_CATALOG.length;

  const filteredClients = useMemo(() => {
    const q = ownerSearch.trim().toLowerCase();
    return clients.filter((c) => {
      const matchesStatus =
        ownerStatusFilter === "Todos" ||
        c.estado.toLowerCase() === ownerStatusFilter.toLowerCase();
      const matchesQuery =
        !q ||
        c.clinica.toLowerCase().includes(q) ||
        c.medicoTitular.toLowerCase().includes(q) ||
        c.correo.toLowerCase().includes(q) ||
        c.spreadsheetId.toLowerCase().includes(q) ||
        c.plan.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [clients, ownerSearch, ownerStatusFilter]);

  const filteredModuleRecords = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    if (!q) return moduleRecords;
    return moduleRecords.filter((row) =>
      Object.values(row).some((val) =>
        String(val || "").toLowerCase().includes(q)
      )
    );
  }, [moduleRecords, moduleSearch]);

  const resetClientForm = () => {
    setEditingId(null);
    setClinica("");
    setMedicoTitular("");
    setCorreo("");
    setSpreadsheetId("");
    setPlan("Pro");
    setPrecioMensualUsd(35);
    setEstado("Activo");
    setFechaVencimiento("12/01/2027");
    setLimiteUsuarios(5);
    setPermiteSubUsuarios(true);
  };

  const startEditClient = (client: ClienteSaasRecord) => {
    setEditingId(client.id);
    setClinica(client.clinica);
    setMedicoTitular(client.medicoTitular);
    setCorreo(client.correo);
    setSpreadsheetId(client.spreadsheetId);
    setPlan(client.plan);
    setPrecioMensualUsd(client.precioMensualUsd);
    setEstado(client.estado);
    setFechaVencimiento(client.fechaVencimiento);
    setLimiteUsuarios(client.limiteUsuarios);
    setPermiteSubUsuarios(client.permiteSubUsuarios);
    setOwnerSection("Clientes SaaS");
  };

  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clinica.trim() || !spreadsheetId.trim()) return;

    if (editingId) {
      setClients((prev) =>
        prev.map((c) =>
          c.id === editingId
            ? {
                ...c,
                clinica: clinica.trim(),
                medicoTitular: medicoTitular.trim() || "Médico titular",
                correo: correo.trim() || "acceso@clinica.com",
                spreadsheetId: spreadsheetId.trim(),
                plan,
                precioMensualUsd: Math.max(0, Number(precioMensualUsd) || 0),
                estado,
                fechaVencimiento: fechaVencimiento.trim() || "12/01/2027",
                limiteUsuarios: Math.max(1, Number(limiteUsuarios) || 1),
                permiteSubUsuarios,
                estadoConexion:
                  estado === "Suspendido" ? "Suspendido" : "Conectado",
              }
            : c
        )
      );
      setNotice(`Cuenta "${clinica.trim()}" actualizada en Clientes_SaaS.`);
    } else {
      const created: ClienteSaasRecord = {
        id: `CLI-0${clients.length + 1}`,
        clinica: clinica.trim(),
        medicoTitular: medicoTitular.trim() || "Médico titular",
        correo: correo.trim() || "acceso@clinica.com",
        spreadsheetId: spreadsheetId.trim(),
        plan,
        precioMensualUsd: Math.max(0, Number(precioMensualUsd) || 0),
        estado,
        fechaVencimiento: fechaVencimiento.trim() || "12/01/2027",
        limiteUsuarios: Math.max(1, Number(limiteUsuarios) || 1),
        permiteSubUsuarios,
        ultimoAcceso: "12/12/2026 · Nuevo",
        estadoConexion: estado === "Suspendido" ? "Suspendido" : "Conectado",
      };
      setClients((prev) => [created, ...prev]);
      setInspectedClientId(created.id);
      setNotice(`Nueva cuenta "${created.clinica}" creada en Clientes_SaaS.`);
    }

    resetClientForm();
  };

  const handleToggleAccess = (id: string) => {
    setClients((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const nextEstado: ClienteSaasRecord["estado"] =
          c.estado === "Suspendido" ? "Activo" : "Suspendido";
        return {
          ...c,
          estado: nextEstado,
          estadoConexion:
            nextEstado === "Suspendido" ? "Suspendido" : "Conectado",
        };
      })
    );
  };

  const handleResetPassword = (client: ClienteSaasRecord) => {
    setNotice(
      `Enlace de restablecimiento de clave generado para ${client.clinica} (${client.correo}).`
    );
  };

  const handleEnterClientModules = (clientId: string) => {
    setInspectedClientId(clientId);
    setSelectedModuleName("Pacientes");
    setModuleSearch("");
    setOwnerSection("Módulos por Cliente");
  };

  const fieldClass = theme.isDark
    ? "w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white placeholder-slate-400"
    : "w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-900 placeholder-slate-400";

  // VISTA EXCLUSIVA DEL ROL "PROPIETARIO" (SUPER ADMIN SAAS)
  if (isOwner) {
    const displayHeaders =
      moduleHeaders.length > 0
        ? moduleHeaders.slice(0, 7)
        : activeModuleMeta.keyColumns;

    return (
      <div className={`min-h-screen transition-colors ${theme.pageClass}`}>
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
                    Super Admin SaaS
                  </span>
                  <h2 className="text-base font-bold text-white mt-0.5">
                    Rol: Propietario
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg px-2.5 py-1 text-sm text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <nav className="flex-1 px-3 py-4 space-y-1">
                {OWNER_MENU_ITEMS.map((item) => {
                  const active = ownerSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setOwnerSection(item.id);
                        setDrawerOpen(false);
                      }}
                      style={
                        active ? { backgroundColor: theme.accentHex } : undefined
                      }
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                        active
                          ? "text-white font-semibold"
                          : "text-slate-300 hover:bg-slate-800 hover:text-white"
                      }`}
                    >
                      <span>{item.icon}</span>
                      <span>{item.id}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="p-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    persistRole("medico");
                  }}
                  className="w-full rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition"
                >
                  Cambiar a Vista Clínica
                </button>
              </div>
            </aside>
          </div>
        )}

        <div className="flex min-h-screen">
          <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-slate-900 text-slate-100 border-r border-slate-800">
            <div className="px-5 py-5 border-b border-slate-800">
              <span className="text-[11px] uppercase tracking-widest text-slate-400 font-semibold">
                Super Admin SaaS
              </span>
              <h2 className="text-base font-bold text-white mt-0.5">
                Panel Propietario
              </h2>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1">
              {OWNER_MENU_ITEMS.map((item) => {
                const active = ownerSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOwnerSection(item.id)}
                    style={
                      active ? { backgroundColor: theme.accentHex } : undefined
                    }
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                      active
                        ? "text-white font-semibold"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <span>{item.icon}</span>
                    <span>{item.id}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => persistRole("medico")}
                className="w-full rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition"
              >
                Cambiar a Vista Clínica
              </button>
            </div>
          </aside>

          <div className="flex-1 max-w-7xl mx-auto p-4 md:p-6 space-y-5">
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
                  <h1 className="text-lg md:text-xl font-bold">
                    {ownerSection}
                  </h1>
                  <p className={`text-xs ${theme.mutedClass}`}>
                    Administración SaaS · Aislamiento estricto de datos clínicos
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Buscar cliente, médico o ID..."
                  value={ownerSearch}
                  onChange={(e) => setOwnerSearch(e.target.value)}
                  className={`w-48 sm:w-60 rounded-xl border px-3 py-1.5 text-xs ${
                    theme.isDark
                      ? "border-slate-700 bg-slate-800 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-900"
                  }`}
                />

                <select
                  value={ownerStatusFilter}
                  onChange={(e) => setOwnerStatusFilter(e.target.value)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                    theme.isDark
                      ? "border-slate-700 bg-slate-800 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-800"
                  }`}
                >
                  <option value="Todos">Todos los estados</option>
                  <option value="Activo">Activo</option>
                  <option value="Confirmada">Confirmada</option>
                  <option value="Pendiente">Pendiente</option>
                  <option value="Suspendido">Suspendido</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    resetClientForm();
                    setOwnerSection("Clientes SaaS");
                  }}
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-white hover:opacity-95 transition"
                >
                  + Nueva Cuenta
                </button>
              </div>
            </header>

            <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div
                className={`border rounded-xl p-5 shadow-2xs ${theme.cardClass}`}
              >
                <p className={`text-xs font-semibold ${theme.mutedClass}`}>
                  MRR Estimado
                </p>
                <p className="text-2xl font-extrabold mt-1">
                  ${mrrEstimado.toFixed(2)}
                </p>
                <p className={`text-xs mt-1 ${theme.mutedClass}`}>
                  Ingresos recurrentes mensuales activos
                </p>
              </div>

              <div
                className={`border rounded-xl p-5 shadow-2xs ${theme.cardClass}`}
              >
                <p className={`text-xs font-semibold ${theme.mutedClass}`}>
                  Cuentas Activas vs. Suspendidas
                </p>
                <p className="text-2xl font-extrabold mt-1">
                  {activeAccounts} / {suspendedAccounts}
                </p>
                <p className={`text-xs mt-1 ${theme.mutedClass}`}>
                  Total cuentas registradas: {clients.length}
                </p>
              </div>

              <div
                className={`border rounded-xl p-5 shadow-2xs ${theme.cardClass}`}
              >
                <p className={`text-xs font-semibold ${theme.mutedClass}`}>
                  Total de Módulos / Clientes
                </p>
                <p className="text-2xl font-extrabold mt-1">
                  {totalModulosActivos} / {clients.length}
                </p>
                <p className={`text-xs mt-1 ${theme.mutedClass}`}>
                  {CLINICAL_MODULES_CATALOG.length} módulos clínicos por cuenta
                </p>
              </div>
            </section>

            {notice && (
              <div
                className={`border rounded-xl px-4 py-3 text-xs font-medium flex items-center justify-between ${theme.cardClass}`}
              >
                <span>{notice}</span>
                <button
                  type="button"
                  onClick={() => setNotice("")}
                  className={theme.mutedClass}
                >
                  Cerrar
                </button>
              </div>
            )}

            {ownerSection === "Métricas y Resumen" && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div
                  className={`lg:col-span-2 border rounded-xl p-5 shadow-2xs space-y-3 ${theme.cardClass}`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold">
                      Estado de Cuentas y Vencimientos
                    </h2>
                    <span className={`text-xs ${theme.mutedClass}`}>
                      {filteredClients.length} visibles
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200/70">
                    {filteredClients.map((client) => (
                      <div
                        key={client.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-bold text-sm">{client.clinica}</p>
                          <p className={theme.mutedClass}>
                            {client.medicoTitular} · {client.plan} ($
                            {client.precioMensualUsd}/mes) · Vence:{" "}
                            {client.fechaVencimiento}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusBadgeClass(
                              client.estado
                            )}`}
                          >
                            {client.estado}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleEnterClientModules(client.id)}
                            style={{ backgroundColor: theme.accentHex }}
                            className="rounded-lg px-3 py-1.5 text-[11px] font-bold text-white"
                          >
                            Entrar / Módulos
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <aside
                  className={`border rounded-xl p-5 shadow-2xs space-y-3 ${theme.cardClass}`}
                >
                  <h2 className="text-sm font-bold">Resumen Operativo SaaS</h2>
                  <div
                    className={`border rounded-xl p-3.5 text-xs space-y-2 ${theme.softClass}`}
                  >
                    <p className="font-semibold">
                      Separación de responsabilidades
                    </p>
                    <p className={theme.mutedClass}>
                      El menú del propietario administra suscripciones, límites y
                      módulos sin mezclar operación clínica directa.
                    </p>
                  </div>
                  <div className="space-y-2 text-xs">
                    {clients.slice(0, 4).map((c) => (
                      <div
                        key={c.id}
                        className={`border rounded-lg p-3 flex items-center justify-between ${theme.softClass}`}
                      >
                        <div>
                          <p className="font-semibold">{c.clinica}</p>
                          <p className={theme.mutedClass}>
                            Límite: {c.limiteUsuarios} usuarios ·{" "}
                            {c.permiteSubUsuarios
                              ? "Sub-usuarios ON"
                              : "Sub-usuarios OFF"}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${statusBadgeClass(
                            c.estadoConexion
                          )}`}
                        >
                          {c.estadoConexion}
                        </span>
                      </div>
                    ))}
                  </div>
                </aside>
              </div>
            )}

            {ownerSection === "Clientes SaaS" && (
              <div className="space-y-5">
                <form
                  onSubmit={handleSaveClient}
                  className={`border rounded-xl p-5 shadow-2xs space-y-4 ${theme.cardClass}`}
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold">
                      {editingId
                        ? `Editar Cuenta en Clientes_SaaS (${editingId})`
                        : "Registrar Nueva Cuenta en Clientes_SaaS"}
                    </h2>
                    {editingId && (
                      <button
                        type="button"
                        onClick={resetClientForm}
                        className={`text-xs underline ${theme.mutedClass}`}
                      >
                        Cancelar edición
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Clínica / Consultorio
                      </label>
                      <input
                        type="text"
                        value={clinica}
                        onChange={(e) => setClinica(e.target.value)}
                        placeholder="Ej. Clínica Infantil Centro"
                        className={fieldClass}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Médico Titular
                      </label>
                      <input
                        type="text"
                        value={medicoTitular}
                        onChange={(e) => setMedicoTitular(e.target.value)}
                        placeholder="Ej. Dr. Alejandro Pérez"
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Correo de Acceso
                      </label>
                      <input
                        type="email"
                        value={correo}
                        onChange={(e) => setCorreo(e.target.value)}
                        placeholder="correo@clinica.com"
                        className={fieldClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold mb-1">
                        Spreadsheet ID (Google Sheets)
                      </label>
                      <input
                        type="text"
                        value={spreadsheetId}
                        onChange={(e) => setSpreadsheetId(e.target.value)}
                        placeholder="1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0"
                        className={fieldClass}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Plan
                      </label>
                      <select
                        value={plan}
                        onChange={(e) =>
                          setPlan(e.target.value as ClienteSaasRecord["plan"])
                        }
                        className={fieldClass}
                      >
                        <option value="Básico">Básico</option>
                        <option value="Pro">Pro</option>
                        <option value="Multi-consultorio">
                          Multi-consultorio
                        </option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Precio Mensual (USD)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={precioMensualUsd}
                        onChange={(e) =>
                          setPrecioMensualUsd(parseFloat(e.target.value) || 0)
                        }
                        className={fieldClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Estado
                      </label>
                      <select
                        value={estado}
                        onChange={(e) =>
                          setEstado(
                            e.target.value as ClienteSaasRecord["estado"]
                          )
                        }
                        className={fieldClass}
                      >
                        <option value="Activo">Activo</option>
                        <option value="Confirmada">Confirmada</option>
                        <option value="Pendiente">Pendiente</option>
                        <option value="Suspendido">Suspendido</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Fecha de Vencimiento
                      </label>
                      <input
                        type="text"
                        value={fechaVencimiento}
                        onChange={(e) => setFechaVencimiento(e.target.value)}
                        placeholder="DD/MM/AAAA"
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Límite de Usuarios
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={limiteUsuarios}
                        onChange={(e) =>
                          setLimiteUsuarios(Number(e.target.value) || 1)
                        }
                        className={fieldClass}
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold pb-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={permiteSubUsuarios}
                        onChange={(e) => setPermiteSubUsuarios(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      <span>Permitir crear sub-usuarios</span>
                    </label>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      style={{ backgroundColor: theme.accentHex }}
                      className="rounded-xl px-4 py-2 text-xs font-bold text-white hover:opacity-95 transition"
                    >
                      {editingId ? "Guardar Cambios" : "Crear Cuenta SaaS"}
                    </button>
                  </div>
                </form>

                <div
                  className={`border rounded-xl p-5 shadow-2xs space-y-3 ${theme.cardClass}`}
                >
                  <h2 className="text-sm font-bold">
                    Tabla Clientes_SaaS ({filteredClients.length})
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
                          <th className="py-2.5 pr-4">Clínica / Titular</th>
                          <th className="py-2.5 pr-4">Plan / USD</th>
                          <th className="py-2.5 pr-4">Vencimiento</th>
                          <th className="py-2.5 pr-4">Usuarios / Sub-usu.</th>
                          <th className="py-2.5 pr-4">Estado</th>
                          <th className="py-2.5">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70">
                        {filteredClients.map((client) => (
                          <tr key={client.id}>
                            <td className="py-3 pr-4">
                              <div className="font-bold">{client.clinica}</div>
                              <div className={theme.mutedClass}>
                                {client.medicoTitular} · {client.correo}
                              </div>
                              <div
                                className={`font-mono text-[11px] ${theme.mutedClass}`}
                              >
                                ID: {client.spreadsheetId}
                              </div>
                            </td>
                            <td className="py-3 pr-4">
                              <div className="font-semibold">{client.plan}</div>
                              <div className={theme.mutedClass}>
                                ${client.precioMensualUsd}/mes
                              </div>
                            </td>
                            <td className="py-3 pr-4">
                              {client.fechaVencimiento}
                            </td>
                            <td className="py-3 pr-4">
                              <div>Límite: {client.limiteUsuarios}</div>
                              <div className={theme.mutedClass}>
                                Sub-usuarios:{" "}
                                {client.permiteSubUsuarios ? "Sí" : "No"}
                              </div>
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusBadgeClass(
                                  client.estado
                                )}`}
                              >
                                {client.estado}
                              </span>
                            </td>
                            <td className="py-3">
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleEnterClientModules(client.id)
                                  }
                                  style={{ backgroundColor: theme.accentHex }}
                                  className="rounded-lg px-2.5 py-1 text-[11px] font-bold text-white"
                                >
                                  Entrar / Módulos
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startEditClient(client)}
                                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold"
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleToggleAccess(client.id)}
                                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold"
                                >
                                  {client.estado === "Suspendido"
                                    ? "Activar"
                                    : "Suspender"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleResetPassword(client)}
                                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold"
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

            {ownerSection === "Módulos por Cliente" && inspectedClient && (
              <div className="space-y-5">
                <div
                  className={`border rounded-xl p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4 ${theme.cardClass}`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        style={{ color: theme.accentHex }}
                        className="text-xs font-bold uppercase tracking-wider"
                      >
                        Inspección de Cliente
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${statusBadgeClass(
                          inspectedClient.estado
                        )}`}
                      >
                        {inspectedClient.estado}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold">
                      {inspectedClient.clinica} ·{" "}
                      {inspectedClient.medicoTitular}
                    </h2>
                    <p className={`text-xs ${theme.mutedClass}`}>
                      Plan: <strong>{inspectedClient.plan}</strong> · Límite de
                      usuarios: <strong>{inspectedClient.limiteUsuarios}</strong>{" "}
                      · Sub-usuarios:{" "}
                      <strong>
                        {inspectedClient.permiteSubUsuarios
                          ? "Habilitado"
                          : "No"}
                      </strong>{" "}
                      · Vence: <strong>{inspectedClient.fechaVencimiento}</strong>
                    </p>
                    <p className={`font-mono text-xs ${theme.mutedClass}`}>
                      Spreadsheet ID: {inspectedClient.spreadsheetId}
                    </p>
                  </div>

                  <div className="w-full sm:w-72">
                    <label className="block text-xs font-semibold mb-1">
                      Cambiar cliente inspeccionado
                    </label>
                    <select
                      value={inspectedClient.id}
                      onChange={(e) => {
                        setInspectedClientId(e.target.value);
                        setSelectedModuleName("Pacientes");
                      }}
                      className={fieldClass}
                    >
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.clinica} ({c.plan})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div
                  className={`border rounded-xl p-5 shadow-2xs space-y-4 ${theme.cardClass}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold">
                        Módulos del Cliente ({CLINICAL_MODULES_CATALOG.length})
                      </h3>
                      <p className={`text-xs ${theme.mutedClass}`}>
                        Selecciona un módulo para ver su contenido, columnas
                        clave y registros en la hoja del cliente.
                      </p>
                    </div>

                    <input
                      type="text"
                      placeholder="Filtrar filas del módulo..."
                      value={moduleSearch}
                      onChange={(e) => setModuleSearch(e.target.value)}
                      className={`w-full sm:w-64 rounded-xl border px-3 py-1.5 text-xs ${
                        theme.isDark
                          ? "border-slate-700 bg-slate-800 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-900"
                      }`}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {CLINICAL_MODULES_CATALOG.map((mod) => {
                      const selected = mod.name === selectedModuleName;
                      return (
                        <button
                          key={mod.name}
                          type="button"
                          onClick={() => setSelectedModuleName(mod.name)}
                          style={
                            selected
                              ? { backgroundColor: theme.accentHex }
                              : undefined
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                            selected
                              ? "text-white"
                              : theme.isDark
                              ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          }`}
                        >
                          {mod.name}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className={`border rounded-xl p-4 text-xs space-y-2 ${theme.softClass}`}
                  >
                    <p className="font-bold text-sm">{activeModuleMeta.name}</p>
                    <p className={theme.mutedClass}>
                      {activeModuleMeta.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {activeModuleMeta.keyColumns.map((col) => (
                        <span
                          key={col}
                          className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 text-[11px] font-medium"
                        >
                          {col}
                        </span>
                      ))}
                    </div>
                  </div>

                  {moduleLoading ? (
                    <div
                      className={`py-8 text-center text-xs ${theme.mutedClass}`}
                    >
                      Consultando módulo {selectedModuleName}...
                    </div>
                  ) : moduleError ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                      {moduleError} — Estructura esperada del módulo:{" "}
                      {activeModuleMeta.keyColumns.join(", ")}.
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
                            {displayHeaders.map((col) => (
                              <th key={col} className="py-2.5 pr-4">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70">
                          {filteredModuleRecords.length === 0 ? (
                            <tr>
                              <td
                                colSpan={Math.max(displayHeaders.length, 1)}
                                className={`py-6 text-center ${theme.mutedClass}`}
                              >
                                Sin registros coincidentes en{" "}
                                {selectedModuleName} para este filtro.
                              </td>
                            </tr>
                          ) : (
                            filteredModuleRecords.map((row, idx) => (
                              <tr key={idx}>
                                {displayHeaders.map((col) => {
                                  const val = row[col] || "—";
                                  const isStatusCol =
                                    col.toLowerCase().includes("estado") ||
                                    col.toLowerCase().includes("motivo");
                                  return (
                                    <td key={col} className="py-2.5 pr-4">
                                      {isStatusCol && val !== "—" ? (
                                        <span
                                          className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${statusBadgeClass(
                                            val
                                          )}`}
                                        >
                                          {val}
                                        </span>
                                      ) : (
                                        val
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
              </div>
            )}

            {ownerSection === "Temas y Apariencia" && (
              <div
                className={`border rounded-xl p-5 shadow-2xs space-y-4 ${theme.cardClass}`}
              >
                <div>
                  <h2 className="text-sm font-bold">
                    Selector de Temas Visuales
                  </h2>
                  <p className={`text-xs ${theme.mutedClass}`}>
                    Elige entre paletas claras clínicas o modo oscuro ejecutivo
                    sin afectar la estructura de datos.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {Object.values(OWNER_THEMES).map((preset) => {
                    const active = preset.id === themeKey;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => persistTheme(preset.id)}
                        className={`border rounded-xl p-4 text-left transition ${
                          theme.softClass
                        } ${active ? "ring-2 ring-sky-500" : ""}`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold">
                            {preset.label}
                          </span>
                          <span
                            style={{ backgroundColor: preset.accentHex }}
                            className="h-4 w-4 rounded-full inline-block"
                          />
                        </div>
                        <p className={`text-[11px] ${theme.mutedClass}`}>
                          {preset.isDark
                            ? "Superficie oscura de alto contraste"
                            : "Superficie clara con bordes sutiles"}
                        </p>
                      </button>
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

  // VISTA CLÍNICA NORMAL PARA OTROS ROLES
  const visibleColumns =
    headers.length > 0
      ? headers.slice(0, 7)
      : ["Hora", "Paciente", "Motivo", "Estado"];

  return (
    <div className={`min-h-screen transition-colors ${theme.pageClass}`}>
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

        <main className="flex-1 max-w-7xl mx-auto p-4 md:p-6 space-y-5">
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

          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div
              className={`border rounded-xl p-5 shadow-2xs ${theme.cardClass}`}
            >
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

            <div
              className={`border rounded-xl p-5 shadow-2xs ${theme.cardClass}`}
            >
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

            <div
              className={`border rounded-xl p-5 shadow-2xs ${theme.cardClass}`}
            >
              <p className={`text-xs font-semibold ${theme.mutedClass}`}>
                Consultas / Pendientes
              </p>
              <p className="text-2xl font-extrabold mt-1">{pendingCount}</p>
              <p className={`text-xs mt-1 ${theme.mutedClass}`}>
                Pendientes o en seguimiento
              </p>
            </div>
          </section>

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
