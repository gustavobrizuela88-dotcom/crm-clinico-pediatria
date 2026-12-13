"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";

type OwnerMenuKey = "Métricas y Resumen" | "Clientes SaaS" | "Módulos por Cliente";

type ThemePresetId =
  | "zafiro_suave"
  | "menta_clinica"
  | "lavanda_serena"
  | "carbon_pro";

interface ThemePreset {
  id: ThemePresetId;
  name: string;
  sidebarBg: string;
  sidebarBorder: string;
  sidebarActiveBg: string;
  sidebarText: string;
  sidebarMuted: string;
  canvasBg: string;
  surfaceBg: string;
  surfaceSoftBg: string;
  borderClass: string;
  textPrimary: string;
  textMuted: string;
  accentHex: string;
  isDark: boolean;
}

interface SaasModuleSpec {
  id: string;
  name: string;
  priceUsd: number;
  maxUsers: number;
  dataAndPermissions: string;
}

interface RegisteredClientUser {
  id: string;
  name: string;
  username: string;
  roleLabel: string;
  active: boolean;
}

interface SaasClientAccount {
  id: string;
  clientName: string;
  ownerName: string;
  email: string;
  spreadsheetId: string;
  planName: string;
  monthlyPriceUsd: number;
  status: "Activo" | "Por vencer" | "Suspendido";
  dueDate: string;
  moduleIds: string[];
  userLimit: number;
  users: RegisteredClientUser[];
}

interface ClinicalNavItem {
  name: string;
  subtitle: string;
}

interface SheetsApiResponse {
  headers?: string[];
  records?: Record<string, string>[];
  headerRowIndex?: number;
  error?: string;
}

type ClinicalDocumentType =
  | "Récipe Médico"
  | "Orden de Laboratorio"
  | "Estudios / Eco / Rx"
  | "Constancia Niño Sano"
  | "Justificativo / Reposo"
  | "Informe Médico";

interface PatientSummaryOption {
  id: string;
  name: string;
  age: string;
  representative: string;
  allergies: string;
  weightKg?: string;
}

interface ConsultationOption {
  id: string;
  patientId?: string;
  patientName?: string;
  date?: string;
  cie10?: string;
  diagnosis?: string;
  weightKg?: string;
  doctor?: string;
}

interface SavedClinicalDocument {
  id: string;
  docType: ClinicalDocumentType;
  patientId: string;
  patientName: string;
  consultationId: string;
  doctorName: string;
  cie10Code: string;
  diagnosisText: string;
  allergies: string;
  weightKg: string;
  contentText: string;
  createdAt: string;
}

interface PediatricDrugPreset {
  id: string;
  label: string;
  presentation: string;
  mgPerKgPerDay: number;
  dosesPerDay: number;
  mgPer5Ml: number;
  defaultSchedule: string;
}

const DEFAULT_SPREADSHEET_ID = "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0";

const EDITABLE_MODULES = new Set([
  "Pacientes",
  "Agenda",
  "Consultas",
  "Vacunación",
  "Farmacia y Órdenes",
  "Presupuestos y Caja",
  "Inventario Vacunas e Insumos",
  "Médicos",
]);

const DEFAULT_MODULE_FIELDS: Record<string, string[]> = {
  Agenda: [
    "ID Cita",
    "Fecha",
    "Hora",
    "Paciente",
    "Apellido",
    "Cédula",
    "Motivo",
    "Médico",
    "Estado",
  ],
  Pacientes: [
    "ID Paciente",
    "Nombre",
    "Apellido",
    "Cédula",
    "Fecha Nacimiento",
    "Edad",
    "Sexo",
    "Peso (kg)",
    "Talla (cm)",
    "Representante",
    "Teléfono",
    "Alergias",
    "Estado",
  ],
  Consultas: [
    "ID Consulta",
    "Fecha",
    "Paciente",
    "Apellido",
    "Cédula",
    "Peso (kg)",
    "Talla (cm)",
    "PC (cm)",
    "Temp (°C)",
    "Origen Síntoma",
    "Síntomas",
    "CIE10",
    "Diagnóstico",
    "Posología",
    "Médico",
    "Estado",
  ],
  Vacunación: [
    "ID Vacuna",
    "Fecha",
    "Paciente",
    "Apellido",
    "Cédula",
    "Vacuna",
    "Dosis",
    "Lote",
    "Próxima Dosis",
    "Estado",
  ],
  "Farmacia y Órdenes": [
    "ID Orden",
    "Fecha",
    "Paciente",
    "Apellido",
    "Tipo",
    "CIE10",
    "Posología / Indicaciones",
    "Médico",
    "Estado",
  ],
  "Presupuestos y Caja": [
    "ID Cobro",
    "Fecha",
    "Paciente",
    "Concepto",
    "Monto USD",
    "Monto Bs",
    "Método Pago",
    "Estado",
  ],
  "Inventario Vacunas e Insumos": [
    "Código",
    "Producto / Vacuna",
    "Lote",
    "Vencimiento",
    "Stock",
    "Precio USD",
    "Estado",
  ],
  Médicos: [
    "ID Médico",
    "Médico",
    "Especialidad",
    "MPPS",
    "Colegio Médico",
    "Teléfono",
    "Estado",
  ],
  CIE10: ["Código CIE-10", "Descripción", "Categoría", "Estado"],
};

const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {
  zafiro_suave: {
    id: "zafiro_suave",
    name: "Zafiro Ejecutivo (Claro)",
    sidebarBg: "#0f172a",
    sidebarBorder: "#1e293b",
    sidebarActiveBg: "#0284c7",
    sidebarText: "#f1f5f9",
    sidebarMuted: "#94a3b8",
    canvasBg: "#f1f5f9",
    surfaceBg: "#ffffff",
    surfaceSoftBg: "#f8fafc",
    borderClass: "border-slate-200",
    textPrimary: "text-slate-900",
    textMuted: "text-slate-500",
    accentHex: "#0284c7",
    isDark: false,
  },
  menta_clinica: {
    id: "menta_clinica",
    name: "Esmeralda Clínico (Claro)",
    sidebarBg: "#064e3b",
    sidebarBorder: "#065f46",
    sidebarActiveBg: "#059669",
    sidebarText: "#ecfdf5",
    sidebarMuted: "#a7f3d0",
    canvasBg: "#ecfdf5",
    surfaceBg: "#ffffff",
    surfaceSoftBg: "#f3faf7",
    borderClass: "border-emerald-200/80",
    textPrimary: "text-slate-900",
    textMuted: "text-slate-600",
    accentHex: "#059669",
    isDark: false,
  },
  lavanda_serena: {
    id: "lavanda_serena",
    name: "Índigo Corporativo (Claro)",
    sidebarBg: "#1e1b4b",
    sidebarBorder: "#312e81",
    sidebarActiveBg: "#4f46e5",
    sidebarText: "#eef2ff",
    sidebarMuted: "#c7d2fe",
    canvasBg: "#eef2ff",
    surfaceBg: "#ffffff",
    surfaceSoftBg: "#f6f7ff",
    borderClass: "border-indigo-200/80",
    textPrimary: "text-slate-900",
    textMuted: "text-slate-600",
    accentHex: "#4f46e5",
    isDark: false,
  },
  carbon_pro: {
    id: "carbon_pro",
    name: "Carbón Ejecutivo (Oscuro)",
    sidebarBg: "#090d16",
    sidebarBorder: "#1e293b",
    sidebarActiveBg: "#0ea5e9",
    sidebarText: "#f8fafc",
    sidebarMuted: "#94a3b8",
    canvasBg: "#0f172a",
    surfaceBg: "#162033",
    surfaceSoftBg: "#1e293b",
    borderClass: "border-slate-700/80",
    textPrimary: "text-slate-100",
    textMuted: "text-slate-400",
    accentHex: "#0ea5e9",
    isDark: true,
  },
};

const SAAS_MODULES: SaasModuleSpec[] = [
  {
    id: "MOD-1",
    name: "Módulo Esencial Clínico",
    priceUsd: 25,
    maxUsers: 2,
    dataAndPermissions:
      "Información permitida: agenda y ficha base de registro. Permisos: lectura y escritura operativa para hasta 2 usuarios sin administración de equipo.",
  },
  {
    id: "MOD-2",
    name: "Módulo Pediátrico Integral",
    priceUsd: 45,
    maxUsers: 3,
    dataAndPermissions:
      "Información permitida: historial clínico, vacunación, órdenes y caja. Permisos: gestión multi-usuario (hasta 3 cuentas) con control por rol.",
  },
  {
    id: "MOD-3",
    name: "Módulo Multi-Consultorio Pro",
    priceUsd: 75,
    maxUsers: 5,
    dataAndPermissions:
      "Información permitida: operación completa, inventario, reportes y multi-sede. Permisos: creación y administración de hasta 5 usuarios del cliente.",
  },
];

const INITIAL_SAAS_CLIENTS: SaasClientAccount[] = [
  {
    id: "CTA-001",
    clientName: "Clínica Pediátrica San José",
    ownerName: "Dra. Valentina Rojas",
    email: "admin@sanjosepediatria.com",
    spreadsheetId: DEFAULT_SPREADSHEET_ID,
    planName: "Módulo Pediátrico Integral",
    monthlyPriceUsd: 45,
    status: "Activo",
    dueDate: "15/01/2027",
    moduleIds: ["MOD-1", "MOD-2", "MOD-3"],
    userLimit: 5,
    users: [
      {
        id: "USR-101",
        name: "Dra. Valentina Rojas",
        username: "vrojas.admin",
        roleLabel: "Administrador Clínica",
        active: true,
      },
      {
        id: "USR-102",
        name: "Lic. Carmen Silva",
        username: "csilva.recepcion",
        roleLabel: "Recepción",
        active: true,
      },
    ],
  },
  {
    id: "CTA-002",
    clientName: "Consultorio Infantil Naguanagua",
    ownerName: "Dr. Carlos Rivas",
    email: "direccion@infantilnaguanagua.com",
    spreadsheetId: DEFAULT_SPREADSHEET_ID,
    planName: "Módulo Pediátrico Integral",
    monthlyPriceUsd: 45,
    status: "Por vencer",
    dueDate: "22/12/2026",
    moduleIds: ["MOD-1", "MOD-2", "MOD-3"],
    userLimit: 3,
    users: [
      {
        id: "USR-201",
        name: "Dr. Carlos Rivas",
        username: "crivas.titular",
        roleLabel: "Administrador Clínica",
        active: true,
      },
    ],
  },
];

const CLINICAL_NAV: ClinicalNavItem[] = [
  { name: "Agenda", subtitle: "Citas programadas y horarios" },
  { name: "Pacientes", subtitle: "Expedientes y representantes" },
  { name: "Consultas", subtitle: "Evoluciones, antropometría y CIE-10" },
  { name: "Vacunación", subtitle: "Inmunizaciones y refuerzos" },
  { name: "Farmacia y Órdenes", subtitle: "Récipes, posología y órdenes" },
  { name: "Presupuestos y Caja", subtitle: "Cobros y movimiento de caja" },
  {
    name: "Inventario Vacunas e Insumos",
    subtitle: "Existencias, lotes e insumos",
  },
  { name: "Médicos", subtitle: "Equipo médico habilitado" },
  { name: "CIE10", subtitle: "Catálogo de diagnósticos" },
  {
    name: "Configuracion",
    subtitle: "Apariencia del CRM, cliente activo y conexión Sheets",
  },
];

const MODAL_DOCUMENT_TYPES: ClinicalDocumentType[] = [
  "Récipe Médico",
  "Orden de Laboratorio",
  "Estudios / Eco / Rx",
  "Constancia Niño Sano",
  "Justificativo / Reposo",
  "Informe Médico",
];

const MODAL_PEDIATRIC_DRUGS: PediatricDrugPreset[] = [
  {
    id: "acetaminofen",
    label: "Paracetamol (Acetaminofén) Jarabe 120 mg / 5 mL",
    presentation: "Jarabe 120 mg / 5 mL",
    mgPerKgPerDay: 45,
    dosesPerDay: 3,
    mgPer5Ml: 120,
    defaultSchedule: "Dosis Estándar — Cada 8 horas por 3 días si hay fiebre.",
  },
  {
    id: "ibuprofeno",
    label: "Ibuprofeno Pediátrico Suspensión 100 mg / 5 mL",
    presentation: "Suspensión 100 mg / 5 mL",
    mgPerKgPerDay: 30,
    dosesPerDay: 3,
    mgPer5Ml: 100,
    defaultSchedule: "Dosis Estándar — Cada 8 horas con alimentos por 3 días.",
  },
  {
    id: "amoxicilina",
    label: "Amoxicilina Suspensión 250 mg / 5 mL",
    presentation: "Suspensión 250 mg / 5 mL",
    mgPerKgPerDay: 50,
    dosesPerDay: 3,
    mgPer5Ml: 250,
    defaultSchedule: "Esquema Pediátrico — Cada 8 horas por 7 días completos.",
  },
  {
    id: "cetirizina",
    label: "Cetirizina Jarabe 5 mg / 5 mL",
    presentation: "Jarabe 5 mg / 5 mL",
    mgPerKgPerDay: 0.25,
    dosesPerDay: 1,
    mgPer5Ml: 5,
    defaultSchedule: "Una toma diaria preferiblemente en la noche por 5 días.",
  },
];

const MODAL_LAB_ITEMS = [
  "Hematología Completa + Plaquetas",
  "Proteína C Reactiva (PCR) Cuantitativa",
  "Velocidad de Sedimentación Globular (VSG)",
  "Examen General de Orina (Uroanálisis)",
  "Urocultivo y Antibiograma",
  "Coproanálisis y Sangre Oculta",
  "Perfil Tiroideo (TSH, T4 Libre)",
  "Glicemia, Urea y Creatinina",
];

const MODAL_IMAGING_ITEMS = [
  "Radiografía de Tórax (PA y Lateral Pediátrica)",
  "Radiografía de Cavum Faríngeo",
  "Radiografía de Senos Paranasales",
  "Radiografía de Pelvis / Caderas (Despistaje displasia)",
  "Eco Renal y Vías Urinarias",
  "Eco Abdominal Pediátrico",
];

const MODAL_CIE10_OPTIONS = [
  { code: "Z00.1", label: "Control de salud de rutina del niño (Puericultura)" },
  { code: "J00", label: "Rinofaringitis aguda (resfriado común)" },
  { code: "J02.9", label: "Faringitis aguda, no especificada" },
  { code: "J20.9", label: "Bronquitis aguda, no especificada" },
  { code: "K59.1", label: "Diarrea de origen funcional / infecciosa leve" },
  { code: "R50.9", label: "Fiebre, no especificada" },
];

const ROLE_STORAGE_KEY = "crm_role_mode";
const THEME_STORAGE_KEY = "crm_theme_preset";
const SHEET_ID_STORAGE_KEY = "crm_spreadsheet_id";
const CLIENT_ID_STORAGE_KEY = "crm_active_client_id";

function NavVectorIcon({ name }: { name: string }) {
  const cls = "w-4 h-4 shrink-0";
  switch (name) {
    case "Métricas y Resumen":
    case "Presupuestos y Caja":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 3v18h18" />
          <path d="M7 15l4-4 4 3 5-6" />
        </svg>
      );
    case "Clientes SaaS":
    case "Médicos":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "Módulos por Cliente":
    case "Inventario Vacunas e Insumos":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case "Agenda":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case "Pacientes":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6" />
        </svg>
      );
    case "Consultas":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
      );
    case "Vacunación":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="m18 2 4 4M17 7l3-3M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5" />
          <path d="m9 11 4 4M5 19l-3 3" />
        </svg>
      );
    case "Farmacia y Órdenes":
    case "CIE10":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M8 13h8M8 17h5" />
        </svg>
      );
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
  }
}

function normalizeRole(raw: string | null | undefined): string {
  return (raw || "").trim().toLowerCase();
}

function badgeStyle(status: string): string {
  const s = status.trim().toLowerCase();
  if (
    s.includes("activo") ||
    s.includes("confirmada") ||
    s.includes("atendida") ||
    s.includes("complet") ||
    s.includes("pagad") ||
    s.includes("habilitado")
  ) {
    return "bg-emerald-100 text-emerald-800 border-emerald-200";
  }
  if (
    s.includes("vencer") ||
    s.includes("pendiente") ||
    s.includes("espera") ||
    s.includes("seguim")
  ) {
    return "bg-amber-100 text-amber-800 border-amber-200";
  }
  if (s.includes("vacun") || s.includes("control") || s.includes("emitid")) {
    return "bg-sky-100 text-sky-800 border-sky-200";
  }
  return "bg-rose-100 text-rose-800 border-rose-200";
}

function getRecordId(row: Record<string, string>, fallbackIdx: number): string {
  const idEntry = Object.entries(row).find(([k, v]) => {
    const key = k.trim().toLowerCase();
    return (
      (key === "id" ||
        key.startsWith("id ") ||
        key === "código" ||
        key === "codigo" ||
        key.startsWith("código ")) &&
      String(v || "").trim() !== ""
    );
  });
  return idEntry ? String(idEntry[1]).trim() : `REG-${fallbackIdx + 1}`;
}

function pickField(row: Record<string, string>, candidates: string[]): string {
  const entries = Object.entries(row);
  for (const cand of candidates) {
    const target = cand.toLowerCase();
    const match = entries.find(
      ([k, v]) => k.trim().toLowerCase() === target && String(v || "").trim()
    );
    if (match) return String(match[1]).trim();
  }
  for (const cand of candidates) {
    const target = cand.toLowerCase();
    const partial = entries.find(
      ([k, v]) =>
        k.trim().toLowerCase().includes(target) && String(v || "").trim()
    );
    if (partial) return String(partial[1]).trim();
  }
  return "";
}

function formatClinicalSentence(raw: string): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  return cleaned
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => {
      const s = sentence.trim();
      if (!s) return "";
      return s.charAt(0).toUpperCase() + s.slice(1);
    })
    .filter(Boolean)
    .join(" ");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface ClinicalDocumentsModalProps {
  open: boolean;
  onClose: () => void;
  patients: PatientSummaryOption[];
  consultations: ConsultationOption[];
  doctors: string[];
  defaultDoctor?: string;
  clinicHeader?: {
    clinicName: string;
    specialty: string;
    mpps: string;
    addressPhone: string;
  };
  existingDocuments?: SavedClinicalDocument[];
  onSaveDocument?: (doc: SavedClinicalDocument) => Promise<void> | void;
  initialDocType?: ClinicalDocumentType;
  initialPatientId?: string;
  initialConsultationId?: string;
  initialDiagnosisText?: string;
  initialWeightKg?: string;
}

function ClinicalDocumentsModal({
  open,
  onClose,
  patients,
  consultations,
  doctors,
  defaultDoctor,
  clinicHeader = {
    clinicName: "Unidad de Pediatría y Puericultura",
    specialty: "Pediatría Médica y Puericultura",
    mpps: "MPPS: 98.412 · CM: 14.205",
    addressPhone: "Valencia, Edo. Carabobo · Tel: (0412) 000-0000",
  },
  existingDocuments = [],
  onSaveDocument,
  initialDocType = "Récipe Médico",
  initialPatientId,
  initialConsultationId,
  initialDiagnosisText,
  initialWeightKg,
}: ClinicalDocumentsModalProps) {
  const [docType, setDocType] = useState<ClinicalDocumentType>(initialDocType);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [selectedConsultationId, setSelectedConsultationId] = useState<string>(
    "__NO_CONSULTATION__"
  );
  const [docMode, setDocMode] = useState<string>("__NEW_DOC__");
  const [doctorName, setDoctorName] = useState<string>("");

  const [diagnosisField, setDiagnosisField] = useState<string>("");
  const [weightKg, setWeightKg] = useState<string>("");
  const [allergiesText, setAllergiesText] = useState<string>("");

  const [drugId, setDrugId] = useState<string>(MODAL_PEDIATRIC_DRUGS[0].id);
  const [schedulePreset, setSchedulePreset] = useState<string>(
    "Dosis Estándar"
  );
  const [prescriptionLines, setPrescriptionLines] = useState<string[]>([]);
  const [freePrescriptionText, setFreePrescriptionText] = useState<string>("");

  const [selectedChecks, setSelectedChecks] = useState<string[]>([]);
  const [extraStudyText, setExtraStudyText] = useState<string>("");
  const [indicationsPrepText, setIndicationsPrepText] = useState<string>("");

  const [certificationText, setCertificationText] = useState<string>("");
  const [aptitudeText, setAptitudeText] = useState<string>("");
  const [observationsText, setObservationsText] = useState<string>("");

  const [pdfPageFormat, setPdfPageFormat] = useState<"letter" | "half">(
    "letter"
  );
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");

  const applyPatientAutofill = useCallback(
    (patientId: string) => {
      const patient = patients.find((p) => p.id === patientId);
      if (!patient) {
        setAllergiesText("");
        setWeightKg(initialWeightKg || "");
        return;
      }

      setAllergiesText(
        patient.allergies && patient.allergies.trim()
          ? patient.allergies.trim()
          : "Sin alergias registradas"
      );

      const matchedConsultation = consultations.find(
        (c) =>
          (c.patientId && c.patientId === patient.id) ||
          (c.patientName &&
            patient.name &&
            c.patientName.toLowerCase() === patient.name.toLowerCase())
      );

      if (matchedConsultation) {
        setSelectedConsultationId(matchedConsultation.id);
        const diagCombined = [
          matchedConsultation.cie10,
          matchedConsultation.diagnosis,
        ]
          .filter(Boolean)
          .join(" - ");
        if (diagCombined) {
          setDiagnosisField(diagCombined);
        }
        if (matchedConsultation.weightKg) {
          setWeightKg(matchedConsultation.weightKg);
        } else if (patient.weightKg) {
          setWeightKg(patient.weightKg);
        }
        if (matchedConsultation.doctor) {
          setDoctorName(matchedConsultation.doctor);
        }
      } else {
        if (patient.weightKg) {
          setWeightKg(patient.weightKg);
        } else if (initialWeightKg) {
          setWeightKg(initialWeightKg);
        }
        if (initialDiagnosisText) {
          setDiagnosisField(initialDiagnosisText);
        } else if (!diagnosisField) {
          setDiagnosisField(
            `${MODAL_CIE10_OPTIONS[0].code} - ${MODAL_CIE10_OPTIONS[0].label}`
          );
        }
      }
    },
    [patients, consultations, initialWeightKg, initialDiagnosisText, diagnosisField]
  );

  useEffect(() => {
    if (!open) return;

    setDocType(initialDocType || "Récipe Médico");
    setDocMode("__NEW_DOC__");
    setStatusMessage("");
    setPrescriptionLines([]);
    setFreePrescriptionText("");
    setSelectedChecks([]);
    setExtraStudyText("");
    setIndicationsPrepText("");
    setCertificationText("");
    setAptitudeText("");
    setObservationsText("");

    const initialDoc =
      defaultDoctor ||
      doctors[0] ||
      "Dr. Gustavo Brizuela (Pediatra Puericultor)";
    setDoctorName(initialDoc);

    if (initialPatientId) {
      setSelectedPatientId(initialPatientId);
      applyPatientAutofill(initialPatientId);
    } else {
      setSelectedPatientId("");
      setAllergiesText("");
      setWeightKg(initialWeightKg || "");
      setDiagnosisField(initialDiagnosisText || "");
    }

    if (initialConsultationId) {
      setSelectedConsultationId(initialConsultationId);
      const foundCons = consultations.find(
        (c) => c.id === initialConsultationId
      );
      if (foundCons) {
        if (foundCons.patientId) {
          setSelectedPatientId(foundCons.patientId);
          setAllergiesText(
            patients.find((p) => p.id === foundCons.patientId)?.allergies ||
              "Sin alergias registradas"
          );
        }
        const diag = [foundCons.cie10, foundCons.diagnosis]
          .filter(Boolean)
          .join(" - ");
        if (diag) setDiagnosisField(diag);
        if (foundCons.weightKg) setWeightKg(foundCons.weightKg);
      }
    } else if (!initialPatientId) {
      setSelectedConsultationId("__NO_CONSULTATION__");
    }
  }, [
    open,
    initialDocType,
    initialPatientId,
    initialConsultationId,
    initialDiagnosisText,
    initialWeightKg,
    defaultDoctor,
    doctors,
    consultations,
    patients,
    applyPatientAutofill,
  ]);

  const currentPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || null,
    [patients, selectedPatientId]
  );

  useEffect(() => {
    if (docMode === "__NEW_DOC__") return;
    const existing = existingDocuments.find((d) => d.id === docMode);
    if (!existing) return;

    setDocType(existing.docType);
    setSelectedPatientId(existing.patientId);
    setSelectedConsultationId(
      existing.consultationId || "__NO_CONSULTATION__"
    );
    if (existing.doctorName) setDoctorName(existing.doctorName);
    const diagText = [existing.cie10Code, existing.diagnosisText]
      .filter(Boolean)
      .join(" - ");
    setDiagnosisField(diagText);
    setAllergiesText(existing.allergies || "");
    setWeightKg(existing.weightKg || "");
    setFreePrescriptionText(existing.contentText || "");
    setCertificationText(existing.contentText || "");
    setObservationsText(existing.contentText || "");
  }, [docMode, existingDocuments]);

  const activeDrug = useMemo(
    () =>
      MODAL_PEDIATRIC_DRUGS.find((d) => d.id === drugId) ||
      MODAL_PEDIATRIC_DRUGS[0],
    [drugId]
  );

  const calculatedDose = useMemo(() => {
    const kg = Math.max(0, parseFloat(weightKg) || 0);
    if (kg <= 0) return null;

    const factor = schedulePreset === "Dosis Reforzada" ? 1.2 : 1;
    const totalMgDay = kg * activeDrug.mgPerKgPerDay * factor;
    const mgPerDose = totalMgDay / Math.max(1, activeDrug.dosesPerDay);
    const mlPerDose = (mgPerDose / Math.max(1, activeDrug.mgPer5Ml)) * 5;
    const hours = Math.round(24 / Math.max(1, activeDrug.dosesPerDay));

    return {
      kg,
      mgPerDose: Number(mgPerDose.toFixed(1)),
      mlPerDose: Number(mlPerDose.toFixed(1)),
      hours,
      line: `${activeDrug.label}: administrar ${mlPerDose.toFixed(
        1
      )} mL (${mgPerDose.toFixed(1)} mg) cada ${hours} horas para ${kg} kg (${schedulePreset}).`,
    };
  }, [weightKg, activeDrug, schedulePreset]);

  const handleAddDoseToPrescription = () => {
    if (!calculatedDose) return;
    setPrescriptionLines((prev) => [...prev, calculatedDose.line]);
    setFreePrescriptionText((prev) =>
      prev ? `${prev}\n${calculatedDose.line}` : calculatedDose.line
    );
  };

  const toggleChecklistItem = (item: string) => {
    setSelectedChecks((prev) => {
      const next = prev.includes(item)
        ? prev.filter((x) => x !== item)
        : [...prev, item];
      if (!indicationsPrepText.trim() && next.length > 0) {
        setIndicationsPrepText(
          "Presentarse con ayuno o indicaciones previas según el estudio solicitado y traer resultados anteriores."
        );
      }
      return next;
    });
  };

  const composedContentText = useMemo(() => {
    if (docType === "Récipe Médico") {
      if (freePrescriptionText.trim()) {
        return freePrescriptionText.trim();
      }
      if (prescriptionLines.length > 0) {
        return prescriptionLines.join("\n");
      }
      if (calculatedDose) {
        return calculatedDose.line;
      }
      return "";
    }

    if (docType === "Orden de Laboratorio" || docType === "Estudios / Eco / Rx") {
      const chunks: string[] = [];
      if (selectedChecks.length > 0) {
        chunks.push(selectedChecks.map((item) => `• ${item}`).join("\n"));
      }
      if (extraStudyText.trim()) {
        chunks.push(
          `Estudio adicional: ${formatClinicalSentence(extraStudyText)}`
        );
      }
      if (indicationsPrepText.trim()) {
        chunks.push(
          `Indicaciones / Preparación: ${formatClinicalSentence(
            indicationsPrepText
          )}`
        );
      }
      return chunks.join("\n\n");
    }

    if (docType === "Constancia Niño Sano") {
      return [
        certificationText.trim()
          ? formatClinicalSentence(certificationText)
          : "",
        aptitudeText.trim()
          ? `Aptitud / Recomendaciones: ${formatClinicalSentence(aptitudeText)}`
          : "",
        observationsText.trim()
          ? `Observaciones: ${formatClinicalSentence(observationsText)}`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    }

    if (docType === "Justificativo / Reposo") {
      return [
        certificationText.trim()
          ? formatClinicalSentence(certificationText)
          : "",
        aptitudeText.trim()
          ? `Indicaciones: ${formatClinicalSentence(aptitudeText)}`
          : "",
        observationsText.trim()
          ? `Reposo / Signos de alarma: ${formatClinicalSentence(
              observationsText
            )}`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    }

    return [
      certificationText.trim()
        ? formatClinicalSentence(certificationText)
        : "",
      aptitudeText.trim()
        ? `Conducta / Plan: ${formatClinicalSentence(aptitudeText)}`
        : "",
      observationsText.trim()
        ? `Observaciones: ${formatClinicalSentence(observationsText)}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }, [
    docType,
    freePrescriptionText,
    prescriptionLines,
    calculatedDose,
    selectedChecks,
    extraStudyText,
    indicationsPrepText,
    certificationText,
    aptitudeText,
    observationsText,
  ]);

  const docCode = useMemo(() => {
    if (docMode !== "__NEW_DOC__") return docMode;
    const prefix = docType
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase();
    return `${prefix}-${Date.now().toString().slice(-6)}`;
  }, [docMode, docType]);

  const handleSaveDocument = async () => {
    if (!currentPatient) {
      setStatusMessage("Selecciona un paciente en la lista desplegable.");
      return;
    }

    setSaving(true);
    setStatusMessage("");

    const diagParts = diagnosisField.split(" - ");
    const parsedCie = diagParts.length > 1 ? diagParts[0].trim() : "Z00.1";
    const parsedDiagText =
      diagParts.length > 1
        ? diagParts.slice(1).join(" - ").trim()
        : diagnosisField.trim() || "Evaluación clínica pediátrica";

    const payload: SavedClinicalDocument = {
      id: docCode,
      docType,
      patientId: currentPatient.id,
      patientName: currentPatient.name,
      consultationId:
        selectedConsultationId === "__NO_CONSULTATION__"
          ? ""
          : selectedConsultationId,
      doctorName: doctorName.trim() || "Médico Tratante",
      cie10Code: parsedCie,
      diagnosisText: parsedDiagText,
      allergies: allergiesText.trim() || "Sin alergias registradas",
      weightKg: String(weightKg || ""),
      contentText: composedContentText,
      createdAt: new Date().toLocaleString("es-VE"),
    };

    try {
      if (onSaveDocument) {
        await onSaveDocument(payload);
      }
      setStatusMessage(
        `Orden "${docType}" (${payload.id}) registrada y enviada a Farmacia y Órdenes.`
      );
    } catch {
      setStatusMessage("No se pudo guardar el documento.");
    } finally {
      setSaving(false);
    }
  };

  const handlePrintPdf = () => {
    const printWin = window.open("", "_blank", "width=850,height=950");
    if (!printWin) {
      setStatusMessage(
        "Permite las ventanas emergentes en tu navegador para generar el PDF."
      );
      return;
    }

    const isHalf = pdfPageFormat === "half";
    const pageCssSize = isHalf ? "5.5in 8.5in" : "letter";

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(docType)} - ${escapeHtml(docCode)}</title>
  <style>
    @page { size: ${pageCssSize}; margin: 12mm; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      font-size: ${isHalf ? "11px" : "13px"};
      line-height: 1.5;
    }
    .header {
      background: #0f172a;
      color: #ffffff;
      padding: ${isHalf ? "12px 14px" : "16px 18px"};
      border-radius: 8px;
    }
    .header h1 { margin: 0; font-size: ${isHalf ? "15px" : "18px"}; }
    .header p { margin: 3px 0 0; font-size: ${isHalf ? "10px" : "11px"}; color: #cbd5e1; }
    .doc-title {
      margin: 14px 0 8px;
      font-size: ${isHalf ? "14px" : "16px"};
      font-weight: bold;
      border-bottom: 2px solid #0284c7;
      padding-bottom: 4px;
    }
    .patient-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 10px;
    }
    .allergy-box {
      background: #fef2f2;
      border: 1px solid #fca5a5;
      color: #991b1b;
      font-weight: bold;
      border-radius: 8px;
      padding: 8px 12px;
      margin-bottom: 14px;
    }
    .content-box {
      min-height: ${isHalf ? "180px" : "280px"};
      white-space: pre-line;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px;
    }
    .footer {
      margin-top: 28px;
      border-top: 1px solid #94a3b8;
      padding-top: 10px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 11px;
    }
    .sign {
      width: 220px;
      border-top: 1px solid #0f172a;
      text-align: center;
      padding-top: 4px;
      font-weight: bold;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>${escapeHtml(clinicHeader.clinicName)}</h1>
    <p>${escapeHtml(clinicHeader.specialty)} · ${escapeHtml(clinicHeader.mpps)}</p>
    <p>${escapeHtml(clinicHeader.addressPhone)}</p>
  </div>

  <div class="doc-title">${escapeHtml(docType)}</div>

  <div class="patient-box">
    <div><strong>Paciente:</strong> ${escapeHtml(
      currentPatient?.name || "Paciente seleccionado"
    )} &nbsp;|&nbsp; <strong>Edad:</strong> ${escapeHtml(
      currentPatient?.age || "—"
    )} &nbsp;|&nbsp; <strong>Peso:</strong> ${escapeHtml(weightKg || "—")} kg</div>
    <div><strong>Representante:</strong> ${escapeHtml(
      currentPatient?.representative || "—"
    )}</div>
    <div><strong>Diagnóstico:</strong> ${escapeHtml(diagnosisField || "—")}</div>
  </div>

  <div class="allergy-box">
    ALERGIAS: ${escapeHtml(
      (allergiesText || "Sin alergias registradas").toUpperCase()
    )}
  </div>

  <div class="content-box">${escapeHtml(
    composedContentText || "Sin indicaciones registradas."
  )}</div>

  <div class="footer">
    <div>
      <div><strong>Código:</strong> ${escapeHtml(docCode)}</div>
      <div><strong>Fecha:</strong> ${escapeHtml(
        new Date().toLocaleDateString("es-VE")
      )}</div>
    </div>
    <div class="sign">
      ${escapeHtml(doctorName || "Médico Tratante")}<br/>
      <span style="font-weight:normal;font-size:10px;">Firma y Sello del Médico</span>
    </div>
  </div>

  <script>
    window.onload = function () {
      window.print();
    };
  </script>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

  if (!open) return null;

  const docIcon =
    docType === "Récipe Médico"
      ? "💊"
      : docType === "Orden de Laboratorio"
      ? "🧪"
      : docType === "Estudios / Eco / Rx"
      ? "🩻"
      : "👶";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 md:p-6 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden my-auto">
        <div className="px-6 pt-5 pb-3 flex items-center justify-between gap-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <span className="text-xl leading-none">{docIcon}</span>
            <h2 className="text-lg font-bold text-slate-900">{docType}</h2>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={docType}
              onChange={(e) =>
                setDocType(e.target.value as ClinicalDocumentType)
              }
              aria-label="Tipo de orden o documento"
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
            >
              {MODAL_DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4 max-h-[76vh] overflow-y-auto text-xs">
          {!currentPatient ? (
            <div className="rounded-lg bg-sky-50 border border-sky-200 px-4 py-3 text-sky-700 font-medium">
              Seleccione un paciente para cargar su ficha clínica...
            </div>
          ) : (
            <div className="rounded-lg bg-sky-50 border border-sky-200 px-4 py-3 text-sky-950 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-bold">{currentPatient.name}</span> ·{" "}
                <span>Edad: {currentPatient.age || "—"}</span> ·{" "}
                <span>Representante: {currentPatient.representative || "—"}</span>
              </div>
              <span className="rounded-md bg-rose-100 border border-rose-200 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                Alergias: {allergiesText || "Sin alergias registradas"}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Paciente
              </label>
              <select
                value={selectedPatientId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedPatientId(nextId);
                  applyPatientAutofill(nextId);
                }}
                className="w-full rounded-lg border-2 border-sky-500 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none"
              >
                <option value="">-- Seleccionar paciente --</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Consulta vinculada (ID)
              </label>
              <select
                value={selectedConsultationId}
                onChange={(e) => {
                  const nextConsId = e.target.value;
                  setSelectedConsultationId(nextConsId);
                  const found = consultations.find((c) => c.id === nextConsId);
                  if (found) {
                    const diag = [found.cie10, found.diagnosis]
                      .filter(Boolean)
                      .join(" - ");
                    if (diag) setDiagnosisField(diag);
                    if (found.weightKg) setWeightKg(found.weightKg);
                    if (found.doctor) setDoctorName(found.doctor);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none"
              >
                <option value="__NO_CONSULTATION__">
                  -- Sin consulta vinculada --
                </option>
                {consultations.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} {c.patientName ? `· ${c.patientName}` : ""}{" "}
                    {c.cie10 ? `(${c.cie10})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Documento a crear o editar
              </label>
              <select
                value={docMode}
                onChange={(e) => setDocMode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none"
              >
                <option value="__NEW_DOC__">
                  + Nuevo documento (crear fila nueva)
                </option>
                {existingDocuments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id} — {d.docType} ({d.patientName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Médico Tratante
              </label>
              <select
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none"
              >
                {doctors.length > 0 ? (
                  doctors.map((doc) => (
                    <option key={doc} value={doc}>
                      {doc}
                    </option>
                  ))
                ) : (
                  <option value={doctorName || "Médico Tratante"}>
                    {doctorName || "Médico Tratante"}
                  </option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Diagnóstico (CIE-10 / Descripción)
            </label>
            <input
              type="text"
              list="cie10-autofill-options"
              value={diagnosisField}
              onChange={(e) => setDiagnosisField(e.target.value)}
              placeholder="Ej. Z00.1 - Control de salud de rutina del niño (Puericultura)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none"
            />
            <datalist id="cie10-autofill-options">
              {MODAL_CIE10_OPTIONS.map((opt) => (
                <option key={opt.code} value={`${opt.code} - ${opt.label}`} />
              ))}
            </datalist>
          </div>

          {docType === "Récipe Médico" && (
            <>
              <div className="rounded-xl border border-slate-200 border-l-4 border-l-sky-600 bg-slate-50/70 p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-5">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Fármaco y Presentación Pediátrica
                    </label>
                    <select
                      value={drugId}
                      onChange={(e) => setDrugId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                    >
                      {MODAL_PEDIATRIC_DRUGS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Esquema / Pauta Estándar
                    </label>
                    <select
                      value={schedulePreset}
                      onChange={(e) => setSchedulePreset(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                    >
                      <option value="Dosis Estándar">Dosis Estándar</option>
                      <option value="Dosis Reforzada">Dosis Reforzada</option>
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Peso (kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.5"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      placeholder="kg"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 placeholder-slate-400"
                    />
                  </div>
                </div>

                <div className="rounded-lg bg-emerald-50/90 border border-emerald-200 px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-emerald-800 font-medium">
                    {calculatedDose
                      ? `Dosis calculada: ${calculatedDose.mlPerDose} mL (${calculatedDose.mgPerDose} mg) cada ${calculatedDose.hours} h para ${calculatedDose.kg} kg.`
                      : "Ingrese peso (kg) para calcular dosis."}
                  </span>

                  <button
                    type="button"
                    disabled={!calculatedDose}
                    onClick={handleAddDoseToPrescription}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      calculatedDose
                        ? "bg-sky-600 text-white hover:bg-sky-700"
                        : "bg-slate-400 text-white cursor-not-allowed"
                    }`}
                  >
                    + Agregar
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Medicamentos / Tratamiento que se le está enviando
                </label>
                <textarea
                  rows={4}
                  value={freePrescriptionText}
                  onChange={(e) => setFreePrescriptionText(e.target.value)}
                  placeholder="Los medicamentos agregados aparecerán aquí o puede escribir libremente..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>
            </>
          )}

          {(docType === "Orden de Laboratorio" ||
            docType === "Estudios / Eco / Rx") && (
            <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {docType === "Orden de Laboratorio"
                    ? "Seleccionar Exámenes"
                    : "Seleccionar Estudios"}
                </label>
                <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-300 bg-white divide-y divide-slate-100">
                  {(docType === "Orden de Laboratorio"
                    ? MODAL_LAB_ITEMS
                    : MODAL_IMAGING_ITEMS
                  ).map((item) => (
                    <label
                      key={item}
                      className="flex items-center gap-2.5 px-3.5 py-2 cursor-pointer hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedChecks.includes(item)}
                        onChange={() => toggleChecklistItem(item)}
                        className="h-3.5 w-3.5 rounded border-slate-300"
                      />
                      <span className="text-slate-800">{item}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Otro examen o estudio adicional (opcional)
                </label>
                <input
                  type="text"
                  value={extraStudyText}
                  onChange={(e) => setExtraStudyText(e.target.value)}
                  placeholder="Otro examen o estudio adicional (opcional)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Indicaciones / Preparación
                </label>
                <textarea
                  rows={2}
                  value={indicationsPrepText}
                  onChange={(e) => setIndicationsPrepText(e.target.value)}
                  placeholder="Indicación clara de cómo tomar el tratamiento o preparación..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>
            </>
          )}

          {(docType === "Constancia Niño Sano" ||
            docType === "Justificativo / Reposo" ||
            docType === "Informe Médico") && (
            <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {docType === "Constancia Niño Sano"
                    ? "Certificación de Control de Niño Sano / Puericultura"
                    : docType === "Justificativo / Reposo"
                    ? "Motivo de Justificativo / Reposo Médico"
                    : "Resumen Clínico y Hallazgos"}
                </label>
                <textarea
                  rows={3}
                  value={certificationText}
                  onChange={(e) => setCertificationText(e.target.value)}
                  placeholder="Los medicamentos agregados aparecerán aquí o puede escribir libremente..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {docType === "Constancia Niño Sano"
                    ? "Aptitud Escolar / Guardería y Recomendaciones"
                    : "Indicaciones / Conducta"}
                </label>
                <textarea
                  rows={2}
                  value={aptitudeText}
                  onChange={(e) => setAptitudeText(e.target.value)}
                  placeholder="Indicación clara de cómo tomar el tratamiento o preparación..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Observaciones / Reposo / Signos de alarma
                </label>
                <textarea
                  rows={2}
                  value={observationsText}
                  onChange={(e) => setObservationsText(e.target.value)}
                  placeholder="Días de reposo, signos de alarma o recomendaciones adicionales..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>
            </>
          )}

          {statusMessage && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900">
              {statusMessage}
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <select
              value={pdfPageFormat}
              onChange={(e) =>
                setPdfPageFormat(e.target.value as "letter" | "half")
              }
              aria-label="Tamaño de página PDF"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700"
            >
              <option value="letter">PDF Carta</option>
              <option value="half">PDF Media Carta</option>
            </select>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-100"
            >
              Exportar PDF
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveDocument()}
              className="rounded-lg bg-sky-600 px-4 py-1.5 font-bold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              {saving ? "Guardando..." : "Guardar Orden"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  const [role, setRole] = useState<string>("propietario");
  const [roleReady, setRoleReady] = useState<boolean>(false);
  const [themeId, setThemeId] = useState<ThemePresetId>("zafiro_suave");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [spreadsheetId, setSpreadsheetId] = useState<string>(
    DEFAULT_SPREADSHEET_ID
  );

  const [ownerMenu, setOwnerMenu] =
    useState<OwnerMenuKey>("Métricas y Resumen");
  const [clients, setClients] =
    useState<SaasClientAccount[]>(INITIAL_SAAS_CLIENTS);
  const [selectedClientId, setSelectedClientId] = useState<string>(
    INITIAL_SAAS_CLIENTS[0].id
  );
  const [selectedModuleId, setSelectedModuleId] = useState<string>("MOD-2");

  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [clientName, setClientName] = useState<string>("");
  const [ownerName, setOwnerName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [selectedFormModuleId, setSelectedFormModuleId] =
    useState<string>("MOD-2");
  const [status, setStatus] =
    useState<SaasClientAccount["status"]>("Activo");
  const [dueDate, setDueDate] = useState<string>("15/01/2027");
  const [userLimit, setUserLimit] = useState<number>(3);

  const [newUserName, setNewUserName] = useState<string>("");
  const [newUsername, setNewUsername] = useState<string>("");
  const [newUserRole, setNewUserRole] = useState<string>("Médico");
  const [passwordTargetUserId, setPasswordTargetUserId] = useState<string>(
    INITIAL_SAAS_CLIENTS[0].users[0]?.id || ""
  );
  const [nextPasswordValue, setNextPasswordValue] = useState<string>("");
  const [actionFeedback, setActionFeedback] = useState<string>("");

  const [clinicalTab, setClinicalTab] = useState<string>("Agenda");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [records, setRecords] = useState<Record<string, string>[]>([]);
  const [patientOptions, setPatientOptions] = useState<PatientSummaryOption[]>(
    []
  );
  const [consultationOptions, setConsultationOptions] = useState<
    ConsultationOption[]
  >([]);
  const [doctorOptions, setDoctorOptions] = useState<string[]>([
    "Dr. Gustavo Brizuela (Pediatra Puericultor)",
    "Dra. Valentina Rojas",
    "Dr. Carlos Rivas",
  ]);
  const [savedDocuments, setSavedDocuments] = useState<SavedClinicalDocument[]>(
    []
  );

  const [loadingSheet, setLoadingSheet] = useState<boolean>(false);
  const [sheetError, setSheetError] = useState<string>("");

  const [recordModalOpen, setRecordModalOpen] = useState<boolean>(false);
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [submittingRecord, setSubmittingRecord] = useState<boolean>(false);

  const [docsModalOpen, setDocsModalOpen] = useState<boolean>(false);
  const [docsInitialType, setDocsInitialType] =
    useState<ClinicalDocumentType>("Récipe Médico");
  const [docsInitialPatientId, setDocsInitialPatientId] = useState<
    string | undefined
  >(undefined);
  const [docsInitialConsultationId, setDocsInitialConsultationId] = useState<
    string | undefined
  >(undefined);
  const [docsInitialDiagnosisText, setDocsInitialDiagnosisText] = useState<
    string | undefined
  >(undefined);
  const [docsInitialWeightKg, setDocsInitialWeightKg] = useState<
    string | undefined
  >(undefined);

  const isOwner = normalizeRole(role) === "propietario";
  const theme = THEME_PRESETS[themeId] || THEME_PRESETS.zafiro_suave;

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || clients[0],
    [clients, selectedClientId]
  );

  const selectedModule = useMemo(
    () =>
      SAAS_MODULES.find((m) => m.id === selectedModuleId) || SAAS_MODULES[1],
    [selectedModuleId]
  );

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qRole = params.get("rol") || params.get("role");
      const savedRole =
        qRole ||
        window.localStorage.getItem(ROLE_STORAGE_KEY) ||
        window.sessionStorage.getItem(ROLE_STORAGE_KEY);
      if (savedRole && savedRole.trim()) {
        setRole(savedRole.trim());
      }

      const savedTheme = window.localStorage.getItem(
        THEME_STORAGE_KEY
      ) as ThemePresetId | null;
      if (savedTheme && savedTheme in THEME_PRESETS) {
        setThemeId(savedTheme);
      }

      const savedSheetId = window.localStorage.getItem(SHEET_ID_STORAGE_KEY);
      if (savedSheetId && savedSheetId.trim()) {
        setSpreadsheetId(savedSheetId.trim());
      }

      const savedClientId = window.localStorage.getItem(CLIENT_ID_STORAGE_KEY);
      if (savedClientId && savedClientId.trim()) {
        setSelectedClientId(savedClientId.trim());
      }
    } catch {
      // Sin acceso a storage
    } finally {
      setRoleReady(true);
    }
  }, []);

  const persistRole = useCallback((nextRole: string) => {
    const clean = nextRole.trim() || "cliente";
    setRole(clean);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, clean);
      window.sessionStorage.setItem(ROLE_STORAGE_KEY, clean);
    } catch {
      // Sin acceso a storage
    }
  }, []);

  const persistTheme = useCallback((nextTheme: ThemePresetId) => {
    setThemeId(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Sin acceso a storage
    }
  }, []);

  const persistSpreadsheetId = useCallback((nextId: string) => {
    const clean = nextId.trim() || DEFAULT_SPREADSHEET_ID;
    setSpreadsheetId(clean);
    try {
      window.localStorage.setItem(SHEET_ID_STORAGE_KEY, clean);
    } catch {
      // Sin acceso a storage
    }
  }, []);

  const persistSelectedClient = useCallback(
    (nextClientId: string) => {
      setSelectedClientId(nextClientId);
      const acc = clients.find((c) => c.id === nextClientId);
      if (acc?.spreadsheetId) {
        setSpreadsheetId(acc.spreadsheetId);
      }
      try {
        window.localStorage.setItem(CLIENT_ID_STORAGE_KEY, nextClientId);
      } catch {
        // Sin acceso a storage
      }
    },
    [clients]
  );

  const loadClinicalSheet = useCallback(
    async (tabName: string, signal?: AbortSignal) => {
      if (tabName === "Configuracion") {
        setLoadingSheet(false);
        setSheetError("");
        return;
      }

      setLoadingSheet(true);
      setSheetError("");

      try {
        const activeSheetId =
          spreadsheetId.trim() ||
          selectedClient?.spreadsheetId ||
          DEFAULT_SPREADSHEET_ID;

        const res = await fetch(
          `/api/sheets?sheet=${encodeURIComponent(
            tabName
          )}&spreadsheetId=${encodeURIComponent(activeSheetId)}`,
          { signal, cache: "no-store" }
        );
        const data: SheetsApiResponse = await res.json();
        if (!res.ok || data.error) {
          throw new Error(
            data.error || `No se pudo cargar la hoja "${tabName}".`
          );
        }

        const rawRecords = Array.isArray(data.records) ? data.records : [];
        const inferredHeaders =
          Array.isArray(data.headers) && data.headers.length > 0
            ? data.headers
            : rawRecords.length > 0
            ? Object.keys(rawRecords[0])
            : DEFAULT_MODULE_FIELDS[tabName] || [];

        setHeaders(inferredHeaders);
        setRecords(rawRecords);

        if (tabName === "Pacientes") {
          setPatientOptions(
            rawRecords.map((r, i) => {
              const firstName = pickField(r, [
                "Nombre",
                "Paciente",
                "Nombre del Paciente",
              ]);
              const lastName = pickField(r, ["Apellido", "Apellidos"]);
              const fullName = [firstName, lastName]
                .filter(Boolean)
                .join(" ")
                .trim();

              return {
                id: getRecordId(r, i),
                name: fullName || `Paciente #${i + 1}`,
                age: pickField(r, ["Edad"]),
                representative: pickField(r, [
                  "Representante",
                  "Madre",
                  "Padre",
                  "Tutor",
                ]),
                allergies: pickField(r, ["Alergias", "Alergia"]),
                weightKg: pickField(r, ["Peso (kg)", "Peso"]),
              };
            })
          );
        }

        if (tabName === "Consultas") {
          setConsultationOptions(
            rawRecords.map((r, i) => {
              const firstName = pickField(r, ["Paciente", "Nombre"]);
              const lastName = pickField(r, ["Apellido", "Apellidos"]);
              return {
                id: getRecordId(r, i),
                patientId: pickField(r, ["ID Paciente", "Paciente ID"]),
                patientName: [firstName, lastName].filter(Boolean).join(" "),
                date: pickField(r, ["Fecha"]),
                cie10: pickField(r, ["CIE10", "CIE-10", "Código CIE10"]),
                diagnosis: pickField(r, [
                  "Diagnóstico",
                  "Diagnostico",
                  "Descripción",
                ]),
                weightKg: pickField(r, ["Peso (kg)", "Peso"]),
                doctor: pickField(r, ["Médico", "Medico"]),
              };
            })
          );
        }

        if (tabName === "Médicos") {
          const names = rawRecords
            .map((r) =>
              pickField(r, ["Médico", "Medico", "Nombre", "Nombre Completo"])
            )
            .filter(Boolean);
          if (names.length > 0) {
            setDoctorOptions(Array.from(new Set(names)));
          }
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setSheetError(
          err instanceof Error
            ? err.message
            : "Error al consultar /api/sheets."
        );
        setHeaders(DEFAULT_MODULE_FIELDS[tabName] || []);
        setRecords([]);
      } finally {
        setLoadingSheet(false);
      }
    },
    [spreadsheetId, selectedClient]
  );

  useEffect(() => {
    if (!roleReady || isOwner) return;
    const controller = new AbortController();
    void loadClinicalSheet(clinicalTab, controller.signal);
    return () => controller.abort();
  }, [roleReady, isOwner, clinicalTab, loadClinicalSheet]);

  const effectiveHeaders = useMemo(() => {
    const defaults = DEFAULT_MODULE_FIELDS[clinicalTab] || [
      "ID",
      "Paciente",
      "Estado",
    ];
    if (headers.length === 0) return defaults;
    return headers;
  }, [headers, clinicalTab]);

  const editableColumns = useMemo(() => {
    const baseCols =
      headers.length > 0
        ? headers
        : DEFAULT_MODULE_FIELDS[clinicalTab] || ["ID", "Paciente", "Estado"];
    return baseCols.filter((col, idx) => {
      const k = col.trim().toLowerCase();
      return !(idx === 0 && (k === "id" || k.startsWith("id ")));
    });
  }, [headers, clinicalTab]);

  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return records;
    return records.filter((row) =>
      Object.values(row).some((val) =>
        String(val ?? "")
          .toLowerCase()
          .includes(q)
      )
    );
  }, [records, searchTerm]);

  const openCreateModal = () => {
    setEditingRowId(null);
    const initial: Record<string, string> = {};
    editableColumns.forEach((col) => {
      initial[col] = "";
    });
    setFormValues(initial);
    setRecordModalOpen(true);
  };

  const openEditModal = (row: Record<string, string>, idx: number) => {
    const rowId = getRecordId(row, idx);
    setEditingRowId(rowId);
    const initial: Record<string, string> = {};
    editableColumns.forEach((col) => {
      initial[col] = String(row[col] ?? "");
    });
    setFormValues(initial);
    setRecordModalOpen(true);
  };

  const handleSubmitRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!EDITABLE_MODULES.has(clinicalTab)) return;

    setSubmittingRecord(true);
    setActionFeedback("");

    try {
      const isEditing = Boolean(editingRowId);
      const idCol =
        effectiveHeaders.find((h) => {
          const k = h.trim().toLowerCase();
          return k === "id" || k.startsWith("id ");
        }) ||
        effectiveHeaders[0] ||
        "ID";

      const payload: Record<string, string> = { ...formValues };
      if (isEditing && editingRowId) {
        payload[idCol] = editingRowId;
      }

      const activeSheetId =
        spreadsheetId.trim() ||
        selectedClient?.spreadsheetId ||
        DEFAULT_SPREADSHEET_ID;

      const res = await fetch("/api/sheets", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: clinicalTab,
          spreadsheetId: activeSheetId,
          id: isEditing ? editingRowId : undefined,
          record: payload,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(
          data.error || "No se pudo guardar el registro en Google Sheets."
        );
      }

      setRecordModalOpen(false);
      setEditingRowId(null);
      setActionFeedback(
        isEditing
          ? `Registro "${data.id}" actualizado en ${clinicalTab}.`
          : `Nuevo registro "${data.id}" guardado en ${clinicalTab}.`
      );
      await loadClinicalSheet(clinicalTab);
    } catch (err: unknown) {
      setActionFeedback(
        err instanceof Error
          ? err.message
          : "Error al guardar en Google Sheets."
      );
    } finally {
      setSubmittingRecord(false);
    }
  };

  const handleSaveClinicalDoc = async (doc: SavedClinicalDocument) => {
    setSavedDocuments((prev) => [
      doc,
      ...prev.filter((item) => item.id !== doc.id),
    ]);

    const nameParts = doc.patientName.trim().split(/\s+/);
    const firstName = nameParts[0] || doc.patientName;
    const lastName = nameParts.slice(1).join(" ");

    const respaldoRow: Record<string, string> = {
      "ID Orden": doc.id,
      ID: doc.id,
      Fecha: doc.createdAt,
      Paciente: firstName,
      Apellido: lastName,
      Tipo: doc.docType,
      CIE10: doc.cie10Code,
      "Posología / Indicaciones": doc.contentText,
      Médico: doc.doctorName,
      Estado: "Emitido",
    };

    if (clinicalTab === "Farmacia y Órdenes") {
      setRecords((prev) => [respaldoRow, ...prev]);
    }

    try {
      const activeSheetId =
        spreadsheetId.trim() ||
        selectedClient?.spreadsheetId ||
        DEFAULT_SPREADSHEET_ID;

      await fetch("/api/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Farmacia y Órdenes",
          spreadsheetId: activeSheetId,
          record: respaldoRow,
        }),
      });

      if (clinicalTab === "Farmacia y Órdenes") {
        await loadClinicalSheet("Farmacia y Órdenes");
      }
    } catch {
      // Mantiene el respaldo en sesión
    }
  };

  const resetClientForm = () => {
    setEditingClientId(null);
    setClientName("");
    setOwnerName("");
    setEmail("");
    setSelectedFormModuleId("MOD-2");
    setStatus("Activo");
    setDueDate("15/01/2027");
    setUserLimit(3);
  };

  const openEditClient = (acc: SaasClientAccount) => {
    const firstMod =
      SAAS_MODULES.find((m) => m.name === acc.planName) || SAAS_MODULES[1];
    setEditingClientId(acc.id);
    setClientName(acc.clientName);
    setOwnerName(acc.ownerName);
    setEmail(acc.email);
    setSelectedFormModuleId(firstMod.id);
    setStatus(acc.status);
    setDueDate(acc.dueDate);
    setUserLimit(acc.userLimit);
    setOwnerMenu("Clientes SaaS");
    setActionFeedback("");
  };

  const handleSaveSaasClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) return;

    const modSpec =
      SAAS_MODULES.find((m) => m.id === selectedFormModuleId) ||
      SAAS_MODULES[1];
    const cleanLimit = Math.max(1, Math.min(5, Number(userLimit) || 1));

    if (editingClientId) {
      setClients((prev) =>
        prev.map((acc) =>
          acc.id === editingClientId
            ? {
                ...acc,
                clientName: clientName.trim(),
                ownerName: ownerName.trim() || "Titular de cuenta",
                email: email.trim() || "acceso@cliente.com",
                planName: modSpec.name,
                monthlyPriceUsd: modSpec.priceUsd,
                status,
                dueDate: dueDate.trim() || acc.dueDate,
                userLimit: cleanLimit,
              }
            : acc
        )
      );
      setActionFeedback(
        `Cliente "${clientName.trim()}" y su módulo (${modSpec.name}) actualizados.`
      );
    } else {
      const created: SaasClientAccount = {
        id: `CTA-00${clients.length + 1}`,
        clientName: clientName.trim(),
        ownerName: ownerName.trim() || "Titular de cuenta",
        email: email.trim() || "acceso@cliente.com",
        spreadsheetId: DEFAULT_SPREADSHEET_ID,
        planName: modSpec.name,
        monthlyPriceUsd: modSpec.priceUsd,
        status,
        dueDate: dueDate.trim() || "15/01/2027",
        moduleIds: ["MOD-1", "MOD-2", "MOD-3"],
        userLimit: cleanLimit,
        users: [
          {
            id: `USR-${Date.now()}`,
            name: ownerName.trim() || clientName.trim(),
            username: `${clientName
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9]/g, "")
              .slice(0, 10)}.admin`,
            roleLabel: "Administrador Cliente",
            active: true,
          },
        ],
      };
      setClients((prev) => [created, ...prev]);
      persistSelectedClient(created.id);
      setPasswordTargetUserId(created.users[0].id);
      setActionFeedback(
        `Cliente "${created.clientName}" creado con ${modSpec.name} ($${modSpec.priceUsd}/mes).`
      );
    }

    resetClientForm();
  };

  const handleEnterClientModule = (acc: SaasClientAccount) => {
    const matchedMod =
      SAAS_MODULES.find((m) => m.name === acc.planName) || SAAS_MODULES[1];
    persistSelectedClient(acc.id);
    setSelectedModuleId(matchedMod.id);
    if (acc.users[0]) setPasswordTargetUserId(acc.users[0].id);
    setOwnerMenu("Módulos por Cliente");
    setActionFeedback("");
  };

  const handleCreateUserForClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    if (selectedClient.users.length >= selectedClient.userLimit) {
      setActionFeedback(
        `Este cliente ya alcanzó su límite de ${selectedClient.userLimit} usuarios registrados.`
      );
      return;
    }
    if (!newUserName.trim() || !newUsername.trim()) return;

    const newUser: RegisteredClientUser = {
      id: `USR-${Date.now()}`,
      name: newUserName.trim(),
      username: newUsername.trim().toLowerCase(),
      roleLabel: newUserRole,
      active: true,
    };

    setClients((prev) =>
      prev.map((acc) =>
        acc.id === selectedClient.id
          ? { ...acc, users: [...acc.users, newUser] }
          : acc
      )
    );
    setPasswordTargetUserId(newUser.id);
    setNewUserName("");
    setNewUsername("");
    setActionFeedback(
      `Usuario "${newUser.username}" creado para ${selectedClient.clientName}.`
    );
  };

  const handleChangeUserPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    if (!nextPasswordValue.trim() || nextPasswordValue.trim().length < 4) {
      setActionFeedback("Ingresa una nueva clave de al menos 4 caracteres.");
      return;
    }
    const target = selectedClient.users.find(
      (u) => u.id === passwordTargetUserId
    );
    setNextPasswordValue("");
    setActionFeedback(
      `Clave actualizada para el usuario "${
        target?.username || passwordTargetUserId
      }" en ${selectedClient.clientName}.`
    );
  };

  const toggleNavigationMenu = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileMenuOpen((prev) => !prev);
    } else {
      setSidebarOpen((prev) => !prev);
    }
  };

  const activeCount = clients.filter((c) => c.status === "Activo").length;
  const dueSoonOrSuspendedCount = clients.filter(
    (c) => c.status !== "Activo"
  ).length;
  const totalMrr = clients
    .filter((c) => c.status !== "Suspendido")
    .reduce((sum, c) => sum + c.monthlyPriceUsd, 0);
  const totalRegisteredUsers = clients.reduce(
    (sum, c) => sum + c.users.length,
    0
  );

  const inputBaseClass = `w-full rounded-lg border px-3 py-2 text-xs outline-none ${
    theme.borderClass
  } ${
    theme.isDark
      ? "bg-slate-800 text-slate-100 placeholder-slate-400"
      : "bg-slate-50 text-slate-900 placeholder-slate-400"
  }`;

  const OWNER_MENU_ITEMS_LIST: {
    key: OwnerMenuKey;
    label: string;
  }[] = [
    { key: "Métricas y Resumen", label: "Métricas y Resumen" },
    { key: "Clientes SaaS", label: "Clientes SaaS" },
    { key: "Módulos por Cliente", label: "Módulos por Cliente" },
  ];

  const renderHamburgerButton = (insideSidebar = false) => (
    <button
      type="button"
      onClick={toggleNavigationMenu}
      style={
        insideSidebar
          ? { color: theme.sidebarText }
          : undefined
      }
      className={
        insideSidebar
          ? "rounded-lg p-2 hover:bg-white/10 transition shrink-0"
          : `h-10 w-10 rounded-xl border ${theme.borderClass} flex items-center justify-center transition hover:opacity-80`
      }
      title={sidebarOpen ? "Ocultar menú lateral" : "Mostrar menú lateral"}
      aria-label="Alternar menú de navegación"
    >
      <svg
        className="w-5 h-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <line x1="3" y1="6" x2="21" y2="6" />
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="3" y1="18" x2="21" y2="18" />
      </svg>
    </button>
  );

  const renderSidebar = (isMobileDrawer: boolean) => {
    if (!isMobileDrawer && !sidebarOpen) return null;

    const items = isOwner
      ? OWNER_MENU_ITEMS_LIST
      : CLINICAL_NAV.map((n) => ({ key: n.name, label: n.name }));

    const activeClientName =
      selectedClient?.clientName || "Clínica Pediátrica San José";

    return (
      <aside
        style={{
          backgroundColor: theme.sidebarBg,
          borderColor: theme.sidebarBorder,
          color: theme.sidebarText,
        }}
        className={`${
          isMobileDrawer
            ? "relative z-10 w-72 max-w-[85vw] min-h-screen flex flex-col border-r shadow-2xl"
            : "hidden lg:flex w-72 shrink-0 min-h-screen flex-col border-r"
        }`}
      >
        <div
          style={{ borderColor: theme.sidebarBorder }}
          className="px-4 py-4 border-b flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {renderHamburgerButton(true)}
            <div className="min-w-0">
              <span
                style={{ color: theme.sidebarMuted }}
                className="text-[10px] uppercase tracking-widest font-semibold block"
              >
                {isOwner ? "Administración SaaS" : "CRM Clínico · Institución"}
              </span>
              <h2 className="text-sm font-bold leading-snug break-words">
                {isOwner ? "Panel Propietario" : activeClientName}
              </h2>
              {!isOwner && selectedClient?.ownerName && (
                <p
                  style={{ color: theme.sidebarMuted }}
                  className="text-[11px] truncate"
                >
                  {selectedClient.ownerName}
                </p>
              )}
            </div>
          </div>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1.5 opacity-75 hover:opacity-100 hover:bg-white/10 transition"
              title="Cerrar menú"
              aria-label="Cerrar menú"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {items.map((item) => {
            const active = isOwner
              ? ownerMenu === item.key
              : clinicalTab === item.key;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  if (isOwner) {
                    setOwnerMenu(item.key as OwnerMenuKey);
                  } else {
                    setClinicalTab(item.key);
                    setSearchTerm("");
                  }
                  setMobileMenuOpen(false);
                }}
                style={
                  active
                    ? { backgroundColor: theme.sidebarActiveBg, color: "#ffffff" }
                    : { color: theme.sidebarText }
                }
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs tracking-wide transition ${
                  active
                    ? "font-semibold shadow-2xs"
                    : "font-medium hover:bg-white/10"
                }`}
              >
                <NavVectorIcon name={item.key} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div
          style={{ borderColor: theme.sidebarBorder }}
          className="p-3.5 border-t space-y-2.5"
        >
          {!isOwner && (
            <div>
              <label
                style={{ color: theme.sidebarMuted }}
                className="block text-[10px] uppercase tracking-wider font-semibold mb-1"
              >
                Cliente / Clínica Activa
              </label>
              <select
                value={selectedClient?.id || ""}
                onChange={(e) => persistSelectedClient(e.target.value)}
                style={{
                  backgroundColor: "rgba(255,255,255,0.08)",
                  borderColor: theme.sidebarBorder,
                  color: theme.sidebarText,
                }}
                className="w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none"
              >
                {clients.map((c) => (
                  <option
                    key={c.id}
                    value={c.id}
                    className="bg-slate-900 text-white"
                  >
                    {c.clientName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              if (isOwner) {
                persistRole("cliente");
              } else {
                persistRole("propietario");
              }
            }}
            style={{ borderColor: theme.sidebarBorder }}
            className="w-full rounded-xl border px-3 py-2 text-xs font-semibold hover:bg-white/10 transition"
          >
            {isOwner ? "Cambiar a Vista Cliente" : "Cambiar a Propietario"}
          </button>
        </div>
      </aside>
    );
  };

  if (isOwner) {
    return (
      <div
        style={{ backgroundColor: theme.canvasBg }}
        className={`min-h-screen transition-colors ${theme.textPrimary}`}
      >
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-950/50"
              aria-hidden="true"
            />
            {renderSidebar(true)}
          </div>
        )}

        <div className="flex min-h-screen">
          {renderSidebar(false)}

          <main className="flex-1 max-w-7xl mx-auto p-4 md:p-6 space-y-5 min-w-0">
            <header
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs`}
            >
              <div className="flex items-center gap-3">
                {!sidebarOpen && renderHamburgerButton(false)}
                <div>
                  <span
                    style={{ color: theme.accentHex }}
                    className="text-[11px] font-bold uppercase tracking-wider block"
                  >
                    Panel Propietario SaaS
                  </span>
                  <h1 className="text-lg md:text-xl font-bold">{ownerMenu}</h1>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  resetClientForm();
                  setOwnerMenu("Clientes SaaS");
                }}
                style={{ backgroundColor: theme.accentHex }}
                className="rounded-xl px-4 py-2 text-xs font-bold text-white shadow-2xs hover:opacity-95"
              >
                + Nuevo Cliente / Usuario
              </button>
            </header>

            {actionFeedback && (
              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`border ${theme.borderClass} rounded-xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3`}
              >
                <span>{actionFeedback}</span>
                <button
                  type="button"
                  onClick={() => setActionFeedback("")}
                  className={theme.textMuted}
                >
                  Cerrar
                </button>
              </div>
            )}

            {ownerMenu === "Métricas y Resumen" && (
              <div className="space-y-5">
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div
                    style={{ backgroundColor: theme.surfaceBg }}
                    className={`border ${theme.borderClass} rounded-xl p-4 shadow-2xs`}
                  >
                    <p className={`text-xs font-semibold ${theme.textMuted}`}>
                      MRR Recurrente Mensual
                    </p>
                    <p className="text-2xl font-extrabold mt-1">${totalMrr}</p>
                    <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                      Facturación activa de clientes SaaS
                    </p>
                  </div>

                  <div
                    style={{ backgroundColor: theme.surfaceBg }}
                    className={`border ${theme.borderClass} rounded-xl p-4 shadow-2xs`}
                  >
                    <p className={`text-xs font-semibold ${theme.textMuted}`}>
                      Cuentas Activas
                    </p>
                    <p className="text-2xl font-extrabold mt-1">
                      {activeCount} / {clients.length}
                    </p>
                    <p className={`text-[11px] mt-1 ${theme.textMuted}`}>
                      {dueSoonOrSuspendedCount} por vencer o suspendidas
                    </p>
                  </div>

                  <div
                    style={{ backgroundColor: theme.surfaceBg }}
                    className={`border ${theme.borderClass} rounded-xl p-4 shadow-2xs`}
                  >
                    <p className={`text-xs font-semibold ${theme.textMuted}`}>
                      Usuarios Creados (Clientes)
                    </p>
                    <p className="text-2xl font-extrabold mt-1">
                      {totalRegisteredUsers}
                    </p>
                    <p className={`text-[11px] mt-1 ${theme.textMuted}`}>
                      Cuentas de acceso gestionadas
                    </p>
                  </div>

                  <div
                    style={{ backgroundColor: theme.surfaceBg }}
                    className={`border ${theme.borderClass} rounded-xl p-4 shadow-2xs`}
                  >
                    <p className={`text-xs font-semibold ${theme.textMuted}`}>
                      Módulos SaaS Activos
                    </p>
                    <p className="text-2xl font-extrabold mt-1">
                      {SAAS_MODULES.length}
                    </p>
                    <p className={`text-[11px] mt-1 ${theme.textMuted}`}>
                      Esquemas de permisos por cliente
                    </p>
                  </div>
                </section>

                <section
                  style={{ backgroundColor: theme.surfaceBg }}
                  className={`border ${theme.borderClass} rounded-xl p-5 shadow-2xs space-y-4`}
                >
                  <h2 className="text-sm font-bold">
                    Distribución de Ingresos y Cupos por Módulo SaaS
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {SAAS_MODULES.map((mod) => {
                      const assignedClients = clients.filter(
                        (c) => c.planName === mod.name
                      );
                      const ratioPct = Math.min(
                        100,
                        Math.round(
                          (assignedClients.length /
                            Math.max(clients.length, 1)) *
                            100
                        )
                      );

                      return (
                        <div
                          key={mod.id}
                          style={{ backgroundColor: theme.surfaceSoftBg }}
                          className={`border ${theme.borderClass} rounded-xl p-4 space-y-2.5`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold">{mod.name}</span>
                            <span className="text-xs font-extrabold">
                              ${mod.priceUsd}/mes
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              style={{
                                width: `${ratioPct}%`,
                                backgroundColor: theme.accentHex,
                              }}
                              className="h-full rounded-full"
                            />
                          </div>
                          <div
                            className={`flex items-center justify-between text-[11px] ${theme.textMuted}`}
                          >
                            <span>
                              {assignedClients.length} cliente(s) asignado(s)
                            </span>
                            <span>Hasta {mod.maxUsers} usuarios</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section
                  style={{ backgroundColor: theme.surfaceBg }}
                  className={`border ${theme.borderClass} rounded-xl p-5 shadow-2xs space-y-3`}
                >
                  <h2 className="text-sm font-bold">
                    Estado de Cuentas y Vencimientos
                  </h2>
                  <div
                    className={`divide-y ${
                      theme.isDark ? "divide-slate-800" : "divide-slate-200"
                    }`}
                  >
                    {clients.map((acc) => (
                      <div
                        key={acc.id}
                        className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-bold text-sm">{acc.clientName}</p>
                          <p className={theme.textMuted}>
                            {acc.ownerName} · Módulo:{" "}
                            <strong>{acc.planName}</strong> ($
                            {acc.monthlyPriceUsd}/mes) · Vence: {acc.dueDate} ·
                            Usuarios: {acc.users.length}/{acc.userLimit}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badgeStyle(
                              acc.status
                            )}`}
                          >
                            {acc.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              persistSelectedClient(acc.id);
                              persistRole("cliente");
                            }}
                            className={`rounded-lg border ${theme.borderClass} px-3 py-1.5 text-[11px] font-semibold`}
                          >
                            Abrir CRM Cliente
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEnterClientModule(acc)}
                            style={{ backgroundColor: theme.accentHex }}
                            className="rounded-lg px-3 py-1.5 text-[11px] font-bold text-white"
                          >
                            Entrar a su módulo
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {ownerMenu === "Clientes SaaS" && (
              <div className="space-y-5">
                <form
                  onSubmit={handleSaveSaasClient}
                  style={{ backgroundColor: theme.surfaceBg }}
                  className={`border ${theme.borderClass} rounded-xl p-5 shadow-2xs space-y-4`}
                >
                  <h2 className="text-sm font-bold">
                    {editingClientId
                      ? `Editar Cliente y Módulo (${editingClientId})`
                      : "Registrar Cliente SaaS y Asignar Módulo"}
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Nombre del Cliente / Clínica
                      </label>
                      <input
                        type="text"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        className={inputBaseClass}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Responsable / Titular
                      </label>
                      <input
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Correo de Contacto
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Tipo de Módulo
                      </label>
                      <select
                        value={selectedFormModuleId}
                        onChange={(e) => {
                          const mod = SAAS_MODULES.find(
                            (m) => m.id === e.target.value
                          );
                          setSelectedFormModuleId(e.target.value);
                          if (mod) setUserLimit(mod.maxUsers);
                        }}
                        className={inputBaseClass}
                      >
                        {SAAS_MODULES.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} (${m.priceUsd}/mes · máx {m.maxUsers}{" "}
                            usuarios)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Cantidad / Cupo de Usuarios (1 a 5)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={userLimit}
                        onChange={(e) =>
                          setUserLimit(
                            Math.max(1, Math.min(5, Number(e.target.value) || 1))
                          )
                        }
                        className={inputBaseClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Estado
                      </label>
                      <select
                        value={status}
                        onChange={(e) =>
                          setStatus(
                            e.target.value as SaasClientAccount["status"]
                          )
                        }
                        className={inputBaseClass}
                      >
                        <option value="Activo">Activo</option>
                        <option value="Por vencer">Por vencer</option>
                        <option value="Suspendido">Suspendido</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Vencimiento
                      </label>
                      <input
                        type="text"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      style={{ backgroundColor: theme.accentHex }}
                      className="rounded-xl px-4 py-2 text-xs font-bold text-white"
                    >
                      {editingClientId ? "Guardar Cambios" : "Guardar Cliente"}
                    </button>
                  </div>
                </form>

                <div
                  style={{ backgroundColor: theme.surfaceBg }}
                  className={`border ${theme.borderClass} rounded-xl p-5 shadow-2xs space-y-3`}
                >
                  <h2 className="text-sm font-bold">
                    Clientes SaaS ({clients.length})
                  </h2>
                  {clients.map((acc) => (
                    <div
                      key={acc.id}
                      style={{ backgroundColor: theme.surfaceSoftBg }}
                      className={`border ${theme.borderClass} rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs`}
                    >
                      <div className="space-y-1">
                        <p className="font-bold text-sm">{acc.clientName}</p>
                        <p className={theme.textMuted}>
                          Módulo: <strong>{acc.planName}</strong> ($
                          {acc.monthlyPriceUsd}/mes) · Usuarios:{" "}
                          <strong>
                            {acc.users.length}/{acc.userLimit}
                          </strong>{" "}
                          · Vence: {acc.dueDate}
                        </p>
                        <p className={theme.textMuted}>
                          Registrados:{" "}
                          {acc.users.map((u) => u.username).join(", ") ||
                            "Ninguno"}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleEnterClientModule(acc)}
                          style={{ backgroundColor: theme.accentHex }}
                          className="rounded-lg px-3 py-1.5 text-[11px] font-bold text-white"
                        >
                          Entrar a su módulo
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditClient(acc)}
                          className={`rounded-lg border ${theme.borderClass} px-3 py-1.5 text-[11px] font-semibold`}
                        >
                          Editar módulo
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {ownerMenu === "Módulos por Cliente" && selectedClient && (
              <div className="space-y-5">
                <div
                  style={{ backgroundColor: theme.surfaceBg }}
                  className={`border ${theme.borderClass} rounded-xl p-5 shadow-2xs flex flex-wrap items-center justify-between gap-4`}
                >
                  <div>
                    <p className={`text-xs font-semibold ${theme.textMuted}`}>
                      Cliente Seleccionado
                    </p>
                    <h2 className="text-base font-bold mt-0.5">
                      {selectedClient.clientName} ({selectedClient.ownerName})
                    </h2>
                    <p className={`text-xs mt-0.5 ${theme.textMuted}`}>
                      Módulo activo: <strong>{selectedClient.planName}</strong>{" "}
                      · Cupo usuarios: {selectedClient.users.length}/
                      {selectedClient.userLimit} · Vence:{" "}
                      {selectedClient.dueDate}
                    </p>
                  </div>

                  <div className="w-full sm:w-72">
                    <label className="block text-xs font-semibold mb-1">
                      Cambiar cliente
                    </label>
                    <select
                      value={selectedClient.id}
                      onChange={(e) => {
                        const nextAcc = clients.find(
                          (c) => c.id === e.target.value
                        );
                        persistSelectedClient(e.target.value);
                        if (nextAcc?.users[0]) {
                          setPasswordTargetUserId(nextAcc.users[0].id);
                        }
                      }}
                      className={inputBaseClass}
                    >
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.clientName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {SAAS_MODULES.map((mod) => {
                    const isSelectedMod = mod.id === selectedModule.id;
                    return (
                      <div
                        key={mod.id}
                        style={{ backgroundColor: theme.surfaceBg }}
                        className={`border ${
                          isSelectedMod ? "ring-2" : ""
                        } ${theme.borderClass} rounded-xl p-5 shadow-2xs flex flex-col justify-between gap-4`}
                      >
                        <div className="space-y-2.5">
                          <h3 className="text-sm font-bold">{mod.name}</h3>
                          <div
                            style={{ backgroundColor: theme.surfaceSoftBg }}
                            className={`border ${theme.borderClass} rounded-lg p-3 space-y-1 text-xs`}
                          >
                            <p>
                              <strong>Precio:</strong> ${mod.priceUsd} USD / mes
                            </p>
                            <p>
                              <strong>Cantidad:</strong> Hasta {mod.maxUsers}{" "}
                              usuarios
                            </p>
                          </div>
                          <p
                            className={`text-xs leading-relaxed ${theme.textMuted}`}
                          >
                            {mod.dataAndPermissions}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedModuleId(mod.id);
                            setClients((prev) =>
                              prev.map((c) =>
                                c.id === selectedClient.id
                                  ? {
                                      ...c,
                                      planName: mod.name,
                                      monthlyPriceUsd: mod.priceUsd,
                                      userLimit: mod.maxUsers,
                                    }
                                  : c
                              )
                            );
                            setActionFeedback(
                              `Módulo "${mod.name}" asignado a ${selectedClient.clientName}.`
                            );
                          }}
                          style={{
                            backgroundColor: isSelectedMod
                              ? theme.accentHex
                              : "transparent",
                          }}
                          className={`w-full rounded-xl border ${
                            theme.borderClass
                          } py-2 text-xs font-bold ${
                            isSelectedMod ? "text-white" : ""
                          }`}
                        >
                          {isSelectedMod
                            ? "Módulo Activo del Cliente"
                            : "Asignar Este Módulo"}
                        </button>
                      </div>
                    );
                  })}
                </section>

                <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div
                    style={{ backgroundColor: theme.surfaceBg }}
                    className={`border ${theme.borderClass} rounded-xl p-5 shadow-2xs space-y-3`}
                  >
                    <h3 className="text-sm font-bold">
                      Usuarios Registrados del Cliente ({selectedClient.users.length}
                      /{selectedClient.userLimit})
                    </h3>
                    <div
                      className={`divide-y ${
                        theme.isDark ? "divide-slate-800" : "divide-slate-200"
                      }`}
                    >
                      {selectedClient.users.map((usr) => (
                        <div
                          key={usr.id}
                          className="py-3 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <p className="font-bold">{usr.name}</p>
                            <p className={theme.textMuted}>
                              @{usr.username} · {usr.roleLabel}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badgeStyle(
                              usr.active ? "Activo" : "Suspendido"
                            )}`}
                          >
                            {usr.active ? "Registrado" : "Inactivo"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div
                    style={{ backgroundColor: theme.surfaceBg }}
                    className={`border ${theme.borderClass} rounded-xl p-5 shadow-2xs space-y-4`}
                  >
                    <form
                      onSubmit={handleCreateUserForClient}
                      className="space-y-3"
                    >
                      <h3 className="text-sm font-bold">
                        Crear Nuevo Usuario para {selectedClient.clientName}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          placeholder="Nombre completo"
                          value={newUserName}
                          onChange={(e) => setNewUserName(e.target.value)}
                          className={inputBaseClass}
                          required
                        />
                        <input
                          type="text"
                          placeholder="Usuario (ej. jperaza)"
                          value={newUsername}
                          onChange={(e) => setNewUsername(e.target.value)}
                          className={inputBaseClass}
                          required
                        />
                      </div>
                      <select
                        value={newUserRole}
                        onChange={(e) => setNewUserRole(e.target.value)}
                        className={inputBaseClass}
                      >
                        <option value="Médico">Médico</option>
                        <option value="Recepción">Recepción</option>
                        <option value="Enfermería">Enfermería</option>
                      </select>
                      <button
                        type="submit"
                        style={{ backgroundColor: theme.accentHex }}
                        className="rounded-xl px-4 py-2 text-xs font-bold text-white"
                      >
                        Crear Usuario
                      </button>
                    </form>

                    <form
                      onSubmit={handleChangeUserPassword}
                      className={`pt-4 border-t ${theme.borderClass} space-y-3`}
                    >
                      <h3 className="text-sm font-bold">
                        Cambiar Clave de Usuario
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <select
                          value={passwordTargetUserId}
                          onChange={(e) =>
                            setPasswordTargetUserId(e.target.value)
                          }
                          className={inputBaseClass}
                        >
                          {selectedClient.users.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} (@{u.username})
                            </option>
                          ))}
                        </select>
                        <input
                          type="password"
                          placeholder="Nueva clave"
                          value={nextPasswordValue}
                          onChange={(e) => setNextPasswordValue(e.target.value)}
                          className={inputBaseClass}
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className={`rounded-xl border ${theme.borderClass} px-4 py-2 text-xs font-bold`}
                      >
                        Actualizar Clave
                      </button>
                    </form>
                  </div>
                </section>

                <section
                  style={{ backgroundColor: theme.surfaceBg }}
                  className={`border ${theme.borderClass} rounded-xl p-5 shadow-2xs space-y-3`}
                >
                  <h3 className="text-sm font-bold">
                    Configuracion — Apariencia del CRM (Fondo Interno y Menú)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {Object.values(THEME_PRESETS).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => persistTheme(preset.id)}
                        style={{ backgroundColor: preset.canvasBg }}
                        className={`border ${
                          theme.borderClass
                        } rounded-xl p-3.5 text-left ${
                          preset.id === themeId ? "ring-2 ring-sky-500" : ""
                        }`}
                      >
                        <span
                          className={`text-xs font-bold ${
                            preset.isDark ? "text-white" : "text-slate-900"
                          }`}
                        >
                          {preset.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </main>
        </div>
      </div>
    );
  }

  const canEditCurrentModule = EDITABLE_MODULES.has(clinicalTab);
  const activeClientName =
    selectedClient?.clientName || "Clínica Pediátrica San José";
  const currentTabMeta = CLINICAL_NAV.find((n) => n.name === clinicalTab);

  return (
    <div
      style={{ backgroundColor: theme.canvasBg }}
      className={`min-h-screen transition-colors ${theme.textPrimary}`}
    >
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-950/50"
            aria-hidden="true"
          />
          {renderSidebar(true)}
        </div>
      )}

      <div className="flex min-h-screen">
        {renderSidebar(false)}

        <main className="flex-1 max-w-7xl mx-auto p-4 md:p-6 space-y-5 min-w-0">
          <header
            style={{ backgroundColor: theme.surfaceBg }}
            className={`border ${theme.borderClass} rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {!sidebarOpen && renderHamburgerButton(false)}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    style={{ color: theme.accentHex }}
                    className="text-xs font-extrabold uppercase tracking-wide"
                  >
                    {activeClientName}
                  </span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-md border ${theme.borderClass} ${theme.textMuted}`}
                  >
                    {selectedClient?.planName || "Módulo Pediátrico Integral"}
                  </span>
                </div>
                <h1 className="text-lg md:text-xl font-bold mt-0.5">
                  {clinicalTab}
                </h1>
                {currentTabMeta && (
                  <p className={`text-xs ${theme.textMuted}`}>
                    {currentTabMeta.subtitle} · {records.length} registro(s)
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {clinicalTab === "Consultas" && (
                <button
                  type="button"
                  onClick={() => {
                    setDocsInitialType("Récipe Médico");
                    setDocsInitialPatientId(patientOptions[0]?.id);
                    setDocsInitialConsultationId(consultationOptions[0]?.id);
                    setDocsInitialDiagnosisText(undefined);
                    setDocsInitialWeightKg(undefined);
                    setDocsModalOpen(true);
                  }}
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:opacity-95"
                >
                  + Emitir Orden / Récipe
                </button>
              )}

              {clinicalTab === "Farmacia y Órdenes" && (
                <button
                  type="button"
                  onClick={() => {
                    setDocsInitialType("Récipe Médico");
                    setDocsInitialPatientId(patientOptions[0]?.id);
                    setDocsInitialConsultationId(consultationOptions[0]?.id);
                    setDocsInitialDiagnosisText(undefined);
                    setDocsInitialWeightKg(undefined);
                    setDocsModalOpen(true);
                  }}
                  className={`rounded-xl border ${theme.borderClass} px-3.5 py-2 text-xs font-bold hover:opacity-85`}
                >
                  + Nueva Orden Clínica
                </button>
              )}

              {canEditCurrentModule && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:opacity-95"
                >
                  + Nuevo {clinicalTab}
                </button>
              )}

              {clinicalTab !== "Configuracion" && (
                <button
                  type="button"
                  onClick={() => void loadClinicalSheet(clinicalTab)}
                  className={`rounded-xl border ${theme.borderClass} px-3 py-2 text-xs font-semibold hover:opacity-85`}
                >
                  Actualizar
                </button>
              )}
            </div>
          </header>

          {actionFeedback && (
            <div
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3`}
            >
              <span>{actionFeedback}</span>
              <button
                type="button"
                onClick={() => setActionFeedback("")}
                className={theme.textMuted}
              >
                Cerrar
              </button>
            </div>
          )}

          {clinicalTab === "Configuracion" ? (
            <section
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-xl p-5 shadow-2xs space-y-5`}
            >
              <div>
                <h2 className="text-base font-bold">
                  Configuración — {activeClientName}
                </h2>
                <p className={`text-xs ${theme.textMuted}`}>
                  Personaliza la apariencia ejecutiva del CRM y la conexión con
                  Google Sheets.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {Object.values(THEME_PRESETS).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => persistTheme(preset.id)}
                    style={{ backgroundColor: preset.canvasBg }}
                    className={`border ${
                      theme.borderClass
                    } rounded-xl p-4 text-left ${
                      preset.id === themeId ? "ring-2 ring-sky-500" : ""
                    }`}
                  >
                    <span
                      className={`text-xs font-bold ${
                        preset.isDark ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {preset.name}
                    </span>
                  </button>
                ))}
              </div>

              <div className={`pt-4 border-t ${theme.borderClass} space-y-2`}>
                <label className="block text-xs font-bold">
                  ID de Hoja de Google Sheets (Spreadsheet ID)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={spreadsheetId}
                    onChange={(e) => persistSpreadsheetId(e.target.value)}
                    placeholder="1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0"
                    className={`${inputBaseClass} max-w-lg`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      persistSpreadsheetId(spreadsheetId);
                      setActionFeedback("Spreadsheet ID actualizado.");
                    }}
                    style={{ backgroundColor: theme.accentHex }}
                    className="rounded-lg px-4 py-2 text-xs font-bold text-white"
                  >
                    Guardar ID
                  </button>
                </div>
              </div>
            </section>
          ) : (
            <section
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-xl p-5 shadow-2xs space-y-4`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="w-full sm:w-80">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={`Buscar por nombre, apellido, cédula o diagnóstico en ${clinicalTab}...`}
                    className={inputBaseClass}
                  />
                </div>
                <span className={`text-xs ${theme.textMuted}`}>
                  Mostrando {filteredRecords.length} de {records.length}{" "}
                  registro(s) · {effectiveHeaders.length} columnas activas
                </span>
              </div>

              {loadingSheet ? (
                <p className={`py-8 text-center text-xs ${theme.textMuted}`}>
                  Sincronizando datos de {clinicalTab} desde Google Sheets...
                </p>
              ) : sheetError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 space-y-1">
                  <p className="font-bold">{sheetError}</p>
                  {sheetError.includes("GOOGLE_SHEETS_SPREADSHEET_ID") && (
                    <p>
                      Verifica que <code>GOOGLE_SHEETS_SPREADSHEET_ID</code>{" "}
                      esté guardada en Vercel y realiza un Redeploy.
                    </p>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-slate-200/70">
                  <table className="min-w-full text-xs text-left">
                    <thead
                      style={{ backgroundColor: theme.surfaceSoftBg }}
                      className={`border-b uppercase ${theme.borderClass} ${theme.textMuted}`}
                    >
                      <tr>
                        {effectiveHeaders.map((col) => (
                          <th
                            key={col}
                            className="py-3 px-3.5 font-bold whitespace-nowrap"
                          >
                            {col}
                          </th>
                        ))}
                        {(canEditCurrentModule ||
                          clinicalTab === "Pacientes" ||
                          clinicalTab === "Consultas") && (
                          <th
                            style={{ backgroundColor: theme.surfaceSoftBg }}
                            className="py-3 px-3.5 font-bold whitespace-nowrap sticky right-0"
                          >
                            Acciones
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody
                      className={`divide-y ${
                        theme.isDark ? "divide-slate-800" : "divide-slate-200"
                      }`}
                    >
                      {filteredRecords.length === 0 ? (
                        <tr>
                          <td
                            colSpan={effectiveHeaders.length + 1}
                            className={`py-8 text-center ${theme.textMuted}`}
                          >
                            {records.length === 0
                              ? `No hay registros cargados en la pestaña "${clinicalTab}" de Google Sheets. Usa "+ Nuevo ${clinicalTab}" para registrar el primero.`
                              : "Ningún registro coincide con tu búsqueda."}
                          </td>
                        </tr>
                      ) : (
                        filteredRecords.map((row, rIdx) => {
                          const rowId = getRecordId(row, rIdx);
                          return (
                            <tr
                              key={rIdx}
                              className={
                                theme.isDark
                                  ? "hover:bg-slate-800/40"
                                  : "hover:bg-slate-50"
                              }
                            >
                              {effectiveHeaders.map((col) => {
                                const rawVal = row[col];
                                const val =
                                  rawVal !== undefined &&
                                  String(rawVal).trim() !== ""
                                    ? String(rawVal)
                                    : "—";
                                const isBadge =
                                  col.toLowerCase().includes("estado") ||
                                  col.toLowerCase() === "cie10";
                                return (
                                  <td
                                    key={col}
                                    className="py-2.5 px-3.5 whitespace-nowrap max-w-xs truncate"
                                    title={val}
                                  >
                                    {isBadge && val !== "—" ? (
                                      <span
                                        className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badgeStyle(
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

                              {(canEditCurrentModule ||
                                clinicalTab === "Pacientes" ||
                                clinicalTab === "Consultas") && (
                                <td
                                  style={{ backgroundColor: theme.surfaceBg }}
                                  className="py-2.5 px-3.5 whitespace-nowrap sticky right-0"
                                >
                                  <div className="flex items-center gap-1.5">
                                    {canEditCurrentModule && (
                                      <button
                                        type="button"
                                        onClick={() => openEditModal(row, rIdx)}
                                        className={`rounded-lg border ${theme.borderClass} px-2.5 py-1 text-[11px] font-semibold`}
                                      >
                                        Editar
                                      </button>
                                    )}
                                    {clinicalTab === "Consultas" && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const matchedPatId = pickField(row, [
                                            "ID Paciente",
                                            "Paciente ID",
                                          ]);
                                          const rowPacName = [
                                            pickField(row, [
                                              "Paciente",
                                              "Nombre",
                                            ]),
                                            pickField(row, [
                                              "Apellido",
                                              "Apellidos",
                                            ]),
                                          ]
                                            .filter(Boolean)
                                            .join(" ")
                                            .toLowerCase();
                                          const matchedByName =
                                            patientOptions.find(
                                              (p) =>
                                                p.name.toLowerCase() ===
                                                rowPacName
                                            );
                                          const cie = pickField(row, [
                                            "CIE10",
                                            "CIE-10",
                                          ]);
                                          const diag = pickField(row, [
                                            "Diagnóstico",
                                            "Diagnostico",
                                          ]);
                                          const w = pickField(row, [
                                            "Peso (kg)",
                                            "Peso",
                                          ]);

                                          setDocsInitialType("Récipe Médico");
                                          setDocsInitialPatientId(
                                            matchedPatId ||
                                              matchedByName?.id ||
                                              undefined
                                          );
                                          setDocsInitialConsultationId(rowId);
                                          setDocsInitialDiagnosisText(
                                            [cie, diag]
                                              .filter(Boolean)
                                              .join(" - ") || undefined
                                          );
                                          setDocsInitialWeightKg(w || undefined);
                                          setDocsModalOpen(true);
                                        }}
                                        style={{
                                          backgroundColor: theme.accentHex,
                                        }}
                                        className="rounded-lg px-2.5 py-1 text-[11px] font-bold text-white"
                                      >
                                        Crear Orden
                                      </button>
                                    )}
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      {recordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmitRecord}
            style={{ backgroundColor: theme.surfaceBg }}
            className={`w-full max-w-3xl rounded-2xl border ${theme.borderClass} p-5 shadow-2xl space-y-4 my-auto`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span
                  style={{ color: theme.accentHex }}
                  className="text-[11px] font-bold uppercase tracking-wider"
                >
                  {activeClientName}
                </span>
                <h2 className="text-base font-bold">
                  {editingRowId
                    ? `Editar ${clinicalTab} (${editingRowId})`
                    : `+ Nuevo Registro en ${clinicalTab}`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setRecordModalOpen(false)}
                className={`text-sm ${theme.textMuted}`}
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs max-h-[65vh] overflow-y-auto pr-1">
              {editableColumns.map((col) => (
                <div key={col}>
                  <label className="block font-semibold mb-1">{col}</label>
                  <input
                    type="text"
                    value={formValues[col] ?? ""}
                    onChange={(e) =>
                      setFormValues((prev) => ({
                        ...prev,
                        [col]: e.target.value,
                      }))
                    }
                    className={inputBaseClass}
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRecordModalOpen(false)}
                className={`rounded-xl border ${theme.borderClass} px-4 py-2 text-xs font-semibold`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submittingRecord}
                style={{ backgroundColor: theme.accentHex }}
                className="rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
              >
                {submittingRecord
                  ? "Guardando..."
                  : editingRowId
                  ? "Guardar Cambios"
                  : "Crear Registro"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ClinicalDocumentsModal
        open={docsModalOpen}
        onClose={() => setDocsModalOpen(false)}
        patients={patientOptions}
        consultations={consultationOptions}
        doctors={doctorOptions}
        defaultDoctor={doctorOptions[0]}
        clinicHeader={{
          clinicName: activeClientName,
          specialty: "Pediatría Médica y Puericultura",
          mpps: "MPPS: 98.412 · CM: 14.205",
          addressPhone: "Valencia, Edo. Carabobo · Tel: (0412) 000-0000",
        }}
        existingDocuments={savedDocuments}
        onSaveDocument={handleSaveClinicalDoc}
        initialDocType={docsInitialType}
        initialPatientId={docsInitialPatientId}
        initialConsultationId={docsInitialConsultationId}
        initialDiagnosisText={docsInitialDiagnosisText}
        initialWeightKg={docsInitialWeightKg}
      />
    </div>
  );
}
