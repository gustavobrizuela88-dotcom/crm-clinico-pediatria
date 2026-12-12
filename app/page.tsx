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
  icon: string;
  subtitle: string;
}

interface SheetsApiResponse {
  headers?: string[];
  records?: Record<string, string>[];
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
]);

const DEFAULT_MODULE_FIELDS: Record<string, string[]> = {
  Pacientes: [
    "ID",
    "Paciente",
    "Edad",
    "Peso",
    "Representante",
    "Alergias",
    "Estado",
  ],
  Agenda: ["ID", "Hora", "Paciente", "Motivo", "Médico", "Estado"],
  Consultas: [
    "ID",
    "Fecha",
    "Paciente",
    "CIE10",
    "Diagnóstico",
    "Médico",
    "Estado",
  ],
  Vacunación: [
    "ID",
    "Fecha",
    "Paciente",
    "Vacuna",
    "Dosis",
    "Lote",
    "Estado",
  ],
  "Farmacia y Órdenes": [
    "ID",
    "Fecha",
    "Paciente",
    "Tipo",
    "Indicaciones",
    "Estado",
  ],
};

const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {
  zafiro_suave: {
    id: "zafiro_suave",
    name: "Zafiro Clínico (Claro)",
    sidebarBg: "#0f172a",
    sidebarBorder: "#1e293b",
    sidebarActiveBg: "#0284c7",
    sidebarText: "#f1f5f9",
    sidebarMuted: "#94a3b8",
    canvasBg: "#eaf2f8",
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
    name: "Menta Pediátrica (Claro)",
    sidebarBg: "#064e3b",
    sidebarBorder: "#065f46",
    sidebarActiveBg: "#059669",
    sidebarText: "#ecfdf5",
    sidebarMuted: "#a7f3d0",
    canvasBg: "#e6f4ee",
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
    name: "Índigo Suave (Claro)",
    sidebarBg: "#1e1b4b",
    sidebarBorder: "#312e81",
    sidebarActiveBg: "#4f46e5",
    sidebarText: "#eef2ff",
    sidebarMuted: "#c7d2fe",
    canvasBg: "#eceefe",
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
  { name: "Agenda", icon: "📅", subtitle: "Citas programadas y horarios" },
  { name: "Pacientes", icon: "👶", subtitle: "Expedientes y representantes" },
  { name: "Consultas", icon: "🩺", subtitle: "Evoluciones y diagnósticos" },
  { name: "Vacunación", icon: "💉", subtitle: "Inmunizaciones y refuerzos" },
  { name: "Farmacia y Órdenes", icon: "📋", subtitle: "Récipes y órdenes médicas" },
  { name: "Presupuestos y Caja", icon: "💳", subtitle: "Cobros y movimiento de caja" },
  {
    name: "Inventario Vacunas e Insumos",
    icon: "📦",
    subtitle: "Existencias e insumos",
  },
  { name: "Médicos", icon: "👩‍⚕️", subtitle: "Equipo médico habilitado" },
  { name: "CIE10", icon: "📖", subtitle: "Catálogo de diagnósticos" },
  {
    name: "Configuracion",
    icon: "⚙️",
    subtitle: "Ajustes de apariencia, tema del CRM y preferencias",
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
    label: "Acetaminofén (Paracetamol)",
    presentation: "Jarabe 120 mg / 5 mL",
    mgPerKgPerDay: 45,
    dosesPerDay: 3,
    mgPer5Ml: 120,
    defaultSchedule: "Cada 8 horas por 3 días si hay fiebre o dolor.",
  },
  {
    id: "ibuprofeno",
    label: "Ibuprofeno Pediátrico",
    presentation: "Suspensión 100 mg / 5 mL",
    mgPerKgPerDay: 30,
    dosesPerDay: 3,
    mgPer5Ml: 100,
    defaultSchedule: "Cada 8 horas después de las comidas por 3 días.",
  },
  {
    id: "amoxicilina",
    label: "Amoxicilina",
    presentation: "Suspensión 250 mg / 5 mL",
    mgPerKgPerDay: 50,
    dosesPerDay: 3,
    mgPer5Ml: 250,
    defaultSchedule: "Cada 8 horas por 7 días completos.",
  },
  {
    id: "cetirizina",
    label: "Cetirizina",
    presentation: "Jarabe 5 mg / 5 mL",
    mgPerKgPerDay: 0.25,
    dosesPerDay: 1,
    mgPer5Ml: 5,
    defaultSchedule: "Una toma diaria por 5 días.",
  },
];

const MODAL_LAB_ITEMS = [
  "Hematología completa",
  "PCR cuantitativa",
  "Examen de orina simple",
  "Urocultivo y antibiograma",
  "Coproanálisis y sangre oculta",
  "Perfil tiroideo (TSH, T4 libre)",
  "Glicemia y urea / creatinina",
  "Hierro sérico y ferritina",
];

const MODAL_IMAGING_ITEMS = [
  "Eco renal y vías urinarias",
  "Eco abdominal pediátrico",
  "Eco transfontanelar",
  "Rx de tórax PA y lateral",
  "Rx de cavum faríngeo",
  "Rx de columna / extremidades",
];

const MODAL_CIE10_OPTIONS = [
  { code: "J00", label: "Rinofaringitis aguda (resfriado común)" },
  { code: "J02.9", label: "Faringitis aguda, no especificada" },
  { code: "J20.9", label: "Bronquitis aguda, no especificada" },
  { code: "K59.1", label: "Diarrea de origen funcional / infecciosa leve" },
  { code: "R50.9", label: "Fiebre, no especificada" },
  { code: "Z00.1", label: "Examen de salud de rutina del niño (Niño Sano)" },
];

const ROLE_STORAGE_KEY = "crm_role_mode";
const THEME_STORAGE_KEY = "crm_theme_preset";
const SHEET_ID_STORAGE_KEY = "crm_spreadsheet_id";

function normalizeRole(raw: string | null | undefined): string {
  return (raw || "").trim().toLowerCase();
}

function badgeStyle(status: string): string {
  const s = status.trim().toLowerCase();
  if (
    s.includes("activo") ||
    s.includes("confirmada") ||
    s.includes("habilitado")
  ) {
    return "bg-emerald-100 text-emerald-800 border-emerald-200";
  }
  if (
    s.includes("vencer") ||
    s.includes("pendiente") ||
    s.includes("seguim")
  ) {
    return "bg-amber-100 text-amber-800 border-amber-200";
  }
  if (s.includes("vacun") || s.includes("control")) {
    return "bg-sky-100 text-sky-800 border-sky-200";
  }
  return "bg-rose-100 text-rose-800 border-rose-200";
}

function getRecordId(row: Record<string, string>, fallbackIdx: number): string {
  return (
    row["ID"] ||
    row["Id"] ||
    row["id"] ||
    row["Código"] ||
    `REG-${fallbackIdx + 1}`
  );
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
  initialPatientId?: string;
  initialConsultationId?: string;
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
  initialPatientId,
  initialConsultationId,
}: ClinicalDocumentsModalProps) {
  const [docType, setDocType] = useState<ClinicalDocumentType>("Récipe Médico");
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [selectedConsultationId, setSelectedConsultationId] =
    useState<string>("__NEW_CONSULTATION__");
  const [docMode, setDocMode] = useState<string>("__NEW_DOC__");
  const [doctorName, setDoctorName] = useState<string>("");

  const [cie10Code, setCie10Code] = useState<string>("J00");
  const [diagnosisDetail, setDiagnosisDetail] = useState<string>(
    "Rinofaringitis aguda (resfriado común)"
  );
  const [weightKg, setWeightKg] = useState<string>("12");
  const [allergiesText, setAllergiesText] = useState<string>(
    "No refiere alergias medicamentosas conocidas"
  );

  const [drugId, setDrugId] = useState<string>(MODAL_PEDIATRIC_DRUGS[0].id);
  const [scheduleText, setScheduleText] = useState<string>(
    MODAL_PEDIATRIC_DRUGS[0].defaultSchedule
  );
  const [prescriptionItems, setPrescriptionItems] = useState<string[]>([]);

  const [selectedChecks, setSelectedChecks] = useState<string[]>([
    "Hematología completa",
  ]);
  const [extraStudyText, setExtraStudyText] = useState<string>("");

  const [certificationText, setCertificationText] = useState<string>(
    "Se certifica que el paciente se encuentra en condiciones generales satisfactorias, con desarrollo psicomotor y pondoestatural acorde a su edad, apto para actividades escolares y recreativas habituales."
  );
  const [restDays, setRestDays] = useState<string>("3");
  const [careInstructions, setCareInstructions] = useState<string>(
    "Mantener hidratación oral abundante, control térmico y reposo relativo en el hogar."
  );
  const [medicalReportSummary, setMedicalReportSummary] = useState<string>(
    "Paciente pediátrico evaluado en consulta ambulatoria con evolución clínica favorable, signos vitales estables y adherencia al plan indicado."
  );
  const [therapeuticPlan, setTherapeuticPlan] = useState<string>(
    "Continuar medidas generales, vigilancia de signos de alarma y control pediátrico según evolución."
  );
  const [pdfPageFormat, setPdfPageFormat] = useState<"letter" | "half">(
    "letter"
  );
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");

  useEffect(() => {
    if (!open) return;

    const firstPatient =
      patients.find((p) => p.id === initialPatientId) || patients[0];
    if (firstPatient) {
      setSelectedPatientId(firstPatient.id);
      if (firstPatient.weightKg) setWeightKg(firstPatient.weightKg);
      if (firstPatient.allergies) setAllergiesText(firstPatient.allergies);
    }

    if (initialConsultationId) {
      setSelectedConsultationId(initialConsultationId);
    } else if (consultations[0]) {
      setSelectedConsultationId(consultations[0].id);
    } else {
      setSelectedConsultationId("__NEW_CONSULTATION__");
    }

    const initialDoc = defaultDoctor || doctors[0] || "Dr. Médico Tratante";
    setDoctorName(initialDoc);
    setDocMode("__NEW_DOC__");
    setStatusMessage("");
  }, [
    open,
    patients,
    consultations,
    doctors,
    defaultDoctor,
    initialPatientId,
    initialConsultationId,
  ]);

  const currentPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || null,
    [patients, selectedPatientId]
  );

  useEffect(() => {
    if (!currentPatient) return;
    setAllergiesText(
      currentPatient.allergies && currentPatient.allergies.trim()
        ? currentPatient.allergies.trim()
        : "Sin alergias registradas"
    );
    if (currentPatient.weightKg && currentPatient.weightKg.trim()) {
      setWeightKg(currentPatient.weightKg.trim());
    }
  }, [currentPatient]);

  useEffect(() => {
    if (selectedConsultationId === "__NEW_CONSULTATION__") return;
    const found = consultations.find((c) => c.id === selectedConsultationId);
    if (found) {
      if (found.cie10) setCie10Code(found.cie10);
      if (found.diagnosis) setDiagnosisDetail(found.diagnosis);
    }
  }, [selectedConsultationId, consultations]);

  useEffect(() => {
    if (docMode === "__NEW_DOC__") return;
    const existing = existingDocuments.find((d) => d.id === docMode);
    if (!existing) return;

    setDocType(existing.docType);
    setSelectedPatientId(existing.patientId);
    setSelectedConsultationId(
      existing.consultationId || "__NEW_CONSULTATION__"
    );
    if (existing.doctorName) setDoctorName(existing.doctorName);
    if (existing.cie10Code) setCie10Code(existing.cie10Code);
    if (existing.diagnosisText) setDiagnosisDetail(existing.diagnosisText);
    if (existing.allergies) setAllergiesText(existing.allergies);
    if (existing.weightKg) setWeightKg(existing.weightKg);

    if (existing.docType === "Récipe Médico") {
      setPrescriptionItems(
        existing.contentText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
      );
    } else if (existing.docType === "Constancia Niño Sano") {
      setCertificationText(existing.contentText);
    } else if (existing.docType === "Justificativo / Reposo") {
      setCareInstructions(existing.contentText);
    } else if (existing.docType === "Informe Médico") {
      setMedicalReportSummary(existing.contentText);
    } else {
      setExtraStudyText(existing.contentText);
    }
  }, [docMode, existingDocuments]);

  const activeDrug = useMemo(
    () =>
      MODAL_PEDIATRIC_DRUGS.find((d) => d.id === drugId) ||
      MODAL_PEDIATRIC_DRUGS[0],
    [drugId]
  );

  const calculatedDoseSummary = useMemo(() => {
    const kg = Math.max(0, parseFloat(weightKg) || 0);
    if (kg <= 0) {
      return {
        totalMgDay: 0,
        mgPerDose: 0,
        mlPerDose: 0,
        text: "Ingresa el peso en kg para calcular la dosis pediátrica.",
      };
    }

    const totalMgDay = kg * activeDrug.mgPerKgPerDay;
    const mgPerDose = totalMgDay / Math.max(1, activeDrug.dosesPerDay);
    const mlPerDose = (mgPerDose / Math.max(1, activeDrug.mgPer5Ml)) * 5;

    return {
      totalMgDay: Number(totalMgDay.toFixed(1)),
      mgPerDose: Number(mgPerDose.toFixed(1)),
      mlPerDose: Number(mlPerDose.toFixed(1)),
      text: `${activeDrug.label} (${activeDrug.presentation}): ${mgPerDose.toFixed(
        1
      )} mg (${mlPerDose.toFixed(1)} mL) cada ${Math.round(
        24 / Math.max(1, activeDrug.dosesPerDay)
      )} h para ${kg} kg (${activeDrug.mgPerKgPerDay} mg/kg/día).`,
    };
  }, [weightKg, activeDrug]);

  const handleAddCalculatedDose = () => {
    const formattedSchedule = formatClinicalSentence(scheduleText);
    const line = `${calculatedDoseSummary.text}${
      formattedSchedule ? ` — Pauta: ${formattedSchedule}` : ""
    }`;
    setPrescriptionItems((prev) => [...prev, line]);
  };

  const toggleChecklistItem = (item: string) => {
    setSelectedChecks((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const composedContentText = useMemo(() => {
    if (docType === "Récipe Médico") {
      const items =
        prescriptionItems.length > 0
          ? prescriptionItems
          : [calculatedDoseSummary.text];
      return items.map((i) => formatClinicalSentence(i)).join("\n");
    }

    if (docType === "Orden de Laboratorio" || docType === "Estudios / Eco / Rx") {
      const parts: string[] = [];
      if (selectedChecks.length > 0) {
        parts.push(`Solicitudes seleccionadas: ${selectedChecks.join(", ")}.`);
      }
      if (extraStudyText.trim()) {
        parts.push(
          `Estudio o indicación adicional: ${formatClinicalSentence(
            extraStudyText
          )}`
        );
      }
      return parts.join("\n");
    }

    if (docType === "Constancia Niño Sano") {
      return formatClinicalSentence(certificationText);
    }

    if (docType === "Justificativo / Reposo") {
      const daysClean = Math.max(1, parseInt(restDays, 10) || 1);
      const cares = formatClinicalSentence(careInstructions);
      return `Se indica reposo médico por ${daysClean} día(s). ${cares}`.trim();
    }

    const summary = formatClinicalSentence(medicalReportSummary);
    const plan = formatClinicalSentence(therapeuticPlan);
    return [summary, plan ? `Plan terapéutico: ${plan}` : ""]
      .filter(Boolean)
      .join("\n");
  }, [
    docType,
    prescriptionItems,
    calculatedDoseSummary.text,
    selectedChecks,
    extraStudyText,
    certificationText,
    restDays,
    careInstructions,
    medicalReportSummary,
    therapeuticPlan,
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
      setStatusMessage("Selecciona un paciente antes de guardar.");
      return;
    }

    setSaving(true);
    setStatusMessage("");

    const payload: SavedClinicalDocument = {
      id: docCode,
      docType,
      patientId: currentPatient.id,
      patientName: currentPatient.name,
      consultationId:
        selectedConsultationId === "__NEW_CONSULTATION__"
          ? "NUEVA_CONSULTA"
          : selectedConsultationId,
      doctorName: doctorName.trim() || "Médico Tratante",
      cie10Code,
      diagnosisText: formatClinicalSentence(diagnosisDetail),
      allergies: formatClinicalSentence(allergiesText),
      weightKg: String(weightKg || ""),
      contentText: composedContentText,
      createdAt: new Date().toLocaleString("es-VE"),
    };

    try {
      if (onSaveDocument) {
        await onSaveDocument(payload);
      }
      setStatusMessage(
        `Documento "${docType}" (${payload.id}) guardado correctamente.`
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
      text-transform: uppercase;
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
      min-height: ${isHalf ? "180px" : "300px"};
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
      width: 210px;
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
      currentPatient?.name || "Paciente en consulta"
    )} &nbsp;|&nbsp; <strong>Edad:</strong> ${escapeHtml(
      currentPatient?.age || "—"
    )} &nbsp;|&nbsp; <strong>Peso:</strong> ${escapeHtml(weightKg || "—")} kg</div>
    <div><strong>Representante:</strong> ${escapeHtml(
      currentPatient?.representative || "—"
    )}</div>
    <div><strong>Diagnóstico CIE-10:</strong> ${escapeHtml(
      cie10Code
    )} — ${escapeHtml(formatClinicalSentence(diagnosisDetail))}</div>
  </div>

  <div class="allergy-box">
    ALERGÍAS: ${escapeHtml(formatClinicalSentence(allergiesText).toUpperCase())}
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 md:p-6 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-sky-300 font-semibold">
              Expediente y Emisión Formal
            </p>
            <h2 className="text-base md:text-lg font-bold">
              Documentos Clínicos — {docType}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">
                Tipo de Documento
              </label>
              <select
                value={docType}
                onChange={(e) =>
                  setDocType(e.target.value as ClinicalDocumentType)
                }
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
              >
                {MODAL_DOCUMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">Paciente</label>
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
              >
                {patients.length === 0 ? (
                  <option value="">Paciente de consulta</option>
                ) : (
                  patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.age || "Edad s/r"})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Consulta Vinculada (ID)
              </label>
              <select
                value={selectedConsultationId}
                onChange={(e) => setSelectedConsultationId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
              >
                <option value="__NEW_CONSULTATION__">
                  + Nueva consulta vinculada
                </option>
                {consultations.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} {c.date ? `· ${c.date}` : ""}{" "}
                    {c.cie10 ? `(${c.cie10})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Documento a Crear o Editar
              </label>
              <select
                value={docMode}
                onChange={(e) => setDocMode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
              >
                <option value="__NEW_DOC__">+ Nuevo documento</option>
                {existingDocuments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id} — {d.docType} ({d.patientName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Médico Tratante
              </label>
              <select
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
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

            <div>
              <label className="block font-semibold mb-1">
                Formato de Impresión / PDF
              </label>
              <select
                value={pdfPageFormat}
                onChange={(e) =>
                  setPdfPageFormat(e.target.value as "letter" | "half")
                }
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
              >
                <option value="letter">Tamaño Carta (Formal)</option>
                <option value="half">Media Carta (Récipe / Constancia)</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-slate-500 block">Paciente</span>
                <strong className="text-sm text-slate-900">
                  {currentPatient?.name || "Paciente seleccionado"}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Edad</span>
                <strong className="text-sm text-slate-900">
                  {currentPatient?.age || "No registrada"}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Representante</span>
                <strong className="text-sm text-slate-900">
                  {currentPatient?.representative || "No registrado"}
                </strong>
              </div>
            </div>

            <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-rose-900 font-bold">
                <span>⚠️ ALERTA DE ALERGIAS:</span>
                <span>{allergiesText}</span>
              </div>
              <input
                type="text"
                value={allergiesText}
                onChange={(e) => setAllergiesText(e.target.value)}
                placeholder="Actualizar alergias..."
                className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs text-rose-950 w-full sm:w-64"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">
                Código CIE-10 Vinculado
              </label>
              <select
                value={cie10Code}
                onChange={(e) => {
                  const nextCode = e.target.value;
                  setCie10Code(nextCode);
                  const preset = MODAL_CIE10_OPTIONS.find(
                    (x) => x.code === nextCode
                  );
                  if (preset) setDiagnosisDetail(preset.label);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium"
              >
                {MODAL_CIE10_OPTIONS.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.code} — {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold mb-1">
                Descripción Diagnóstica CIE-10
              </label>
              <input
                type="text"
                value={diagnosisDetail}
                onChange={(e) => setDiagnosisDetail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              />
            </div>
          </div>

          {docType === "Récipe Médico" && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 space-y-3 text-xs">
              <h3 className="text-sm font-bold text-slate-900">
                Calculadora Pediátrica (mg/kg) y Prescripción
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">
                    Fármaco / Presentación
                  </label>
                  <select
                    value={drugId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setDrugId(nextId);
                      const found = MODAL_PEDIATRIC_DRUGS.find(
                        (d) => d.id === nextId
                      );
                      if (found) setScheduleText(found.defaultSchedule);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    {MODAL_PEDIATRIC_DRUGS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label} ({d.presentation})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">
                    Peso del Paciente (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.5"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">
                    Esquema / Pauta Estándar
                  </label>
                  <input
                    type="text"
                    value={scheduleText}
                    onChange={(e) => setScheduleText(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white border border-sky-200 p-3">
                <div>
                  <p className="font-bold text-sky-950">
                    Dosis calculada: {calculatedDoseSummary.mgPerDose} mg (
                    {calculatedDoseSummary.mlPerDose} mL) por toma
                  </p>
                  <p className="text-slate-600">
                    Total diario estimado: {calculatedDoseSummary.totalMgDay}{" "}
                    mg/día ({activeDrug.mgPerKgPerDay} mg/kg/día)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddCalculatedDose}
                  className="rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700"
                >
                  + Agregar Dosis al Récipe
                </button>
              </div>

              {prescriptionItems.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-semibold">
                    Indicaciones agregadas al récipe:
                  </p>
                  {prescriptionItems.map((line, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2"
                    >
                      <span>{line}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setPrescriptionItems((prev) =>
                            prev.filter((_, idx) => idx !== i)
                          )
                        }
                        className="text-rose-600 font-semibold"
                      >
                        Quitar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {(docType === "Orden de Laboratorio" ||
            docType === "Estudios / Eco / Rx") && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
              <h3 className="text-sm font-bold">
                {docType === "Orden de Laboratorio"
                  ? "Exámenes de Laboratorio Frecuentes"
                  : "Estudios / Eco / Rx Frecuentes"}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(docType === "Orden de Laboratorio"
                  ? MODAL_LAB_ITEMS
                  : MODAL_IMAGING_ITEMS
                ).map((item) => (
                  <label
                    key={item}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedChecks.includes(item)}
                      onChange={() => toggleChecklistItem(item)}
                    />
                    <span className="font-medium">{item}</span>
                  </label>
                ))}
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Estudio o Indicación Adicional
                </label>
                <input
                  type="text"
                  value={extraStudyText}
                  onChange={(e) => setExtraStudyText(e.target.value)}
                  placeholder="Especificar estudio adicional o preparación requerida..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>
          )}

          {docType === "Constancia Niño Sano" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs">
              <label className="block text-sm font-bold">
                Certificación y Aptitud (Constancia Niño Sano)
              </label>
              <textarea
                rows={4}
                value={certificationText}
                onChange={(e) => setCertificationText(e.target.value)}
                onBlur={(e) =>
                  setCertificationText(formatClinicalSentence(e.target.value))
                }
                className="w-full rounded-lg border border-slate-300 bg-white p-3 leading-relaxed"
              />
            </div>
          )}

          {docType === "Justificativo / Reposo" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold mb-1">
                    Días de Reposo
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={restDays}
                    onChange={(e) => setRestDays(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-semibold mb-1">
                    Cuidados / Observaciones del Reposo
                  </label>
                  <textarea
                    rows={3}
                    value={careInstructions}
                    onChange={(e) => setCareInstructions(e.target.value)}
                    onBlur={(e) =>
                      setCareInstructions(formatClinicalSentence(e.target.value))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white p-3 leading-relaxed"
                  />
                </div>
              </div>
            </div>
          )}

          {docType === "Informe Médico" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">
                  Resumen Clínico y Evolución
                </label>
                <textarea
                  rows={3}
                  value={medicalReportSummary}
                  onChange={(e) => setMedicalReportSummary(e.target.value)}
                  onBlur={(e) =>
                    setMedicalReportSummary(
                      formatClinicalSentence(e.target.value)
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 leading-relaxed"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Plan Terapéutico y Conducta
                </label>
                <textarea
                  rows={3}
                  value={therapeuticPlan}
                  onChange={(e) => setTherapeuticPlan(e.target.value)}
                  onBlur={(e) =>
                    setTherapeuticPlan(formatClinicalSentence(e.target.value))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 leading-relaxed"
                />
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">
                Vista Previa Estructurada · Código {docCode}
              </span>
              <span className="text-slate-500">
                Médico: {doctorName || "Médico Tratante"}
              </span>
            </div>
            <p className="whitespace-pre-line text-slate-700 leading-relaxed pt-1">
              {composedContentText}
            </p>
          </div>

          {statusMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
              {statusMessage}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cerrar
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="rounded-xl border border-slate-900 bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-100"
            >
              Exportar PDF / Imprimir
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveDocument()}
              className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              {saving ? "Guardando..." : "Guardar Documento"}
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
  const [headers, setHeaders] = useState<string[]>([]);
  const [records, setRecords] = useState<Record<string, string>[]>([]);
  const [patientOptions, setPatientOptions] = useState<PatientSummaryOption[]>(
    []
  );
  const [consultationOptions, setConsultationOptions] = useState<
    ConsultationOption[]
  >([]);
  const [doctorOptions, setDoctorOptions] = useState<string[]>([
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
  const [docsInitialPatientId, setDocsInitialPatientId] = useState<
    string | undefined
  >(undefined);
  const [docsInitialConsultationId, setDocsInitialConsultationId] = useState<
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

        const nextHeaders = Array.isArray(data.headers) ? data.headers : [];
        const nextRecords = Array.isArray(data.records) ? data.records : [];

        setHeaders(nextHeaders);
        setRecords(nextRecords);

        if (tabName === "Pacientes") {
          setPatientOptions(
            nextRecords.map((r, i) => ({
              id: getRecordId(r, i),
              name:
                r["Paciente"] ||
                r["Nombre del Paciente"] ||
                r["Nombre"] ||
                `Paciente #${i + 1}`,
              age: r["Edad"] || "",
              representative:
                r["Representante"] || r["Madre / Padre / Tutor"] || "",
              allergies: r["Alergias"] || r["Alergia"] || "",
              weightKg: r["Peso"] || r["Peso (kg)"] || "",
            }))
          );
        }

        if (tabName === "Consultas") {
          setConsultationOptions(
            nextRecords.map((r, i) => ({
              id: getRecordId(r, i),
              patientId: r["ID Paciente"] || r["Paciente ID"] || "",
              patientName: r["Paciente"] || r["Nombre"] || "",
              date: r["Fecha"] || "",
              cie10: r["CIE10"] || r["CIE-10"] || "",
              diagnosis: r["Diagnóstico"] || r["Diagnostico"] || "",
            }))
          );
        }

        if (tabName === "Médicos") {
          const names = nextRecords
            .map((r) => r["Médico"] || r["Medico"] || r["Nombre"] || "")
            .map((n) => n.trim())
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
        setHeaders([]);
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

  const editableColumns = useMemo(() => {
    const baseCols =
      headers.length > 0
        ? headers
        : DEFAULT_MODULE_FIELDS[clinicalTab] || ["ID", "Paciente", "Estado"];
    return baseCols.filter((col) => col.trim().toLowerCase() !== "id");
  }, [headers, clinicalTab]);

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
    const idCol =
      headers.find((h) => h.trim().toLowerCase() === "id") || "ID";
    const rowId = String(row[idCol] || row["id"] || `REG-${idx + 1}`).trim();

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
        headers.find((h) => h.trim().toLowerCase() === "id") || "ID";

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
          record: {
            ID: doc.id,
            Fecha: doc.createdAt,
            Paciente: doc.patientName,
            Tipo: doc.docType,
            CIE10: doc.cie10Code,
            Indicaciones: doc.contentText,
            Médico: doc.doctorName,
            Estado: "Emitido",
          },
        }),
      });
    } catch {
      // Mantiene el documento guardado en sesión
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
      setSelectedClientId(created.id);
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
    setSelectedClientId(acc.id);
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
    icon: string;
  }[] = [
    { key: "Métricas y Resumen", label: "Métricas y Resumen", icon: "📊" },
    { key: "Clientes SaaS", label: "Clientes SaaS", icon: "🏢" },
    { key: "Módulos por Cliente", label: "Módulos por Cliente", icon: "🧩" },
  ];

  const renderSidebar = (isMobileDrawer: boolean) => {
    const items = isOwner
      ? OWNER_MENU_ITEMS_LIST
      : CLINICAL_NAV.map((n) => ({ key: n.name, label: n.name, icon: n.icon }));

    return (
      <aside
        style={{
          backgroundColor: theme.sidebarBg,
          borderColor: theme.sidebarBorder,
          color: theme.sidebarText,
        }}
        className={`${
          isMobileDrawer
            ? "relative z-10 w-64 max-w-[85vw] min-h-screen flex flex-col border-r shadow-xl"
            : "hidden lg:flex w-64 shrink-0 min-h-screen flex-col border-r"
        }`}
      >
        <div
          style={{ borderColor: theme.sidebarBorder }}
          className="px-5 py-5 border-b flex items-center justify-between"
        >
          <div>
            <span
              style={{ color: theme.sidebarMuted }}
              className="text-[11px] uppercase tracking-widest font-semibold block"
            >
              {isOwner ? "Super Admin SaaS" : "CRM Clínico"}
            </span>
            <h2 className="text-base font-bold mt-0.5">
              {isOwner ? "Panel Propietario" : "Operación Cliente"}
            </h2>
          </div>
          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg px-2.5 py-1 text-sm opacity-80 hover:opacity-100"
              aria-label="Cerrar menú"
            >
              ✕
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
                  }
                  setMobileMenuOpen(false);
                }}
                style={
                  active
                    ? { backgroundColor: theme.sidebarActiveBg, color: "#ffffff" }
                    : { color: theme.sidebarText }
                }
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active ? "font-semibold shadow-2xs" : "hover:bg-white/10"
                }`}
              >
                <span>{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div
          style={{ borderColor: theme.sidebarBorder }}
          className="p-3 border-t space-y-2"
        >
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
          <div className="fixed inset-0 z-50 flex">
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

          <main className="flex-1 max-w-6xl mx-auto p-4 md:p-6 space-y-5">
            <header
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs`}
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className={`lg:hidden h-10 w-10 rounded-xl border ${theme.borderClass} flex items-center justify-center text-base font-bold`}
                  aria-label="Abrir menú"
                >
                  ☰
                </button>
                <div>
                  <h1 className="text-lg md:text-xl font-bold">{ownerMenu}</h1>
                  <p className={`text-xs ${theme.textMuted}`}>
                    Administración SaaS · Propietario ({theme.name})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  resetClientForm();
                  setOwnerMenu("Clientes SaaS");
                }}
                style={{ backgroundColor: theme.accentHex }}
                className="rounded-xl px-3.5 py-2 text-xs font-bold text-white"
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
                        setSelectedClientId(e.target.value);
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
  const visibleCols =
    headers.length > 0
      ? headers.slice(0, 7)
      : DEFAULT_MODULE_FIELDS[clinicalTab] || ["ID", "Paciente", "Estado"];

  return (
    <div
      style={{ backgroundColor: theme.canvasBg }}
      className={`min-h-screen transition-colors ${theme.textPrimary}`}
    >
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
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

        <main className="flex-1 max-w-6xl mx-auto p-4 md:p-6 space-y-5">
          <header
            style={{ backgroundColor: theme.surfaceBg }}
            className={`border ${theme.borderClass} rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs`}
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className={`lg:hidden h-10 w-10 rounded-xl border ${theme.borderClass} flex items-center justify-center text-base font-bold`}
                aria-label="Abrir menú"
              >
                ☰
              </button>
              <div>
                <h1 className="text-lg md:text-xl font-bold">{clinicalTab}</h1>
                <p className={`text-xs ${theme.textMuted}`}>
                  Rol: {role} · Tema activo: {theme.name}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDocsInitialPatientId(patientOptions[0]?.id);
                  setDocsInitialConsultationId(consultationOptions[0]?.id);
                  setDocsModalOpen(true);
                }}
                className={`rounded-xl border ${theme.borderClass} px-3.5 py-2 text-xs font-bold`}
              >
                Documentos Clínicos / PDF
              </button>

              {canEditCurrentModule && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-white"
                >
                  + Nuevo {clinicalTab}
                </button>
              )}

              {clinicalTab !== "Configuracion" && (
                <button
                  type="button"
                  onClick={() => void loadClinicalSheet(clinicalTab)}
                  className={`rounded-xl border ${theme.borderClass} px-3 py-2 text-xs font-semibold`}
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
                <h2 className="text-base font-bold">Configuracion del CRM</h2>
                <p className={`text-xs ${theme.textMuted}`}>
                  Selecciona el tema para cambiar el color interno del área de
                  trabajo y del menú lateral.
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
              className={`border ${theme.borderClass} rounded-xl p-5 shadow-2xs`}
            >
              {loadingSheet ? (
                <p className={`py-8 text-center text-xs ${theme.textMuted}`}>
                  Cargando {clinicalTab}...
                </p>
              ) : sheetError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 space-y-1">
                  <p className="font-bold">{sheetError}</p>
                  {sheetError.includes("GOOGLE_SHEETS_SPREADSHEET_ID") && (
                    <p>
                      Agrega la variable{" "}
                      <code>GOOGLE_SHEETS_SPREADSHEET_ID</code> en Vercel
                      (Settings → Environment Variables) con el ID{" "}
                      <code>{DEFAULT_SPREADSHEET_ID}</code> y vuelve a desplegar.
                    </p>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs text-left">
                    <thead
                      className={`border-b uppercase ${theme.borderClass} ${theme.textMuted}`}
                    >
                      <tr>
                        {visibleCols.map((col) => (
                          <th key={col} className="py-2.5 pr-4 whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                        {(canEditCurrentModule ||
                          clinicalTab === "Pacientes" ||
                          clinicalTab === "Consultas") && (
                          <th className="py-2.5 whitespace-nowrap">Acciones</th>
                        )}
                      </tr>
                    </thead>
                    <tbody
                      className={`divide-y ${
                        theme.isDark ? "divide-slate-800" : "divide-slate-200"
                      }`}
                    >
                      {records.length === 0 ? (
                        <tr>
                          <td
                            colSpan={visibleCols.length + 1}
                            className={`py-8 text-center ${theme.textMuted}`}
                          >
                            No hay registros en {clinicalTab}.
                          </td>
                        </tr>
                      ) : (
                        records.map((row, rIdx) => {
                          const rowId = getRecordId(row, rIdx);
                          return (
                            <tr key={rIdx}>
                              {visibleCols.map((col) => {
                                const val = row[col] ? String(row[col]) : "—";
                                const isBadge =
                                  col.toLowerCase().includes("estado") ||
                                  col.toLowerCase().includes("motivo");
                                return (
                                  <td
                                    key={col}
                                    className="py-2.5 pr-4 whitespace-nowrap"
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
                                <td className="py-2.5 whitespace-nowrap">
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
                                    {(clinicalTab === "Pacientes" ||
                                      clinicalTab === "Consultas") && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (clinicalTab === "Pacientes") {
                                            setDocsInitialPatientId(rowId);
                                            setDocsInitialConsultationId(
                                              consultationOptions[0]?.id
                                            );
                                          } else {
                                            setDocsInitialConsultationId(rowId);
                                            setDocsInitialPatientId(
                                              patientOptions[0]?.id
                                            );
                                          }
                                          setDocsModalOpen(true);
                                        }}
                                        style={{
                                          backgroundColor: theme.accentHex,
                                        }}
                                        className="rounded-lg px-2.5 py-1 text-[11px] font-bold text-white"
                                      >
                                        Documento / PDF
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
            className={`w-full max-w-xl rounded-2xl border ${theme.borderClass} p-5 shadow-2xl space-y-4 my-auto`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                {editingRowId
                  ? `Editar ${clinicalTab} (${editingRowId})`
                  : `+ Nuevo ${clinicalTab}`}
              </h2>
              <button
                type="button"
                onClick={() => setRecordModalOpen(false)}
                className={`text-sm ${theme.textMuted}`}
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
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
        existingDocuments={savedDocuments}
        onSaveDocument={handleSaveClinicalDoc}
        initialPatientId={docsInitialPatientId}
        initialConsultationId={docsInitialConsultationId}
      />
    </div>
  );
}
