"use client";

import { ClientLogoUploader } from "@/components/ClientLogoUploader";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

type OwnerMenuKey =
  | "Métricas y Resumen"
  | "Clientes SaaS"
  | "Módulos por Cliente";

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
  summary: string;
  dataAndPermissions: string;
  features: string[];
}

type UserPermissionKey =
  | "canCreateUsers"
  | "canChangePassword"
  | "canEditClinicalRecords"
  | "canIssueRecipesAndDocs"
  | "canManagePharmacyOrders"
  | "canViewFinancials";

type UserPermissionsMap = Record<UserPermissionKey, boolean>;

interface RegisteredClientUser {
  id: string;
  name: string;
  username: string;
  password: string;
  roleLabel: string;
  specialty?: string;
  mppsCode?: string;
  permissions?: UserPermissionsMap;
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
  logoUrl?: string;
  specialty?: string;
  mppsCode?: string;
  address?: string;
  users: RegisteredClientUser[];
}

interface ActiveClientSession {
  userId: string;
  username: string;
  userName: string;
  roleLabel: string;
  clientId: string;
  clientName?: string;
  planName?: string;
  moduleId?: string;
  permissions?: UserPermissionsMap;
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
  cedula: string;
  birthDate: string;
  age: string;
  ageGroup: string;
  sex: string;
  bloodGroup: string;
  representative: string;
  representativeIdDoc: string;
  phone: string;
  email: string;
  address: string;
  gestationalAge: string;
  birthAnthropometry: string;
  birthApgarScreening: string;
  allergies: string;
  weightKg: string;
  heightCm: string;
  headCircCm: string;
  lastDiagnosis: string;
  status: string;
  extraFields?: Record<string, string>;
}

interface ConsultationOption {
  id: string;
  patientId?: string;
  patientName?: string;
  date?: string;
  cie10?: string;
  diagnosis?: string;
  weightKg?: string;
  heightCm?: string;
  headCircCm?: string;
  vitals?: string;
  anamnesis?: string;
  physicalExam?: string;
  plan?: string;
  nextControl?: string;
  doctor?: string;
}

interface SavedClinicalDocument {
  id: string;
  docType: ClinicalDocumentType;
  patientId: string;
  patientName: string;
  patientCedula?: string;
  patientAge?: string;
  representative?: string;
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
}

interface VaccineCatalogItem {
  id: string;
  name: string;
  priceUsd: number;
  lot: string;
  nextDoseInterval: string;
  defaultDose: string;
}

interface BillingRecord {
  id: string;
  date: string;
  patientId: string;
  patientName: string;
  representative: string;
  phone?: string;
  category: "Consulta" | "Otro Servicio";
  concept: string;
  amountUsd: number;
  method: "Pago Móvil" | "Zelle" | "Efectivo USD" | "Pendiente";
  reference: string;
  status: "Pagado" | "Presupuesto";
  followUpNote: string;
}

interface ServiceCostItem {
  id: string;
  serviceName: string;
  category: "Consulta" | "Otro Servicio";
  priceUsd: number;
  notes: string;
}

interface InventoryItemRecord {
  id: string;
  name: string;
  category: "Biológicos / Vacunas" | "Descartables";
  lot: string;
  expiryDate: string;
  initialStock: number;
  inQty: number;
  outQty: number;
  minStock: number;
  costUsd: number;
  salePriceUsd: number;
}

const DEFAULT_SPREADSHEET_ID = "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0";
const BCV_RATE = 48.5;

const formatBs = (usdAmount: number): string =>
  (usdAmount * BCV_RATE).toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formattedBcvRate = BCV_RATE.toLocaleString("es-VE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const EDITABLE_MODULES = new Set([
  "Pacientes",
  "Agenda",
  "Consultas",
  "Vacunación",
  "Farmacia y Órdenes",
  "Presupuestos y Caja",
  "Inventario Vacunas e Insumos",
  "Médicos",
  "CIE10",
]);

const DELETABLE_MODULES = new Set([
  "Pacientes",
  "Agenda",
  "Consultas",
  "Vacunación",
  "Farmacia y Órdenes",
  "Médicos",
  "CIE10",
]);

const DEFAULT_MODULE_FIELDS: Record<string, string[]> = {
  Agenda: [
    "ID Cita",
    "Fecha",
    "Hora",
    "Paciente",
    "Cédula",
    "Representante",
    "Cédula Representante",
    "Teléfono",
    "Motivo",
    "Médico",
    "Estado",
  ],
  Pacientes: [
    "ID Paciente",
    "Nombres y Apellidos (Niño/a)",
    "Fecha de Nacimiento",
    "Edad Exacta Dinámica",
    "Grupo Etario",
    "Sexo",
    "Grupo Sanguíneo",
    "Cédula / Partida",
    "Nombre del Representante",
    "Cédula Representante",
    "WhatsApp (584...)",
    "Correo Electrónico",
    "Dirección / Zona",
    "EG al Nacer (Sem)",
    "Peso / Talla al Nacer",
    "Parto / Apgar / Tamizaje",
    "Peso Actual (kg)",
    "Talla Actual (cm)",
    "PC Actual (cm)",
    "Último Diagnóstico",
    "ALERTA ALERGIAS / RIESGO",
    "Estado",
  ],
  Consultas: [
    "ID Consulta",
    "Fecha",
    "ID Paciente",
    "Nombre Paciente",
    "Cédula",
    "Edad en Consulta",
    "Tipo de Consulta",
    "Médico Tratante",
    "Peso (kg)",
    "Talla (cm)",
    "Perímetro Cefálico (cm)",
    "IMC Automático",
    "Signos Vitales (T°/FC/FR/SatO2)",
    "Tipo de Alimentación",
    "Hitos Desarrollo Psicomotor",
    "Estado Nutricional (OMS)",
    "Representante",
    "Teléfono",
    "Alergias",
    "Motivo y Anamnesis",
    "Examen Físico por Sistemas",
    "Código CIE-10",
    "Diagnóstico CIE-10",
    "Plan Terapéutico e Indicaciones",
    "Próximo Control",
    "Estado",
  ],
  Vacunación: [
    "ID Vacuna",
    "ID Paciente",
    "Nombre Paciente",
    "Representante",
    "Teléfono",
    "Vacuna (PAI / SVPP)",
    "Precio Vacuna USD",
    "Dosis",
    "Fecha Aplicación",
    "Lote / Laboratorio",
    "Fecha Próxima Dosis",
    "Estado Inmunización",
  ],
  "Farmacia y Órdenes": [
    "ID Orden",
    "Fecha",
    "ID Paciente",
    "Nombre Paciente",
    "Representante",
    "Teléfono",
    "Tipo de Documento",
    "Diagnóstico",
    "Medicamentos / Solicitudes",
    "Posología / Indicaciones",
    "Médico Emisor",
    "Estado",
  ],
  "Presupuestos y Caja": [
    "ID Cobro",
    "Fecha",
    "ID Paciente",
    "Nombre Paciente",
    "Representante",
    "Teléfono",
    "Concepto / Servicio",
    "Monto USD ($)",
    "Tasa BCV",
    "Método Pago",
    "Referencia",
    "Estado",
  ],
  "Inventario Vacunas e Insumos": [
    "Código",
    "Producto / Vacuna / Insumo",
    "Categoría",
    "Lote",
    "Fecha Vencimiento",
    "Stock Actual",
    "Costo Unitario USD",
    "Paciente / Cliente Asociado",
    "Representante",
  ],
  Médicos: [
    "ID Médico",
    "Médico",
    "Especialidad",
    "MPPS",
    "Colegio Médico",
    "Teléfono",
    "Cliente / Paciente Asignado",
    "Representante",
    "Estado",
  ],
  CIE10: [
    "Código CIE-10",
    "Descripción",
    "Categoría",
    "Paciente / Cliente",
    "Representante",
    "Estado",
  ],
};

const INITIAL_PATIENTS: PatientSummaryOption[] = [
  {
    id: "PAC-001",
    name: "Camila Sofía Mendoza Ramos",
    cedula: "V-34.812.901",
    birthDate: "12/06/2026",
    age: "0a 6m 0d",
    ageGroup: "Lactante",
    sex: "Femenino",
    bloodGroup: "O+",
    representative: "María Elena Ramos",
    representativeIdDoc: "V-18.452.109",
    phone: "584243191347",
    email: "maria.ramos@gmail.com",
    address: "Urb. El Cafetal, Caracas",
    gestationalAge: "39 sem",
    birthAnthropometry: "3.200 kg / 50 cm",
    birthApgarScreening: "Eutócico / Apgar 9-10 / Tamizaje Normal",
    allergies: "APLV (Sospecha), Niega Alergia a Penicilina",
    weightKg: "7.4",
    heightCm: "66.5",
    headCircCm: "42.5",
    lastDiagnosis:
      "Z00.1 - Control de salud de rutina del niño (Puericultura / Niño Sano)",
    status: "Activo",
  },
  {
    id: "PAC-002",
    name: "Santiago Andrés Colmenares Ruiz",
    cedula: "V-33.409.118",
    birthDate: "18/03/2024",
    age: "2a 8m 24d",
    ageGroup: "Preescolar",
    sex: "Masculino",
    bloodGroup: "A+",
    representative: "Carlos Colmenares",
    representativeIdDoc: "V-16.782.345",
    phone: "584244103392",
    email: "carlos.colmenares@gmail.com",
    address: "Las Mercedes, Caracas",
    gestationalAge: "38 sem",
    birthAnthropometry: "3.450 kg / 51 cm",
    birthApgarScreening: "Cesárea / Apgar 8-9 / Tamizaje Normal",
    allergies: "ALERGIA A PENICILINA (Exantema severo)",
    weightKg: "13.8",
    heightCm: "91.0",
    headCircCm: "49.0",
    lastDiagnosis: "J02.9 - Faringitis aguda, no especificada",
    status: "En seguimiento",
  },
  {
    id: "PAC-003",
    name: "Valentina Victoria Brizuela Gómez",
    cedula: "V-35.002.441",
    birthDate: "12/11/2026",
    age: "0a 1m 0d",
    ageGroup: "Neonato",
    sex: "Femenino",
    bloodGroup: "O+",
    representative: "Patricia Gómez",
    representativeIdDoc: "V-20.145.890",
    phone: "584245558899",
    email: "pati.gomez@gmail.com",
    address: "Chacao, Caracas",
    gestationalAge: "36 sem (Pretérmino leve)",
    birthAnthropometry: "2.650 kg / 47 cm",
    birthApgarScreening: "Cesárea / Apgar 7-9 / Tamizaje Normal",
    allergies: "Sin alergias conocidas. Antecedente ictericia neonatal.",
    weightKg: "4.3",
    heightCm: "54.0",
    headCircCm: "36.5",
    lastDiagnosis: "Z00.1 - Control de Recién Nacido (1 mes)",
    status: "Activo",
  },
  {
    id: "PAC-004",
    name: "Mateo Alejandro Pérez Linares",
    cedula: "V-34.910.204",
    birthDate: "20/08/2025",
    age: "1a 3m 23d",
    ageGroup: "Lactante Mayor",
    sex: "Masculino",
    bloodGroup: "B+",
    representative: "Laura Linares",
    representativeIdDoc: "V-19.320.771",
    phone: "584145218890",
    email: "laura.linares@gmail.com",
    address: "Naguanagua, Carabobo",
    gestationalAge: "39 sem",
    birthAnthropometry: "3.100 kg / 49.5 cm",
    birthApgarScreening: "Eutócico / Apgar 9-9 / Tamizaje Normal",
    allergies: "Sin alergias registradas",
    weightKg: "10.6",
    heightCm: "78.0",
    headCircCm: "46.8",
    lastDiagnosis: "J00 - Rinofaringitis aguda",
    status: "Activo",
  },
  {
    id: "PAC-005",
    name: "Isabella Valentina Silva Herrera",
    cedula: "V-33.890.512",
    birthDate: "05/01/2023",
    age: "3a 11m 8d",
    ageGroup: "Preescolar",
    sex: "Femenino",
    bloodGroup: "AB+",
    representative: "Andrés Silva",
    representativeIdDoc: "V-15.908.412",
    phone: "584128904411",
    email: "andres.silva@gmail.com",
    address: "San Diego, Carabobo",
    gestationalAge: "38 sem",
    birthAnthropometry: "3.300 kg / 50.5 cm",
    birthApgarScreening: "Eutócico / Apgar 9-10 / Tamizaje Normal",
    allergies: "Sin alergias registradas",
    weightKg: "15.4",
    heightCm: "99.5",
    headCircCm: "50.2",
    lastDiagnosis: "Z00.1 - Control Niño Sano / Puericultura",
    status: "Activo",
  },
];

const patientToRecordRow = (p: PatientSummaryOption): Record<string, string> => ({
  "ID Paciente": p.id,
  "Nombres y Apellidos (Niño/a)": p.name,
  "Fecha de Nacimiento": p.birthDate,
  "Edad Exacta Dinámica": p.age,
  "Grupo Etario": p.ageGroup,
  Sexo: p.sex,
  "Grupo Sanguíneo": p.bloodGroup,
  "Cédula / Partida": p.cedula,
  "Nombre del Representante": p.representative,
  "Cédula Representante": p.representativeIdDoc,
  "WhatsApp (584...)": p.phone,
  "Correo Electrónico": p.email,
  "Dirección / Zona": p.address,
  "EG al Nacer (Sem)": p.gestationalAge,
  "Peso / Talla al Nacer": p.birthAnthropometry,
  "Parto / Apgar / Tamizaje": p.birthApgarScreening,
  "Peso Actual (kg)": p.weightKg,
  "Talla Actual (cm)": p.heightCm,
  "PC Actual (cm)": p.headCircCm,
  "Último Diagnóstico": p.lastDiagnosis,
  "ALERTA ALERGIAS / RIESGO": p.allergies,
  Estado: p.status,
  ...(p.extraFields || {}),
});

const INITIAL_CONSULTATIONS: ConsultationOption[] = [
  {
    id: "CON-001",
    patientId: "PAC-001",
    patientName: "Camila Sofía Mendoza Ramos",
    date: "12/12/2026",
    cie10: "Z00.1",
    diagnosis: "Control de salud de rutina del niño (Puericultura / Niño Sano)",
    weightKg: "7.4",
    heightCm: "66.5",
    headCircCm: "42.5",
    vitals: "T° 36.6°C · FC 118 lpm · FR 28 rpm · SatO2 99%",
    anamnesis:
      "Lactante de 6 meses acude a control de niño sano y puericultura. Lactancia materna complementada con alimentación sólida iniciada sin incidencias.",
    physicalExam:
      "Activa, reactiva, hidratada, mucosas húmedas, cardiopulmonar sin agregados, abdomen blando no doloroso, desarrollo psicomotor acorde a la edad.",
    plan: "Continuar lactancia materna, mantener esquema de vacunación al día y promover estimulación temprana.",
    nextControl: "12/01/2027",
    doctor: "Dr. Gustavo Brizuela (Pediatra Puericultor)",
  },
  {
    id: "CON-002",
    patientId: "PAC-002",
    patientName: "Santiago Andrés Colmenares Ruiz",
    date: "12/12/2026",
    cie10: "J02.9",
    diagnosis: "Consulta Patológica Urgencia / Faringitis aguda",
    weightKg: "13.8",
    heightCm: "91.0",
    headCircCm: "49.0",
    vitals: "T° 37.8°C · FC 112 lpm · FR 24 rpm · SatO2 98%",
    anamnesis:
      "Preescolar de 2 años con odinofagia y febrícula de 24 horas de evolución, tolerando líquidos.",
    physicalExam:
      "Orofaringe hiperémica sin exudado purulento, adenopatías cervicales pequeñas móviles, auscultación pulmonar limpia.",
    plan: "Hidratación oral abundante, antitérmico/analgésico según peso y reevaluación en 48 horas o ante signos de alarma.",
    nextControl: "14/12/2026",
    doctor: "Dr. Gustavo Brizuela (Pediatra Puericultor)",
  },
  {
    id: "CON-003",
    patientId: "PAC-003",
    patientName: "Valentina Victoria Brizuela Gómez",
    date: "12/12/2026",
    cie10: "Z00.1",
    diagnosis: "Control de Recién Nacido (1 mes)",
    weightKg: "4.3",
    heightCm: "54.0",
    headCircCm: "36.5",
    vitals: "T° 36.7°C · FC 132 lpm · FR 36 rpm · SatO2 99%",
    anamnesis:
      "Control de recién nacido a los 30 días de vida. Alimentación con lactancia materna exclusiva a libre demanda.",
    physicalExam:
      "Buen tono muscular, reflejos primitivos presentes, cordón umbilical cicatrizado, fontanela anterior normotensa.",
    plan: "Mantener lactancia materna exclusiva a libre demanda, higiene diaria y control mensual.",
    nextControl: "12/01/2027",
    doctor: "Dr. Gustavo Brizuela (Pediatra Puericultor)",
  },
  {
    id: "CON-004",
    patientId: "PAC-004",
    patientName: "Mateo Alejandro Pérez Linares",
    date: "12/12/2026",
    cie10: "J00",
    diagnosis: "Rinofaringitis aguda (resfriado común)",
    weightKg: "10.6",
    heightCm: "78.0",
    headCircCm: "46.8",
    vitals: "T° 37.1°C · FC 114 lpm · FR 26 rpm · SatO2 99%",
    anamnesis:
      "Lactante mayor con rinorrea serosa leve y congestión nasal de 2 días de evolución.",
    physicalExam:
      "Mucosa nasal congestiva, faringe levemente eritematosa, auscultación pulmonar limpia.",
    plan: "Lavados nasales con solución salina fisiológica, hidratación oral y control evolutivo.",
    nextControl: "16/12/2026",
    doctor: "Dr. Gustavo Brizuela (Pediatra Puericultor)",
  },
  {
    id: "CON-005",
    patientId: "PAC-005",
    patientName: "Isabella Valentina Silva Herrera",
    date: "12/12/2026",
    cie10: "Z00.1",
    diagnosis: "Control Niño Sano / Puericultura",
    weightKg: "15.4",
    heightCm: "99.5",
    headCircCm: "50.2",
    vitals: "T° 36.5°C · FC 104 lpm · FR 22 rpm · SatO2 99%",
    anamnesis:
      "Preescolar en control de crecimiento y desarrollo sin síntomas agudos.",
    physicalExam:
      "Eutrófica, buen estado general, desarrollo psicomotor y lenguaje acordes a su edad.",
    plan: "Mantener alimentación balanceada, higiene bucal y control semestral o según requerimiento.",
    nextControl: "12/06/2027",
    doctor: "Dra. Valentina Rojas",
  },
];

const INITIAL_SEED_RECORDS: Record<string, Record<string, string>[]> = {
  Agenda: [
    {
      "ID Cita": "CIT-001",
      Fecha: "13/12/2026",
      Hora: "09:00 AM",
      Paciente: "Camila Sofía Mendoza Ramos",
      Cédula: "V-34.812.901",
      Representante: "María Elena Ramos",
      "Cédula Representante": "V-18.452.109",
      Teléfono: "584243191347",
      Motivo: "Control Niño Sano / Puericultura",
      Médico: "Dr. Gustavo Brizuela (Pediatra Puericultor)",
      Estado: "Confirmada",
    },
    {
      "ID Cita": "CIT-002",
      Fecha: "13/12/2026",
      Hora: "10:15 AM",
      Paciente: "Santiago Andrés Colmenares Ruiz",
      Cédula: "V-33.409.118",
      Representante: "Carlos Colmenares",
      "Cédula Representante": "V-16.782.345",
      Teléfono: "584244103392",
      Motivo: "Reevaluación Faringitis Aguda",
      Médico: "Dr. Gustavo Brizuela (Pediatra Puericultor)",
      Estado: "Pendiente",
    },
    {
      "ID Cita": "CIT-003",
      Fecha: "13/12/2026",
      Hora: "11:30 AM",
      Paciente: "Valentina Victoria Brizuela Gómez",
      Cédula: "V-35.002.441",
      Representante: "Patricia Gómez",
      "Cédula Representante": "V-20.145.890",
      Teléfono: "584245558899",
      Motivo: "Control Recién Nacido y Vacuna",
      Médico: "Dra. Valentina Rojas",
      Estado: "Atendida",
    },
  ],
  Pacientes: INITIAL_PATIENTS.map(patientToRecordRow),
  Consultas: INITIAL_CONSULTATIONS.map((c) => {
    const p = INITIAL_PATIENTS.find((item) => item.id === c.patientId);
    return {
      "ID Consulta": c.id,
      Fecha: c.date || "12/12/2026",
      "ID Paciente": c.patientId || "",
      "Nombre Paciente": c.patientName || "",
      Cédula: p?.cedula || "—",
      "Edad en Consulta": p?.age || "—",
      "Tipo de Consulta": c.cie10 === "J02.9" ? "Patológica" : "Puericultura",
      "Médico Tratante": c.doctor || "Dr. Gustavo Brizuela",
      "Peso (kg)": c.weightKg || "",
      "Talla (cm)": c.heightCm || "",
      "Perímetro Cefálico (cm)": c.headCircCm || "",
      "IMC Automático": "16.7",
      "Signos Vitales (T°/FC/FR/SatO2)": c.vitals || "",
      "Tipo de Alimentación": "Lactancia materna + complementaria",
      "Hitos Desarrollo Psicomotor": "Acorde a edad cronológica",
      "Estado Nutricional (OMS)": "Eutrófico",
      Representante: p?.representative || "—",
      Teléfono: p?.phone || "—",
      Alergias: p?.allergies || "Sin alergias registradas",
      "Motivo y Anamnesis": c.anamnesis || "",
      "Examen Físico por Sistemas": c.physicalExam || "",
      "Código CIE-10": c.cie10 || "",
      "Diagnóstico CIE-10": c.diagnosis || "",
      "Plan Terapéutico e Indicaciones": c.plan || "",
      "Próximo Control": c.nextControl || "",
      Estado: "Atendida",
    };
  }),
  Vacunación: [
    {
      "ID Vacuna": "VAC-001",
      "ID Paciente": "PAC-001",
      "Nombre Paciente": "Camila Sofía Mendoza Ramos",
      Representante: "María Elena Ramos",
      Teléfono: "584243191347",
      "Vacuna (PAI / SVPP)": "Vacuna Pentavalente (DPThbHib)",
      "Precio Vacuna USD": "$45.00",
      Dosis: "1ra Dosis",
      "Fecha Aplicación": "12/12/2026",
      "Lote / Laboratorio": "L-PENT-204",
      "Fecha Próxima Dosis": "10/02/2027",
      "Estado Inmunización": "Esquema al día",
    },
    {
      "ID Vacuna": "VAC-002",
      "ID Paciente": "PAC-002",
      "Nombre Paciente": "Santiago Andrés Colmenares Ruiz",
      Representante: "Carlos Colmenares",
      Teléfono: "584244103392",
      "Vacuna (PAI / SVPP)": "Vacuna Influenza Pediátrica Tetravalente",
      "Precio Vacuna USD": "$35.00",
      Dosis: "Dosis Anual",
      "Fecha Aplicación": "12/12/2026",
      "Lote / Laboratorio": "L-INF-2026",
      "Fecha Próxima Dosis": "11/01/2027",
      "Estado Inmunización": "Pendiente refuerzo",
    },
    {
      "ID Vacuna": "VAC-003",
      "ID Paciente": "PAC-003",
      "Nombre Paciente": "Valentina Victoria Brizuela Gómez",
      Representante: "Patricia Gómez",
      Teléfono: "584245558899",
      "Vacuna (PAI / SVPP)": "Vacuna Neumococo Conjugada (13V)",
      "Precio Vacuna USD": "$85.00",
      Dosis: "1ra Dosis",
      "Fecha Aplicación": "12/12/2026",
      "Lote / Laboratorio": "L-NEUM-881",
      "Fecha Próxima Dosis": "10/02/2027",
      "Estado Inmunización": "Esquema al día",
    },
  ],
  "Farmacia y Órdenes": [
    {
      "ID Orden": "ORD-001",
      Fecha: "12/12/2026",
      "ID Paciente": "PAC-001",
      "Nombre Paciente": "Camila Sofía Mendoza Ramos",
      Representante: "María Elena Ramos",
      Teléfono: "584243191347",
      "Tipo de Documento": "Récipe Médico",
      Diagnóstico: "Z00.1 - Control de salud de rutina del niño",
      "Medicamentos / Solicitudes": "Vitamina D3 gotas pediátricas",
      "Posología / Indicaciones": "400 UI vía oral cada 24 horas",
      "Médico Emisor": "Dr. Gustavo Brizuela (Pediatra Puericultor)",
      Estado: "Emitido",
    },
    {
      "ID Orden": "ORD-002",
      Fecha: "12/12/2026",
      "ID Paciente": "PAC-002",
      "Nombre Paciente": "Santiago Andrés Colmenares Ruiz",
      Representante: "Carlos Colmenares",
      Teléfono: "584244103392",
      "Tipo de Documento": "Orden de Laboratorio",
      Diagnóstico: "J02.9 - Faringitis aguda",
      "Medicamentos / Solicitudes": "Hematología Completa + PCR",
      "Posología / Indicaciones": "Traer resultado a control médico",
      "Médico Emisor": "Dr. Gustavo Brizuela (Pediatra Puericultor)",
      Estado: "Pendiente",
    },
    {
      "ID Orden": "ORD-003",
      Fecha: "12/12/2026",
      "ID Paciente": "PAC-003",
      "Nombre Paciente": "Valentina Victoria Brizuela Gómez",
      Representante: "Patricia Gómez",
      Teléfono: "584245558899",
      "Tipo de Documento": "Constancia Niño Sano",
      Diagnóstico: "Z00.1 - Control de Recién Nacido (1 mes)",
      "Medicamentos / Solicitudes":
        "Constancia de control pediátrico y puericultura",
      "Posología / Indicaciones": "Control mensual de crecimiento y desarrollo",
      "Médico Emisor": "Dra. Valentina Rojas",
      Estado: "Emitido",
    },
  ],
  Médicos: [
    {
      "ID Médico": "MED-001",
      Médico: "Dr. Gustavo Brizuela (Pediatra Puericultor)",
      Especialidad: "Pediatría Médica y Puericultura",
      MPPS: "98.412",
      "Colegio Médico": "14.205",
      Teléfono: "(0414) 555-0190",
      "Cliente / Paciente Asignado": "Camila Sofía Mendoza Ramos",
      Representante: "María Elena Ramos",
      Estado: "Habilitado",
    },
    {
      "ID Médico": "MED-002",
      Médico: "Dra. Valentina Rojas",
      Especialidad: "Pediatría y Neonatología",
      MPPS: "104.882",
      "Colegio Médico": "16.880",
      Teléfono: "(0424) 555-0144",
      "Cliente / Paciente Asignado": "Valentina Victoria Brizuela Gómez",
      Representante: "Patricia Gómez",
      Estado: "Habilitado",
    },
  ],
  CIE10: [
    {
      "Código CIE-10": "Z00.1",
      Descripción: "Control de salud de rutina del niño (Puericultura / Niño Sano)",
      Categoría: "Puericultura",
      "Paciente / Cliente": "Camila Sofía Mendoza Ramos",
      Representante: "María Elena Ramos",
      Estado: "Activo",
    },
    {
      "Código CIE-10": "J02.9",
      Descripción: "Faringitis aguda, no especificada",
      Categoría: "Respiratorio",
      "Paciente / Cliente": "Santiago Andrés Colmenares Ruiz",
      Representante: "Carlos Colmenares",
      Estado: "Activo",
    },
    {
      "Código CIE-10": "J00",
      Descripción: "Rinofaringitis aguda (resfriado común)",
      Categoría: "Respiratorio",
      "Paciente / Cliente": "Mateo Alejandro Pérez Linares",
      Representante: "Laura Linares",
      Estado: "Activo",
    },
  ],
};

const VACCINE_CATALOG: VaccineCatalogItem[] = [
  {
    id: "VAC-PENT",
    name: "Vacuna Pentavalente (DPThbHib)",
    priceUsd: 45,
    lot: "L-PENT-204",
    nextDoseInterval: "60 días",
    defaultDose: "1ra Dosis",
  },
  {
    id: "VAC-NEUM",
    name: "Vacuna Neumococo Conjugada (13V)",
    priceUsd: 85,
    lot: "L-NEUM-881",
    nextDoseInterval: "60 días",
    defaultDose: "1ra Dosis",
  },
  {
    id: "VAC-ROTA",
    name: "Vacuna Rotavirus Monovalente",
    priceUsd: 50,
    lot: "L-ROTA-774",
    nextDoseInterval: "60 días",
    defaultDose: "1ra Dosis",
  },
  {
    id: "VAC-SRP",
    name: "Vacuna SRP (Trivalente Viral)",
    priceUsd: 40,
    lot: "L-SRP-4402",
    nextDoseInterval: "180 días",
    defaultDose: "1ra Dosis",
  },
  {
    id: "VAC-INF",
    name: "Vacuna Influenza Pediátrica Tetravalente",
    priceUsd: 35,
    lot: "L-INF-2026",
    nextDoseInterval: "30 días",
    defaultDose: "Dosis Anual",
  },
  {
    id: "VAC-HEPA",
    name: "Vacuna Hepatitis A Pediátrica (Havrix)",
    priceUsd: 55,
    lot: "L-HEPA-302",
    nextDoseInterval: "180 días",
    defaultDose: "1ra Dosis",
  },
  {
    id: "VAC-VARI",
    name: "Vacuna Varicela (Varivax)",
    priceUsd: 65,
    lot: "L-VARI-115",
    nextDoseInterval: "90 días",
    defaultDose: "1ra Dosis",
  },
];

const INITIAL_SERVICE_COSTS: ServiceCostItem[] = [
  {
    id: "SRV-01",
    serviceName: "Consulta Control Niño Sano / Puericultura",
    category: "Consulta",
    priceUsd: 50,
    notes: "Evaluación antropométrica, desarrollo psicomotor y plan.",
  },
  {
    id: "SRV-02",
    serviceName: "Consulta Patológica / Urgencia Pediátrica",
    category: "Consulta",
    priceUsd: 60,
    notes: "Evaluación clínica aguda, signos vitales y conducta.",
  },
  {
    id: "SRV-03",
    serviceName: "Aplicación de Vacuna / Inmunización",
    category: "Otro Servicio",
    priceUsd: 45,
    notes: "Incluye biológicos según esquema y registro en ficha.",
  },
  {
    id: "SRV-04",
    serviceName: "Constancia / Informe Médico / Justificativo",
    category: "Otro Servicio",
    priceUsd: 20,
    notes: "Emisión formal con sello y firma médica.",
  },
];

const INITIAL_BILLING_RECORDS: BillingRecord[] = [
  {
    id: "COB-001",
    date: "12/12/2026",
    patientId: "PAC-001",
    patientName: "Camila Sofía Mendoza Ramos",
    representative: "María Elena Ramos",
    phone: "584243191347",
    category: "Consulta",
    concept: "Consulta Control Niño Sano + Inmunización",
    amountUsd: 50,
    method: "Pago Móvil",
    reference: "PM-982341",
    status: "Pagado",
    followUpNote: "Control de peso y esquema de vacunación al día.",
  },
  {
    id: "COB-002",
    date: "12/12/2026",
    patientId: "PAC-002",
    patientName: "Santiago Andrés Colmenares Ruiz",
    representative: "Carlos Colmenares",
    phone: "584244103392",
    category: "Consulta",
    concept: "Consulta Patológica Urgencia",
    amountUsd: 60,
    method: "Zelle",
    reference: "ZL-774019",
    status: "Pagado",
    followUpNote: "Evolución clínica favorable en 48-72 horas.",
  },
  {
    id: "COB-003",
    date: "12/12/2026",
    patientId: "PAC-003",
    patientName: "Valentina Victoria Brizuela Gómez",
    representative: "Patricia Gómez",
    phone: "584245558899",
    category: "Consulta",
    concept: "Control de Recién Nacido (1 mes)",
    amountUsd: 50,
    method: "Efectivo USD",
    reference: "Billete 50 USD S-0912",
    status: "Pagado",
    followUpNote: "Lactancia materna exclusiva y control mensual.",
  },
  {
    id: "COB-004",
    date: "12/12/2026",
    patientId: "PAC-001",
    patientName: "Camila Sofía Mendoza Ramos",
    representative: "María Elena Ramos",
    phone: "584243191347",
    category: "Otro Servicio",
    concept: "Presupuesto Vacuna Antineumocócica y Meningocócica",
    amountUsd: 120,
    method: "Pendiente",
    reference: "Por definir",
    status: "Presupuesto",
    followUpNote: "Alta probabilidad para próxima semana",
  },
];

const INITIAL_INVENTORY_ITEMS: InventoryItemRecord[] = [
  {
    id: "INS-001",
    name: "Vacuna Pentavalente (DPThbHib)",
    category: "Biológicos / Vacunas",
    lot: "L-PENT-204",
    expiryDate: "20/08/2026",
    initialStock: 25,
    inQty: 10,
    outQty: 12,
    minStock: 10,
    costUsd: 28,
    salePriceUsd: 45,
  },
  {
    id: "INS-002",
    name: "Vacuna Neumococo Conjugada (13V)",
    category: "Biológicos / Vacunas",
    lot: "L-NEUM-881",
    expiryDate: "15/10/2026",
    initialStock: 15,
    inQty: 5,
    outQty: 16,
    minStock: 8,
    costUsd: 55,
    salePriceUsd: 85,
  },
  {
    id: "INS-003",
    name: "Vacuna Rotavirus Monovalente",
    category: "Biológicos / Vacunas",
    lot: "L-ROTA-774",
    expiryDate: "30/05/2026",
    initialStock: 20,
    inQty: 10,
    outQty: 15,
    minStock: 8,
    costUsd: 32,
    salePriceUsd: 50,
  },
  {
    id: "INS-004",
    name: "Vacuna SRP (Trivalente Viral)",
    category: "Biológicos / Vacunas",
    lot: "L-SRP-4402",
    expiryDate: "15/07/2026",
    initialStock: 18,
    inQty: 6,
    outQty: 8,
    minStock: 6,
    costUsd: 22,
    salePriceUsd: 40,
  },
  {
    id: "INS-005",
    name: "Vacuna Influenza Pediátrica Tetravalente",
    category: "Biológicos / Vacunas",
    lot: "L-INF-2026",
    expiryDate: "30/11/2026",
    initialStock: 30,
    inQty: 15,
    outQty: 28,
    minStock: 10,
    costUsd: 18,
    salePriceUsd: 35,
  },
  {
    id: "INS-006",
    name: 'Jeringas Descartables 1ml (Aguja 25G x 5/8") Caja x100',
    category: "Descartables",
    lot: "J-1009",
    expiryDate: "01/04/2028",
    initialStock: 10,
    inQty: 5,
    outQty: 12,
    minStock: 5,
    costUsd: 12,
    salePriceUsd: 20,
  },
  {
    id: "INS-007",
    name: "Vacuna Hepatitis A Pediátrica (Havrix)",
    category: "Biológicos / Vacunas",
    lot: "L-HEPA-302",
    expiryDate: "15/12/2026",
    initialStock: 12,
    inQty: 4,
    outQty: 11,
    minStock: 6,
    costUsd: 35,
    salePriceUsd: 55,
  },
  {
    id: "INS-008",
    name: "Vacuna Varicela (Varivax)",
    category: "Biológicos / Vacunas",
    lot: "L-VARI-115",
    expiryDate: "20/09/2026",
    initialStock: 15,
    inQty: 5,
    outQty: 7,
    minStock: 5,
    costUsd: 42,
    salePriceUsd: 65,
  },
];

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
    summary:
      "Base operativa para consultorio o clínica: agenda, registro de pacientes y fichas esenciales.",
    dataAndPermissions:
      "Información permitida: agenda y ficha base de registro. Permisos: lectura y escritura operativa para hasta 2 usuarios.",
    features: [
      "Agenda de citas y seguimiento de estados",
      "Directorio maestro de pacientes y representantes",
      "Alertas de alergias y riesgos clínicos",
      "Hasta 2 usuarios habilitados con gestión de permisos",
      "Personalización de temas visuales",
    ],
  },
  {
    id: "MOD-2",
    name: "Módulo Pediátrico Integral",
    priceUsd: 45,
    maxUsers: 3,
    summary:
      "Gestión pediátrica completa: consultas, crecimiento/antropometría, vacunación, órdenes/PDF y caja.",
    dataAndPermissions:
      "Información permitida: historial clínico, vacunación, órdenes y caja. Permisos: gestión multi-usuario (hasta 3 cuentas) con control por rol.",
    features: [
      "Todo lo incluido en Esencial Clínico",
      "Consultas médicas, antropometría (peso/talla/IMC) y CIE-10",
      "Esquema de Vacunación y Farmacia / Órdenes en PDF",
      "Presupuestos y Caja en USD y Bs. (tasa BCV)",
      "Directorio de médicos y hasta 3 usuarios con permisos",
    ],
  },
  {
    id: "MOD-3",
    name: "Módulo Multi-Consultorio Pro",
    priceUsd: 75,
    maxUsers: 5,
    summary:
      "Operación avanzada con inventario de vacunas/insumos, múltiples médicos y hasta 5 usuarios activos.",
    dataAndPermissions:
      "Información permitida: operación completa, inventario, reportes y multi-sede. Permisos: creación y administración de hasta 5 usuarios del cliente.",
    features: [
      "Todo lo incluido en Pediátrico Integral",
      "Inventario de Vacunas e Insumos con alertas de stock crítico",
      "Múltiples médicos con especialidad y código MPPS en récipes",
      "Control total de usuarios y permisos (hasta 5 cuentas)",
    ],
  },
];

const DEFAULT_USER_PERMISSIONS: Record<string, UserPermissionsMap> = {
  "Administrador Cliente": {
    canCreateUsers: true,
    canChangePassword: true,
    canEditClinicalRecords: true,
    canIssueRecipesAndDocs: true,
    canManagePharmacyOrders: true,
    canViewFinancials: true,
  },
  "Administrador Clínica": {
    canCreateUsers: true,
    canChangePassword: true,
    canEditClinicalRecords: true,
    canIssueRecipesAndDocs: true,
    canManagePharmacyOrders: true,
    canViewFinancials: true,
  },
  "Dirección Médica": {
    canCreateUsers: true,
    canChangePassword: true,
    canEditClinicalRecords: true,
    canIssueRecipesAndDocs: true,
    canManagePharmacyOrders: true,
    canViewFinancials: true,
  },
  Médico: {
    canCreateUsers: false,
    canChangePassword: true,
    canEditClinicalRecords: true,
    canIssueRecipesAndDocs: true,
    canManagePharmacyOrders: true,
    canViewFinancials: false,
  },
  "Médico Pediatra": {
    canCreateUsers: false,
    canChangePassword: true,
    canEditClinicalRecords: true,
    canIssueRecipesAndDocs: true,
    canManagePharmacyOrders: true,
    canViewFinancials: false,
  },
  Enfermería: {
    canCreateUsers: false,
    canChangePassword: true,
    canEditClinicalRecords: true,
    canIssueRecipesAndDocs: false,
    canManagePharmacyOrders: false,
    canViewFinancials: false,
  },
  Recepción: {
    canCreateUsers: false,
    canChangePassword: true,
    canEditClinicalRecords: false,
    canIssueRecipesAndDocs: false,
    canManagePharmacyOrders: true,
    canViewFinancials: false,
  },
};

const PERMISSION_OPTIONS_LIST: {
  key: UserPermissionKey;
  label: string;
  shortLabel: string;
  badgeClass: string;
}[] = [
  {
    key: "canCreateUsers",
    label: "Crear usuarios",
    shortLabel: "Crear usuarios",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    key: "canChangePassword",
    label: "Cambiar clave",
    shortLabel: "Cambiar clave",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  {
    key: "canEditClinicalRecords",
    label: "Editar historias",
    shortLabel: "Editar historias",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  {
    key: "canIssueRecipesAndDocs",
    label: "Emitir récipes",
    shortLabel: "Emitir récipes",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  {
    key: "canManagePharmacyOrders",
    label: "Farmacia/Órdenes",
    shortLabel: "Farmacia/Órdenes",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
  },
  {
    key: "canViewFinancials",
    label: "Ver finanzas",
    shortLabel: "Ver finanzas",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
];

function getPermissionsForRole(role: string): UserPermissionsMap {
  return {
    ...(DEFAULT_USER_PERMISSIONS[role] || DEFAULT_USER_PERMISSIONS["Médico"]),
  };
}

function normalizeUserPermissions(
  rawPerms: unknown,
  roleLabel: string
): UserPermissionsMap {
  const base = getPermissionsForRole(roleLabel);
  if (!rawPerms || typeof rawPerms !== "object" || Array.isArray(rawPerms)) {
    return base;
  }
  const src = rawPerms as Record<string, unknown>;
  const pickBool = (
    primaryKey: UserPermissionKey,
    aliasKey: string,
    fallback: boolean
  ): boolean => {
    if (typeof src[primaryKey] === "boolean") return src[primaryKey] as boolean;
    if (typeof src[aliasKey] === "boolean") return src[aliasKey] as boolean;
    return fallback;
  };
  return {
    canCreateUsers: pickBool("canCreateUsers", "crearUsuarios", base.canCreateUsers),
    canChangePassword: pickBool("canChangePassword", "cambiarClave", base.canChangePassword),
    canEditClinicalRecords: pickBool(
      "canEditClinicalRecords",
      "editarHistorias",
      base.canEditClinicalRecords
    ),
    canIssueRecipesAndDocs: pickBool(
      "canIssueRecipesAndDocs",
      "emitirRecipes",
      base.canIssueRecipesAndDocs
    ),
    canManagePharmacyOrders: pickBool(
      "canManagePharmacyOrders",
      "farmaciaOrdenes",
      base.canManagePharmacyOrders
    ),
    canViewFinancials: pickBool("canViewFinancials", "verFinanzas", base.canViewFinancials),
  };
}

function isMedicalRoleLabel(role: string): boolean {
  const clean = String(role || "").toLowerCase();
  return (
    clean.includes("médico") ||
    clean.includes("medico") ||
    clean.includes("pediatra") ||
    clean.includes("admin") ||
    clean.includes("dirección") ||
    clean.includes("direccion")
  );
}

const INITIAL_SAAS_CLIENTS: SaasClientAccount[] = [
  {
    id: "CTA-001",
    clientName: "Clínica Pediátrica San Diego",
    ownerName: "Dra. Valentina Rojas",
    email: "admin@sanjosepediatria.com",
    spreadsheetId: DEFAULT_SPREADSHEET_ID,
    planName: "Módulo Multi-Consultorio Pro",
    monthlyPriceUsd: 75,
    status: "Activo",
    dueDate: "15/01/2027",
    moduleIds: ["MOD-1", "MOD-2", "MOD-3"],
    userLimit: 5,
    specialty: "Pediatría Médica y Puericultura",
    mppsCode: "MPPS: 98.412 · CM: 14.205",
    address: "C.C. San Diego, Nivel 2, Consultorio 204, San Diego, Carabobo",
    users: [
      {
        id: "USR-101",
        name: "Dra. Valentina Rojas",
        username: "vrojas.admin",
        password: "1234",
        roleLabel: "Administrador Clínica",
        specialty: "Pediatría Médica y Puericultura",
        mppsCode: "MPPS: 98.412",
        permissions: getPermissionsForRole("Administrador Clínica"),
        active: true,
      },
      {
        id: "USR-102",
        name: "Lic. Carmen Silva",
        username: "csilva.recepcion",
        password: "1234",
        roleLabel: "Recepción",
        permissions: getPermissionsForRole("Recepción"),
        active: true,
      },
      {
        id: "USR-103",
        name: "Dr. Gustavo Brizuela",
        username: "gbrizuela.pediatra",
        password: "1234",
        roleLabel: "Médico Pediatra",
        specialty: "Pediatría y Puericultura",
        mppsCode: "MPPS: 104.521",
        permissions: getPermissionsForRole("Médico Pediatra"),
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
    planName: "Módulo Esencial Clínico",
    monthlyPriceUsd: 25,
    status: "Por vencer",
    dueDate: "22/12/2026",
    moduleIds: ["MOD-1", "MOD-2"],
    userLimit: 3,
    users: [
      {
        id: "USR-201",
        name: "Dr. Carlos Rivas",
        username: "crivas.titular",
        password: "1234",
        roleLabel: "Administrador Clínica",
        active: true,
      },
      {
        id: "USR-202",
        name: "Enf. Luisa Pérez",
        username: "lperez.vacunas",
        password: "1234",
        roleLabel: "Enfermería",
        active: true,
      },
    ],
  },
  {
    id: "CTA-003",
    clientName: "Centro Médico Infantil Valencia",
    ownerName: "Dra. Mariela Torres",
    email: "coordinacion@cmivalencia.com",
    spreadsheetId: DEFAULT_SPREADSHEET_ID,
    planName: "Módulo Multi-Consultorio Pro",
    monthlyPriceUsd: 75,
    status: "Activo",
    dueDate: "28/01/2027",
    moduleIds: ["MOD-1", "MOD-2", "MOD-3"],
    userLimit: 5,
    users: [
      {
        id: "USR-301",
        name: "Dra. Mariela Torres",
        username: "mtorres.directora",
        password: "1234",
        roleLabel: "Dirección Médica",
        active: true,
      },
    ],
  },
];

const CLINICAL_NAV: ClinicalNavItem[] = [
  { name: "Agenda", subtitle: "Citas programadas y horarios" },
  {
    name: "Pacientes",
    subtitle: "Expedientes completos, representantes y alertas",
  },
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
    name: "Usuarios",
    subtitle: "Gestión de usuarios, roles y permisos",
  },
  {
    name: "Configuracion",
    subtitle: "Apariencia del CRM y tema visual",
  },
];

const MODULE_ALLOWED_TABS: Record<string, string[]> = {
  "MOD-1": ["Agenda", "Pacientes", "Configuracion"],
  "MOD-2": [
    "Agenda",
    "Pacientes",
    "Consultas",
    "Vacunación",
    "Farmacia y Órdenes",
    "Presupuestos y Caja",
    "Médicos",
    "CIE10",
    "Configuracion",
  ],
  "MOD-3": CLINICAL_NAV.map((item) => item.name),
};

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
  },
  {
    id: "ibuprofeno",
    label: "Ibuprofeno Pediátrico Suspensión 100 mg / 5 mL",
    presentation: "Suspensión 100 mg / 5 mL",
    mgPerKgPerDay: 30,
    dosesPerDay: 3,
    mgPer5Ml: 100,
  },
  {
    id: "amoxicilina",
    label: "Amoxicilina Suspensión 250 mg / 5 mL",
    presentation: "Suspensión 250 mg / 5 mL",
    mgPerKgPerDay: 50,
    dosesPerDay: 3,
    mgPer5Ml: 250,
  },
  {
    id: "cetirizina",
    label: "Cetirizina Jarabe 5 mg / 5 mL",
    presentation: "Jarabe 5 mg / 5 mL",
    mgPerKgPerDay: 0.25,
    dosesPerDay: 1,
    mgPer5Ml: 5,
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
  {
    code: "Z00.1",
    label: "Control de salud de rutina del niño (Puericultura / Niño Sano)",
  },
  { code: "J00", label: "Rinofaringitis aguda (resfriado común)" },
  { code: "J02.9", label: "Faringitis aguda, no especificada" },
  { code: "J20.9", label: "Bronquitis aguda, no especificada" },
  { code: "K59.1", label: "Diarrea de origen funcional / infecciosa leve" },
  { code: "R50.9", label: "Fiebre, no especificada" },
];

const ROLE_STORAGE_KEY = "crm_role_mode";
const THEME_STORAGE_KEY = "crm_theme_preset";
const SHEET_ID_STORAGE_KEY = "crm_spreadsheet_id";
const CLIENT_SESSION_STORAGE_KEY = "crm_client_session";
const SAAS_CLIENTS_STORAGE_KEY = "crm_saas_clients_v2";
const SAAS_MODULES_STORAGE_KEY = "crm_saas_modules_v2";

function getInitials(text: string): string {
  const parts = String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "CR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
}

function normalizeRole(raw: string | null | undefined): "propietario" | "cliente" {
  const clean = (raw || "").trim().toLowerCase();
  return clean === "propietario" || clean === "owner" ? "propietario" : "cliente";
}

const OWNER_PORTAL_EMAIL = "gustavobrizuela88@gmail.com";
const OWNER_PORTAL_ALIASES = ["propietario", "owner", "gustavobrizuela88@gmail.com"];
const OWNER_PORTAL_QUICK_PASS = "1234";
const OWNER_PORTAL_HOST_DEFAULT =
  "crm-clinico-pediatria-jpqrc2voc-crm-pediatrico.vercel.app";

function isOwnerDirectHostOrEnv(hostname?: string): boolean {
  const allowFlag = (process.env.NEXT_PUBLIC_ALLOW_DIRECT_OWNER || "")
    .trim()
    .toLowerCase();
  if (allowFlag === "false" || allowFlag === "0" || allowFlag === "off") {
    return false;
  }

  const host = (hostname || "").trim().toLowerCase();
  const configuredHosts = (process.env.NEXT_PUBLIC_OWNER_DIRECT_HOST || "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  if (configuredHosts.length > 0 && host) {
    return configuredHosts.includes(host);
  }

  if (allowFlag === "true" || allowFlag === "1" || allowFlag === "on") {
    return true;
  }

  if (!host) return false;
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".localhost") ||
    host === OWNER_PORTAL_HOST_DEFAULT ||
    process.env.NODE_ENV === "development"
  );
}

function EyeToggleIcon({ visible }: { visible: boolean }) {
  return visible ? (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function NavVectorIcon({ name }: { name: string }) {
  const cls = "w-4 h-4 shrink-0";
  switch (name) {
    case "Métricas y Resumen":
    case "Presupuestos y Caja":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M3 3v18h18" />
          <path d="M7 15l4-4 4 3 5-6" />
        </svg>
      );
    case "Clientes SaaS":
    case "Médicos":
    case "Usuarios":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "Módulos por Cliente":
    case "Inventario Vacunas e Insumos":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case "Agenda":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case "Pacientes":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6" />
        </svg>
      );
    case "Consultas":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
      );
    case "Vacunación":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="m18 2 4 4M17 7l3-3M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5" />
          <path d="m9 11 4 4M5 19l-3 3" />
        </svg>
      );
    case "Farmacia y Órdenes":
    case "CIE10":
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M8 13h8M8 17h5" />
        </svg>
      );
    default:
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
  }
}

function normalizeKey(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function isBannerHeaderName(header: string): boolean {
  const lower = header.trim().toLowerCase();
  return (
    lower.includes("—") ||
    lower.startsWith("control de ") ||
    lower.startsWith("emisión de ") ||
    lower.startsWith("emision de ") ||
    lower.startsWith("catálogo ") ||
    lower.startsWith("catalogo ") ||
    lower.startsWith("historia clínica") ||
    lower.startsWith("esquema de inmunización") ||
    lower.startsWith("registro maestro")
  );
}

function isBannerOrHeaderNoiseRow(row: Record<string, string>): boolean {
  const nonEmptyValues = Object.values(row)
    .map((v) => String(v ?? "").trim())
    .filter(Boolean);

  if (nonEmptyValues.length === 0) return true;

  const firstVal = nonEmptyValues[0].toLowerCase();
  const joinedVal = nonEmptyValues.join(" ").toLowerCase();

  const exactNoisePhrases = [
    "registro maestro de pacientes · edad calculada",
    "directorio y ficha clínica pediátrica",
    "directorio y ficha clinica pediatrica",
  ];

  if (exactNoisePhrases.some((phrase) => joinedVal.includes(phrase))) {
    return true;
  }

  const noisePrefixes = [
    "control de ",
    "emisión de ",
    "emision de ",
    "códigos diagnósticos",
    "codigos diagnosticos",
    "id consulta",
    "id vacuna",
    "id orden",
    "id cita",
    "id paciente",
    "id médico",
    "id medico",
    "id cobro",
    "código cie-10",
    "codigo cie-10",
    "nombres y apellidos",
    "registro maestro",
  ];

  if (
    nonEmptyValues.length <= 2 &&
    noisePrefixes.some((prefix) => firstVal.startsWith(prefix))
  ) {
    return true;
  }

  return false;
}

function isValidPatientName(name: string): boolean {
  const clean = name.trim();
  if (!clean || clean === "—") return false;
  const lower = clean.toLowerCase();

  if (
    /^(pac|ped|con|vac|ord|cit|med|cob|ins)-?\d+$/i.test(clean) ||
    lower.includes("registro maestro") ||
    lower.includes("directorio y ficha") ||
    lower.startsWith("id paciente") ||
    lower.startsWith("nombres y apellidos")
  ) {
    return false;
  }

  return /[a-záéíóúñ]/i.test(clean);
}

function badgeStyle(status: string): string {
  const s = status.trim().toLowerCase();
  if (
    s.includes("activo") ||
    s.includes("confirmada") ||
    s.includes("atendida") ||
    s.includes("complet") ||
    s.includes("pagad") ||
    s.includes("disponible") ||
    s.includes("al día") ||
    s.includes("al dia") ||
    s.includes("habilitado")
  ) {
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
  if (
    s.includes("vencer") ||
    s.includes("pendiente") ||
    s.includes("presupuesto") ||
    s.includes("espera") ||
    s.includes("seguim") ||
    s.includes("crítico") ||
    s.includes("critico") ||
    s.includes("aplv") ||
    s.includes("sospecha")
  ) {
    return "bg-amber-50 text-amber-800 border-amber-200";
  }
  if (s.includes("vacun") || s.includes("control") || s.includes("emitid")) {
    return "bg-sky-50 text-sky-700 border-sky-200";
  }
  return "bg-rose-50 text-rose-700 border-rose-200";
}

function getRecordId(row: Record<string, string>, fallbackIdx: number): string {
  const idEntry = Object.entries(row).find(([k, v]) => {
    const key = normalizeKey(k);
    return (
      (key === "id" ||
        key.startsWith("id") ||
        key === "codigo" ||
        key.startsWith("codigo")) &&
      String(v || "").trim() !== ""
    );
  });
  if (idEntry) return String(idEntry[1]).trim();

  const firstVal = Object.values(row)
    .map((v) => String(v ?? "").trim())
    .find(Boolean);
  return firstVal || `REG-${fallbackIdx + 1}`;
}

function pickField(row: Record<string, string>, candidates: string[]): string {
  const entries = Object.entries(row).map(([k, v]) => ({
    rawKey: k,
    normKey: normalizeKey(k),
    val: String(v ?? "").trim(),
  }));

  for (const cand of candidates) {
    const target = normalizeKey(cand);
    const exact = entries.find((e) => e.normKey === target && e.val !== "");
    if (exact) return exact.val;
  }

  for (const cand of candidates) {
    const target = normalizeKey(cand);
    const partial = entries.find(
      (e) =>
        e.val !== "" &&
        (e.normKey.includes(target) || target.includes(e.normKey))
    );
    if (partial) return partial.val;
  }

  return "";
}

function resolveCellValue(
  row: Record<string, string>,
  columnName: string
): string {
  if (
    row[columnName] !== undefined &&
    String(row[columnName] ?? "").trim() !== ""
  ) {
    return String(row[columnName]).trim();
  }

  const targetNorm = normalizeKey(columnName);
  const foundEntry = Object.entries(row).find(([k, v]) => {
    const kNorm = normalizeKey(k);
    return (
      String(v ?? "").trim() !== "" &&
      (kNorm === targetNorm ||
        (kNorm.length > 3 &&
          targetNorm.length > 3 &&
          (kNorm.includes(targetNorm) || targetNorm.includes(kNorm))))
    );
  });

  return foundEntry ? String(foundEntry[1]).trim() : "—";
}

function normalizeSheetRow(
  rawRow: Record<string, string>,
  tabName: string
): Record<string, string> {
  const expectedCols = DEFAULT_MODULE_FIELDS[tabName] || [];
  const entries = Object.entries(rawRow);
  const hasBannerOrGenericKeys =
    entries.length > 0 &&
    entries.every(
      ([k]) =>
        isBannerHeaderName(k) ||
        /^col_?\d+$/i.test(k.trim()) ||
        /^empty/i.test(k.trim()) ||
        normalizeKey(k) === ""
    );

  const normalized: Record<string, string> = {};

  if (hasBannerOrGenericKeys && expectedCols.length > 0) {
    entries.forEach(([, val], idx) => {
      const colName = expectedCols[idx] || `Columna ${idx + 1}`;
      normalized[colName] = String(val ?? "").trim();
    });
  } else {
    entries.forEach(([k, val], idx) => {
      if (isBannerHeaderName(k) && expectedCols[idx]) {
        normalized[expectedCols[idx]] = String(val ?? "").trim();
      } else {
        normalized[k] = String(val ?? "").trim();
      }
    });
  }

  return normalized;
}

function enrichRowWithClientInfo(
  rawRow: Record<string, string>,
  rowIdx: number,
  patients: PatientSummaryOption[],
  tabName: string
): Record<string, string> {
  const row = normalizeSheetRow(rawRow, tabName);
  const seedRows = INITIAL_SEED_RECORDS[tabName] || [];
  const rowId = getRecordId(row, rowIdx);

  const matchedSeed =
    seedRows.find(
      (s, i) => getRecordId(s, i).toLowerCase() === rowId.toLowerCase()
    ) || (seedRows.length > 0 ? seedRows[rowIdx % seedRows.length] : {});

  const pid =
    pickField(row, ["ID Paciente", "Paciente ID"]) ||
    pickField(matchedSeed, ["ID Paciente", "Paciente ID"]);
  const pname = (
    pickField(row, [
      "Nombres y Apellidos (Niño/a)",
      "Nombre Paciente",
      "Paciente",
      "Nombre",
    ]) ||
    pickField(matchedSeed, [
      "Nombres y Apellidos (Niño/a)",
      "Nombre Paciente",
      "Paciente",
      "Nombre",
    ])
  ).toLowerCase();

  const matchedPatient =
    patients.find(
      (p) =>
        (pid && p.id.toLowerCase() === pid.toLowerCase()) ||
        (pname && p.name.toLowerCase() === pname)
    ) || null;

  const clientRow = matchedPatient
    ? patientToRecordRow(matchedPatient)
    : ({} as Record<string, string>);

  const merged: Record<string, string> = {
    ...clientRow,
    ...matchedSeed,
    ...row,
  };

  const fieldsToEnsure = DEFAULT_MODULE_FIELDS[tabName] || [];
  fieldsToEnsure.forEach((col) => {
    const fromRaw = resolveCellValue(row, col);
    if (fromRaw !== "—") {
      merged[col] = fromRaw;
      return;
    }
    const fromSeed = resolveCellValue(matchedSeed, col);
    if (fromSeed !== "—") {
      merged[col] = fromSeed;
      return;
    }
    const fromClient = resolveCellValue(clientRow, col);
    merged[col] = fromClient !== "—" ? fromClient : "—";
  });

  if (matchedPatient) {
    if (!merged["ID Paciente"] || merged["ID Paciente"] === "—") {
      merged["ID Paciente"] = matchedPatient.id;
    }
    if (!merged["Nombre Paciente"] || merged["Nombre Paciente"] === "—") {
      merged["Nombre Paciente"] = matchedPatient.name;
    }
    if (!merged["Paciente"] || merged["Paciente"] === "—") {
      merged["Paciente"] = matchedPatient.name;
    }
    if (
      !merged["Paciente / Cliente"] ||
      merged["Paciente / Cliente"] === "—"
    ) {
      merged["Paciente / Cliente"] = matchedPatient.name;
    }
    if (
      !merged["Cliente / Paciente Asignado"] ||
      merged["Cliente / Paciente Asignado"] === "—"
    ) {
      merged["Cliente / Paciente Asignado"] = matchedPatient.name;
    }
    if (
      !merged["Nombres y Apellidos (Niño/a)"] ||
      merged["Nombres y Apellidos (Niño/a)"] === "—"
    ) {
      merged["Nombres y Apellidos (Niño/a)"] = matchedPatient.name;
    }
    if (!merged["Representante"] || merged["Representante"] === "—") {
      merged["Representante"] = matchedPatient.representative;
    }
    if (
      !merged["Nombre del Representante"] ||
      merged["Nombre del Representante"] === "—"
    ) {
      merged["Nombre del Representante"] = matchedPatient.representative;
    }
    if (!merged["Teléfono"] || merged["Teléfono"] === "—") {
      merged["Teléfono"] = matchedPatient.phone;
    }
    if (!merged["Cédula"] || merged["Cédula"] === "—") {
      merged["Cédula"] = matchedPatient.cedula;
    }
    if (!merged["Alergias"] || merged["Alergias"] === "—") {
      merged["Alergias"] = matchedPatient.allergies;
    }
  }

  return merged;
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

function sanitizePdfAscii(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapPdfLines(text: string, maxChars: number): string[] {
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];
  for (const para of paragraphs) {
    const clean = para.trim();
    if (!clean) {
      lines.push("");
      continue;
    }
    const words = clean.split(/\s+/);
    let current = "";
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (next.length > maxChars) {
        if (current) lines.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function buildClinicalPdfBlob(params: {
  pageFormat: "letter" | "half";
  clinicName: string;
  specialty: string;
  mpps: string;
  addressPhone: string;
  logoUrl?: string;
  docType: ClinicalDocumentType;
  docCode: string;
  patientName: string;
  patientId: string;
  patientCedula: string;
  patientAge: string;
  weightKg: string;
  representative: string;
  phone: string;
  diagnosis: string;
  allergies: string;
  contentText: string;
  doctorName: string;
  dateStr: string;
}): Blob {
  const isHalf = params.pageFormat === "half";
  const pageW = isHalf ? 396 : 612;
  const pageH = isHalf ? 612 : 792;
  const marginX = 36;
  const maxChars = isHalf ? 54 : 84;
  const fontSize = isHalf ? 9.5 : 10.5;
  const leading = isHalf ? 13 : 14.5;

  const contentStreamParts: string[] = [];

  contentStreamParts.push(
    `0.059 0.090 0.165 rg ${marginX} ${pageH - 68} ${
      pageW - marginX * 2
    } 38 re f`
  );
  contentStreamParts.push("1 1 1 rg BT /F2 12 Tf");
  contentStreamParts.push(
    `${marginX + 10} ${pageH - 46} Td (${sanitizePdfAscii(
      params.clinicName
    )}) Tj`
  );
  contentStreamParts.push("/F1 8.5 Tf");
  contentStreamParts.push(
    `0 -13 Td (${sanitizePdfAscii(
      `${params.specialty} · ${params.mpps}`
    )}) Tj`
  );
  contentStreamParts.push("ET");

  let y = pageH - 92;

  const drawTextLine = (
    text: string,
    bold = false,
    colorRgb = "0.059 0.090 0.165",
    sizeOverride?: number
  ) => {
    const sz = sizeOverride ?? fontSize;
    contentStreamParts.push(
      `${colorRgb} rg BT ${bold ? "/F2" : "/F1"} ${sz} Tf ${marginX} ${y} Td (${sanitizePdfAscii(
        text
      )}) Tj ET`
    );
    y -= leading;
  };

  drawTextLine(
    `${params.docType} — Codigo: ${params.docCode}`,
    true,
    "0.008 0.518 0.780",
    fontSize + 1.5
  );
  y -= 2;
  drawTextLine(
    `Paciente: ${params.patientName} (${params.patientId}) | Cedula: ${
      params.patientCedula
    } | Edad: ${params.patientAge} | Peso: ${params.weightKg || "—"} kg`,
    false
  );
  drawTextLine(
    `Representante: ${params.representative} | Tel: ${
      params.phone || "—"
    } | Fecha: ${params.dateStr}`,
    false
  );
  drawTextLine(`Diagnostico: ${params.diagnosis || "—"}`, true);
  drawTextLine(
    `ALERGIAS: ${(params.allergies || "Sin alergias registradas").toUpperCase()}`,
    true,
    "0.600 0.106 0.106"
  );
  y -= 4;

  const bodyLines = wrapPdfLines(
    params.contentText || "Sin indicaciones registradas.",
    maxChars
  );
  for (const line of bodyLines) {
    if (y < 76) break;
    drawTextLine(line, false);
  }

  y = Math.min(y - 10, 62);
  drawTextLine(
    `Medico Tratante: ${params.doctorName || "Medico Tratante"} — Firma y Sello`,
    true,
    "0.200 0.255 0.333",
    9
  );

  const streamData = contentStreamParts.join("\n");

  const objects: string[] = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`,
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
    `6 0 obj\n<< /Length ${streamData.length} >>\nstream\n${streamData}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}

function addDaysToDateStr(baseStr: string, daysToAdd: number): string {
  const parts = baseStr.split("/");
  let dt = new Date();
  if (parts.length === 3) {
    const d = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const y = parseInt(parts[2], 10);
    if (!Number.isNaN(d) && !Number.isNaN(m) && !Number.isNaN(y)) {
      dt = new Date(y, m, d);
    }
  }
  dt.setDate(dt.getDate() + daysToAdd);
  const dd = String(dt.getDate()).padStart(2, "0");
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const yyyy = dt.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function computeNextDoseDate(
  appDateStr: string,
  intervalLabel: string
): string {
  const lower = intervalLabel.toLowerCase();
  if (lower.includes("180")) return addDaysToDateStr(appDateStr, 180);
  if (lower.includes("90")) return addDaysToDateStr(appDateStr, 90);
  if (lower.includes("30")) return addDaysToDateStr(appDateStr, 30);
  return addDaysToDateStr(appDateStr, 60);
}

function buildContentForDocumentType(
  targetType: ClinicalDocumentType,
  patient: PatientSummaryOption | null,
  consultation: ConsultationOption | null,
  weight: string,
  prescriptionLines: string[],
  freePrescriptionText: string,
  selectedChecks: string[],
  extraStudyText: string,
  indicationsPrepText: string,
  certificationText: string,
  aptitudeText: string,
  observationsText: string
): string {
  if (targetType === "Récipe Médico") {
    if (freePrescriptionText.trim()) return freePrescriptionText.trim();
    if (prescriptionLines.length > 0) return prescriptionLines.join("\n");
    if (consultation?.plan) return consultation.plan;
    return `Indicación médica para ${
      patient?.name || "paciente"
    } (${weight || patient?.weightKg || "—"} kg).`;
  }

  if (
    targetType === "Orden de Laboratorio" ||
    targetType === "Estudios / Eco / Rx"
  ) {
    const chunks: string[] = [];
    if (selectedChecks.length > 0) {
      chunks.push(selectedChecks.map((item) => `• ${item}`).join("\n"));
    } else if (targetType === "Orden de Laboratorio") {
      chunks.push(
        "• Hematología Completa + Plaquetas\n• Examen General de Orina"
      );
    } else {
      chunks.push(
        "• Evaluación imagenológica pediátrica según criterio clínico"
      );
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

  return [
    certificationText.trim()
      ? formatClinicalSentence(certificationText)
      : "",
    aptitudeText.trim()
      ? `Indicaciones / Conducta: ${formatClinicalSentence(aptitudeText)}`
      : "",
    observationsText.trim()
      ? `Observaciones / Reposo / Signos de alarma: ${formatClinicalSentence(
          observationsText
        )}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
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
    logoUrl?: string;
  };
  onSaveDocument?: (doc: SavedClinicalDocument) => Promise<void> | void;
  initialDocType?: ClinicalDocumentType;
  initialPatientId?: string;
  initialConsultationId?: string;
  initialDiagnosisText?: string;
  initialWeightKg?: string;
  initialContentText?: string;
}

function ClinicalDocumentsModal({
  open,
  onClose,
  patients,
  consultations,
  doctors,
  defaultDoctor,
  clinicHeader = {
    clinicName: "CLÍNICA PEDIÁTRICA SAN JOSÉ",
    specialty: "Pediatría Médica y Puericultura",
    mpps: "MPPS: 98.412 · CM: 14.205",
    addressPhone: "Valencia, Edo. Carabobo · Tel: (0412) 000-0000",
  },
  onSaveDocument,
  initialDocType = "Récipe Médico",
  initialPatientId,
  initialConsultationId,
  initialDiagnosisText,
  initialWeightKg,
  initialContentText,
}: ClinicalDocumentsModalProps) {
  const [docType, setDocType] = useState<ClinicalDocumentType>(initialDocType);
  const [selectedBatchTypes, setSelectedBatchTypes] = useState<
    ClinicalDocumentType[]
  >([initialDocType]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [selectedConsultationId, setSelectedConsultationId] =
    useState<string>("__NO_CONSULTATION__");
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

  const initializedForOpenRef = useRef<boolean>(false);

  const selectablePatients = useMemo(
    () =>
      patients.length > 0
        ? patients.filter((p) => isValidPatientName(p.name))
        : INITIAL_PATIENTS,
    [patients]
  );

  const syncPatientAndConsultation = useCallback(
    (
      patientId: string,
      consultationIdOverride?: string,
      activeTypeOverride?: ClinicalDocumentType,
      forceOverwriteText = false
    ) => {
      const patient =
        selectablePatients.find((p) => p.id === patientId) || null;
      const cons =
        (consultationIdOverride &&
          consultationIdOverride !== "__NO_CONSULTATION__" &&
          consultations.find((c) => c.id === consultationIdOverride)) ||
        (patient
          ? consultations.find(
              (c) =>
                (c.patientId &&
                  c.patientId.toLowerCase() === patient.id.toLowerCase()) ||
                (c.patientName &&
                  patient.name &&
                  c.patientName.toLowerCase() === patient.name.toLowerCase())
            )
          : null) ||
        null;

      setAllergiesText(
        patient?.allergies && patient.allergies.trim()
          ? patient.allergies.trim()
          : "Sin alergias registradas"
      );

      const currentKind = activeTypeOverride || docType;

      if (cons) {
        setSelectedConsultationId(cons.id);
        const diagCombined = [cons.cie10, cons.diagnosis]
          .filter(Boolean)
          .join(" - ");
        setDiagnosisField(
          diagCombined ||
            patient?.lastDiagnosis ||
            initialDiagnosisText ||
            `${MODAL_CIE10_OPTIONS[0].code} - ${MODAL_CIE10_OPTIONS[0].label}`
        );
        setWeightKg(
          cons.weightKg || patient?.weightKg || initialWeightKg || ""
        );
        if (cons.doctor) setDoctorName(cons.doctor);

        const summaryHallazgos = [
          cons.anamnesis ? `Motivo / Anamnesis: ${cons.anamnesis}` : "",
          cons.physicalExam ? `Examen Físico: ${cons.physicalExam}` : "",
          cons.vitals ? `Signos Vitales: ${cons.vitals}` : "",
          patient
            ? `Antropometría: Peso ${
                cons.weightKg || patient.weightKg || "—"
              } kg · Talla ${patient.heightCm || "—"} cm · PC ${
                patient.headCircCm || "—"
              } cm`
            : "",
        ]
          .filter(Boolean)
          .join("\n");

        const conducta =
          cons.plan ||
          (currentKind === "Constancia Niño Sano"
            ? "Paciente en control de puericultura y niño sano, apto para actividades escolares y recreativas acorde a su edad."
            : "Continuar controles pediátricos programados y medidas generales indicadas.");

        const reposoAlarmas = [
          cons.nextControl ? `Próximo control: ${cons.nextControl}.` : "",
          "Signos de alarma: fiebre persistente o de difícil control, dificultad respiratoria, letargia, rechazo al alimento o vómitos persistentes; acudir a emergencia pediátrica de inmediato.",
        ]
          .filter(Boolean)
          .join(" ");

        if (forceOverwriteText || !certificationText.trim()) {
          setCertificationText(summaryHallazgos);
        }
        if (forceOverwriteText || !aptitudeText.trim()) {
          setAptitudeText(conducta);
        }
        if (forceOverwriteText || !observationsText.trim()) {
          setObservationsText(reposoAlarmas);
        }
        if (cons.plan && (forceOverwriteText || !freePrescriptionText.trim())) {
          setFreePrescriptionText(cons.plan);
        }
      } else if (patient) {
        setSelectedConsultationId("__NO_CONSULTATION__");
        setDiagnosisField(
          patient.lastDiagnosis ||
            initialDiagnosisText ||
            `${MODAL_CIE10_OPTIONS[0].code} - ${MODAL_CIE10_OPTIONS[0].label}`
        );
        setWeightKg(patient.weightKg || initialWeightKg || "");

        const summaryPatient = [
          `Paciente: ${patient.name} (${patient.id}) · Cédula: ${
            patient.cedula || "—"
          } · Edad: ${patient.age || "—"} (${patient.ageGroup || "—"}) · Sexo: ${
            patient.sex || "—"
          }.`,
          `Representante: ${patient.representative || "—"} (${
            patient.representativeIdDoc || "—"
          }) · WhatsApp: ${patient.phone || "—"} · Correo: ${
            patient.email || "—"
          }.`,
          `Antropometría actual: Peso ${patient.weightKg || "—"} kg · Talla ${
            patient.heightCm || "—"
          } cm · Perímetro Cefálico ${patient.headCircCm || "—"} cm · Al nacer: ${
            patient.birthAnthropometry || "—"
          } (${patient.gestationalAge || "—"}).`,
        ].join("\n");

        if (forceOverwriteText || !certificationText.trim()) {
          setCertificationText(summaryPatient);
        }
        if (forceOverwriteText || !aptitudeText.trim()) {
          setAptitudeText(
            currentKind === "Constancia Niño Sano"
              ? "Paciente en control de puericultura y niño sano, apto para actividades escolares y recreativas acorde a su edad."
              : "Seguir indicaciones médicas generales y mantener controles pediátricos periódicos."
          );
        }
        if (forceOverwriteText || !observationsText.trim()) {
          setObservationsText(
            currentKind === "Justificativo / Reposo"
              ? "Reposo relativo y cuidados en el hogar según indicación médica. Acudir a consulta si presenta signos de alarma."
              : "Observar evolución clínica y acudir a consulta ante cualquier signo de alarma o duda del representante."
          );
        }
      }
    },
    [
      selectablePatients,
      consultations,
      docType,
      initialDiagnosisText,
      initialWeightKg,
      certificationText,
      aptitudeText,
      observationsText,
      freePrescriptionText,
    ]
  );

  useEffect(() => {
    if (!open) {
      initializedForOpenRef.current = false;
      return;
    }
    if (initializedForOpenRef.current) return;
    initializedForOpenRef.current = true;

    const startType = initialDocType || "Récipe Médico";
    setDocType(startType);
    setSelectedBatchTypes([startType]);
    setStatusMessage("");
    setPrescriptionLines([]);
    setFreePrescriptionText(initialContentText || "");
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

    const matchedInitial =
      selectablePatients.find((p) => p.id === initialPatientId) ||
      selectablePatients[0];
    const targetPatientId = matchedInitial?.id || "";
    setSelectedPatientId(targetPatientId);
    if (targetPatientId) {
      syncPatientAndConsultation(
        targetPatientId,
        initialConsultationId,
        startType,
        true
      );
    }
  }, [
    open,
    initialDocType,
    initialPatientId,
    initialConsultationId,
    initialContentText,
    defaultDoctor,
    doctors,
    selectablePatients,
    syncPatientAndConsultation,
  ]);

  const currentPatient = useMemo(
    () => selectablePatients.find((p) => p.id === selectedPatientId) || null,
    [selectablePatients, selectedPatientId]
  );

  const currentConsultation = useMemo(
    () =>
      selectedConsultationId !== "__NO_CONSULTATION__"
        ? consultations.find((c) => c.id === selectedConsultationId) || null
        : null,
    [consultations, selectedConsultationId]
  );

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

  const handleSelectOrderType = (typeItem: ClinicalDocumentType) => {
    setDocType(typeItem);
    setSelectedBatchTypes([typeItem]);
    setStatusMessage("");
  };

  const handleToggleBatchOrderType = (typeItem: ClinicalDocumentType) => {
    setSelectedBatchTypes((prev) => {
      if (prev.includes(typeItem)) {
        if (prev.length === 1) {
          setDocType(typeItem);
          return prev;
        }
        const remaining = prev.filter((t) => t !== typeItem);
        if (docType === typeItem) {
          setDocType(remaining[0]);
        }
        return remaining;
      }
      setDocType(typeItem);
      return [...prev, typeItem];
    });
  };

  const composedContentText = useMemo(
    () =>
      buildContentForDocumentType(
        docType,
        currentPatient,
        currentConsultation,
        weightKg,
        prescriptionLines,
        freePrescriptionText,
        selectedChecks,
        extraStudyText,
        indicationsPrepText,
        certificationText,
        aptitudeText,
        observationsText
      ),
    [
      docType,
      currentPatient,
      currentConsultation,
      weightKg,
      prescriptionLines,
      freePrescriptionText,
      selectedChecks,
      extraStudyText,
      indicationsPrepText,
      certificationText,
      aptitudeText,
      observationsText,
    ]
  );

  const buildDocCode = (typeItem: ClinicalDocumentType, offset = 0) => {
    const prefix = typeItem
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase();
    return `${prefix}-${(Date.now() + offset).toString().slice(-6)}`;
  };

  const handleSaveDocument = async () => {
    if (!currentPatient) {
      setStatusMessage("Selecciona un paciente en la lista desplegable.");
      return;
    }

    const typesToCreate =
      selectedBatchTypes.length > 0 ? selectedBatchTypes : [docType];

    setSaving(true);
    setStatusMessage("");

    const diagParts = diagnosisField.split(" - ");
    const parsedCie = diagParts.length > 1 ? diagParts[0].trim() : "Z00.1";
    const parsedDiagText =
      diagParts.length > 1
        ? diagParts.slice(1).join(" - ").trim()
        : diagnosisField.trim() || "Evaluación clínica pediátrica";

    try {
      for (let i = 0; i < typesToCreate.length; i++) {
        const tItem = typesToCreate[i];
        const specificContent =
          tItem === docType
            ? composedContentText
            : buildContentForDocumentType(
                tItem,
                currentPatient,
                currentConsultation,
                weightKg,
                prescriptionLines,
                freePrescriptionText,
                selectedChecks,
                extraStudyText,
                indicationsPrepText,
                certificationText,
                aptitudeText,
                observationsText
              );

        const payload: SavedClinicalDocument = {
          id: buildDocCode(tItem, i),
          docType: tItem,
          patientId: currentPatient.id,
          patientName: currentPatient.name,
          patientCedula: currentPatient.cedula,
          patientAge: currentPatient.age,
          representative: currentPatient.representative,
          consultationId:
            selectedConsultationId === "__NO_CONSULTATION__"
              ? ""
              : selectedConsultationId,
          doctorName: doctorName.trim() || "Médico Tratante",
          cie10Code: parsedCie,
          diagnosisText: parsedDiagText,
          allergies: allergiesText.trim() || "Sin alergias registradas",
          weightKg: String(weightKg || ""),
          contentText: specificContent,
          createdAt: new Date().toLocaleString("es-VE"),
        };

        if (onSaveDocument) {
          await onSaveDocument(payload);
        }
      }

      setStatusMessage(
        typesToCreate.length > 1
          ? `Se guardaron ${typesToCreate.length} órdenes (${typesToCreate.join(
              ", "
            )}) para ${currentPatient.name} y quedaron enlazadas en Farmacia y Órdenes.`
          : `Orden "${typesToCreate[0]}" guardada para ${currentPatient.name} y enlazada en Farmacia y Órdenes.`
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
    const docCode = buildDocCode(docType);

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(docType)} - ${escapeHtml(docCode)}</title>
  <style>
    @page { size: ${pageCssSize}; margin: 12mm; }
    html, body {
      background: #f0f7ff;
      color: #0f172a;
      margin: 0;
      padding: 0;
      font-family: Arial, Helvetica, sans-serif;
      font-size: ${isHalf ? "11px" : "13px"};
      line-height: 1.5;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet-bg {
      background: linear-gradient(180deg, #eff6ff 0%, #f8fafc 45%, #f0f9ff 100%);
      min-height: 100%;
      padding: ${isHalf ? "10px" : "14px"};
      border-radius: 10px;
    }
    .header {
      background: linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 100%);
      color: #0c4a6e;
      border: 1px solid #bae6fd;
      padding: ${isHalf ? "12px 14px" : "16px 18px"};
      border-radius: 8px;
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .header-logo {
      width: ${isHalf ? "44px" : "56px"};
      height: ${isHalf ? "44px" : "56px"};
      object-fit: contain;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 4px;
      flex-shrink: 0;
    }
    .header-meta {
      flex: 1;
      min-width: 0;
    }
    .header h1 { margin: 0; font-size: ${isHalf ? "15px" : "18px"}; color: #0f172a; }
    .header p { margin: 3px 0 0; font-size: ${
      isHalf ? "10px" : "11px"
    }; color: #334155; }
    .doc-title {
      margin: 14px 0 8px;
      font-size: ${isHalf ? "14px" : "16px"};
      font-weight: bold;
      color: #0369a1;
      border-bottom: 2px solid #0284c7;
      padding-bottom: 4px;
    }
    .patient-box {
      background: #ffffff;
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
      background: #ffffff;
      min-height: ${isHalf ? "180px" : "280px"};
      white-space: pre-line;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 12px;
    }
    .footer {
      margin-top: 24px;
      border-top: 1px solid #94a3b8;
      padding-top: 10px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 11px;
      background: rgba(255, 255, 255, 0.7);
      border-radius: 6px;
      padding-left: 8px;
      padding-right: 8px;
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
  <div class="sheet-bg">
  <div class="header">
    ${
      clinicHeader.logoUrl
        ? `<img src="${escapeHtml(clinicHeader.logoUrl)}" alt="${escapeHtml(
            clinicHeader.clinicName
          )}" class="header-logo" />`
        : ""
    }
    <div class="header-meta">
      <h1>${escapeHtml(clinicHeader.clinicName)}</h1>
      <p>${escapeHtml(clinicHeader.specialty)} · ${escapeHtml(
      clinicHeader.mpps
    )}</p>
      <p>${escapeHtml(clinicHeader.addressPhone)}</p>
    </div>
  </div>

  <div class="doc-title">${escapeHtml(docType)}</div>

  <div class="patient-box">
    <div><strong>Paciente:</strong> ${escapeHtml(
      currentPatient?.name || "Paciente seleccionado"
    )} &nbsp;|&nbsp; <strong>ID:</strong> ${escapeHtml(
      currentPatient?.id || "—"
    )} &nbsp;|&nbsp; <strong>Cédula:</strong> ${escapeHtml(
      currentPatient?.cedula || "—"
    )} &nbsp;|&nbsp; <strong>Edad:</strong> ${escapeHtml(
      currentPatient?.age || "—"
    )} &nbsp;|&nbsp; <strong>Peso:</strong> ${escapeHtml(
      weightKg || "—"
    )} kg</div>
    <div><strong>Representante:</strong> ${escapeHtml(
      currentPatient?.representative || "—"
    )} · <strong>Teléfono:</strong> ${escapeHtml(
      currentPatient?.phone || "—"
    )}</div>
    <div><strong>Diagnóstico:</strong> ${escapeHtml(
      diagnosisField || "—"
    )}</div>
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

  const handleSendWhatsAppOrder = async () => {
    const docCode = buildDocCode(docType);
    const dateStr = new Date().toLocaleDateString("es-VE");
    const safeSlug = `${docType}_${currentPatient?.name || "Paciente"}_${docCode}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "_");
    const pdfFileName = `${safeSlug}.pdf`;

    const pdfBlob = buildClinicalPdfBlob({
      pageFormat: pdfPageFormat,
      clinicName: clinicHeader.clinicName,
      specialty: clinicHeader.specialty,
      mpps: clinicHeader.mpps,
      addressPhone: clinicHeader.addressPhone,
      logoUrl: clinicHeader.logoUrl,
      docType,
      docCode,
      patientName: currentPatient?.name || "Paciente seleccionado",
      patientId: currentPatient?.id || "—",
      patientCedula: currentPatient?.cedula || "—",
      patientAge: currentPatient?.age || "—",
      weightKg: weightKg || "—",
      representative: currentPatient?.representative || "—",
      phone: currentPatient?.phone || "—",
      diagnosis: diagnosisField || "—",
      allergies: allergiesText || "Sin alergias registradas",
      contentText: composedContentText || "Sin indicaciones registradas.",
      doctorName: doctorName || "Médico Tratante",
      dateStr,
    });

    const pdfFile = new File([pdfBlob], pdfFileName, {
      type: "application/pdf",
    });

    const downloadUrl = URL.createObjectURL(pdfBlob);
    const anchor = document.createElement("a");
    anchor.href = downloadUrl;
    anchor.download = pdfFileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);

    const summaryLines = [
      `*${clinicHeader.clinicName}* — ${docType} (${docCode})`,
      `Paciente: ${currentPatient?.name || "—"} (${
        currentPatient?.id || "—"
      }) · Edad: ${currentPatient?.age || "—"}`,
      `Representante: ${currentPatient?.representative || "—"}`,
      `Diagnóstico: ${diagnosisField || "—"}`,
      `Alergias: ${allergiesText || "Sin alergias registradas"}`,
      `Detalle:\n${composedContentText || "Sin detalles adicionales."}`,
      `Médico: ${doctorName || "Médico Tratante"}`,
      `PDF generado: ${pdfFileName}`,
    ].join("\n");

    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
      share?: (data?: ShareData) => Promise<void>;
    };

    if (
      typeof nav.share === "function" &&
      (!nav.canShare || nav.canShare({ files: [pdfFile] }))
    ) {
      try {
        await nav.share({
          title: `${docType} - ${currentPatient?.name || "Paciente"}`,
          text: summaryLines,
          files: [pdfFile],
        });
        setStatusMessage(
          `PDF "${pdfFileName}" compartido directamente por WhatsApp / sistema.`
        );
        return;
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") {
          setStatusMessage(
            `Compartir cancelado. El PDF "${pdfFileName}" quedó descargado en tu equipo.`
          );
          return;
        }
      }
    }

    const cleanPhone = (currentPatient?.phone || "").replace(/\D/g, "");
    const whatsappUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(summaryLines)}`
      : `https://wa.me/?text=${encodeURIComponent(summaryLines)}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    setStatusMessage(
      `PDF "${pdfFileName}" descargado y WhatsApp abierto. Adjunta el archivo "${pdfFileName}" en el chat.`
    );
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
                handleSelectOrderType(e.target.value as ClinicalDocumentType)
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
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-800">
                Tipo de orden a llenar ({selectedBatchTypes.length}{" "}
                seleccionada{selectedBatchTypes.length === 1 ? "" : "s"}):
              </span>
              <span className="text-[11px] text-slate-500">
                Clic para elegir · Botón (+) para combinar varias
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MODAL_DOCUMENT_TYPES.map((tItem) => {
                const isActiveView = docType === tItem;
                const isInBatch = selectedBatchTypes.includes(tItem);
                return (
                  <div
                    key={tItem}
                    className={`inline-flex items-center rounded-lg border overflow-hidden text-[11px] font-semibold transition ${
                      isActiveView
                        ? "bg-sky-600 text-white border-sky-600 shadow-2xs"
                        : isInBatch
                        ? "bg-sky-50 text-sky-900 border-sky-300"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectOrderType(tItem)}
                      className="px-2.5 py-1 text-left"
                    >
                      {isActiveView ? "✓ " : ""}
                      {tItem}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleBatchOrderType(tItem)}
                      title={
                        isInBatch
                          ? `Quitar ${tItem} del lote`
                          : `Incluir también ${tItem} al guardar`
                      }
                      className={`px-1.5 py-1 border-l ${
                        isActiveView
                          ? "border-sky-500 hover:bg-sky-700"
                          : "border-slate-200 hover:bg-slate-200/70"
                      }`}
                    >
                      {isInBatch ? "×" : "+"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {!currentPatient ? (
            <div className="rounded-lg bg-sky-50 border border-sky-200 px-4 py-3 text-sky-700 font-medium">
              Seleccione un paciente para cargar su ficha clínica...
            </div>
          ) : (
            <div className="rounded-lg bg-sky-50 border border-sky-200 px-4 py-3 text-sky-950 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-slate-950">
                    {currentPatient.name}
                  </p>
                  <p className="text-[11px] text-sky-900 mt-0.5">
                    <strong>ID:</strong> {currentPatient.id} ·{" "}
                    <strong>Nacimiento:</strong>{" "}
                    {currentPatient.birthDate || "—"} · <strong>Edad:</strong>{" "}
                    {currentPatient.age || "—"} ({currentPatient.ageGroup || "—"})
                    · <strong>Sexo:</strong> {currentPatient.sex || "—"} ·{" "}
                    <strong>Sangre:</strong>{" "}
                    {currentPatient.bloodGroup || "—"}
                  </p>
                </div>
                <span className="rounded-md bg-rose-100 border border-rose-200 px-2.5 py-1 text-[11px] font-bold text-rose-800">
                  Alergias: {allergiesText || "Sin alergias registradas"}
                </span>
              </div>

              <div className="text-[11px] text-sky-900 border-t border-sky-200/80 pt-1.5 space-y-1">
                <div>
                  <strong>Cédula:</strong> {currentPatient.cedula || "—"} ·{" "}
                  <strong>Representante:</strong>{" "}
                  {currentPatient.representative || "—"} (
                  {currentPatient.representativeIdDoc || "—"}) ·{" "}
                  <strong>WhatsApp:</strong> {currentPatient.phone || "—"} ·{" "}
                  <strong>Correo:</strong> {currentPatient.email || "—"}
                </div>
                <div>
                  <strong>Antropometría:</strong> Peso{" "}
                  {weightKg || currentPatient.weightKg || "—"} kg · Talla{" "}
                  {currentPatient.heightCm || "—"} cm · PC{" "}
                  {currentPatient.headCircCm || "—"} cm ·{" "}
                  <strong>Al nacer:</strong>{" "}
                  {currentPatient.birthAnthropometry || "—"} (
                  {currentPatient.gestationalAge || "—"}) ·{" "}
                  <strong>Dirección:</strong> {currentPatient.address || "—"}
                </div>
                <div>
                  <strong>Último diagnóstico:</strong>{" "}
                  {currentPatient.lastDiagnosis || "—"}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Paciente
              </label>
              <select
                value={selectedPatientId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedPatientId(nextId);
                  syncPatientAndConsultation(nextId, undefined, docType, true);
                }}
                className="w-full rounded-lg border-2 border-sky-500 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none"
              >
                <option value="">-- Seleccionar paciente --</option>
                {selectablePatients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Consulta vinculada
              </label>
              <select
                value={selectedConsultationId}
                onChange={(e) => {
                  const nextConsId = e.target.value;
                  setSelectedConsultationId(nextConsId);
                  syncPatientAndConsultation(
                    selectedPatientId,
                    nextConsId,
                    docType,
                    true
                  );
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none"
              >
                <option value="__NO_CONSULTATION__">
                  -- Sin consulta vinculada --
                </option>
                {consultations.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} · {c.patientName || "Paciente"}{" "}
                    {c.cie10 ? `[${c.cie10}]` : ""}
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
                  placeholder="Resumen clínico y hallazgos del paciente..."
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
                  placeholder="Indicación clara de cómo tomar el tratamiento o conducta..."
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
          <div className="flex flex-wrap items-center gap-2">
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
              Imprimir / PDF
            </button>

            <button
              type="button"
              onClick={() => void handleSendWhatsAppOrder()}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
            >
              Enviar WhatsApp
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
              {saving
                ? "Guardando..."
                : selectedBatchTypes.length > 1
                ? `Guardar ${selectedBatchTypes.length} Órdenes`
                : "Guardar Orden"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  const [role, setRole] = useState<"propietario" | "cliente">("cliente");
  const [roleReady, setRoleReady] = useState<boolean>(false);
  const [directOwnerAllowed, setDirectOwnerAllowed] = useState<boolean>(false);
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
  const [saasModules, setSaasModules] = useState<SaasModuleSpec[]>(SAAS_MODULES);
  const saasModulesRef = useRef<SaasModuleSpec[]>(SAAS_MODULES);
  saasModulesRef.current = saasModules;
  const [editingModulePrices, setEditingModulePrices] = useState<
    Record<string, string>
  >({});
  const [recordsViewMode, setRecordsViewMode] = useState<"tarjetas" | "tabla">(
    "tarjetas"
  );
  const [clientSession, setClientSession] =
    useState<ActiveClientSession | null>(null);
  const [loginUsername, setLoginUsername] = useState<string>("");
  const [loginPassword, setLoginPassword] = useState<string>("");
  const [showLoginPassword, setShowLoginPassword] = useState<boolean>(false);
  const [clientInitialUsername, setClientInitialUsername] = useState<string>("");
  const [clientInitialPassword, setClientInitialPassword] = useState<string>("1234");
  const [showClientInitialPassword, setShowClientInitialPassword] = useState<boolean>(false);
  const [showNewUserPassword, setShowNewUserPassword] = useState<boolean>(false);
  const [showNextPassword, setShowNextPassword] = useState<boolean>(false);
  const [revealedTableUserIds, setRevealedTableUserIds] = useState<Record<string, boolean>>({});
  const [loggingIn, setLoggingIn] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string>("");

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
  const [clientLogoUrl, setClientLogoUrl] = useState<string>("");
  const [clientSpecialty, setClientSpecialty] = useState<string>("Pediatría y Puericultura");
  const [clientMppsCode, setClientMppsCode] = useState<string>("MPPS: ");
  const [clientAddress, setClientAddress] = useState<string>("");

  const [newUserName, setNewUserName] = useState<string>("");
  const [newUsername, setNewUsername] = useState<string>("");
  const [newUserPassword, setNewUserPassword] = useState<string>("1234");
  const [newUserRole, setNewUserRole] = useState<string>("Médico");
  const [newUserSpecialty, setNewUserSpecialty] = useState<string>("Pediatría y Puericultura");
  const [newUserMpps, setNewUserMpps] = useState<string>("MPPS: ");
  const [newUserPermissions, setNewUserPermissions] = useState<UserPermissionsMap>(
    () => getPermissionsForRole("Médico")
  );
  const [ownOldPassword, setOwnOldPassword] = useState<string>("");
  const [ownNewPassword, setOwnNewPassword] = useState<string>("");
  const [ownConfirmPassword, setOwnConfirmPassword] = useState<string>("");
  const [showOwnPasswordBox, setShowOwnPasswordBox] = useState<boolean>(false);
  const [passwordTargetUserId, setPasswordTargetUserId] = useState<string>(
    INITIAL_SAAS_CLIENTS[0].users[0]?.id || ""
  );
  const [nextPasswordValue, setNextPasswordValue] = useState<string>("");
  const [actionFeedback, setActionFeedback] = useState<string>("");
  const [inspectingUser, setInspectingUser] = useState<RegisteredClientUser | null>(null);
  const [userEditName, setUserEditName] = useState<string>("");
  const [userEditRole, setUserEditRole] = useState<string>("Médico");
  const [userEditSpecialty, setUserEditSpecialty] = useState<string>("");
  const [userEditMpps, setUserEditMpps] = useState<string>("");
  const [userEditActive, setUserEditActive] = useState<boolean>(true);
  const [userEditPermissions, setUserEditPermissions] = useState<UserPermissionsMap>(
    () => getPermissionsForRole("Médico")
  );
  const [savingUserEdit, setSavingUserEdit] = useState<boolean>(false);

  const [clinicalTab, setClinicalTab] = useState<string>("Agenda");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [headers, setHeaders] = useState<string[]>(
    DEFAULT_MODULE_FIELDS.Agenda
  );
  const [records, setRecords] = useState<Record<string, string>[]>(
    INITIAL_SEED_RECORDS.Agenda
  );
  const [patientOptions, setPatientOptions] =
    useState<PatientSummaryOption[]>(INITIAL_PATIENTS);
  const [consultationOptions, setConsultationOptions] = useState<
    ConsultationOption[]
  >(INITIAL_CONSULTATIONS);
  const [doctorOptions, setDoctorOptions] = useState<string[]>([
    "Dr. Gustavo Brizuela (Pediatra Puericultor)",
    "Dra. Valentina Rojas",
    "Dr. Carlos Rivas",
  ]);
  const [savedDocuments, setSavedDocuments] = useState<SavedClinicalDocument[]>(
    []
  );
  const [detailRowModal, setDetailRowModal] = useState<{
    title: string;
    rowId: string;
    entries: { label: string; value: string }[];
  } | null>(null);

  const sheetCacheRef = useRef<
    Record<
      string,
      { headers: string[]; records: Record<string, string>[] }
    >
  >({});

  const patientOptionsRef = useRef<PatientSummaryOption[]>(INITIAL_PATIENTS);
  patientOptionsRef.current = patientOptions;

  const savedDocumentsRef = useRef<SavedClinicalDocument[]>([]);
  savedDocumentsRef.current = savedDocuments;

  const [billingRecords, setBillingRecords] = useState<BillingRecord[]>(
    INITIAL_BILLING_RECORDS
  );
  const [serviceCosts, setServiceCosts] = useState<ServiceCostItem[]>(
    INITIAL_SERVICE_COSTS
  );
  const [billingFilter, setBillingFilter] = useState<
    "Todos" | "Pagado" | "Presupuesto"
  >("Todos");
  const [activeBillingId, setActiveBillingId] = useState<string>("COB-004");
  const [billingModalOpen, setBillingModalOpen] = useState<boolean>(false);
  const [editingBillingId, setEditingBillingId] = useState<string | null>(null);
  const [receiptBilling, setReceiptBilling] = useState<BillingRecord | null>(
    null
  );
  const [billingForm, setBillingForm] = useState({
    patientId: "PAC-001",
    representative: "María Elena Ramos",
    phone: "584243191347",
    category: "Consulta" as BillingRecord["category"],
    concept: "Consulta Control Niño Sano",
    amountUsd: "50",
    method: "Pago Móvil" as BillingRecord["method"],
    reference: "",
    status: "Pagado" as BillingRecord["status"],
    followUpNote: "Seguimiento clínico programado.",
  });

  const [inventoryItems, setInventoryItems] = useState<InventoryItemRecord[]>(
    INITIAL_INVENTORY_ITEMS
  );
  const [inventoryFilter, setInventoryFilter] = useState<
    "Todos" | "Stock Crítico" | "Biológicos / Vacunas" | "Descartables"
  >("Todos");
  const [editingCostId, setEditingCostId] = useState<string | null>(null);
  const [editingCostValue, setEditingCostValue] = useState<string>("");
  const [inventoryModalOpen, setInventoryModalOpen] = useState<boolean>(false);
  const [editingInventoryId, setEditingInventoryId] = useState<string | null>(
    null
  );
  const [inventoryForm, setInventoryForm] = useState({
    name: "",
    category: "Biológicos / Vacunas" as InventoryItemRecord["category"],
    lot: "",
    expiryDate: "30/12/2026",
    initialStock: "10",
    inQty: "0",
    outQty: "0",
    minStock: "5",
    costUsd: "25",
    salePriceUsd: "40",
  });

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
  const [docsInitialContentText, setDocsInitialContentText] = useState<
    string | undefined
  >(undefined);

  const isClientAuthenticated = Boolean(clientSession);
  const isOwner = role === "propietario" && !isClientAuthenticated;
  const theme = THEME_PRESETS[themeId] || THEME_PRESETS.zafiro_suave;

  const getClientScopeKey = useCallback(() => {
    const cid = String(
      clientSession?.clientId || selectedClientId || "CTA-DEFAULT"
    ).trim();
    const uid = String(clientSession?.username || "").trim().toLowerCase();
    return uid ? `${cid}_${uid}` : cid;
  }, [clientSession, selectedClientId]);

  const writeScopedStorage = useCallback(
    (baseKey: string, value: unknown) => {
      try {
        localStorage.setItem(
          `${baseKey}_${getClientScopeKey()}`,
          JSON.stringify(value)
        );
      } catch {
        // Sin acceso a localStorage
      }
    },
    [getClientScopeKey]
  );

  const selectedClient = useMemo(() => {
    const targetId = isClientAuthenticated
      ? clientSession?.clientId
      : selectedClientId;
    const foundById = clients.find(
      (c) =>
        String(c.id || "").trim().toUpperCase() ===
        String(targetId || "").trim().toUpperCase()
    );
    if (foundById) return foundById;

    if (isClientAuthenticated && clientSession?.username) {
      const cleanSessionUser = clientSession.username
        .trim()
        .toLowerCase()
        .replace(/^@+/, "");
      const foundByUser = clients.find((c) =>
        c.users.some(
          (u) =>
            u.username.trim().toLowerCase().replace(/^@+/, "") ===
            cleanSessionUser
        )
      );
      if (foundByUser) return foundByUser;
    }

    if (isClientAuthenticated && clientSession) {
      const modSpec =
        SAAS_MODULES.find(
          (m) =>
            m.id === clientSession.moduleId || m.name === clientSession.planName
        ) || SAAS_MODULES[2];
      return {
        id: clientSession.clientId || "CTA-SESSION",
        clientName: clientSession.clientName || "Clínica Registrada",
        ownerName: clientSession.userName || "Titular de cuenta",
        email: "",
        spreadsheetId: DEFAULT_SPREADSHEET_ID,
        planName: modSpec.name,
        monthlyPriceUsd: modSpec.priceUsd,
        status: "Activo",
        dueDate: "15/01/2027",
        moduleIds: [modSpec.id],
        userLimit: modSpec.maxUsers,
        users: [
          {
            id: clientSession.userId,
            name: clientSession.userName,
            username: clientSession.username,
            password: "",
            roleLabel: clientSession.roleLabel,
            active: true,
          },
        ],
      } satisfies SaasClientAccount;
    }

    return clients[0];
  }, [clients, isClientAuthenticated, clientSession, selectedClientId]);

  const activeClientUser = useMemo(() => {
    if (!selectedClient || !clientSession) return null;
    const cleanSessionUser = String(clientSession.username || "")
      .trim()
      .toLowerCase()
      .replace(/^@+/, "");
    return (
      selectedClient.users.find(
        (u) =>
          u.id === clientSession.userId ||
          u.username.trim().toLowerCase().replace(/^@+/, "") === cleanSessionUser
      ) || null
    );
  }, [selectedClient, clientSession]);

  const effectiveClientPermissions = useMemo<UserPermissionsMap>(() => {
    const roleForPerms =
      activeClientUser?.roleLabel || clientSession?.roleLabel || "Médico";
    return {
      ...getPermissionsForRole(roleForPerms),
      ...(clientSession?.permissions || {}),
      ...(activeClientUser?.permissions || {}),
    };
  }, [activeClientUser, clientSession]);

  const canManageClientUsers = useMemo(
    () => isOwner || Boolean(effectiveClientPermissions.canCreateUsers),
    [isOwner, effectiveClientPermissions]
  );

  const allowedClientTabs = useMemo(() => {
    const activePlanName =
      selectedClient?.planName ||
      (isClientAuthenticated ? clientSession?.planName : undefined);
    const activeModuleId = isClientAuthenticated
      ? clientSession?.moduleId
      : undefined;

    const matchedModule =
      saasModules.find((m) => m.name === activePlanName) ||
      saasModules.find((m) => m.id === activeModuleId) ||
      saasModules.find((m) => selectedClient?.moduleIds?.includes(m.id)) ||
      saasModules[0];

    const baseTabs = MODULE_ALLOWED_TABS[matchedModule.id] || [
      "Agenda",
      "Pacientes",
      "Configuracion",
    ];

    if (isOwner || !isClientAuthenticated) {
      return baseTabs;
    }

    const filtered = baseTabs.filter((tab) => {
      if (
        tab === "Farmacia y Órdenes" &&
        !effectiveClientPermissions.canManagePharmacyOrders
      ) {
        return false;
      }
      if (
        tab === "Presupuestos y Caja" &&
        !effectiveClientPermissions.canViewFinancials
      ) {
        return false;
      }
      if (tab === "Usuarios") {
        return Boolean(effectiveClientPermissions.canCreateUsers);
      }
      return true;
    });

    if (
      effectiveClientPermissions.canCreateUsers &&
      !filtered.includes("Usuarios")
    ) {
      const cfgIdx = filtered.indexOf("Configuracion");
      if (cfgIdx >= 0) {
        filtered.splice(cfgIdx, 0, "Usuarios");
      } else {
        filtered.push("Usuarios");
      }
    }

    return filtered.length > 0 ? filtered : ["Configuracion"];
  }, [
    selectedClient,
    isClientAuthenticated,
    clientSession,
    isOwner,
    effectiveClientPermissions,
    saasModules,
  ]);

  const canModifyCurrentClinicalTab = useMemo(() => {
    if (isOwner || !isClientAuthenticated) return true;
    if (clinicalTab === "Farmacia y Órdenes") {
      return effectiveClientPermissions.canManagePharmacyOrders;
    }
    if (clinicalTab === "Agenda") {
      return true;
    }
    if (clinicalTab === "Presupuestos y Caja") {
      return effectiveClientPermissions.canViewFinancials;
    }
    if (clinicalTab === "Usuarios") {
      return effectiveClientPermissions.canCreateUsers;
    }
    return effectiveClientPermissions.canEditClinicalRecords;
  }, [
    isOwner,
    isClientAuthenticated,
    clinicalTab,
    effectiveClientPermissions,
  ]);

  const visibleClinicalNav = useMemo(
    () => CLINICAL_NAV.filter((item) => allowedClientTabs.includes(item.name)),
    [allowedClientTabs]
  );

  useEffect(() => {
    if (!selectedClient) return;
    if (
      selectedClient.users.length > 0 &&
      !selectedClient.users.some((u) => u.id === passwordTargetUserId)
    ) {
      setPasswordTargetUserId(selectedClient.users[0].id);
    }
  }, [selectedClient, passwordTargetUserId]);

  useEffect(() => {
    if (
      !isOwner &&
      isClientAuthenticated &&
      !allowedClientTabs.includes(clinicalTab)
    ) {
      setClinicalTab(allowedClientTabs[0] || "Agenda");
    }
  }, [isOwner, isClientAuthenticated, allowedClientTabs, clinicalTab]);

  const selectedModule = useMemo(
    () =>
      saasModules.find((m) => m.id === selectedModuleId) || saasModules[1],
    [saasModules, selectedModuleId]
  );

  useEffect(() => {
    try {
      const rawModules = window.localStorage.getItem(SAAS_MODULES_STORAGE_KEY);
      if (rawModules) {
        const parsedMods = JSON.parse(rawModules) as Partial<SaasModuleSpec>[];
        if (Array.isArray(parsedMods) && parsedMods.length > 0) {
          const mergedMods = SAAS_MODULES.map((baseMod) => {
            const saved = parsedMods.find((pm) => pm.id === baseMod.id);
            const savedPrice = Number(saved?.priceUsd);
            return {
              ...baseMod,
              priceUsd:
                !Number.isNaN(savedPrice) && savedPrice >= 0
                  ? savedPrice
                  : baseMod.priceUsd,
              summary:
                typeof saved?.summary === "string" && saved.summary.trim()
                  ? saved.summary
                  : baseMod.summary,
            };
          });
          setSaasModules(mergedMods);
        }
      }
    } catch {
      // Sin acceso a localStorage
    }
  }, []);

  useEffect(() => {
    try {
      const hostname = window.location.hostname || "";
      const canOwnerDirect = isOwnerDirectHostOrEnv(hostname);
      setDirectOwnerAllowed(canOwnerDirect);

      const params = new URLSearchParams(window.location.search);
      const queryRole = (params.get("rol") || params.get("role") || "")
        .trim()
        .toLowerCase();
      const queryClient = (
        params.get("cliente") ||
        params.get("cuenta") ||
        params.get("tenant") ||
        ""
      ).trim();

      let storedClients = INITIAL_SAAS_CLIENTS;
      try {
        const rawStoredClients = window.localStorage.getItem(
          SAAS_CLIENTS_STORAGE_KEY
        );
        if (rawStoredClients) {
          const parsedClients = JSON.parse(rawStoredClients);
          if (Array.isArray(parsedClients) && parsedClients.length > 0) {
            storedClients = parsedClients;
            setClients(parsedClients);
          }
        }
      } catch {
        // Sin acceso a localStorage
      }

      if (queryClient) {
        const matchedQueryClient = storedClients.find(
          (c) =>
            c.id.trim().toUpperCase() === queryClient.toUpperCase() ||
            c.clientName.trim().toLowerCase() === queryClient.toLowerCase()
        );
        if (matchedQueryClient) {
          setSelectedClientId(matchedQueryClient.id);
          if (matchedQueryClient.spreadsheetId) {
            setSpreadsheetId(matchedQueryClient.spreadsheetId);
          }
        }
      }

      const savedTheme = window.localStorage.getItem(
        THEME_STORAGE_KEY
      ) as ThemePresetId | null;
      if (savedTheme && savedTheme in THEME_PRESETS) {
        setThemeId(savedTheme);
      }

      const savedSheetId = window.localStorage.getItem(SHEET_ID_STORAGE_KEY);
      if (savedSheetId && savedSheetId.trim() && !queryClient) {
        setSpreadsheetId(savedSheetId.trim());
      }

      const rawSession =
        window.sessionStorage.getItem(CLIENT_SESSION_STORAGE_KEY) ||
        window.localStorage.getItem(CLIENT_SESSION_STORAGE_KEY);
      if (rawSession) {
        const parsedSession = JSON.parse(rawSession) as ActiveClientSession;
        if (parsedSession?.clientId && parsedSession?.username) {
          const acc = storedClients.find(
            (c) =>
              String(c.id || "").trim().toUpperCase() ===
              String(parsedSession.clientId || "").trim().toUpperCase()
          );
          const usr = acc?.users.find(
            (u) =>
              u.id === parsedSession.userId ||
              u.username.trim().toLowerCase().replace(/^@+/, "") ===
                parsedSession.username.trim().toLowerCase().replace(/^@+/, "")
          );

          const urlClientMismatch =
            queryClient &&
            acc &&
            acc.id.trim().toUpperCase() !== queryClient.toUpperCase();

          if (urlClientMismatch) {
            window.sessionStorage.removeItem(CLIENT_SESSION_STORAGE_KEY);
            window.localStorage.removeItem(CLIENT_SESSION_STORAGE_KEY);
            setRole("cliente");
            setClientSession(null);
            return;
          }

          if (acc && (!usr || usr.active) && acc.status !== "Suspendido") {
            const activeMods = saasModulesRef.current;
            const modSpec =
              activeMods.find((m) => m.name === acc.planName) ||
              activeMods.find((m) => acc.moduleIds?.includes(m.id)) ||
              activeMods[0];
            const restoredRole = usr?.roleLabel || parsedSession.roleLabel;
            const restoredPerms = normalizeUserPermissions(
              usr?.permissions || parsedSession.permissions,
              restoredRole
            );
            setRole("cliente");
            setClientSession({
              ...parsedSession,
              userName: usr?.name || parsedSession.userName,
              roleLabel: restoredRole,
              clientName: acc.clientName || parsedSession.clientName,
              planName: acc.planName || parsedSession.planName,
              moduleId: modSpec.id,
              permissions: restoredPerms,
            });
            setSelectedClientId(acc.id);
            if (acc.spreadsheetId) setSpreadsheetId(acc.spreadsheetId);
            window.localStorage.setItem(ROLE_STORAGE_KEY, "cliente");
            window.sessionStorage.setItem(ROLE_STORAGE_KEY, "cliente");
            return;
          }
        }
      }

      const savedRole =
        window.localStorage.getItem(ROLE_STORAGE_KEY) ||
        window.sessionStorage.getItem(ROLE_STORAGE_KEY);

      if (queryClient) {
        setRole("cliente");
        window.localStorage.setItem(ROLE_STORAGE_KEY, "cliente");
        window.sessionStorage.setItem(ROLE_STORAGE_KEY, "cliente");
        return;
      }

      if (queryRole === "propietario" || queryRole === "owner") {
        if (canOwnerDirect) {
          setRole("propietario");
          window.localStorage.setItem(ROLE_STORAGE_KEY, "propietario");
          window.sessionStorage.setItem(ROLE_STORAGE_KEY, "propietario");
        } else {
          setRole("cliente");
          window.localStorage.setItem(ROLE_STORAGE_KEY, "cliente");
          window.sessionStorage.setItem(ROLE_STORAGE_KEY, "cliente");
        }
        return;
      }

      if (queryRole === "cliente" || queryRole === "client") {
        setRole("cliente");
        window.localStorage.setItem(ROLE_STORAGE_KEY, "cliente");
        window.sessionStorage.setItem(ROLE_STORAGE_KEY, "cliente");
        return;
      }

      if (normalizeRole(savedRole) === "propietario" && canOwnerDirect) {
        setRole("propietario");
      } else {
        setRole(canOwnerDirect ? "propietario" : "cliente");
      }
    } catch {
      setRole("cliente");
    } finally {
      setRoleReady(true);
    }
  }, []);

  const persistRole = useCallback(
    (nextRole: "propietario" | "cliente") => {
      if (isClientAuthenticated && nextRole === "propietario") {
        setRole("cliente");
        return;
      }
      if (nextRole === "propietario" && !directOwnerAllowed) {
        setRole("cliente");
        return;
      }
      setRole(nextRole);
      try {
        window.localStorage.setItem(ROLE_STORAGE_KEY, nextRole);
        window.sessionStorage.setItem(ROLE_STORAGE_KEY, nextRole);
      } catch {
        // Sin acceso a storage
      }
    },
    [isClientAuthenticated, directOwnerAllowed]
  );

  const persistTheme = useCallback((nextTheme: ThemePresetId) => {
    setThemeId(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Sin acceso a storage
    }
  }, []);

  const persistSelectedClient = useCallback(
    (nextClientId: string) => {
      setSelectedClientId(nextClientId);
      sheetCacheRef.current = {};
      const acc = clients.find((c) => c.id === nextClientId);
      if (acc?.spreadsheetId) {
        setSpreadsheetId(acc.spreadsheetId);
      }
    },
    [clients]
  );

  const persistClientsState = useCallback(
    (updater: (prev: SaasClientAccount[]) => SaasClientAccount[]) => {
      setClients((prev) => {
        const next = updater(prev);
        try {
          window.localStorage.setItem(
            SAAS_CLIENTS_STORAGE_KEY,
            JSON.stringify(next)
          );
        } catch {
          // Sin acceso a localStorage
        }
        return next;
      });
    },
    []
  );

  const syncSaasClientsFromServer = useCallback(async () => {
    try {
      const localRaw = window.localStorage.getItem(SAAS_CLIENTS_STORAGE_KEY);
      if (localRaw) {
        const parsedLocal = JSON.parse(localRaw) as SaasClientAccount[];
        if (Array.isArray(parsedLocal) && parsedLocal.length > 0) {
          setClients(parsedLocal);
        }
      }
    } catch {
      // Sin acceso a localStorage
    }

    try {
      const res = await fetch("/api/saas-crm", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok && Array.isArray(data.clientes) && data.clientes.length > 0) {
        setClients((prev) => {
          const prevById = new Map(prev.map((p) => [p.id, p]));
          const mapped: SaasClientAccount[] = data.clientes.map((c: any) => {
            const activeMods = saasModulesRef.current;
            const modSpec =
              activeMods.find((m) => m.id === c.moduloCodigo) || activeMods[1];
            const prevClient = prevById.get(c.id);
            const prevUsers = prevClient?.users || [];
            const clientUsers: RegisteredClientUser[] = (data.usuarios || [])
              .filter((u: any) => u.clienteId === c.id)
              .map((u: any) => {
                const normUser = String(u.usuario || "")
                  .trim()
                  .toLowerCase()
                  .replace(/^@+/, "");
                const prevUsr = prevUsers.find(
                  (pu) =>
                    pu.id === u.id ||
                    pu.username.trim().toLowerCase().replace(/^@+/, "") === normUser
                );
                const roleLabel = u.rol || prevUsr?.roleLabel || "Médico";
                const resolvedPermissions = u.permisos
                  ? normalizeUserPermissions(u.permisos, roleLabel)
                  : prevUsr?.permissions
                  ? normalizeUserPermissions(prevUsr.permissions, roleLabel)
                  : getPermissionsForRole(roleLabel);
                return {
                  id: u.id,
                  name: u.nombre || u.usuario,
                  username: normUser,
                  password: String(u.clave || "").trim(),
                  roleLabel,
                  specialty:
                    String(u.especialidad || "").trim() ||
                    prevUsr?.specialty ||
                    "",
                  mppsCode:
                    String(u.codigoMpps || "").trim() ||
                    prevUsr?.mppsCode ||
                    "",
                  permissions: resolvedPermissions,
                  active: u.estado !== "Inactivo",
                };
              });

            return {
              id: c.id,
              clientName: c.nombreClinica,
              ownerName: c.responsable || "Titular de cuenta",
              email: c.correo || "acceso@cliente.com",
              spreadsheetId: prevClient?.spreadsheetId || DEFAULT_SPREADSHEET_ID,
              planName: modSpec.name,
              monthlyPriceUsd: modSpec.priceUsd,
              status:
                c.estado === "Suspendido" || c.estado === "Inactivo"
                  ? "Suspendido"
                  : c.estado === "Por vencer"
                  ? "Por vencer"
                  : "Activo",
              dueDate: c.proximoVencimiento || "15/01/2027",
              moduleIds: [modSpec.id],
              userLimit:
                Number(c.limiteUsuarios || modSpec.maxUsers) || modSpec.maxUsers,
              logoUrl: String(c.logoUrl || "").trim() || prevClient?.logoUrl || "",
              specialty: prevClient?.specialty,
              mppsCode: prevClient?.mppsCode,
              address: prevClient?.address,
              users: clientUsers,
            };
          });

          const serverIds = new Set(mapped.map((m) => m.id));
          const merged = [
            ...mapped,
            ...prev.filter((p) => !serverIds.has(p.id)),
          ];
          try {
            window.localStorage.setItem(
              SAAS_CLIENTS_STORAGE_KEY,
              JSON.stringify(merged)
            );
          } catch {
            // Sin acceso a localStorage
          }
          return merged;
        });
      }
    } catch {
      // Mantiene datos locales / iniciales si falla red
    }
  }, []);

  useEffect(() => {
    void syncSaasClientsFromServer();
  }, [syncSaasClientsFromServer]);

  const handleClientLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = loginUsername.trim().toLowerCase().replace(/^@+/, "");
    const cleanPass = loginPassword.trim();

    if (!cleanUser || !cleanPass) {
      setLoginError("Ingresa tu usuario y clave para acceder.");
      return;
    }

    if (
      OWNER_PORTAL_ALIASES.includes(cleanUser) &&
      cleanPass === OWNER_PORTAL_QUICK_PASS
    ) {
      setLoggingIn(true);
      setLoginError("");
      setClientSession(null);
      setRole("propietario");
      setDirectOwnerAllowed(true);
      try {
        window.sessionStorage.removeItem(CLIENT_SESSION_STORAGE_KEY);
        window.localStorage.removeItem(CLIENT_SESSION_STORAGE_KEY);
        window.localStorage.setItem(ROLE_STORAGE_KEY, "propietario");
        window.sessionStorage.setItem(ROLE_STORAGE_KEY, "propietario");
      } catch {
        // Sin acceso a storage
      }
      setLoginPassword("");
      setLoggingIn(false);
      return;
    }

    setLoggingIn(true);
    setLoginError("");

    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;
    const expectedClientParam = (
      params?.get("cliente") ||
      params?.get("cuenta") ||
      params?.get("tenant") ||
      ""
    ).trim();

    const iniciarSesionConCuenta = (
      acc: SaasClientAccount,
      matchedUser: RegisteredClientUser
    ) => {
      if (
        expectedClientParam &&
        acc.id.trim().toUpperCase() !== expectedClientParam.toUpperCase() &&
        acc.clientName.trim().toLowerCase() !==
          expectedClientParam.toLowerCase()
      ) {
        setLoginError(
          `Este usuario no pertenece a la cuenta/URL solicitada (${expectedClientParam}).`
        );
        return;
      }

      const modSpec =
        saasModules.find((m) => m.name === acc.planName) ||
        saasModules.find((m) => acc.moduleIds?.includes(m.id)) ||
        saasModules[0];

      const userPerms = normalizeUserPermissions(
        matchedUser.permissions,
        matchedUser.roleLabel
      );

      const baseAllowed = MODULE_ALLOWED_TABS[modSpec.id] || [
        "Agenda",
        "Pacientes",
        "Configuracion",
      ];
      const allowedForAccount = baseAllowed.filter((tab) => {
        if (tab === "Farmacia y Órdenes" && !userPerms.canManagePharmacyOrders) {
          return false;
        }
        if (tab === "Presupuestos y Caja" && !userPerms.canViewFinancials) {
          return false;
        }
        if (tab === "Usuarios" && !userPerms.canCreateUsers) {
          return false;
        }
        return true;
      });

      const sessionData: ActiveClientSession = {
        userId: matchedUser.id,
        username: matchedUser.username,
        userName: matchedUser.name,
        roleLabel: matchedUser.roleLabel,
        clientId: acc.id,
        clientName: acc.clientName,
        planName: modSpec.name,
        moduleId: modSpec.id,
        permissions: userPerms,
      };

      sheetCacheRef.current = {};
      setRole("cliente");
      try {
        window.localStorage.setItem(ROLE_STORAGE_KEY, "cliente");
        window.sessionStorage.setItem(ROLE_STORAGE_KEY, "cliente");
      } catch {
        // Sin acceso a storage
      }
      setClientSession(sessionData);
      setSelectedClientId(acc.id);
      if (acc.spreadsheetId) setSpreadsheetId(acc.spreadsheetId);
      setLoginError("");
      setLoginPassword("");

      const firstTab = allowedForAccount[0] || "Agenda";
      setClinicalTab(firstTab);
      setSearchTerm("");

      try {
        window.sessionStorage.setItem(
          CLIENT_SESSION_STORAGE_KEY,
          JSON.stringify(sessionData)
        );
        window.localStorage.setItem(
          CLIENT_SESSION_STORAGE_KEY,
          JSON.stringify(sessionData)
        );
      } catch {
        // Sin acceso a storage
      }
    };

    try {
      const res = await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "login",
          usuario: cleanUser,
          clave: cleanPass,
        }),
      });
      const data = await res.json();

      if (res.ok && data?.ok && data?.usuario) {
        let localSnapshot = clients;
        try {
          const rawLocal = window.localStorage.getItem(SAAS_CLIENTS_STORAGE_KEY);
          if (rawLocal) {
            const parsed = JSON.parse(rawLocal);
            if (Array.isArray(parsed) && parsed.length > 0)
              localSnapshot = parsed;
          }
        } catch {
          // Sin acceso a localStorage
        }

        const resolvedClientId = String(
          data.cliente?.id || data.usuario.clienteId || ""
        ).trim();
        const localMatch =
          localSnapshot.find(
            (c) =>
              c.id.trim().toUpperCase() === resolvedClientId.toUpperCase() ||
              c.users.some(
                (u) =>
                  u.username.trim().toLowerCase().replace(/^@+/, "") ===
                  cleanUser
              )
          ) || null;

        const modSpec =
          saasModules.find((m) => m.id === data.cliente?.moduloCodigo) ||
          (localMatch
            ? saasModules.find((m) => m.name === localMatch.planName)
            : undefined) ||
          saasModules[2];

        const localUserMatch = localMatch?.users?.find(
          (u) =>
            u.id === data.usuario.id ||
            u.username.trim().toLowerCase().replace(/^@+/, "") === cleanUser
        );
        const resolvedRole =
          data.usuario.rol || localUserMatch?.roleLabel || "Médico";
        const resolvedServerUser: RegisteredClientUser = {
          id: data.usuario.id || localUserMatch?.id || `USR-${Date.now()}`,
          name: data.usuario.nombre || localUserMatch?.name || cleanUser,
          username: cleanUser,
          password: cleanPass,
          roleLabel: resolvedRole,
          specialty:
            String(data.usuario.especialidad || "").trim() ||
            localUserMatch?.specialty ||
            "",
          mppsCode:
            String(data.usuario.codigoMpps || "").trim() ||
            localUserMatch?.mppsCode ||
            "",
          permissions: data.usuario.permisos
            ? normalizeUserPermissions(data.usuario.permisos, resolvedRole)
            : localUserMatch?.permissions
            ? normalizeUserPermissions(localUserMatch.permissions, resolvedRole)
            : getPermissionsForRole(resolvedRole),
          active: data.usuario.estado !== "Inactivo",
        };

        const mergedUsersList = localMatch?.users?.length
          ? localMatch.users.some(
              (u) =>
                u.id === resolvedServerUser.id ||
                u.username.trim().toLowerCase().replace(/^@+/, "") === cleanUser
            )
            ? localMatch.users.map((u) =>
                u.id === resolvedServerUser.id ||
                u.username.trim().toLowerCase().replace(/^@+/, "") === cleanUser
                  ? { ...u, ...resolvedServerUser }
                  : u
              )
            : [...localMatch.users, resolvedServerUser]
          : [resolvedServerUser];

        const accObj: SaasClientAccount = {
          id: resolvedClientId || localMatch?.id || `CTA-${Date.now()}`,
          clientName:
            data.cliente?.nombreClinica ||
            localMatch?.clientName ||
            "Clínica Registrada",
          ownerName:
            data.cliente?.responsable ||
            localMatch?.ownerName ||
            data.usuario.nombre,
          email: data.cliente?.correo || localMatch?.email || "",
          spreadsheetId: localMatch?.spreadsheetId || DEFAULT_SPREADSHEET_ID,
          planName: modSpec.name,
          monthlyPriceUsd: modSpec.priceUsd,
          status:
            data.cliente?.estado === "Suspendido" ||
            data.cliente?.estado === "Inactivo"
              ? "Suspendido"
              : "Activo",
          dueDate:
            data.cliente?.proximoVencimiento ||
            localMatch?.dueDate ||
            "15/01/2027",
          moduleIds: [modSpec.id],
          userLimit: Number(
            data.cliente?.limiteUsuarios ||
              localMatch?.userLimit ||
              modSpec.maxUsers
          ),
          logoUrl: data.cliente?.logoUrl || localMatch?.logoUrl || "",
          specialty: localMatch?.specialty,
          mppsCode: localMatch?.mppsCode,
          address: localMatch?.address,
          users: mergedUsersList,
        };

        if (accObj.status === "Suspendido") {
          setLoginError(
            `La cuenta de ${accObj.clientName} se encuentra suspendida. Contacta al administrador.`
          );
          return;
        }

        persistClientsState((prev) => {
          const exists = prev.some(
            (c) => c.id.trim().toUpperCase() === accObj.id.trim().toUpperCase()
          );
          return exists
            ? prev.map((c) =>
                c.id.trim().toUpperCase() === accObj.id.trim().toUpperCase()
                  ? accObj
                  : c
              )
            : [accObj, ...prev];
        });
        iniciarSesionConCuenta(accObj, resolvedServerUser);
        return;
      }

      let localList = clients;
      try {
        const rawLocal = window.localStorage.getItem(SAAS_CLIENTS_STORAGE_KEY);
        if (rawLocal) {
          const parsed = JSON.parse(rawLocal);
          if (Array.isArray(parsed) && parsed.length > 0) localList = parsed;
        }
      } catch {
        // Sin acceso a localStorage
      }

      for (const acc of localList) {
        const matchedUser = acc.users.find(
          (u) =>
            u.username.trim().toLowerCase().replace(/^@+/, "") === cleanUser &&
            u.active
        );
        if (matchedUser) {
          if (matchedUser.password !== cleanPass) {
            setLoginError("Clave incorrecta para el usuario ingresado.");
            return;
          }
          if (acc.status === "Suspendido") {
            setLoginError(
              `La cuenta de ${acc.clientName} se encuentra suspendida. Contacta al administrador.`
            );
            return;
          }
          iniciarSesionConCuenta(acc, matchedUser);
          return;
        }
      }

      setLoginError(
        data?.error || "Usuario no encontrado. Verifica tus credenciales."
      );
    } catch {
      setLoginError("Error de conexión al verificar credenciales.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleClientLogout = () => {
    setClientSession(null);
    setLoginUsername("");
    setLoginPassword("");
    setLoginError("");
    setActionFeedback("");
    setSearchTerm("");
    setMobileMenuOpen(false);
    sheetCacheRef.current = {};
    try {
      window.sessionStorage.removeItem(CLIENT_SESSION_STORAGE_KEY);
      window.localStorage.removeItem(CLIENT_SESSION_STORAGE_KEY);
      window.localStorage.setItem(ROLE_STORAGE_KEY, "cliente");
      window.sessionStorage.setItem(ROLE_STORAGE_KEY, "cliente");
    } catch {
      // Sin acceso a storage
    }
    setRole("cliente");
  };

  const loadClinicalSheet = useCallback(
    async (
      tabName: string,
      signal?: AbortSignal,
      forceRefresh = false
    ) => {
      const fallbackHeaders = DEFAULT_MODULE_FIELDS[tabName] || [
        "ID",
        "Paciente",
        "Estado",
      ];
      const currentClientId = String(selectedClient?.id || "")
        .trim()
        .toUpperCase();
      const scopeKey = getClientScopeKey();
      const storageKey = `crm_records_${scopeKey}_${tabName}`;

      const currentPatients = patientOptionsRef.current;
      const currentDocs = savedDocumentsRef.current;

      if (
        tabName === "Configuracion" ||
        tabName === "Usuarios" ||
        tabName === "Presupuestos y Caja" ||
        tabName === "Inventario Vacunas e Insumos"
      ) {
        setLoadingSheet(false);
        setSheetError("");
        return;
      }

      const localSavedRows: Record<string, string>[] =
        tabName === "Farmacia y Órdenes"
          ? currentDocs.map((doc) => ({
              "ID Orden": doc.id,
              Fecha: doc.createdAt,
              "ID Paciente": doc.patientId,
              "Nombre Paciente": doc.patientName,
              Representante: doc.representative || "—",
              Teléfono:
                currentPatients.find((p) => p.id === doc.patientId)?.phone ||
                "—",
              "Tipo de Documento": doc.docType,
              Diagnóstico: `${doc.cie10Code} - ${doc.diagnosisText}`,
              "Medicamentos / Solicitudes": doc.contentText,
              "Posología / Indicaciones": doc.contentText,
              "Médico Emisor": doc.doctorName,
              Estado: "Emitido",
            }))
          : [];

      let localTabRows: Record<string, string>[] = [];
      try {
        const parsed = JSON.parse(localStorage.getItem(storageKey) || "[]");
        if (Array.isArray(parsed)) localTabRows = parsed;
      } catch {
        localTabRows = [];
      }

      const fallbackRows: Record<string, string>[] =
        localTabRows.length > 0
          ? localTabRows
          : currentClientId === "CTA-001"
          ? INITIAL_SEED_RECORDS[tabName] || []
          : [];

      const hasDedicatedSheet =
        Boolean(selectedClient?.spreadsheetId) &&
        selectedClient?.spreadsheetId !== DEFAULT_SPREADSHEET_ID;

      if (!hasDedicatedSheet) {
        setHeaders(fallbackHeaders);
        setRecords(
          tabName === "Farmacia y Órdenes"
            ? [
                ...localSavedRows,
                ...fallbackRows.filter(
                  (r, idx) =>
                    !localSavedRows.some(
                      (s) => getRecordId(s, 0) === getRecordId(r, idx)
                    )
                ),
              ]
            : fallbackRows
        );
        setLoadingSheet(false);
        setSheetError("");
        return;
      }

      const activeSheetId = selectedClient?.spreadsheetId || DEFAULT_SPREADSHEET_ID;
      const cacheKey = `${activeSheetId}::${scopeKey}::${tabName}`;

      if (!forceRefresh && sheetCacheRef.current[cacheKey]) {
        const cached = sheetCacheRef.current[cacheKey];
        const cleanCachedRows = cached.records.filter(
          (r) => !isBannerOrHeaderNoiseRow(r)
        );
        if (cleanCachedRows.length > 0) {
          setHeaders(cached.headers);
          setRecords(
            tabName === "Farmacia y Órdenes" && localSavedRows.length > 0
              ? [
                  ...localSavedRows,
                  ...cleanCachedRows.filter(
                    (r, idx) =>
                      !localSavedRows.some(
                        (s) => getRecordId(s, 0) === getRecordId(r, idx)
                      )
                  ),
                ]
              : cleanCachedRows
          );
          setLoadingSheet(false);
          setSheetError("");
          return;
        }
      }

      const mergedFallback =
        tabName === "Farmacia y Órdenes" && localSavedRows.length > 0
          ? [
              ...localSavedRows,
              ...fallbackRows.filter(
                (r, idx) =>
                  !localSavedRows.some(
                    (s) => getRecordId(s, 0) === getRecordId(r, idx)
                  )
              ),
            ]
          : fallbackRows;
      setHeaders(fallbackHeaders);
      setRecords(mergedFallback);
      setLoadingSheet(true);
      setSheetError("");

      try {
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

        const rawRecords = (
          Array.isArray(data.records) ? data.records : []
        ).filter((r) => !isBannerOrHeaderNoiseRow(r));

        const normalizedRecords = rawRecords
          .map((r) => normalizeSheetRow(r, tabName))
          .filter((r) => !isBannerOrHeaderNoiseRow(r));

        const rawApiHeaders = Array.isArray(data.headers) ? data.headers : [];
        const hasRealApiHeaders =
          rawApiHeaders.length > 1 &&
          !rawApiHeaders.every((h) => isBannerHeaderName(h));

        const cleanApiHeaders = hasRealApiHeaders
          ? rawApiHeaders.filter((h) => {
              const k = normalizeKey(h);
              return (
                k !== "" &&
                !k.startsWith("unnamed") &&
                !isBannerHeaderName(h)
              );
            })
          : [];

        const finalHeaders =
          cleanApiHeaders.length > 1
            ? Array.from(new Set([...cleanApiHeaders, ...fallbackHeaders]))
            : fallbackHeaders;

        setHeaders(finalHeaders);

        if (normalizedRecords.length > 0) {
          let nextPatientsList = currentPatients;

          if (tabName === "Pacientes") {
            const parsedPatients: PatientSummaryOption[] = [];

            normalizedRecords.forEach((r, i) => {
              const baseFallback =
                INITIAL_PATIENTS[i % INITIAL_PATIENTS.length];
              const firstName = pickField(r, [
                "Nombres y Apellidos (Niño/a)",
                "Nombres y Apellidos",
                "Nombre",
                "Paciente",
                "Nombre Paciente",
              ]);
              const lastName = pickField(r, ["Apellido", "Apellidos"]);
              const fullName = [firstName, lastName]
                .filter(Boolean)
                .join(" ")
                .trim();

              if (!isValidPatientName(fullName)) {
                return;
              }

              parsedPatients.push({
                id:
                  pickField(r, ["ID Paciente", "ID"]) ||
                  `PAC-${String(parsedPatients.length + 1).padStart(3, "0")}`,
                name: fullName,
                cedula:
                  pickField(r, [
                    "Cédula / Partida",
                    "Cedula / Partida",
                    "Cédula",
                    "Cedula",
                    "Cédula Representante",
                  ]) || baseFallback.cedula,
                birthDate:
                  pickField(r, [
                    "Fecha de Nacimiento",
                    "Fecha Nacimiento",
                    "Nacimiento",
                  ]) || baseFallback.birthDate,
                age:
                  pickField(r, [
                    "Edad Exacta Dinámica",
                    "Edad Exacta",
                    "Edad",
                  ]) || baseFallback.age,
                ageGroup:
                  pickField(r, ["Grupo Etario", "Etario"]) ||
                  baseFallback.ageGroup,
                sex:
                  pickField(r, ["Sexo", "Género", "Genero"]) ||
                  baseFallback.sex,
                bloodGroup:
                  pickField(r, ["Grupo Sanguíneo", "Tipo de Sangre"]) ||
                  baseFallback.bloodGroup,
                representative:
                  pickField(r, [
                    "Nombre del Representante",
                    "Representante",
                    "Madre",
                    "Padre",
                    "Tutor",
                  ]) || baseFallback.representative,
                representativeIdDoc:
                  pickField(r, [
                    "Cédula Representante",
                    "Cedula Representante",
                  ]) || baseFallback.representativeIdDoc,
                phone:
                  pickField(r, [
                    "WhatsApp (584...)",
                    "WhatsApp",
                    "Teléfono",
                    "Telefono",
                    "Celular",
                  ]) || baseFallback.phone,
                email:
                  pickField(r, [
                    "Correo Electrónico",
                    "Correo Electronico",
                    "Correo",
                    "Email",
                  ]) || baseFallback.email,
                address:
                  pickField(r, [
                    "Dirección / Zona",
                    "Direccion / Zona",
                    "Dirección",
                    "Direccion",
                    "Zona",
                  ]) || baseFallback.address,
                gestationalAge:
                  pickField(r, [
                    "EG al Nacer (Sem)",
                    "EG al Nacer",
                    "Edad Gestacional",
                  ]) || baseFallback.gestationalAge,
                birthAnthropometry:
                  pickField(r, [
                    "Peso / Talla al Nacer",
                    "Peso al Nacer",
                  ]) || baseFallback.birthAnthropometry,
                birthApgarScreening:
                  pickField(r, [
                    "Parto / Apgar / Tamizaje",
                    "Apgar",
                    "Tamizaje",
                  ]) || baseFallback.birthApgarScreening,
                allergies:
                  pickField(r, [
                    "ALERTA ALERGIAS / RIESGO",
                    "Alerta Alergias",
                    "Alergias",
                    "Alergia",
                  ]) || baseFallback.allergies,
                weightKg:
                  pickField(r, [
                    "Peso Actual (kg)",
                    "Peso Actual",
                    "Peso (kg)",
                    "Peso",
                  ]) || baseFallback.weightKg,
                heightCm:
                  pickField(r, [
                    "Talla Actual (cm)",
                    "Talla Actual",
                    "Talla (cm)",
                    "Talla",
                  ]) || baseFallback.heightCm,
                headCircCm:
                  pickField(r, [
                    "PC Actual (cm)",
                    "PC Actual",
                    "Perímetro Cefálico (cm)",
                    "PC (cm)",
                  ]) || baseFallback.headCircCm,
                lastDiagnosis:
                  pickField(r, [
                    "Último Diagnóstico",
                    "Ultimo Diagnostico",
                    "Diagnóstico CIE-10",
                    "Diagnóstico",
                  ]) || baseFallback.lastDiagnosis,
                status:
                  pickField(r, ["Estado", "Estatus"]) || baseFallback.status,
                extraFields: r,
              });
            });

            if (parsedPatients.length > 0) {
              nextPatientsList = parsedPatients;
              setPatientOptions(nextPatientsList);
              writeScopedStorage("crm_patients", nextPatientsList);
            }
          }

          const enrichedRows = normalizedRecords
            .filter((r) => {
              if (tabName !== "Pacientes") return true;
              const candidateName = pickField(r, [
                "Nombres y Apellidos (Niño/a)",
                "Nombres y Apellidos",
                "Nombre",
                "Paciente",
                "Nombre Paciente",
              ]);
              return isValidPatientName(candidateName);
            })
            .map((r, idx) =>
              enrichRowWithClientInfo(r, idx, nextPatientsList, tabName)
            );

          const finalRows =
            enrichedRows.length > 0 ? enrichedRows : fallbackRows;

          try {
            localStorage.setItem(storageKey, JSON.stringify(finalRows));
          } catch {
            // Sin acceso a localStorage
          }

          sheetCacheRef.current[cacheKey] = {
            headers: finalHeaders,
            records: finalRows,
          };

          const combined =
            tabName === "Farmacia y Órdenes" && localSavedRows.length > 0
              ? [
                  ...localSavedRows,
                  ...finalRows.filter(
                    (r, idx) =>
                      !localSavedRows.some(
                        (s) => getRecordId(s, 0) === getRecordId(r, idx)
                      )
                  ),
                ]
              : finalRows;
          setRecords(combined);

          if (tabName === "Consultas") {
            const nextConsultations = normalizedRecords.map((r, i) => {
              const rawName = pickField(r, [
                "Nombre Paciente",
                "Paciente",
                "Nombre",
              ]);
              const pId = pickField(r, ["ID Paciente", "Paciente ID"]);
              const matchedPat = nextPatientsList.find(
                (p) =>
                  p.id.toLowerCase() === pId.toLowerCase() ||
                  (rawName &&
                    p.name.toLowerCase() === rawName.toLowerCase())
              );
              const cleanName = isValidPatientName(rawName)
                ? rawName
                : matchedPat?.name || "Paciente";

              return {
                id: getRecordId(r, i),
                patientId: pId || matchedPat?.id || "",
                patientName: cleanName,
                date: pickField(r, ["Fecha Consulta", "Fecha"]),
                cie10: pickField(r, ["Código CIE-10", "CIE10", "CIE-10"]),
                diagnosis: pickField(r, [
                  "Diagnóstico CIE-10",
                  "Diagnóstico",
                  "Diagnostico",
                ]),
                weightKg: pickField(r, ["Peso (kg)", "Peso"]),
                heightCm: pickField(r, ["Talla (cm)", "Talla"]),
                headCircCm: pickField(r, [
                  "Perímetro Cefálico (cm)",
                  "PC (cm)",
                ]),
                vitals: pickField(r, ["Signos Vitales (T°/FC/FR/SatO2)"]),
                anamnesis: pickField(r, ["Motivo y Anamnesis"]),
                physicalExam: pickField(r, ["Examen Físico por Sistemas"]),
                plan: pickField(r, ["Plan Terapéutico e Indicaciones"]),
                nextControl: pickField(r, ["Próximo Control"]),
                doctor: pickField(r, [
                  "Médico Tratante",
                  "Médico",
                  "Medico",
                ]),
              };
            });
            setConsultationOptions(nextConsultations);
            writeScopedStorage("crm_consultations", nextConsultations);
          }

          if (tabName === "Médicos") {
            const names = normalizedRecords
              .map((r) =>
                pickField(r, ["Médico", "Medico", "Nombre", "Nombre Completo"])
              )
              .filter(Boolean);
            if (names.length > 0) {
              const uniqueDocs = Array.from(new Set(names));
              setDoctorOptions(uniqueDocs);
              writeScopedStorage("crm_doctors", uniqueDocs);
            }
          }
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setRecords(mergedFallback);
        setSheetError(
          err instanceof Error &&
            err.message.toLowerCase().includes("quota exceeded")
            ? "Límite temporal de lecturas de Google Sheets alcanzado. Mostrando los registros completos cargados en el sistema."
            : ""
        );
      } finally {
        setLoadingSheet(false);
      }
    },
    [selectedClient, getClientScopeKey, writeScopedStorage]
  );

  useEffect(() => {
    if (!roleReady || isOwner || !isClientAuthenticated) return;
    const controller = new AbortController();
    void loadClinicalSheet(clinicalTab, controller.signal, false);
    return () => controller.abort();
  }, [
    roleReady,
    isOwner,
    isClientAuthenticated,
    clinicalTab,
    loadClinicalSheet,
  ]);

  useEffect(() => {
    if (!roleReady || isOwner || !isClientAuthenticated || !selectedClient?.id)
      return;

    const scopeKey = getClientScopeKey();
    const isSeededDefaultAccount =
      String(selectedClient.id || "").trim().toUpperCase() === "CTA-001";

    const readScoped = <T,>(baseKey: string, fallbackValue: T): T => {
      try {
        const scopedVal = localStorage.getItem(`${baseKey}_${scopeKey}`);
        if (scopedVal !== null) return JSON.parse(scopedVal) as T;
      } catch {
        // Sin acceso a localStorage
      }
      return fallbackValue;
    };

    setPatientOptions(
      readScoped<PatientSummaryOption[]>(
        "crm_patients",
        isSeededDefaultAccount ? INITIAL_PATIENTS : []
      )
    );
    setConsultationOptions(
      readScoped<ConsultationOption[]>(
        "crm_consultations",
        isSeededDefaultAccount ? INITIAL_CONSULTATIONS : []
      )
    );
    setBillingRecords(
      readScoped<BillingRecord[]>(
        "crm_billing",
        isSeededDefaultAccount ? INITIAL_BILLING_RECORDS : []
      )
    );
    setInventoryItems(
      readScoped<InventoryItemRecord[]>(
        "crm_inventory",
        isSeededDefaultAccount ? INITIAL_INVENTORY_ITEMS : []
      )
    );
    setSavedDocuments(readScoped<SavedClinicalDocument[]>("crm_docs", []));
    setDoctorOptions(
      readScoped<string[]>("crm_doctors", [
        clientSession?.userName || selectedClient.ownerName || "Médico Titular",
      ])
    );
  }, [
    roleReady,
    isOwner,
    isClientAuthenticated,
    selectedClient,
    clientSession,
    getClientScopeKey,
  ]);

  useEffect(() => {
    if (!roleReady || isOwner || !isClientAuthenticated) return;
    writeScopedStorage("crm_billing", billingRecords);
  }, [
    billingRecords,
    roleReady,
    isOwner,
    isClientAuthenticated,
    writeScopedStorage,
  ]);

  useEffect(() => {
    if (!roleReady || isOwner || !isClientAuthenticated) return;
    writeScopedStorage("crm_inventory", inventoryItems);
  }, [
    inventoryItems,
    roleReady,
    isOwner,
    isClientAuthenticated,
    writeScopedStorage,
  ]);

  const openOrderForConsultationRow = (
    row: Record<string, string>,
    idx: number
  ) => {
    if (!isOwner && !effectiveClientPermissions.canIssueRecipesAndDocs) {
      setActionFeedback("Tu usuario no tiene permiso para emitir récipes u órdenes.");
      return;
    }
    const rowId = getRecordId(row, idx);
    const rawPatientId = pickField(row, ["ID Paciente", "Paciente ID"]);
    const rawPatientName = pickField(row, [
      "Nombre Paciente",
      "Paciente",
      "Nombres y Apellidos (Niño/a)",
      "Nombre",
    ]);

    const matchedPatient =
      patientOptionsRef.current.find(
        (p) =>
          (rawPatientId &&
            p.id.toLowerCase() === rawPatientId.toLowerCase()) ||
          (rawPatientName &&
            p.name.toLowerCase() === rawPatientName.toLowerCase())
      ) || null;

    const cie = pickField(row, ["Código CIE-10", "CIE10", "CIE-10"]);
    const diag = pickField(row, [
      "Diagnóstico CIE-10",
      "Diagnóstico",
      "Diagnostico",
    ]);
    const combinedDiag =
      [cie, diag].filter(Boolean).join(" - ") ||
      matchedPatient?.lastDiagnosis ||
      "Z00.1 - Control de salud de rutina del niño (Puericultura / Niño Sano)";

    const weight =
      pickField(row, ["Peso (kg)", "Peso Actual (kg)", "Peso"]) ||
      matchedPatient?.weightKg ||
      "";
    const planText = pickField(row, ["Plan Terapéutico e Indicaciones"]) || "";

    setDocsInitialType("Récipe Médico");
    setDocsInitialPatientId(matchedPatient?.id || rawPatientId || undefined);
    setDocsInitialConsultationId(rowId);
    setDocsInitialDiagnosisText(combinedDiag);
    setDocsInitialWeightKg(weight);
    setDocsInitialContentText(planText || undefined);
    setDocsModalOpen(true);
  };

  const effectiveHeaders = useMemo(() => {
    const defaults = DEFAULT_MODULE_FIELDS[clinicalTab] || [
      "ID",
      "Paciente",
      "Estado",
    ];
    if (clinicalTab === "Pacientes") {
      return DEFAULT_MODULE_FIELDS.Pacientes;
    }
    const clean = headers.filter(
      (h) =>
        !isBannerHeaderName(h) &&
        !h.toLowerCase().includes("enlace pdf") &&
        normalizeKey(h) !== ""
    );
    if (clean.length <= 1) return defaults;
    return Array.from(new Set([...defaults, ...clean]));
  }, [headers, clinicalTab]);

  const editableColumns = useMemo(() => {
    return effectiveHeaders.filter((col, idx) => {
      const k = col.trim().toLowerCase();
      if (idx === 0 && (k === "id" || k.startsWith("id "))) return false;
      if (clinicalTab === "Farmacia y Órdenes" && k.includes("enlace pdf"))
        return false;
      if (clinicalTab === "Vacunación" && k.includes("whatsapp")) return false;
      return true;
    });
  }, [effectiveHeaders, clinicalTab]);

  const applyPatientToRecordForm = useCallback(
    (patientId: string, currentForm: Record<string, string>) => {
      const pat = patientOptions.find((p) => p.id === patientId);
      if (!pat) return currentForm;

      const updated: Record<string, string> = { ...currentForm };
      const todayStr = new Date().toLocaleDateString("es-VE");

      editableColumns.forEach((col) => {
        const lower = col.toLowerCase();
        if (lower.includes("id paciente")) updated[col] = pat.id;
        else if (
          lower.includes("nombre paciente") ||
          lower === "paciente" ||
          lower === "nombre"
        )
          updated[col] = pat.name;
        else if (lower.includes("cédula") || lower.includes("cedula"))
          updated[col] = pat.cedula || "";
        else if (lower.includes("edad")) updated[col] = pat.age || "";
        else if (lower.includes("representante"))
          updated[col] = pat.representative || "";
        else if (
          lower.includes("teléfono") ||
          lower.includes("telefono") ||
          lower.includes("whatsapp")
        )
          updated[col] = pat.phone || "";
        else if (lower.includes("alergia"))
          updated[col] = pat.allergies || "Sin alergias registradas";
        else if (lower.includes("peso")) updated[col] = pat.weightKg || "";
        else if (lower.includes("talla")) updated[col] = pat.heightCm || "";
        else if (
          lower.includes("perímetro cefálico") ||
          lower.includes("pc")
        )
          updated[col] = pat.headCircCm || "";
        else if (lower.includes("fecha consulta") || lower === "fecha")
          updated[col] = todayStr;
        else if (lower.includes("médico") || lower.includes("medico"))
          updated[col] =
            doctorOptions[0] || "Dr. Gustavo Brizuela (Pediatra Puericultor)";
      });

      const w = parseFloat(pat.weightKg || "0");
      const hMeters = parseFloat(pat.heightCm || "0") / 100;
      if (w > 0 && hMeters > 0) {
        const imcCol = editableColumns.find((c) =>
          c.toLowerCase().includes("imc")
        );
        if (imcCol) {
          updated[imcCol] = (w / (hMeters * hMeters)).toFixed(1);
        }
      }

      if (clinicalTab === "Vacunación") {
        const vacCol = editableColumns.find((c) =>
          c.toLowerCase().includes("vacuna")
        );
        const chosenVac =
          VACCINE_CATALOG.find(
            (v) => v.name === (updated[vacCol || ""] || "")
          ) || VACCINE_CATALOG[0];

        const appDate = todayStr;
        const nextDose = computeNextDoseDate(
          appDate,
          chosenVac.nextDoseInterval
        );

        editableColumns.forEach((col) => {
          const lower = col.toLowerCase();
          if (lower.includes("vacuna")) updated[col] = chosenVac.name;
          else if (lower.includes("precio"))
            updated[col] = `$${chosenVac.priceUsd.toFixed(2)}`;
          else if (lower === "dosis") updated[col] = chosenVac.defaultDose;
          else if (lower.includes("fecha aplicación")) updated[col] = appDate;
          else if (lower.includes("lote")) updated[col] = chosenVac.lot;
          else if (lower.includes("próxima dosis")) updated[col] = nextDose;
          else if (lower.includes("inmunización"))
            updated[col] = "Esquema al día";
        });
      }

      return updated;
    },
    [patientOptions, editableColumns, doctorOptions, clinicalTab]
  );

  const handleVaccineSelectInModal = (vaccineName: string) => {
    const found = VACCINE_CATALOG.find((v) => v.name === vaccineName);
    if (!found) return;
    setFormValues((prev) => {
      const next = { ...prev };
      const appDateCol = editableColumns.find((c) =>
        c.toLowerCase().includes("fecha aplicación")
      );
      const appDateStr =
        (appDateCol && next[appDateCol]) ||
        new Date().toLocaleDateString("es-VE");
      const nextDose = computeNextDoseDate(
        appDateStr,
        found.nextDoseInterval
      );

      editableColumns.forEach((col) => {
        const lower = col.toLowerCase();
        if (lower.includes("vacuna")) next[col] = found.name;
        else if (lower.includes("precio"))
          next[col] = `$${found.priceUsd.toFixed(2)}`;
        else if (lower === "dosis") next[col] = found.defaultDose;
        else if (lower.includes("fecha aplicación")) next[col] = appDateStr;
        else if (lower.includes("lote")) next[col] = found.lot;
        else if (lower.includes("próxima dosis")) next[col] = nextDose;
        else if (lower.includes("inmunización")) next[col] = "Esquema al día";
      });
      return next;
    });
  };

  const openCreateModal = () => {
    if (!canModifyCurrentClinicalTab) {
      setActionFeedback(
        `Tu usuario tiene acceso de solo lectura en ${clinicalTab}.`
      );
      return;
    }
    setEditingRowId(null);
    const initial: Record<string, string> = {};
    editableColumns.forEach((col) => {
      initial[col] = "";
    });
    const firstPatientId = patientOptions[0]?.id || "";
    const autofilled =
      clinicalTab !== "Pacientes" && firstPatientId
        ? applyPatientToRecordForm(firstPatientId, initial)
        : initial;
    setFormValues(autofilled);
    setRecordModalOpen(true);
  };

  const openEditModal = (row: Record<string, string>, idx: number) => {
    if (!canModifyCurrentClinicalTab) {
      setActionFeedback(
        `Tu usuario no tiene permiso para editar registros en ${clinicalTab}.`
      );
      return;
    }
    const rowId = getRecordId(row, idx);
    setEditingRowId(rowId);
    const initial: Record<string, string> = {};
    editableColumns.forEach((col) => {
      const resolved = resolveCellValue(row, col);
      initial[col] = resolved === "—" ? "" : resolved;
    });
    setFormValues(initial);
    setRecordModalOpen(true);
  };

  const openDetailModal = (row: Record<string, string>, idx: number) => {
    const rowId = getRecordId(row, idx);
    const titleName =
      pickField(row, [
        "Nombres y Apellidos (Niño/a)",
        "Nombre Paciente",
        "Paciente",
        "Nombre",
        "Médico",
      ]) || `Registro ${rowId}`;

    const allKeys = Array.from(
      new Set([...effectiveHeaders, ...Object.keys(row)])
    ).filter(
      (k) =>
        normalizeKey(k) !== "" &&
        !normalizeKey(k).startsWith("unnamed") &&
        !isBannerHeaderName(k)
    );

    const entries = allKeys.map((col) => ({
      label: col,
      value: resolveCellValue(row, col),
    }));

    setDetailRowModal({
      title: titleName,
      rowId,
      entries,
    });
  };

  const handleDeleteRow = async (row: Record<string, string>, idx: number) => {
    if (!canModifyCurrentClinicalTab) {
      setActionFeedback(
        `Tu usuario no tiene permiso para eliminar registros en ${clinicalTab}.`
      );
      return;
    }
    const rowId = getRecordId(row, idx);
    const orderCode = pickField(row, ["ID Orden", "ID", "Código"]) || rowId;
    const activeSheetId =
      spreadsheetId.trim() ||
      selectedClient?.spreadsheetId ||
      DEFAULT_SPREADSHEET_ID;
    const scopeKey = getClientScopeKey();

    if (clinicalTab === "Farmacia y Órdenes") {
      setSavedDocuments((prev) => {
        const filteredDocs = prev.filter(
          (d) => d.id !== rowId && d.id !== orderCode
        );
        savedDocumentsRef.current = filteredDocs;
        writeScopedStorage("crm_docs", filteredDocs);
        return filteredDocs;
      });
    }

    setRecords((prev) => {
      const updated = prev.filter((r, i) => {
        const currentId = getRecordId(r, i);
        const currentOrder =
          pickField(r, ["ID Orden", "ID", "Código"]) || currentId;
        return (
          currentId !== rowId &&
          currentOrder !== rowId &&
          currentId !== orderCode &&
          currentOrder !== orderCode
        );
      });
      try {
        localStorage.setItem(
          `crm_records_${scopeKey}_${clinicalTab}`,
          JSON.stringify(updated)
        );
      } catch {
        // Sin acceso a localStorage
      }
      const cacheKey = `${activeSheetId}::${scopeKey}::${clinicalTab}`;
      if (sheetCacheRef.current[cacheKey]) {
        sheetCacheRef.current[cacheKey] = {
          ...sheetCacheRef.current[cacheKey],
          records: updated,
        };
      }
      return updated;
    });

    if (clinicalTab === "Pacientes") {
      setPatientOptions((prev) => {
        const nextPat = prev.filter((p) => p.id !== rowId);
        patientOptionsRef.current = nextPat;
        writeScopedStorage("crm_patients", nextPat);
        return nextPat;
      });
    } else if (clinicalTab === "Consultas") {
      setConsultationOptions((prev) => {
        const nextCons = prev.filter((c) => c.id !== rowId);
        writeScopedStorage("crm_consultations", nextCons);
        return nextCons;
      });
    }

    try {
      await fetch("/api/sheets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: clinicalTab,
          spreadsheetId: activeSheetId,
          id: orderCode,
        }),
      });
    } catch {
      // Actualización local aplicada
    }

    setActionFeedback(`Registro "${orderCode}" eliminado en ${clinicalTab}.`);
  };

  const handleSubmitRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!EDITABLE_MODULES.has(clinicalTab) || !canModifyCurrentClinicalTab) return;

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

      const newId =
        editingRowId ||
        `${clinicalTab.slice(0, 3).toUpperCase()}-${Date.now()
          .toString()
          .slice(-4)}`;
      const payload: Record<string, string> = {
        [idCol]: newId,
        ...formValues,
      };
      if (isEditing && editingRowId) {
        payload[idCol] = editingRowId;
      }

      const activeSheetId =
        spreadsheetId.trim() ||
        selectedClient?.spreadsheetId ||
        DEFAULT_SPREADSHEET_ID;
      const scopeKey = getClientScopeKey();

      const enrichedPayload = enrichRowWithClientInfo(
        payload,
        0,
        patientOptionsRef.current,
        clinicalTab
      );

      setRecords((prev) => {
        const nextList = isEditing
          ? prev.map((r, i) =>
              getRecordId(r, i) === editingRowId ? enrichedPayload : r
            )
          : [enrichedPayload, ...prev];

        try {
          localStorage.setItem(
            `crm_records_${scopeKey}_${clinicalTab}`,
            JSON.stringify(nextList)
          );
        } catch {
          // Sin acceso a localStorage
        }

        const cacheKey = `${activeSheetId}::${scopeKey}::${clinicalTab}`;
        sheetCacheRef.current[cacheKey] = {
          headers: effectiveHeaders,
          records: nextList,
        };
        return nextList;
      });

      if (clinicalTab === "Pacientes") {
        const firstName = pickField(payload, [
          "Nombres y Apellidos (Niño/a)",
          "Nombre",
          "Paciente",
        ]);
        const lastName = pickField(payload, ["Apellido"]);
        const fullName =
          [firstName, lastName].filter(Boolean).join(" ").trim() ||
          `Paciente ${newId}`;

        const newPatOption: PatientSummaryOption = {
          id: newId,
          name: fullName,
          cedula:
            pickField(payload, [
              "Cédula / Partida",
              "Cédula",
              "Cedula",
            ]) || "—",
          birthDate:
            pickField(payload, ["Fecha de Nacimiento", "Fecha Nacimiento"]) ||
            "—",
          age: pickField(payload, ["Edad Exacta Dinámica", "Edad"]) || "—",
          ageGroup: pickField(payload, ["Grupo Etario"]) || "—",
          sex: pickField(payload, ["Sexo"]) || "—",
          bloodGroup: pickField(payload, ["Grupo Sanguíneo"]) || "—",
          representative:
            pickField(payload, [
              "Nombre del Representante",
              "Representante",
            ]) || "—",
          representativeIdDoc:
            pickField(payload, ["Cédula Representante"]) || "—",
          phone:
            pickField(payload, [
              "WhatsApp (584...)",
              "Teléfono",
              "Telefono",
            ]) || "—",
          email: pickField(payload, ["Correo Electrónico", "Correo"]) || "—",
          address: pickField(payload, ["Dirección / Zona", "Dirección"]) || "—",
          gestationalAge:
            pickField(payload, ["EG al Nacer (Sem)"]) || "—",
          birthAnthropometry:
            pickField(payload, ["Peso / Talla al Nacer"]) || "—",
          birthApgarScreening:
            pickField(payload, ["Parto / Apgar / Tamizaje"]) || "—",
          allergies:
            pickField(payload, [
              "ALERTA ALERGIAS / RIESGO",
              "Alergias",
            ]) || "Sin alergias registradas",
          weightKg:
            pickField(payload, ["Peso Actual (kg)", "Peso (kg)", "Peso"]) ||
            "",
          heightCm:
            pickField(payload, [
              "Talla Actual (cm)",
              "Talla (cm)",
              "Talla",
            ]) || "",
          headCircCm:
            pickField(payload, [
              "PC Actual (cm)",
              "Perímetro Cefálico (cm)",
            ]) || "",
          lastDiagnosis:
            pickField(payload, ["Último Diagnóstico"]) || "Control pediátrico",
          status: pickField(payload, ["Estado"]) || "Activo",
          extraFields: payload,
        };

        setPatientOptions((prev) => {
          const updatedPatients = isEditing
            ? prev.map((p) => (p.id === newId ? newPatOption : p))
            : [newPatOption, ...prev.filter((p) => p.id !== newId)];
          patientOptionsRef.current = updatedPatients;
          writeScopedStorage("crm_patients", updatedPatients);
          return updatedPatients;
        });

        Object.keys(sheetCacheRef.current).forEach((k) => {
          if (!k.endsWith("::Pacientes")) {
            delete sheetCacheRef.current[k];
          }
        });
      }

      if (clinicalTab === "Consultas") {
        const pId = pickField(payload, ["ID Paciente"]) || "PAC-001";
        const pName =
          pickField(payload, ["Nombre Paciente", "Paciente"]) ||
          patientOptionsRef.current[0]?.name ||
          "Paciente";
        const cie = pickField(payload, ["Código CIE-10", "CIE10"]) || "Z00.1";
        const diag =
          pickField(payload, ["Diagnóstico CIE-10", "Diagnóstico"]) ||
          "Control pediátrico";
        const w = pickField(payload, ["Peso (kg)"]) || "7.4";
        const doc =
          pickField(payload, ["Médico Tratante", "Médico"]) ||
          doctorOptions[0];

        setConsultationOptions((prev) => {
          const nextCons: ConsultationOption = {
            id: newId,
            patientId: pId,
            patientName: pName,
            date:
              pickField(payload, ["Fecha Consulta", "Fecha"]) ||
              new Date().toLocaleDateString("es-VE"),
            cie10: cie,
            diagnosis: diag,
            weightKg: w,
            heightCm: pickField(payload, ["Talla (cm)"]),
            headCircCm: pickField(payload, ["Perímetro Cefálico (cm)"]),
            vitals: pickField(payload, ["Signos Vitales (T°/FC/FR/SatO2)"]),
            anamnesis: pickField(payload, ["Motivo y Anamnesis"]),
            physicalExam: pickField(payload, ["Examen Físico por Sistemas"]),
            plan: pickField(payload, ["Plan Terapéutico e Indicaciones"]),
            nextControl: pickField(payload, ["Próximo Control"]),
            doctor: doc,
          };
          const updatedCons = isEditing
            ? prev.map((c) => (c.id === newId ? nextCons : c))
            : [nextCons, ...prev.filter((c) => c.id !== newId)];
          writeScopedStorage("crm_consultations", updatedCons);
          return updatedCons;
        });
      }

      if (clinicalTab === "Médicos") {
        const medName = pickField(payload, [
          "Médico",
          "Medico",
          "Nombre",
          "Nombre Completo",
        ]);
        if (medName) {
          setDoctorOptions((prev) => {
            const nextDocs = Array.from(new Set([medName, ...prev]));
            writeScopedStorage("crm_doctors", nextDocs);
            return nextDocs;
          });
        }
      }

      try {
        await fetch("/api/sheets", {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sheet: clinicalTab,
            spreadsheetId: activeSheetId,
            id: isEditing ? editingRowId : undefined,
            record: payload,
          }),
        });
      } catch {
        // Continúa con actualización local
      }

      setRecordModalOpen(false);
      setEditingRowId(null);
      setActionFeedback(
        isEditing
          ? `Registro actualizado en ${clinicalTab}.`
          : `Nuevo registro guardado en ${clinicalTab}.`
      );
    } finally {
      setSubmittingRecord(false);
    }
  };

  const handleSaveClinicalDoc = async (doc: SavedClinicalDocument) => {
    if (!isOwner && !effectiveClientPermissions.canIssueRecipesAndDocs) {
      setActionFeedback("Tu usuario no tiene permiso para emitir récipes u órdenes.");
      return;
    }
    setSavedDocuments((prev) => {
      const nextDocs = [doc, ...prev.filter((item) => item.id !== doc.id)];
      savedDocumentsRef.current = nextDocs;
      writeScopedStorage("crm_docs", nextDocs);
      return nextDocs;
    });

    const matchedPat = patientOptionsRef.current.find(
      (p) => p.id === doc.patientId
    );

    const respaldoRow: Record<string, string> = {
      "ID Orden": doc.id,
      Fecha: doc.createdAt,
      "ID Paciente": doc.patientId,
      "Nombre Paciente": doc.patientName,
      Representante: doc.representative || matchedPat?.representative || "—",
      Teléfono: matchedPat?.phone || "—",
      "Tipo de Documento": doc.docType,
      Diagnóstico: `${doc.cie10Code} - ${doc.diagnosisText}`,
      "Medicamentos / Solicitudes": doc.contentText,
      "Posología / Indicaciones": doc.contentText,
      "Médico Emisor": doc.doctorName,
      Estado: "Emitido",
    };

    const activeSheetId =
      spreadsheetId.trim() ||
      selectedClient?.spreadsheetId ||
      DEFAULT_SPREADSHEET_ID;
    const scopeKey = getClientScopeKey();
    const ordersCacheKey = `${activeSheetId}::${scopeKey}::Farmacia y Órdenes`;

    try {
      const existingOrders = JSON.parse(
        localStorage.getItem(`crm_records_${scopeKey}_Farmacia y Órdenes`) ||
          "[]"
      );
      const nextOrdersList = Array.isArray(existingOrders)
        ? [
            respaldoRow,
            ...existingOrders.filter(
              (r: Record<string, string>, idx: number) =>
                getRecordId(r, idx) !== doc.id
            ),
          ]
        : [respaldoRow];
      localStorage.setItem(
        `crm_records_${scopeKey}_Farmacia y Órdenes`,
        JSON.stringify(nextOrdersList)
      );
    } catch {
      // Sin acceso a localStorage
    }

    if (sheetCacheRef.current[ordersCacheKey]) {
      sheetCacheRef.current[ordersCacheKey] = {
        ...sheetCacheRef.current[ordersCacheKey],
        records: [
          respaldoRow,
          ...sheetCacheRef.current[ordersCacheKey].records.filter(
            (r, idx) => getRecordId(r, idx) !== doc.id
          ),
        ],
      };
    }

    if (clinicalTab === "Farmacia y Órdenes") {
      setRecords((prev) => [
        respaldoRow,
        ...prev.filter((r, idx) => getRecordId(r, idx) !== doc.id),
      ]);
    }

    try {
      await fetch("/api/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Farmacia y Órdenes",
          spreadsheetId: activeSheetId,
          record: respaldoRow,
        }),
      });
    } catch {
      // Mantiene respaldo en sesión
    }

    setActionFeedback(
      `${doc.docType} (${doc.id}) enlazada y registrada en Farmacia y Órdenes para ${doc.patientName}.`
    );
  };

  const filteredBilling = useMemo(() => {
    return billingRecords.filter((item) => {
      const matchesTab =
        billingFilter === "Todos" ? true : item.status === billingFilter;
      const q = searchTerm.trim().toLowerCase();
      if (!q) return matchesTab;
      return (
        matchesTab &&
        (item.patientName.toLowerCase().includes(q) ||
          item.patientId.toLowerCase().includes(q) ||
          item.concept.toLowerCase().includes(q) ||
          item.representative.toLowerCase().includes(q) ||
          (item.phone || "").toLowerCase().includes(q) ||
          item.reference.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q))
      );
    });
  }, [billingRecords, billingFilter, searchTerm]);

  const billingMetrics = useMemo(() => {
    const paidItems = billingRecords.filter((b) => b.status === "Pagado");
    const pendingItems = billingRecords.filter(
      (b) => b.status === "Presupuesto"
    );
    const paidUsd = paidItems.reduce((acc, b) => acc + b.amountUsd, 0);
    const pendingUsd = pendingItems.reduce((acc, b) => acc + b.amountUsd, 0);

    const consultUsd = billingRecords
      .filter(
        (b) =>
          b.category === "Consulta" ||
          b.concept.toLowerCase().includes("consulta") ||
          b.concept.toLowerCase().includes("control")
      )
      .reduce((acc, b) => acc + b.amountUsd, 0);

    const otherServicesUsd = billingRecords
      .filter(
        (b) =>
          !(
            b.category === "Consulta" ||
            b.concept.toLowerCase().includes("consulta") ||
            b.concept.toLowerCase().includes("control")
          )
      )
      .reduce((acc, b) => acc + b.amountUsd, 0);

    const byMethod = {
      pagoMovil: paidItems
        .filter((b) => b.method === "Pago Móvil")
        .reduce((acc, b) => acc + b.amountUsd, 0),
      zelle: paidItems
        .filter((b) => b.method === "Zelle")
        .reduce((acc, b) => acc + b.amountUsd, 0),
      efectivo: paidItems
        .filter((b) => b.method === "Efectivo USD")
        .reduce((acc, b) => acc + b.amountUsd, 0),
    };

    return {
      paidCount: paidItems.length,
      pendingCount: pendingItems.length,
      paidUsd,
      paidBs: paidUsd * BCV_RATE,
      pendingUsd,
      pendingBs: pendingUsd * BCV_RATE,
      consultUsd,
      otherServicesUsd,
      byMethod,
    };
  }, [billingRecords]);

  const activeBillingItem = useMemo(
    () =>
      billingRecords.find((b) => b.id === activeBillingId) ||
      billingRecords[billingRecords.length - 1] ||
      null,
    [billingRecords, activeBillingId]
  );

  const openNewBillingModal = () => {
    setEditingBillingId(null);
    const defPat = patientOptions[0] || INITIAL_PATIENTS[0];
    setBillingForm({
      patientId: defPat.id,
      representative: defPat.representative,
      phone: defPat.phone,
      category: "Consulta",
      concept: "Consulta Control Niño Sano",
      amountUsd: "50",
      method: "Pago Móvil",
      reference: `PM-${Math.floor(100000 + Math.random() * 899999)}`,
      status: "Pagado",
      followUpNote: "Seguimiento clínico programado.",
    });
    setBillingModalOpen(true);
  };

  const openEditBillingModal = (item: BillingRecord) => {
    setEditingBillingId(item.id);
    const pat = patientOptions.find((p) => p.id === item.patientId);
    setBillingForm({
      patientId: item.patientId,
      representative: item.representative,
      phone: item.phone || pat?.phone || "—",
      category: item.category,
      concept: item.concept,
      amountUsd: String(item.amountUsd),
      method: item.method,
      reference: item.reference,
      status: item.status,
      followUpNote: item.followUpNote,
    });
    setBillingModalOpen(true);
  };

  const handleDeleteBillingRecord = (id: string) => {
    setBillingRecords((prev) => prev.filter((b) => b.id !== id));
    if (activeBillingId === id) {
      setActiveBillingId("");
    }
    setBillingModalOpen(false);
    setActionFeedback(`Registro ${id} eliminado de Presupuestos y Caja.`);
  };

  const handleSaveBillingRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const pat =
      patientOptions.find((p) => p.id === billingForm.patientId) ||
      INITIAL_PATIENTS[0];
    const amt = Math.max(0, parseFloat(billingForm.amountUsd) || 0);

    if (editingBillingId) {
      setBillingRecords((prev) =>
        prev.map((b) =>
          b.id === editingBillingId
            ? {
                ...b,
                patientId: pat.id,
                patientName: pat.name,
                representative:
                  billingForm.representative.trim() || pat.representative,
                phone: billingForm.phone.trim() || pat.phone,
                category: billingForm.category,
                concept: billingForm.concept.trim() || "Servicio clínico",
                amountUsd: amt,
                method: billingForm.method,
                reference: billingForm.reference.trim() || "Por definir",
                status: billingForm.status,
                followUpNote:
                  billingForm.followUpNote.trim() || b.followUpNote,
              }
            : b
        )
      );
      setActionFeedback(`Cobro/Presupuesto ${editingBillingId} actualizado.`);
    } else {
      const nextNum = billingRecords.length + 1;
      const newId = `COB-${String(nextNum).padStart(3, "0")}`;
      const created: BillingRecord = {
        id: newId,
        date: new Date().toLocaleDateString("es-VE"),
        patientId: pat.id,
        patientName: pat.name,
        representative:
          billingForm.representative.trim() || pat.representative,
        phone: billingForm.phone.trim() || pat.phone,
        category: billingForm.category,
        concept: billingForm.concept.trim() || "Consulta Pediátrica",
        amountUsd: amt,
        method: billingForm.method,
        reference: billingForm.reference.trim() || "Por definir",
        status: billingForm.status,
        followUpNote:
          billingForm.followUpNote.trim() ||
          "Alta probabilidad para próxima semana",
      };
      setBillingRecords((prev) => [...prev, created]);
      setActiveBillingId(newId);
      setActionFeedback(`Registro ${newId} agregado en Presupuestos y Caja.`);
    }
    setBillingModalOpen(false);
  };

  const handleUpdateServiceCostPrice = (id: string, nextPriceStr: string) => {
    const parsed = parseFloat(nextPriceStr);
    if (Number.isNaN(parsed) || parsed < 0) return;
    setServiceCosts((prev) =>
      prev.map((sc) =>
        sc.id === id ? { ...sc, priceUsd: Number(parsed.toFixed(2)) } : sc
      )
    );
  };

  const computedInventory = useMemo(() => {
    return inventoryItems.map((item, idx) => {
      const currentStock = Math.max(
        0,
        item.initialStock + item.inQty - item.outQty
      );
      const isCritical = currentStock <= item.minStock;
      const associatedPatient =
        patientOptions[idx % Math.max(1, patientOptions.length)];
      return {
        ...item,
        currentStock,
        isCritical,
        statusLabel: isCritical ? "Stock Crítico" : "Disponible",
        associatedPatientName: associatedPatient?.name || "—",
        associatedRepresentative: associatedPatient?.representative || "—",
        associatedPhone: associatedPatient?.phone || "—",
      };
    });
  }, [inventoryItems, patientOptions]);

  const filteredInventory = useMemo(() => {
    return computedInventory.filter((item) => {
      const matchesFilter =
        inventoryFilter === "Todos"
          ? true
          : inventoryFilter === "Stock Crítico"
          ? item.isCritical
          : item.category === inventoryFilter;

      const q = searchTerm.trim().toLowerCase();
      if (!q) return matchesFilter;
      return (
        matchesFilter &&
        (item.name.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.lot.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.associatedPatientName.toLowerCase().includes(q) ||
          item.associatedRepresentative.toLowerCase().includes(q))
      );
    });
  }, [computedInventory, inventoryFilter, searchTerm]);

  const inventoryMetrics = useMemo(() => {
    const criticalCount = computedInventory.filter(
      (i) => i.isCritical
    ).length;
    const costValue = computedInventory.reduce(
      (sum, i) => sum + i.currentStock * i.costUsd,
      0
    );
    const saleValue = computedInventory.reduce(
      (sum, i) => sum + i.currentStock * i.salePriceUsd,
      0
    );
    return {
      totalItems: computedInventory.length,
      criticalCount,
      costValue,
      saleValue,
    };
  }, [computedInventory]);

  const handleAdjustStock = (id: string, deltaIn: number, deltaOut: number) => {
    setInventoryItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextIn = Math.max(0, item.inQty + deltaIn);
        const nextOut = Math.max(0, item.outQty + deltaOut);
        return { ...item, inQty: nextIn, outQty: nextOut };
      })
    );
  };

  const commitInlineCostPrice = (id: string) => {
    const parsed = parseFloat(editingCostValue);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      setInventoryItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, costUsd: Number(parsed.toFixed(2)) }
            : item
        )
      );
      setActionFeedback(
        `Costo actualizado a $${parsed.toFixed(2)} para ${id}.`
      );
    }
    setEditingCostId(null);
  };

  const openNewInventoryModal = () => {
    setEditingInventoryId(null);
    setInventoryForm({
      name: "",
      category: "Biológicos / Vacunas",
      lot: `L-${Date.now().toString().slice(-4)}`,
      expiryDate: "30/12/2027",
      initialStock: "10",
      inQty: "0",
      outQty: "0",
      minStock: "5",
      costUsd: "25",
      salePriceUsd: "40",
    });
    setInventoryModalOpen(true);
  };

  const openEditInventoryModal = (item: InventoryItemRecord) => {
    setEditingInventoryId(item.id);
    setInventoryForm({
      name: item.name,
      category: item.category,
      lot: item.lot,
      expiryDate: item.expiryDate,
      initialStock: String(item.initialStock),
      inQty: String(item.inQty),
      outQty: String(item.outQty),
      minStock: String(item.minStock),
      costUsd: String(item.costUsd),
      salePriceUsd: String(item.salePriceUsd),
    });
    setInventoryModalOpen(true);
  };

  const handleDeleteInventoryItem = (id: string) => {
    setInventoryItems((prev) => prev.filter((item) => item.id !== id));
    setInventoryModalOpen(false);
    setActionFeedback(`Ítem ${id} eliminado del inventario.`);
  };

  const handleSaveInventoryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inventoryForm.name.trim()) return;

    const nextNum = inventoryItems.length + 1;
    const payload: InventoryItemRecord = {
      id: editingInventoryId || `INS-${String(nextNum).padStart(3, "0")}`,
      name: inventoryForm.name.trim(),
      category: inventoryForm.category,
      lot: inventoryForm.lot.trim() || "L-NUEVO",
      expiryDate: inventoryForm.expiryDate.trim() || "31/12/2026",
      initialStock: Math.max(0, parseInt(inventoryForm.initialStock, 10) || 0),
      inQty: Math.max(0, parseInt(inventoryForm.inQty, 10) || 0),
      outQty: Math.max(0, parseInt(inventoryForm.outQty, 10) || 0),
      minStock: Math.max(0, parseInt(inventoryForm.minStock, 10) || 0),
      costUsd: Math.max(0, parseFloat(inventoryForm.costUsd) || 0),
      salePriceUsd: Math.max(0, parseFloat(inventoryForm.salePriceUsd) || 0),
    };

    if (editingInventoryId) {
      setInventoryItems((prev) =>
        prev.map((i) => (i.id === editingInventoryId ? payload : i))
      );
      setActionFeedback(`Ítem ${payload.id} actualizado en inventario.`);
    } else {
      setInventoryItems((prev) => [...prev, payload]);
      setActionFeedback(`Ítem ${payload.id} agregado al inventario.`);
    }
    setInventoryModalOpen(false);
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
    setClientLogoUrl("");
    setClientSpecialty("Pediatría y Puericultura");
    setClientMppsCode("MPPS: ");
    setClientAddress("");
    setClientInitialUsername("");
    setClientInitialPassword("1234");
  };

  const openEditClient = (acc: SaasClientAccount) => {
    const firstMod =
      saasModules.find((m) => m.name === acc.planName) || saasModules[1];
    setEditingClientId(acc.id);
    setClientName(acc.clientName);
    setOwnerName(acc.ownerName);
    setEmail(acc.email);
    setSelectedFormModuleId(firstMod.id);
    setStatus(acc.status);
    setDueDate(acc.dueDate);
    setUserLimit(acc.userLimit);
    setClientLogoUrl(acc.logoUrl || "");
    setClientSpecialty(acc.specialty || "Pediatría y Puericultura");
    setClientMppsCode(acc.mppsCode || "MPPS: ");
    setClientAddress(acc.address || "");
    setOwnerMenu("Clientes SaaS");
    setActionFeedback("");
  };

  const handleUpdateModulePrice = (
    moduleId: string,
    rawPrice: string,
    applyToClients = true
  ) => {
    const parsed = parseFloat(rawPrice);
    if (Number.isNaN(parsed) || parsed < 0) {
      setActionFeedback("Ingresa un precio válido en USD (0 o mayor).");
      return;
    }
    const nextPrice = Number(parsed.toFixed(2));
    const targetMod = saasModules.find((m) => m.id === moduleId);
    if (!targetMod) return;

    const updatedMods = saasModules.map((m) =>
      m.id === moduleId ? { ...m, priceUsd: nextPrice } : m
    );
    setSaasModules(updatedMods);
    try {
      window.localStorage.setItem(
        SAAS_MODULES_STORAGE_KEY,
        JSON.stringify(updatedMods)
      );
    } catch {
      // Sin acceso a localStorage
    }

    if (applyToClients) {
      persistClientsState((prev) =>
        prev.map((acc) =>
          acc.moduleIds?.includes(moduleId) || acc.planName === targetMod.name
            ? { ...acc, monthlyPriceUsd: nextPrice }
            : acc
        )
      );
    }

    setEditingModulePrices((prev) => {
      const copy = { ...prev };
      delete copy[moduleId];
      return copy;
    });
    setActionFeedback(
      `Precio de ${targetMod.name} actualizado a $${nextPrice}/mes.`
    );
  };

  const handleSaveSaasClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOwner || !clientName.trim()) return;

    const modSpec =
      saasModules.find((m) => m.id === selectedFormModuleId) ||
      saasModules[1];
    const cleanLimit = Math.max(1, Math.min(5, Number(userLimit) || 1));

    if (editingClientId) {
      const updatedName = clientName.trim();
      const updatedOwner = ownerName.trim() || "Titular de cuenta";
      const updatedEmail = email.trim() || "acceso@cliente.com";
      const updatedDue = dueDate.trim() || "15/01/2027";

      persistClientsState((prev) =>
        prev.map((acc) =>
          acc.id === editingClientId
            ? {
                ...acc,
                clientName: updatedName,
                ownerName: updatedOwner,
                email: updatedEmail,
                planName: modSpec.name,
                monthlyPriceUsd: modSpec.priceUsd,
                moduleIds: [modSpec.id],
                status,
                dueDate: updatedDue,
                userLimit: cleanLimit,
                logoUrl: clientLogoUrl,
                specialty: clientSpecialty.trim() || "Pediatría y Puericultura",
                mppsCode: clientMppsCode.trim() || "MPPS: ",
                address: clientAddress.trim(),
              }
            : acc
        )
      );
      setActionFeedback(
        `Cliente "${updatedName}" y su módulo (${modSpec.name}) actualizados.`
      );

      try {
        await fetch("/api/saas-crm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accion: "actualizar_cliente",
            clienteId: editingClientId,
            nombreClinica: updatedName,
            responsable: updatedOwner,
            correo: updatedEmail,
            moduloCodigo: modSpec.id,
            estado: status,
            proximoVencimiento: updatedDue,
            limiteUsuarios: cleanLimit,
            logoUrl: clientLogoUrl,
          }),
        });
      } catch {
        // Respaldado en localStorage
      }
    } else {
      const autoUsername = `${clientName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 12)}.admin`;
      const finalInitUser = (clientInitialUsername.trim() || autoUsername)
        .toLowerCase()
        .replace(/^@+/, "");
      const finalInitPass = clientInitialPassword.trim() || "1234";

      if (finalInitPass.length < 4) {
        setActionFeedback(
          "La contraseña inicial debe tener al menos 4 caracteres."
        );
        return;
      }

      const clientId = `CTA-${Date.now().toString().slice(-6)}`;
      const initUserId = `USR-${Date.now()}`;

      const created: SaasClientAccount = {
        id: clientId,
        clientName: clientName.trim(),
        ownerName: ownerName.trim() || "Titular de cuenta",
        email: email.trim() || "acceso@cliente.com",
        spreadsheetId: DEFAULT_SPREADSHEET_ID,
        planName: modSpec.name,
        monthlyPriceUsd: modSpec.priceUsd,
        status,
        dueDate: dueDate.trim() || "15/01/2027",
        moduleIds: [modSpec.id],
        userLimit: cleanLimit,
        logoUrl: clientLogoUrl,
        specialty: clientSpecialty.trim() || "Pediatría y Puericultura",
        mppsCode: clientMppsCode.trim() || "MPPS: ",
        address: clientAddress.trim(),
        users: [
          {
            id: initUserId,
            name: ownerName.trim() || clientName.trim(),
            username: finalInitUser,
            password: finalInitPass,
            roleLabel: "Administrador Cliente",
            specialty: clientSpecialty.trim() || "Pediatría y Puericultura",
            mppsCode: clientMppsCode.trim() || "MPPS: ",
            permissions: getPermissionsForRole("Administrador Cliente"),
            active: true,
          },
        ],
      };

      persistClientsState((prev) => [created, ...prev]);
      persistSelectedClient(created.id);
      setPasswordTargetUserId(initUserId);
      setActionFeedback(
        `Cliente "${created.clientName}" registrado con usuario "${finalInitUser}" y clave "${finalInitPass}".`
      );

      try {
        await fetch("/api/saas-crm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accion: "crear_cliente",
            clienteId: created.id,
            nombreClinica: created.clientName,
            responsable: created.ownerName,
            correo: created.email,
            moduloCodigo: modSpec.id,
            estado: created.status,
            proximoVencimiento: created.dueDate,
            limiteUsuarios: created.userLimit,
            logoUrl: clientLogoUrl,
            usuarioInicialId: initUserId,
            usuarioInicial: finalInitUser,
            claveInicial: finalInitPass,
            especialidad: created.specialty,
            codigoMpps: created.mppsCode,
            permisos: getPermissionsForRole("Administrador Cliente"),
          }),
        });
      } catch {
        // Respaldado en localStorage
      }
    }

    resetClientForm();
  };

  const handleDeleteClient = async (acc: SaasClientAccount) => {
    if (!isOwner) return;
    persistClientsState((prev) => {
      const remaining = prev.filter((c) => c.id !== acc.id);
      if (selectedClientId === acc.id) {
        const nextClient = remaining[0] || null;
        setSelectedClientId(nextClient?.id || "");
        if (nextClient?.users?.[0]) {
          setPasswordTargetUserId(nextClient.users[0].id);
        }
      }
      return remaining;
    });
    if (clientSession?.clientId === acc.id) {
      handleClientLogout();
    }
    if (editingClientId === acc.id) {
      resetClientForm();
    }
    setActionFeedback(`Cliente "${acc.clientName}" eliminado del panel SaaS.`);

    try {
      await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "eliminar_cliente",
          clienteId: acc.id,
        }),
      });
    } catch {
      // Respaldado en localStorage
    }
  };

  const handleEnterClientModule = (acc: SaasClientAccount) => {
    const matchedMod =
      saasModules.find((m) => m.name === acc.planName) || saasModules[1];
    persistSelectedClient(acc.id);
    setSelectedModuleId(matchedMod.id);
    if (acc.users[0]) setPasswordTargetUserId(acc.users[0].id);
    setOwnerMenu("Módulos por Cliente");
    setActionFeedback("");
  };

  const handleCreateUserForClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageClientUsers || !selectedClient) return;
    if (selectedClient.users.length >= selectedClient.userLimit) {
      setActionFeedback(
        `Este cliente ya alcanzó su límite de ${selectedClient.userLimit} usuarios registrados.`
      );
      return;
    }
    if (!newUserName.trim() || !newUsername.trim()) return;

    const cleanPass = newUserPassword.trim();
    if (cleanPass.length < 4) {
      setActionFeedback("La clave del usuario debe tener al menos 4 caracteres.");
      return;
    }

    const cleanLogin = newUsername.trim().toLowerCase().replace(/^@+/, "");
    const duplicateLogin = clients.some((acc) =>
      acc.users.some(
        (u) => u.username.trim().toLowerCase().replace(/^@+/, "") === cleanLogin
      )
    );
    if (duplicateLogin) {
      setActionFeedback(
        `El usuario "@${cleanLogin}" ya está registrado. Elige otro nombre de acceso.`
      );
      return;
    }

    const isMed = isMedicalRoleLabel(newUserRole);
    const savedPermissions = normalizeUserPermissions(
      newUserPermissions,
      newUserRole
    );
    const newUser: RegisteredClientUser = {
      id: `USR-${Date.now()}`,
      name: newUserName.trim(),
      username: cleanLogin,
      password: cleanPass,
      roleLabel: newUserRole,
      specialty: isMed
        ? newUserSpecialty.trim() || selectedClient.specialty || "Pediatría y Puericultura"
        : "",
      mppsCode: isMed
        ? newUserMpps.trim() || selectedClient.mppsCode || "MPPS: "
        : "",
      permissions: savedPermissions,
      active: true,
    };

    persistClientsState((prev) =>
      prev.map((acc) =>
        acc.id === selectedClient.id
          ? { ...acc, users: [...acc.users, newUser] }
          : acc
      )
    );
    setPasswordTargetUserId(newUser.id);
    setNewUserName("");
    setNewUsername("");
    setNewUserPassword("1234");
    setNewUserMpps(selectedClient.mppsCode || "MPPS: ");
    setActionFeedback(
      `Usuario "${newUser.username}" creado con clave "${cleanPass}" para ${selectedClient.clientName}.`
    );

    try {
      await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "guardar_usuario",
          usuarioId: newUser.id,
          clienteId: selectedClient.id,
          nombre: newUser.name,
          usuario: newUser.username,
          clave: newUser.password,
          rol: newUser.roleLabel,
          estado: "Activo",
          especialidad: newUser.specialty || "",
          codigoMpps: newUser.mppsCode || "",
          permisos: newUser.permissions,
        }),
      });
    } catch {
      // Respaldado en localStorage
    }
  };

  const openInspectEditUserModal = (user: RegisteredClientUser) => {
    const resolvedPerms = normalizeUserPermissions(
      user.permissions,
      user.roleLabel
    );
    setInspectingUser(user);
    setUserEditName(user.name || "");
    setUserEditRole(user.roleLabel || "Médico");
    setUserEditSpecialty(user.specialty || "");
    setUserEditMpps(user.mppsCode || "");
    setUserEditActive(Boolean(user.active));
    setUserEditPermissions(resolvedPerms);
  };

  const handleSaveEditedUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectingUser || !selectedClient || !canManageClientUsers) return;
    const cleanName = userEditName.trim();
    if (!cleanName) {
      setActionFeedback("El nombre completo del usuario es obligatorio.");
      return;
    }

    const currentUsr =
      selectedClient.users.find((item) => item.id === inspectingUser.id) ||
      inspectingUser;
    const nextPermissions = normalizeUserPermissions(
      userEditPermissions,
      userEditRole
    );
    const updatedUser: RegisteredClientUser = {
      ...currentUsr,
      name: cleanName,
      roleLabel: userEditRole,
      specialty: userEditSpecialty.trim(),
      mppsCode: userEditMpps.trim(),
      active: userEditActive,
      permissions: nextPermissions,
    };

    setSavingUserEdit(true);
    try {
      persistClientsState((prev) =>
        prev.map((acc) =>
          acc.id === selectedClient.id
            ? {
                ...acc,
                users: acc.users.map((item) =>
                  item.id === updatedUser.id ? updatedUser : item
                ),
              }
            : acc
        )
      );

      if (
        clientSession &&
        (clientSession.userId === updatedUser.id ||
          clientSession.username.trim().toLowerCase() ===
            updatedUser.username.trim().toLowerCase())
      ) {
        const refreshedSession: ActiveClientSession = {
          ...clientSession,
          userName: updatedUser.name,
          roleLabel: updatedUser.roleLabel,
          permissions: nextPermissions,
        };
        setClientSession(refreshedSession);
        try {
          window.sessionStorage.setItem(
            CLIENT_SESSION_STORAGE_KEY,
            JSON.stringify(refreshedSession)
          );
          window.localStorage.setItem(
            CLIENT_SESSION_STORAGE_KEY,
            JSON.stringify(refreshedSession)
          );
        } catch {
          // ignore storage errors
        }
      }

      try {
        await fetch("/api/saas-crm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accion: "guardar_usuario",
            usuarioId: updatedUser.id,
            clienteId: selectedClient.id,
            nombre: updatedUser.name,
            usuario: updatedUser.username,
            clave: updatedUser.password,
            rol: updatedUser.roleLabel,
            estado: updatedUser.active ? "Activo" : "Inactivo",
            especialidad: updatedUser.specialty || "",
            codigoMpps: updatedUser.mppsCode || "",
            permisos: updatedUser.permissions,
          }),
        });
      } catch {
        // Respaldado en localStorage
      }

      setActionFeedback(
        `Usuario "@${updatedUser.username}" y sus permisos actualizados.`
      );
      setInspectingUser(null);
    } finally {
      setSavingUserEdit(false);
    }
  };

  const handleDirectOwnerToClientModule = (acc: SaasClientAccount) => {
    persistSelectedClient(acc.id);
    const firstUser = acc.users[0];
    const modId = acc.moduleIds?.[0] || "MOD-2";
    const resolvedRole = firstUser?.roleLabel || "Administrador Clínica";
    const sessionPayload: ActiveClientSession = {
      userId: firstUser?.id || `USR-OWNER-${acc.id}`,
      username: firstUser?.username || "propietario.acceso",
      userName: firstUser?.name || acc.ownerName || acc.clientName,
      roleLabel: resolvedRole,
      clientId: acc.id,
      clientName: acc.clientName,
      planName: acc.planName,
      moduleId: modId,
      permissions: firstUser
        ? normalizeUserPermissions(firstUser.permissions, resolvedRole)
        : getPermissionsForRole("Administrador Clínica"),
    };
    setClientSession(sessionPayload);
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(
          CLIENT_SESSION_STORAGE_KEY,
          JSON.stringify(sessionPayload)
        );
      } catch {
        // ignore storage errors
      }
    }
    setClinicalTab("Agenda");
    persistRole("cliente");
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    if (!isOwner && !effectiveClientPermissions.canChangePassword) {
      setActionFeedback("Tu usuario no tiene permiso para cambiar su clave.");
      return;
    }
    const activeUser =
      selectedClient.users.find(
        (u) =>
          u.id === clientSession?.userId ||
          u.username.toLowerCase() === String(clientSession?.username || "").toLowerCase()
      ) || selectedClient.users[0];
    if (!activeUser) return;

    const currentSavedPass = String(activeUser.password || "1234");
    if (ownOldPassword.trim() !== currentSavedPass) {
      setActionFeedback("La contraseña actual ingresada no coincide.");
      return;
    }
    if (ownNewPassword.trim().length < 4) {
      setActionFeedback("La nueva contraseña debe tener al menos 4 caracteres.");
      return;
    }
    if (ownNewPassword.trim() !== ownConfirmPassword.trim()) {
      setActionFeedback("La nueva contraseña y su confirmación no coinciden.");
      return;
    }

    const nextPass = ownNewPassword.trim();
    persistClientsState((prev) =>
      prev.map((acc) =>
        acc.id === selectedClient.id
          ? {
              ...acc,
              users: acc.users.map((u) =>
                u.id === activeUser.id ? { ...u, password: nextPass } : u
              ),
            }
          : acc
      )
    );
    setOwnOldPassword("");
    setOwnNewPassword("");
    setOwnConfirmPassword("");
    setShowOwnPasswordBox(false);
    setActionFeedback(
      `Contraseña actualizada correctamente para @${activeUser.username}.`
    );

    try {
      await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "actualizar_clave",
          usuarioId: activeUser.id,
          clienteId: selectedClient.id,
          nombre: activeUser.name,
          usuario: activeUser.username,
          rol: activeUser.roleLabel,
          clave: nextPass,
        }),
      });
    } catch {
      // Respaldado en localStorage
    }
  };

  const handleChangeUserPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageClientUsers || !selectedClient) return;
    const cleanNextPass = nextPasswordValue.trim();
    if (!cleanNextPass || cleanNextPass.length < 4) {
      setActionFeedback("Ingresa una nueva clave de al menos 4 caracteres.");
      return;
    }
    const target = selectedClient.users.find(
      (u) => u.id === passwordTargetUserId
    );
    persistClientsState((prev) =>
      prev.map((acc) =>
        acc.id === selectedClient.id
          ? {
              ...acc,
              users: acc.users.map((u) =>
                u.id === passwordTargetUserId
                  ? { ...u, password: cleanNextPass }
                  : u
              ),
            }
          : acc
      )
    );
    setNextPasswordValue("");
    setActionFeedback(
      `Clave actualizada a "${cleanNextPass}" para "${
        target?.username || passwordTargetUserId
      }" en ${selectedClient.clientName}.`
    );

    try {
      await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "actualizar_clave",
          usuarioId: passwordTargetUserId,
          clienteId: selectedClient.id,
          nombre: target?.name,
          usuario: target?.username,
          rol: target?.roleLabel,
          clave: cleanNextPass,
        }),
      });
    } catch {
      // Respaldado en localStorage
    }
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

  const inputBaseClass = `w-full rounded-lg border px-3 py-2 text-xs outline-none transition ${
    theme.borderClass
  } ${
    theme.isDark
      ? "bg-slate-800/90 text-slate-100 placeholder-slate-400 focus:border-sky-400"
      : "bg-slate-50/90 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-sky-500"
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
      style={insideSidebar ? { color: theme.sidebarText } : undefined}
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
      : visibleClinicalNav.map((n) => ({ key: n.name, label: n.name }));

    const activeClientName =
      selectedClient?.clientName || clientSession?.clientName || "";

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
              <h2 className="text-sm font-bold leading-snug break-words flex items-center gap-2">
                {!isOwner && selectedClient?.logoUrl && (
                  <img
                    src={selectedClient.logoUrl}
                    alt={activeClientName}
                    className="h-9 w-9 rounded-lg bg-white object-contain p-0.5 shrink-0"
                  />
                )}
                <span>{isOwner ? "Panel Propietario" : activeClientName}</span>
              </h2>
              {!isOwner && clientSession?.userName && (
                <p
                  style={{ color: theme.sidebarMuted }}
                  className="text-[11px] truncate"
                >
                  {clientSession.userName} (@{clientSession.username})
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
                    if (allowedClientTabs.includes(item.key)) {
                      setClinicalTab(item.key);
                      setSearchTerm("");
                    }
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
          className="p-3.5 border-t space-y-2"
        >
          {isOwner ? (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                handleClientLogout();
                persistRole("cliente");
              }}
              style={{ borderColor: theme.sidebarBorder }}
              className="w-full rounded-xl border px-3 py-2 text-xs font-semibold hover:bg-white/10 transition"
            >
              Ir a Login de Cliente
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClientLogout}
              style={{ borderColor: theme.sidebarBorder }}
              className="w-full rounded-xl border px-3 py-2 text-xs font-semibold hover:bg-white/10 transition"
            >
              Cerrar sesión
            </button>
          )}
        </div>
      </aside>
    );
  };

  const renderClientUsersManagement = () => {
    if (!selectedClient) return null;
    const atUserLimit = selectedClient.users.length >= selectedClient.userLimit;
    const canManageThisList = canManageClientUsers;

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div
          style={{ backgroundColor: theme.surfaceBg }}
          className={`lg:col-span-5 rounded-2xl border ${theme.borderClass} p-5 space-y-4`}
        >
          <div>
            <h3 className="text-sm font-bold">
              Crear Usuario para {selectedClient.clientName}
            </h3>
            <p className={`text-xs ${theme.textMuted}`}>
              Registrados: {selectedClient.users.length} de{" "}
              {selectedClient.userLimit} permitidos.
            </p>
            {atUserLimit && (
              <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">
                Límite alcanzado ({selectedClient.users.length}/
                {selectedClient.userLimit}).{" "}
                {isOwner
                  ? "Amplía el límite o elimina un usuario para registrar otro."
                  : "Tu plan actual alcanzó el máximo de cuentas permitidas."}
              </div>
            )}
          </div>

          <form onSubmit={handleCreateUserForClient} className="space-y-3 text-xs">
            <div>
              <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                Nombre Completo
              </label>
              <input
                type="text"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="Ej. Dra. Sofía Méndez"
                className={inputBaseClass}
                disabled={atUserLimit}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                  Usuario de Acceso
                </label>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="Ej. smendez.ped"
                  className={inputBaseClass}
                  disabled={atUserLimit}
                  required
                />
              </div>
              <div>
                <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                  Clave Inicial
                </label>
                <div className="relative">
                  <input
                    type={showNewUserPassword ? "text" : "password"}
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="Mín. 4 caracteres"
                    className={`${inputBaseClass} pr-9`}
                    disabled={atUserLimit}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewUserPassword((v) => !v)}
                    title={showNewUserPassword ? "Ocultar clave" : "Ver clave"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                  >
                    <EyeToggleIcon visible={showNewUserPassword} />
                  </button>
                </div>
              </div>
              <div>
                <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                  Rol
                </label>
                <select
                  value={newUserRole}
                  onChange={(e) => {
                    const nextRole = e.target.value;
                    setNewUserRole(nextRole);
                    setNewUserPermissions(getPermissionsForRole(nextRole));
                  }}
                  className={inputBaseClass}
                  disabled={atUserLimit}
                >
                  <option value="Médico">Médico</option>
                  <option value="Médico Pediatra">Médico Pediatra</option>
                  <option value="Recepción">Recepción</option>
                  <option value="Enfermería">Enfermería</option>
                  <option value="Administrador Cliente">
                    Administrador Cliente
                  </option>
                </select>
              </div>
            </div>

            {isMedicalRoleLabel(newUserRole) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                    Especialidad del Médico
                  </label>
                  <input
                    type="text"
                    value={newUserSpecialty}
                    onChange={(e) => setNewUserSpecialty(e.target.value)}
                    placeholder="Ej. Pediatría y Puericultura"
                    className={inputBaseClass}
                    disabled={atUserLimit}
                  />
                </div>
                <div>
                  <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                    Código MPPS (Min. Salud)
                  </label>
                  <input
                    type="text"
                    value={newUserMpps}
                    onChange={(e) => setNewUserMpps(e.target.value)}
                    placeholder="Ej. MPPS: 98.412"
                    className={inputBaseClass}
                    disabled={atUserLimit}
                  />
                </div>
              </div>
            )}

            <div className={`pt-2 border-t ${theme.borderClass}`}>
              <span className={`block font-medium mb-1.5 ${theme.textMuted}`}>
                Permisos del Usuario ({newUserRole}):
              </span>
              <div className="flex flex-wrap gap-2">
                {PERMISSION_OPTIONS_LIST.map((perm) => {
                  const activePerm = Boolean(newUserPermissions[perm.key]);
                  return (
                    <label
                      key={perm.key}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1 text-[11px] font-medium text-slate-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={activePerm}
                        disabled={atUserLimit}
                        onChange={(e) =>
                          setNewUserPermissions((prev) => ({
                            ...prev,
                            [perm.key]: e.target.checked,
                          }))
                        }
                        className="rounded border-slate-300"
                      />
                      <span>{perm.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={atUserLimit}
              style={{ backgroundColor: theme.accentHex }}
              className="w-full rounded-xl py-2 font-semibold text-white hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              + Crear Usuario
            </button>
          </form>

          {selectedClient.users.length > 0 && (
            <form
              onSubmit={handleChangeUserPassword}
              className={`pt-3 border-t ${theme.borderClass} space-y-2.5 text-xs`}
            >
              <span className="font-semibold block">
                Cambiar Clave de Usuario
              </span>
              <select
                value={passwordTargetUserId}
                onChange={(e) => setPasswordTargetUserId(e.target.value)}
                className={inputBaseClass}
              >
                {selectedClient.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} (@{u.username})
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type={showNextPassword ? "text" : "password"}
                    value={nextPasswordValue}
                    onChange={(e) => setNextPasswordValue(e.target.value)}
                    placeholder="Nueva clave"
                    className={`${inputBaseClass} pr-9`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNextPassword((v) => !v)}
                    title={showNextPassword ? "Ocultar clave" : "Ver clave"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                  >
                    <EyeToggleIcon visible={showNextPassword} />
                  </button>
                </div>
                <button
                  type="submit"
                  className={`rounded-xl border ${theme.borderClass} px-3.5 py-2 font-semibold hover:opacity-80`}
                >
                  Actualizar
                </button>
              </div>
            </form>
          )}
        </div>

        <div
          style={{ backgroundColor: theme.surfaceBg }}
          className={`lg:col-span-7 rounded-2xl border ${theme.borderClass} overflow-hidden`}
        >
          <div
            className={`px-5 py-3.5 border-b ${theme.borderClass} flex items-center justify-between gap-2`}
          >
            <h3 className="text-sm font-bold">
              Usuarios Registrados del Cliente
            </h3>
            <span className={`text-[11px] font-medium ${theme.textMuted}`}>
              {selectedClient.users.length} / {selectedClient.userLimit} cuentas
            </span>
          </div>

          <div className="max-h-[60vh] overflow-auto crm-scroll">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10">
                <tr
                  style={{ backgroundColor: theme.surfaceSoftBg }}
                  className={`border-b ${theme.borderClass} ${theme.textMuted}`}
                >
                  <th className="py-3 px-4 font-semibold">
                    Nombre y Permisos
                  </th>
                  <th className="py-3 px-4 font-semibold">Usuario</th>
                  <th className="py-3 px-4 font-semibold">Clave</th>
                  <th className="py-3 px-4 font-semibold">Rol</th>
                  <th className="py-3 px-4 font-semibold">Estado</th>
                  <th
                    style={{ backgroundColor: theme.surfaceSoftBg }}
                    className="sticky right-0 py-3 px-4 font-semibold text-right"
                  >
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody className={`divide-y ${theme.borderClass}`}>
                {selectedClient.users.map((u) => {
                  const isPassShown = Boolean(revealedTableUserIds[u.id]);
                  const uPerms = normalizeUserPermissions(
                    u.permissions,
                    u.roleLabel
                  );
                  const activePerms = PERMISSION_OPTIONS_LIST.filter((p) =>
                    Boolean(uPerms[p.key])
                  );
                  return (
                    <tr
                      key={u.id}
                      onClick={() => openInspectEditUserModal(u)}
                      className="hover:bg-slate-50/70 cursor-pointer transition align-top"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold">{u.name}</div>
                        {(u.specialty || u.mppsCode) && (
                          <div className={`text-[10px] ${theme.textMuted} mt-0.5`}>
                            {[u.specialty, u.mppsCode].filter(Boolean).join(" · ")}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {activePerms.length > 0 ? (
                            activePerms.map((p) => (
                              <span
                                key={p.key}
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${p.badgeClass}`}
                              >
                                {p.shortLabel}
                              </span>
                            ))
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                              Sin permisos activos
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap">
                        @{u.username}
                      </td>
                      <td
                        className="py-3 px-4 font-mono text-[11px] whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <span>{isPassShown ? u.password || "—" : "••••"}</span>
                          {u.password && (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedTableUserIds((prev) => ({
                                  ...prev,
                                  [u.id]: !prev[u.id],
                                }))
                              }
                              title={isPassShown ? "Ocultar clave" : "Ver clave"}
                              className="text-slate-500 hover:text-slate-800"
                            >
                              <EyeToggleIcon visible={isPassShown} />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {u.roleLabel}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeStyle(
                            u.active ? "Activo" : "Suspendido"
                          )}`}
                        >
                          {u.active ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td
                        style={{ backgroundColor: theme.surfaceBg }}
                        className="sticky right-0 py-3 px-4 text-right space-x-2 whitespace-nowrap border-l border-slate-200/60"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openInspectEditUserModal(u)}
                          className="text-[11px] font-semibold text-indigo-600 hover:underline"
                        >
                          Ver / Editar
                        </button>
                        {canManageThisList && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                const nextActive = !u.active;
                                persistClientsState((prev) =>
                                  prev.map((acc) =>
                                    acc.id === selectedClient.id
                                      ? {
                                          ...acc,
                                          users: acc.users.map((item) =>
                                            item.id === u.id
                                              ? { ...item, active: nextActive }
                                              : item
                                          ),
                                        }
                                      : acc
                                  )
                                );
                                try {
                                  await fetch("/api/saas-crm", {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                      accion: "guardar_usuario",
                                      usuarioId: u.id,
                                      clienteId: selectedClient.id,
                                      nombre: u.name,
                                      usuario: u.username,
                                      clave: u.password,
                                      rol: u.roleLabel,
                                      estado: nextActive ? "Activo" : "Inactivo",
                                      especialidad: u.specialty || "",
                                      codigoMpps: u.mppsCode || "",
                                      permisos: uPerms,
                                    }),
                                  });
                                } catch {
                                  // Respaldado en localStorage
                                }
                              }}
                              className="text-[11px] font-semibold text-sky-600 hover:underline"
                            >
                              {u.active ? "Desactivar" : "Activar"}
                            </button>

                            <button
                              type="button"
                              onClick={async () => {
                                persistClientsState((prev) =>
                                  prev.map((acc) =>
                                    acc.id === selectedClient.id
                                      ? {
                                          ...acc,
                                          users: acc.users.filter(
                                            (item) => item.id !== u.id
                                          ),
                                        }
                                      : acc
                                  )
                                );
                                setActionFeedback(
                                  `Usuario "@${u.username}" eliminado de ${selectedClient.clientName}.`
                                );
                                try {
                                  await fetch("/api/saas-crm", {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                      accion: "eliminar_usuario",
                                      usuarioId: u.id,
                                      clienteId: selectedClient.id,
                                    }),
                                  });
                                } catch {
                                  // Respaldado en localStorage
                                }
                              }}
                              className="text-[11px] font-semibold text-rose-600 hover:underline"
                            >
                              Eliminar
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  if (!roleReady) {
    return (
      <div
        style={{ backgroundColor: theme.canvasBg }}
        className="min-h-screen flex items-center justify-center p-4 text-xs font-medium text-slate-600"
      >
        Cargando acceso...
      </div>
    );
  }

  if (!isOwner && !isClientAuthenticated) {
    return (
      <div
        style={{ backgroundColor: theme.canvasBg }}
        className="min-h-screen flex items-center justify-center p-4 text-slate-900"
      >
        <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
          <div
            style={{ backgroundColor: theme.sidebarBg }}
            className="px-6 py-5 text-white"
          >
            <span className="text-[10px] uppercase tracking-widest font-bold text-sky-300 block">
              Acceso al CRM Clínico
            </span>
            <h1 className="text-lg font-bold mt-1">Iniciar Sesión</h1>
            <p className="text-xs text-slate-300 mt-1">
              Ingresa tu usuario y clave asignados para cargar tu clínica y
              módulos habilitados.
            </p>
          </div>

          <form
            onSubmit={handleClientLoginSubmit}
            className="p-6 space-y-4 text-xs"
          >
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Usuario
              </label>
              <input
                type="text"
                autoComplete="username"
                value={loginUsername}
                onChange={(e) => {
                  setLoginUsername(e.target.value);
                  if (loginError) setLoginError("");
                }}
                placeholder="Ej. vrojas.admin"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:border-sky-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Clave
              </label>
              <div className="relative">
                <input
                  type={showLoginPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    if (loginError) setLoginError("");
                  }}
                  placeholder="Ingresa tu clave"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-3.5 pr-10 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:border-sky-500 outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((v) => !v)}
                  title={showLoginPassword ? "Ocultar clave" : "Ver clave"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                >
                  <EyeToggleIcon visible={showLoginPassword} />
                </button>
              </div>
            </div>

            {loginError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              style={{ backgroundColor: theme.accentHex }}
              className="w-full rounded-xl py-2.5 text-xs font-bold text-white hover:opacity-95 transition disabled:opacity-60"
            >
              {loggingIn ? "Verificando acceso..." : "Entrar al CRM"}
            </button>

            {directOwnerAllowed && (
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>¿Eres el administrador del sistema?</span>
                <button
                  type="button"
                  onClick={() => {
                    setLoginError("");
                    persistRole("propietario");
                  }}
                  className="font-semibold text-sky-700 hover:underline"
                >
                  Panel Propietario
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ backgroundColor: theme.canvasBg }}
      className={`min-h-screen flex ${theme.textPrimary}`}
    >
      {renderSidebar(false)}

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-950/60"
          />
          {renderSidebar(true)}
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header
          style={{ backgroundColor: theme.surfaceBg }}
          className={`sticky top-0 z-20 border-b ${theme.borderClass} px-4 md:px-6 py-3 flex items-center justify-between gap-3`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {(!sidebarOpen || mobileMenuOpen) && (
              <div className="hidden lg:block">{renderHamburgerButton(false)}</div>
            )}
            <div className="lg:hidden">{renderHamburgerButton(false)}</div>

            {!isOwner && selectedClient?.logoUrl && (
              <img
                src={selectedClient.logoUrl}
                alt={selectedClient.clientName}
                className="h-10 w-10 rounded-xl border border-slate-200 bg-white object-contain p-1 shrink-0"
              />
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base md:text-lg font-bold truncate">
                  {isOwner ? ownerMenu : clinicalTab}
                </h1>
                {!isOwner && effectiveClientPermissions.canChangePassword && (
                  <button
                    type="button"
                    onClick={() => setShowOwnPasswordBox((v) => !v)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cambiar contraseña
                  </button>
                )}
              </div>
              <p className={`text-[11px] truncate ${theme.textMuted}`}>
                {isOwner
                  ? `Panel SaaS · ${clients.length} clientes registrados · ${totalRegisteredUsers} usuarios`
                  : `${
                      selectedClient?.clientName || "Clínica Registrada"
                    } · Plan: ${
                      selectedClient?.planName ||
                      clientSession?.planName ||
                      "Módulo Clínico"
                    }`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOwner && (
              <select
                value={selectedClientId}
                onChange={(e) => persistSelectedClient(e.target.value)}
                className={`hidden md:block rounded-xl border ${theme.borderClass} px-3 py-1.5 text-xs font-medium outline-none ${
                  theme.isDark
                    ? "bg-slate-800 text-slate-100"
                    : "bg-slate-50 text-slate-800"
                }`}
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.clientName} ({c.status})
                  </option>
                ))}
              </select>
            )}

            {!isOwner &&
              effectiveClientPermissions.canIssueRecipesAndDocs &&
              (clinicalTab === "Consultas" ||
                clinicalTab === "Farmacia y Órdenes") && (
                <button
                  type="button"
                  onClick={() => {
                    setDocsInitialType("Récipe Médico");
                    setDocsInitialPatientId(undefined);
                    setDocsInitialConsultationId(undefined);
                    setDocsInitialDiagnosisText(undefined);
                    setDocsInitialWeightKg(undefined);
                    setDocsInitialContentText(undefined);
                    setDocsModalOpen(true);
                  }}
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95 transition"
                >
                  + Emitir Orden / PDF
                </button>
              )}

            {!isOwner &&
              canModifyCurrentClinicalTab &&
              EDITABLE_MODULES.has(clinicalTab) &&
              clinicalTab !== "Presupuestos y Caja" &&
              clinicalTab !== "Inventario Vacunas e Insumos" && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-3.5 py-2 text-xs font-semibold text-white hover:opacity-95 transition"
                >
                  + Nuevo Registro
                </button>
              )}
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 space-y-5 max-w-[1440px] w-full mx-auto">
          {actionFeedback && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center justify-between gap-2">
              <span>{actionFeedback}</span>
              <button
                type="button"
                onClick={() => setActionFeedback("")}
                className="font-bold text-emerald-700 hover:underline"
              >
                Cerrar
              </button>
            </div>
          )}

          {isOwner && ownerMenu === "Métricas y Resumen" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div
                  style={{ backgroundColor: theme.surfaceBg }}
                  className={`rounded-2xl border ${theme.borderClass} p-4 shadow-2xs`}
                >
                  <span className={`text-xs ${theme.textMuted}`}>
                    Ingresos Recurrentes (MRR)
                  </span>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-2xl font-bold">${totalMrr}</span>
                    <span className="text-[11px] font-semibold text-emerald-600">
                      {activeCount} activos
                    </span>
                  </div>
                </div>

                <div
                  style={{ backgroundColor: theme.surfaceBg }}
                  className={`rounded-2xl border ${theme.borderClass} p-4 shadow-2xs`}
                >
                  <span className={`text-xs ${theme.textMuted}`}>
                    Clientes Registrados
                  </span>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-2xl font-bold">{clients.length}</span>
                    <span className={`text-xs ${theme.textMuted}`}>
                      {dueSoonOrSuspendedCount} por revisar
                    </span>
                  </div>
                </div>

                <div
                  style={{ backgroundColor: theme.surfaceBg }}
                  className={`rounded-2xl border ${theme.borderClass} p-4 shadow-2xs`}
                >
                  <span className={`text-xs ${theme.textMuted}`}>
                    Usuarios Creados por Clientes
                  </span>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-2xl font-bold">
                      {totalRegisteredUsers}
                    </span>
                    <span className={`text-xs ${theme.textMuted}`}>
                      hasta 5 por cuenta
                    </span>
                  </div>
                </div>

                <div
                  style={{ backgroundColor: theme.surfaceBg }}
                  className={`rounded-2xl border ${theme.borderClass} p-4 shadow-2xs`}
                >
                  <span className={`text-xs ${theme.textMuted}`}>
                    Módulos Comerciales
                  </span>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-2xl font-bold">
                      {saasModules.length}
                    </span>
                    <span className={`text-xs ${theme.textMuted}`}>
                      {saasModules.map((m) => `$${m.priceUsd}`).join(" · ")} / mes
                    </span>
                  </div>
                </div>
              </div>

              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`rounded-2xl border ${theme.borderClass} shadow-2xs overflow-hidden`}
              >
                <div
                  className={`px-5 py-3.5 border-b ${theme.borderClass} flex items-center justify-between`}
                >
                  <h2 className="text-sm font-bold">
                    Estado de Cuentas SaaS
                  </h2>
                  <button
                    type="button"
                    onClick={() => setOwnerMenu("Clientes SaaS")}
                    style={{ color: theme.accentHex }}
                    className="text-xs font-semibold hover:underline"
                  >
                    Gestionar clientes →
                  </button>
                </div>

                <div className="max-h-[58vh] overflow-auto crm-scroll">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr
                        style={{ backgroundColor: theme.surfaceSoftBg }}
                        className={`border-b ${theme.borderClass} ${theme.textMuted}`}
                      >
                        <th className="py-3 px-4 font-semibold">Cliente</th>
                        <th className="py-3 px-4 font-semibold">
                          Módulo Asignado
                        </th>
                        <th className="py-3 px-4 font-semibold">Usuarios</th>
                        <th className="py-3 px-4 font-semibold">
                          Mensualidad
                        </th>
                        <th className="py-3 px-4 font-semibold">
                          Vencimiento
                        </th>
                        <th className="py-3 px-4 font-semibold">Estado</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${theme.borderClass}`}>
                      {clients.map((acc) => (
                        <tr key={acc.id}>
                          <td className="py-3 px-4">
                            <div className="font-semibold flex items-center gap-2">
                              {acc.logoUrl && (
                                <img
                                  src={acc.logoUrl}
                                  alt={acc.clientName}
                                  className="h-7 w-7 rounded-lg border border-slate-200 bg-white object-contain p-0.5 shrink-0"
                                />
                              )}
                              <span>{acc.clientName}</span>
                            </div>
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              {acc.ownerName} · {acc.email}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-medium">
                            {acc.planName}
                          </td>
                          <td className="py-3 px-4">
                            {acc.users.length} / {acc.userLimit}
                          </td>
                          <td className="py-3 px-4 font-semibold">
                            ${acc.monthlyPriceUsd}/mes
                          </td>
                          <td className="py-3 px-4">{acc.dueDate}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeStyle(
                                acc.status
                              )}`}
                            >
                              {acc.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {isOwner && ownerMenu === "Clientes SaaS" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`lg:col-span-4 rounded-2xl border ${theme.borderClass} p-5 shadow-2xs h-fit`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold">
                    {editingClientId
                      ? "Editar Cliente SaaS"
                      : "Registrar Cliente SaaS"}
                  </h2>
                  {editingClientId && (
                    <button
                      type="button"
                      onClick={resetClientForm}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Cancelar
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveSaasClient} className="space-y-3 text-xs">
                  <div>
                    <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                      Nombre del Cliente / Clínica
                    </label>
                    <input
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Ej. Clínica Infantil El Viñedo"
                      className={inputBaseClass}
                      required
                    />
                  </div>

                  <div>
                    <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                      Logo del Cliente / Clínica
                    </label>
                    <ClientLogoUploader
                      logoUrl={clientLogoUrl}
                      onLogoChange={setClientLogoUrl}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                        Especialidad del Cliente
                      </label>
                      <input
                        type="text"
                        value={clientSpecialty}
                        onChange={(e) => setClientSpecialty(e.target.value)}
                        placeholder="Ej. Pediatría y Puericultura"
                        className={inputBaseClass}
                      />
                    </div>
                    <div>
                      <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                        Código MPPS (Min. Salud)
                      </label>
                      <input
                        type="text"
                        value={clientMppsCode}
                        onChange={(e) => setClientMppsCode(e.target.value)}
                        placeholder="Ej. MPPS: 98.412"
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                      Dirección del Consultorio / Clínica
                    </label>
                    <input
                      type="text"
                      value={clientAddress}
                      onChange={(e) => setClientAddress(e.target.value)}
                      placeholder="Ej. Urb. San Diego, Consultorio 204, Valencia"
                      className={inputBaseClass}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                        Responsable / Titular
                      </label>
                      <input
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="Ej. Dra. Ana López"
                        className={inputBaseClass}
                        required
                      />
                    </div>
                    <div>
                      <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                        Correo de Contacto
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="contacto@clinica.com"
                        className={inputBaseClass}
                        required
                      />
                    </div>
                  </div>

                  {!editingClientId && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                          Usuario Inicial de Acceso
                        </label>
                        <input
                          type="text"
                          value={clientInitialUsername}
                          onChange={(e) => setClientInitialUsername(e.target.value)}
                          placeholder="Ej. clinica.vinedo"
                          className={inputBaseClass}
                          required
                        />
                      </div>
                      <div>
                        <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                          Clave Inicial
                        </label>
                        <div className="relative">
                          <input
                            type={showClientInitialPassword ? "text" : "password"}
                            value={clientInitialPassword}
                            onChange={(e) => setClientInitialPassword(e.target.value)}
                            placeholder="Mín. 4 caracteres"
                            className={`${inputBaseClass} pr-9`}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowClientInitialPassword((v) => !v)}
                            title={showClientInitialPassword ? "Ocultar clave" : "Ver clave"}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                          >
                            <EyeToggleIcon visible={showClientInitialPassword} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                      Módulo Asignado
                    </label>
                    <select
                      value={selectedFormModuleId}
                      onChange={(e) => {
                        const modId = e.target.value;
                        setSelectedFormModuleId(modId);
                        const spec = saasModules.find((m) => m.id === modId);
                        if (spec) setUserLimit(spec.maxUsers);
                      }}
                      className={inputBaseClass}
                    >
                      {saasModules.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} (${m.priceUsd}/mes · máx. {m.maxUsers} usuarios)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                        Estado
                      </label>
                      <select
                        value={status}
                        onChange={(e) =>
                          setStatus(e.target.value as SaasClientAccount["status"])
                        }
                        className={inputBaseClass}
                      >
                        <option value="Activo">Activo</option>
                        <option value="Por vencer">Por vencer</option>
                        <option value="Suspendido">Suspendido</option>
                      </select>
                    </div>
                    <div>
                      <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                        Vencimiento
                      </label>
                      <input
                        type="text"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className={inputBaseClass}
                      />
                    </div>
                    <div>
                      <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                        Límite Usuar.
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
                  </div>

                  <button
                    type="submit"
                    style={{ backgroundColor: theme.accentHex }}
                    className="w-full rounded-xl py-2.5 font-semibold text-white hover:opacity-95 transition"
                  >
                    {editingClientId ? "Guardar Cambios" : "Crear Cuenta Cliente"}
                  </button>
                </form>
              </div>

              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`lg:col-span-8 rounded-2xl border ${theme.borderClass} shadow-2xs overflow-hidden`}
              >
                <div className={`px-5 py-3.5 border-b ${theme.borderClass}`}>
                  <h2 className="text-sm font-bold">
                    Directorio de Clientes SaaS
                  </h2>
                </div>

                <div className="max-h-[64vh] overflow-auto crm-scroll">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr
                        style={{ backgroundColor: theme.surfaceSoftBg }}
                        className={`border-b ${theme.borderClass} ${theme.textMuted}`}
                      >
                        <th className="py-3 px-4 font-semibold">Cliente</th>
                        <th className="py-3 px-4 font-semibold">Módulo</th>
                        <th className="py-3 px-4 font-semibold">Usuarios</th>
                        <th className="py-3 px-4 font-semibold">Estado</th>
                        <th
                          style={{ backgroundColor: theme.surfaceSoftBg }}
                          className="sticky right-0 py-3 px-4 font-semibold text-right"
                        >
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${theme.borderClass}`}>
                      {clients.map((acc) => (
                        <tr key={acc.id}>
                          <td className="py-3 px-4">
                            <div className="font-semibold flex items-center gap-2">
                              {acc.logoUrl && (
                                <img
                                  src={acc.logoUrl}
                                  alt={acc.clientName}
                                  className="h-7 w-7 rounded-lg border border-slate-200 bg-white object-contain p-0.5 shrink-0"
                                />
                              )}
                              <span>{acc.clientName}</span>
                            </div>
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              {acc.ownerName} · vence {acc.dueDate}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium">{acc.planName}</div>
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              ${acc.monthlyPriceUsd}/mes
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            {acc.users.length} / {acc.userLimit}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeStyle(
                                acc.status
                              )}`}
                            >
                              {acc.status}
                            </span>
                          </td>
                          <td
                            style={{ backgroundColor: theme.surfaceBg }}
                            className="sticky right-0 py-3 px-4 text-right space-x-1.5 whitespace-nowrap border-l border-slate-200/60"
                          >
                            <button
                              type="button"
                              onClick={() => handleDirectOwnerToClientModule(acc)}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                            >
                              Ir al módulo
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEnterClientModule(acc)}
                              style={{ backgroundColor: theme.accentHex }}
                              className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90"
                            >
                              Módulos y Usuarios
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditClient(acc)}
                              className={`rounded-lg border ${theme.borderClass} px-2.5 py-1 text-[11px] font-semibold hover:opacity-80`}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteClient(acc)}
                              className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              Eliminar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {isOwner && ownerMenu === "Módulos por Cliente" && (
            <div className="space-y-5">
              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`rounded-2xl border ${theme.borderClass} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
              >
                <div>
                  <span className={`text-xs ${theme.textMuted}`}>
                    Cliente seleccionado
                  </span>
                  <h2 className="text-sm font-bold flex items-center gap-2">
                    {selectedClient?.logoUrl && (
                      <img
                        src={selectedClient.logoUrl}
                        alt={selectedClient.clientName}
                        className="h-8 w-8 rounded-lg border border-slate-200 bg-white object-contain p-0.5 shrink-0"
                      />
                    )}
                    <span>
                      {selectedClient?.clientName} · {selectedClient?.planName}
                    </span>
                  </h2>
                </div>

                <select
                  value={selectedClientId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    persistSelectedClient(nextId);
                    const found = clients.find((c) => c.id === nextId);
                    if (found?.users[0])
                      setPasswordTargetUserId(found.users[0].id);
                  }}
                  className={`rounded-xl border ${theme.borderClass} px-3 py-2 text-xs font-medium outline-none ${
                    theme.isDark
                      ? "bg-slate-800 text-slate-100"
                      : "bg-slate-50 text-slate-800"
                  }`}
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.clientName} ({c.planName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {saasModules.map((mod) => {
                  const isSelected = selectedModuleId === mod.id;
                  const isAssigned = selectedClient?.planName === mod.name;
                  const draftPrice =
                    editingModulePrices[mod.id] ?? String(mod.priceUsd);

                  return (
                    <div
                      key={mod.id}
                      onClick={() => setSelectedModuleId(mod.id)}
                      style={{
                        backgroundColor: theme.surfaceBg,
                        borderColor: isSelected ? theme.accentHex : undefined,
                      }}
                      className={`cursor-pointer rounded-2xl border-2 p-5 transition shadow-2xs flex flex-col justify-between ${
                        isSelected ? "" : theme.borderClass
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-sky-600">
                            {mod.id}
                          </span>
                          {isAssigned && (
                            <span className="rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold">
                              Activo en cliente
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold">{mod.name}</h3>

                        <div
                          onClick={(e) => e.stopPropagation()}
                          className={`mt-2 rounded-xl border ${theme.borderClass} p-2.5 space-y-1.5`}
                          style={{ backgroundColor: theme.surfaceSoftBg }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-[11px] font-semibold ${theme.textMuted}`}>
                              Precio mensual (USD)
                            </span>
                            <span className={`text-[11px] ${theme.textMuted}`}>
                              hasta {mod.maxUsers} usuarios
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold">$</span>
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              value={draftPrice}
                              onChange={(e) =>
                                setEditingModulePrices((prev) => ({
                                  ...prev,
                                  [mod.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleUpdateModulePrice(mod.id, draftPrice);
                                }
                              }}
                              className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm font-extrabold text-slate-900 outline-none focus:border-sky-500"
                            />
                            <span className={`text-xs ${theme.textMuted}`}>/ mes</span>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateModulePrice(mod.id, draftPrice)
                              }
                              className="ml-auto rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-100"
                            >
                              Guardar
                            </button>
                          </div>
                        </div>

                        <p
                          className={`mt-3 text-xs leading-relaxed ${theme.textMuted}`}
                        >
                          {mod.summary}
                        </p>

                        <div className={`mt-3 pt-2.5 border-t ${theme.borderClass}`}>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700 block mb-1.5">
                            Qué contiene este módulo:
                          </span>
                          <ul className="space-y-1">
                            {mod.features.map((feat) => (
                              <li
                                key={feat}
                                className={`text-[11px] flex items-start gap-1.5 ${theme.textMuted}`}
                              >
                                <span className="text-emerald-600 font-bold shrink-0">
                                  ✓
                                </span>
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between gap-2">
                        <span className={`text-[11px] ${theme.textMuted}`}>
                          {isSelected ? "Seleccionado" : "Ver detalle"}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!selectedClient) return;
                            persistClientsState((prev) =>
                              prev.map((acc) =>
                                acc.id === selectedClient.id
                                  ? {
                                      ...acc,
                                      planName: mod.name,
                                      monthlyPriceUsd: mod.priceUsd,
                                      moduleIds: [mod.id],
                                      userLimit: mod.maxUsers,
                                    }
                                  : acc
                              )
                            );
                            setSelectedModuleId(mod.id);
                            setActionFeedback(
                              `${mod.name} ($${mod.priceUsd}/mes) asignado a ${selectedClient.clientName}.`
                            );
                          }}
                          style={{ backgroundColor: theme.accentHex }}
                          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95"
                        >
                          Asignar Módulo
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`rounded-2xl border ${theme.borderClass} p-5 space-y-2`}
              >
                <h3 className="text-sm font-bold">
                  Alcance de Datos y Permisos — {selectedModule.name}
                </h3>
                <p className={`text-xs leading-relaxed ${theme.textMuted}`}>
                  {selectedModule.dataAndPermissions}
                </p>
              </div>

              {selectedClient && renderClientUsersManagement()}
            </div>
          )}

          {!isOwner &&
            effectiveClientPermissions.canCreateUsers &&
            clinicalTab === "Usuarios" && (
              <div className="space-y-5">
                <div
                  style={{ backgroundColor: theme.surfaceBg }}
                  className={`rounded-2xl border ${theme.borderClass} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                >
                  <div>
                    <span className={`text-xs ${theme.textMuted}`}>
                      Gestión de equipo y permisos de tu clínica
                    </span>
                    <h2 className="text-sm font-bold">
                      {selectedClient?.clientName || "Clínica"} ·{" "}
                      {selectedClient?.planName || "Plan Clínico"}
                    </h2>
                  </div>
                  <div className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-sky-800">
                    Registrados: {selectedClient?.users.length || 0} de{" "}
                    {selectedClient?.userLimit || 0} permitidos
                  </div>
                </div>

                {selectedClient && renderClientUsersManagement()}
              </div>
            )}

          {!isOwner && clinicalTab === "Configuracion" && (
            <div className="max-w-3xl space-y-5">
              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`rounded-2xl border ${theme.borderClass} p-5 space-y-4`}
              >
                <div>
                  <h2 className="text-sm font-bold">
                    Apariencia y Tema del CRM
                  </h2>
                  <p className={`text-xs ${theme.textMuted}`}>
                    Selecciona el esquema visual de tu espacio de trabajo.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(Object.keys(THEME_PRESETS) as ThemePresetId[]).map(
                    (presetKey) => {
                      const preset = THEME_PRESETS[presetKey];
                      const active = themeId === presetKey;

                      return (
                        <button
                          key={presetKey}
                          type="button"
                          onClick={() => persistTheme(presetKey)}
                          style={{
                            borderColor: active
                              ? theme.accentHex
                              : undefined,
                          }}
                          className={`text-left rounded-xl border-2 p-3.5 transition flex items-center justify-between ${
                            active ? "" : theme.borderClass
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              style={{ backgroundColor: preset.sidebarBg }}
                              className="w-7 h-7 rounded-lg shrink-0 border border-black/10"
                            />
                            <div>
                              <div className="text-xs font-bold">
                                {preset.name}
                              </div>
                              <div
                                className={`text-[11px] ${theme.textMuted}`}
                              >
                                {preset.isDark
                                  ? "Modo oscuro"
                                  : "Modo claro"}
                              </div>
                            </div>
                          </div>
                          {active && (
                            <span
                              style={{ color: theme.accentHex }}
                              className="text-xs font-bold"
                            >
                              Activo
                            </span>
                          )}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            </div>
          )}

          {!isOwner &&
            effectiveClientPermissions.canViewFinancials &&
            clinicalTab === "Presupuestos y Caja" && (
            <div className="space-y-5">
              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`rounded-2xl border ${theme.borderClass} p-5 space-y-4`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold">
                      Presupuestos y Movimiento de Caja
                    </h2>
                    <p className={`text-xs ${theme.textMuted}`}>
                      Tasa de referencia BCV: Bs. {formattedBcvRate} por USD ·
                      Control de cobros y presupuestos
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void loadClinicalSheet(clinicalTab, undefined, true)
                      }
                      className={`rounded-xl border ${theme.borderClass} px-3 py-2 text-xs font-semibold hover:opacity-80`}
                    >
                      Actualizar
                    </button>
                    <button
                      type="button"
                      onClick={openNewBillingModal}
                      style={{ backgroundColor: theme.accentHex }}
                      className="rounded-xl px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
                    >
                      + Registrar Cobro / Presupuesto
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="rounded-2xl bg-emerald-50/90 border border-emerald-200 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-900">
                        Ingresos Cobrados ({billingMetrics.paidCount})
                      </span>
                      <span className="text-base">💵</span>
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-950 mt-1">
                      ${billingMetrics.paidUsd.toFixed(2)}
                    </div>
                    <div className="text-xs font-semibold text-emerald-700 mt-0.5">
                      Bs. {formatBs(billingMetrics.paidUsd)}
                    </div>
                    <div className="text-[11px] text-emerald-800/80 mt-2">
                      PM: ${billingMetrics.byMethod.pagoMovil} · Zelle: $
                      {billingMetrics.byMethod.zelle} · Efectivo: $
                      {billingMetrics.byMethod.efectivo}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-amber-50/90 border border-amber-200 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-900">
                        Presupuestos ({billingMetrics.pendingCount})
                      </span>
                      <span className="text-base">⏳</span>
                    </div>
                    <div className="text-2xl font-extrabold text-amber-950 mt-1">
                      ${billingMetrics.pendingUsd.toFixed(2)}
                    </div>
                    <div className="text-xs font-semibold text-amber-800 mt-0.5">
                      Bs. {formatBs(billingMetrics.pendingUsd)}
                    </div>
                    <div className="text-[11px] text-amber-800/80 mt-2">
                      Pendientes por confirmar o cancelar
                    </div>
                  </div>

                  <div className="rounded-2xl bg-sky-50/90 border border-sky-200 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-sky-900">
                        Consultas vs Otros Servicios
                      </span>
                      <span className="text-base">📊</span>
                    </div>
                    <div className="text-sm font-extrabold text-sky-950 mt-1.5">
                      Consultas: ${billingMetrics.consultUsd.toFixed(2)}
                    </div>
                    <div className="text-sm font-extrabold text-sky-950">
                      Otros servicios: $
                      {billingMetrics.otherServicesUsd.toFixed(2)}
                    </div>
                    <div className="text-[11px] text-sky-800/80 mt-2">
                      Desglose de facturación registrada
                    </div>
                  </div>
                </div>
              </div>

              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`rounded-2xl border ${theme.borderClass} p-5 space-y-4`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold">
                      Tarifario Editable de Consultas y Servicios (USD)
                    </h3>
                    <p className={`text-xs ${theme.textMuted}`}>
                      Modifica el monto en USD y presiona Enter o clic fuera para
                      guardar.
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-sky-700">
                    Tasa BCV: Bs. {formattedBcvRate}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                  {serviceCosts.map((sc) => (
                    <div
                      key={sc.id}
                      style={{ backgroundColor: theme.surfaceSoftBg }}
                      className={`rounded-xl border ${theme.borderClass} p-3.5 flex flex-col justify-between gap-2.5`}
                    >
                      <div>
                        <span className="inline-block rounded-full bg-sky-50 text-sky-700 border border-sky-200 px-2 py-0.5 text-[10px] font-semibold mb-1.5">
                          {sc.category}
                        </span>
                        <div className="text-xs font-bold">{sc.serviceName}</div>
                        <p className={`text-[11px] mt-1 ${theme.textMuted}`}>
                          {sc.notes}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                        <label className="text-[11px] font-semibold">
                          Monto USD:
                        </label>
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-bold">$</span>
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            defaultValue={sc.priceUsd}
                            key={`${sc.id}-${sc.priceUsd}`}
                            onBlur={(e) =>
                              handleUpdateServiceCostPrice(sc.id, e.target.value)
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleUpdateServiceCostPrice(
                                  sc.id,
                                  (e.target as HTMLInputElement).value
                                );
                              }
                            }}
                            className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-900"
                          />
                        </div>
                      </div>
                      <div className={`text-[11px] font-semibold ${theme.textMuted}`}>
                        Ref. Bs.: Bs. {formatBs(sc.priceUsd)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {activeBillingItem && (
                <div className="rounded-2xl bg-amber-50/90 border border-amber-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
                      <span>📌</span>
                      <span>
                        Seguimiento de {activeBillingItem.status}:{" "}
                        {activeBillingItem.id} ·{" "}
                        {activeBillingItem.patientName}
                      </span>
                    </div>
                    <p className="text-xs text-amber-900">
                      {activeBillingItem.followUpNote} —{" "}
                      <strong>
                        ${activeBillingItem.amountUsd.toFixed(2)}
                      </strong>{" "}
                      (Bs. {formatBs(activeBillingItem.amountUsd)})
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditBillingModal(activeBillingItem)}
                      className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                    >
                      Editar seguimiento
                    </button>
                    <button
                      type="button"
                      onClick={() => setReceiptBilling(activeBillingItem)}
                      className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                    >
                      Recibo
                    </button>
                  </div>
                </div>
              )}

              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`rounded-2xl border ${theme.borderClass} overflow-hidden`}
              >
                <div
                  className={`px-5 py-3.5 border-b ${theme.borderClass} flex flex-wrap items-center justify-between gap-3`}
                >
                  <div className="flex items-center gap-2">
                    {(["Todos", "Pagado", "Presupuesto"] as const).map(
                      (tabOpt) => (
                        <button
                          key={tabOpt}
                          type="button"
                          onClick={() => setBillingFilter(tabOpt)}
                          style={
                            billingFilter === tabOpt
                              ? { backgroundColor: theme.accentHex }
                              : undefined
                          }
                          className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                            billingFilter === tabOpt
                              ? "text-white"
                              : `border ${theme.borderClass}`
                          }`}
                        >
                          {tabOpt}
                        </button>
                      )
                    )}
                  </div>

                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar paciente, representante, teléfono o concepto..."
                    className={`${inputBaseClass} max-w-xs`}
                  />
                </div>

                <div className="max-h-[60vh] overflow-auto crm-scroll">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr
                        style={{ backgroundColor: theme.surfaceSoftBg }}
                        className={`border-b ${theme.borderClass} ${theme.textMuted}`}
                      >
                        <th className="py-3 px-4 font-semibold">ID</th>
                        <th className="py-3 px-4 font-semibold">Fecha</th>
                        <th className="py-3 px-4 font-semibold">
                          Paciente / Representante
                        </th>
                        <th className="py-3 px-4 font-semibold">
                          Concepto
                        </th>
                        <th className="py-3 px-4 font-semibold">
                          Monto USD / Bs.
                        </th>
                        <th className="py-3 px-4 font-semibold">
                          Método / Ref.
                        </th>
                        <th className="py-3 px-4 font-semibold">Estado</th>
                        <th
                          style={{ backgroundColor: theme.surfaceSoftBg }}
                          className="sticky right-0 py-3 px-4 font-semibold text-right"
                        >
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${theme.borderClass}`}>
                      {filteredBilling.map((item) => (
                        <tr
                          key={item.id}
                          onClick={() => setActiveBillingId(item.id)}
                          className={`cursor-pointer transition ${
                            activeBillingId === item.id
                              ? theme.isDark
                                ? "bg-slate-800/70"
                                : "bg-sky-50/50"
                              : ""
                          }`}
                        >
                          <td className="py-3 px-4 font-mono font-semibold">
                            {item.id}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {item.date}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold">{item.patientName}</div>
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              Rep.: {item.representative}
                              {item.phone ? ` · Tel: ${item.phone}` : ""}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold">{item.concept}</div>
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              {item.category}
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-bold text-emerald-700">
                              ${item.amountUsd.toFixed(2)}
                            </div>
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              Bs. {formatBs(item.amountUsd)}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium">{item.method}</div>
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              Ref: {item.reference}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeStyle(
                                item.status
                              )}`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td
                            onClick={(e) => e.stopPropagation()}
                            style={{ backgroundColor: theme.surfaceBg }}
                            className="sticky right-0 py-3 px-4 text-right space-x-1.5 whitespace-nowrap border-l border-slate-200/60"
                          >
                            <button
                              type="button"
                              onClick={() => setReceiptBilling(item)}
                              className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-100"
                            >
                              Recibo
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditBillingModal(item)}
                              className={`rounded-lg border ${theme.borderClass} px-2.5 py-1 text-[11px] font-semibold hover:opacity-80`}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBillingRecord(item.id)}
                              className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              Eliminar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {!isOwner && clinicalTab === "Inventario Vacunas e Insumos" && (
            <div className="space-y-5">
              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`rounded-2xl border ${theme.borderClass} p-5 space-y-4`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold">
                      Inventario de Vacunas e Insumos Médicos
                    </h2>
                    <p className={`text-xs ${theme.textMuted}`}>
                      Control de existencias, lotes, entradas/salidas, alertas
                      de stock crítico y valoración en USD / Bs.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void loadClinicalSheet(clinicalTab, undefined, true)
                      }
                      className={`rounded-xl border ${theme.borderClass} px-3 py-2 text-xs font-semibold hover:opacity-80`}
                    >
                      Actualizar
                    </button>
                    {effectiveClientPermissions.canEditClinicalRecords && (
                      <button
                        type="button"
                        onClick={openNewInventoryModal}
                        style={{ backgroundColor: theme.accentHex }}
                        className="rounded-xl px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
                      >
                        + Nuevo Ítem
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div
                    style={{ backgroundColor: theme.surfaceSoftBg }}
                    className={`rounded-xl border ${theme.borderClass} p-4`}
                  >
                    <span className={`text-xs ${theme.textMuted}`}>
                      Ítems en Inventario
                    </span>
                    <div className="text-2xl font-extrabold mt-1">
                      {inventoryMetrics.totalItems}
                    </div>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-4">
                    <span className="text-xs font-semibold text-amber-800">
                      Alertas Stock Crítico
                    </span>
                    <div className="text-2xl font-extrabold text-amber-950 mt-1">
                      {inventoryMetrics.criticalCount}
                    </div>
                  </div>

                  <div className="rounded-xl border border-sky-200 bg-sky-50/90 p-4">
                    <span className="text-xs font-semibold text-sky-800">
                      Valor Inventario (Costo)
                    </span>
                    <div className="text-xl font-extrabold text-sky-950 mt-1">
                      ${inventoryMetrics.costValue.toFixed(2)}
                    </div>
                    <div className="text-xs font-semibold text-sky-700">
                      Bs. {formatBs(inventoryMetrics.costValue)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-4">
                    <span className="text-xs font-semibold text-emerald-800">
                      Valor Inventario (Venta)
                    </span>
                    <div className="text-xl font-extrabold text-emerald-950 mt-1">
                      ${inventoryMetrics.saleValue.toFixed(2)}
                    </div>
                    <div className="text-xs font-semibold text-emerald-700">
                      Bs. {formatBs(inventoryMetrics.saleValue)}
                    </div>
                  </div>
                </div>
              </div>

              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`rounded-2xl border ${theme.borderClass} overflow-hidden`}
              >
                <div
                  className={`px-5 py-3.5 border-b ${theme.borderClass} flex flex-wrap items-center justify-between gap-3`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        "Todos",
                        "Stock Crítico",
                        "Biológicos / Vacunas",
                        "Descartables",
                      ] as const
                    ).map((fOpt) => (
                      <button
                        key={fOpt}
                        type="button"
                        onClick={() => setInventoryFilter(fOpt)}
                        style={
                          inventoryFilter === fOpt
                            ? { backgroundColor: theme.accentHex }
                            : undefined
                        }
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                          inventoryFilter === fOpt
                            ? "text-white"
                            : `border ${theme.borderClass}`
                        }`}
                      >
                        {fOpt}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar vacuna, lote o insumo..."
                    className={`${inputBaseClass} max-w-xs`}
                  />
                </div>

                <div className="max-h-[60vh] overflow-auto crm-scroll">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead className="sticky top-0 z-10">
                      <tr
                        style={{ backgroundColor: theme.surfaceSoftBg }}
                        className={`border-b ${theme.borderClass} ${theme.textMuted}`}
                      >
                        <th className="py-3 px-4 font-semibold">Código</th>
                        <th className="py-3 px-4 font-semibold">
                          Producto / Vacuna / Insumo
                        </th>
                        <th className="py-3 px-4 font-semibold">
                          Lote / Venc.
                        </th>
                        <th className="py-3 px-4 font-semibold">
                          Stock Actual
                        </th>
                        <th className="py-3 px-4 font-semibold">
                          Costo USD (Editable)
                        </th>
                        <th className="py-3 px-4 font-semibold">
                          Estado
                        </th>
                        <th
                          style={{ backgroundColor: theme.surfaceSoftBg }}
                          className="sticky right-0 py-3 px-4 font-semibold text-right"
                        >
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${theme.borderClass}`}>
                      {filteredInventory.map((item) => (
                        <tr key={item.id}>
                          <td className="py-3 px-4 font-mono font-semibold">
                            {item.id}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold">{item.name}</div>
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              {item.category}
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-medium">{item.lot}</div>
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              Vence: {item.expiryDate}
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {effectiveClientPermissions.canEditClinicalRecords && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAdjustStock(item.id, 0, 1)
                                  }
                                  className="h-6 w-6 rounded-md border border-slate-300 font-bold hover:bg-slate-100"
                                  title="Registrar salida (-1)"
                                >
                                  -
                                </button>
                              )}
                              <span className="font-extrabold text-sm px-1.5">
                                {item.currentStock}
                              </span>
                              {effectiveClientPermissions.canEditClinicalRecords && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAdjustStock(item.id, 1, 0)
                                  }
                                  className="h-6 w-6 rounded-md border border-slate-300 font-bold hover:bg-slate-100"
                                  title="Registrar entrada (+1)"
                                >
                                  +
                                </button>
                              )}
                            </div>
                            <div className={`text-[10px] ${theme.textMuted}`}>
                              Mínimo: {item.minStock}
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {editingCostId === item.id &&
                            effectiveClientPermissions.canEditClinicalRecords ? (
                              <input
                                type="number"
                                step="0.5"
                                min="0"
                                autoFocus
                                value={editingCostValue}
                                onChange={(e) =>
                                  setEditingCostValue(e.target.value)
                                }
                                onBlur={() => commitInlineCostPrice(item.id)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    commitInlineCostPrice(item.id);
                                  }
                                }}
                                className="w-20 rounded-lg border border-sky-500 bg-white px-2 py-1 text-xs font-bold text-slate-900"
                              />
                            ) : effectiveClientPermissions.canEditClinicalRecords ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCostId(item.id);
                                  setEditingCostValue(String(item.costUsd));
                                }}
                                className="font-bold hover:underline text-left"
                                title="Clic para editar costo"
                              >
                                ${item.costUsd.toFixed(2)}
                              </button>
                            ) : (
                              <span className="font-bold">
                                ${item.costUsd.toFixed(2)}
                              </span>
                            )}
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              Bs. {formatBs(item.costUsd)}
                            </div>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeStyle(
                                item.statusLabel
                              )}`}
                            >
                              {item.statusLabel}
                            </span>
                          </td>
                          <td
                            style={{ backgroundColor: theme.surfaceBg }}
                            className="sticky right-0 py-3 px-4 text-right space-x-1.5 whitespace-nowrap border-l border-slate-200/60"
                          >
                            {effectiveClientPermissions.canEditClinicalRecords ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditInventoryModal(item)}
                                  className={`rounded-lg border ${theme.borderClass} px-2.5 py-1 text-[11px] font-semibold hover:opacity-80`}
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteInventoryItem(item.id)
                                  }
                                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                                >
                                  Eliminar
                                </button>
                              </>
                            ) : (
                              <span className={`text-[11px] ${theme.textMuted}`}>
                                Solo lectura
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {!isOwner &&
            clinicalTab !== "Configuracion" &&
            clinicalTab !== "Usuarios" &&
            clinicalTab !== "Presupuestos y Caja" &&
            clinicalTab !== "Inventario Vacunas e Insumos" && (
              <div
                style={{ backgroundColor: theme.surfaceBg }}
                className={`rounded-2xl border ${theme.borderClass} shadow-2xs overflow-hidden`}
              >
                <div
                  className={`px-5 py-3.5 border-b ${theme.borderClass} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold">{clinicalTab}</h2>
                      {!canModifyCurrentClinicalTab && (
                        <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          Solo lectura
                        </span>
                      )}
                    </div>
                    <p className={`text-xs ${theme.textMuted}`}>
                      {records.length} registro(s) disponibles
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div
                      style={{ backgroundColor: theme.surfaceSoftBg }}
                      className={`inline-flex rounded-xl border ${theme.borderClass} p-0.5 text-[11px] font-semibold`}
                    >
                      <button
                        type="button"
                        onClick={() => setRecordsViewMode("tarjetas")}
                        style={
                          recordsViewMode === "tarjetas"
                            ? { backgroundColor: theme.accentHex }
                            : undefined
                        }
                        className={`rounded-lg px-2.5 py-1 transition ${
                          recordsViewMode === "tarjetas"
                            ? "text-white shadow-2xs"
                            : theme.textMuted
                        }`}
                      >
                        Tarjetas
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecordsViewMode("tabla")}
                        style={
                          recordsViewMode === "tabla"
                            ? { backgroundColor: theme.accentHex }
                            : undefined
                        }
                        className={`rounded-lg px-2.5 py-1 transition ${
                          recordsViewMode === "tabla"
                            ? "text-white shadow-2xs"
                            : theme.textMuted
                        }`}
                      >
                        Tabla
                      </button>
                    </div>
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={`Buscar en ${clinicalTab}...`}
                      className={`${inputBaseClass} w-full sm:w-56`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void loadClinicalSheet(clinicalTab, undefined, true)
                      }
                      className={`rounded-xl border ${theme.borderClass} px-3 py-2 text-xs font-semibold hover:opacity-80 shrink-0`}
                    >
                      Actualizar
                    </button>
                  </div>
                </div>

                {sheetError && (
                  <div className="mx-5 mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                    {sheetError}
                  </div>
                )}

                {loadingSheet ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    Cargando registros de {clinicalTab}...
                  </div>
                ) : (() => {
                  const filteredRows = records.filter((r) => {
                    const q = searchTerm.trim().toLowerCase();
                    if (!q) return true;
                    return Object.values(r).some((val) =>
                      String(val || "")
                        .toLowerCase()
                        .includes(q)
                    );
                  });

                  if (filteredRows.length === 0) {
                    return (
                      <div className={`p-10 text-center text-xs ${theme.textMuted}`}>
                        No hay registros que coincidan en {clinicalTab}.
                      </div>
                    );
                  }

                  if (recordsViewMode === "tarjetas") {
                    return (
                      <div className="max-h-[68vh] overflow-y-auto crm-scroll p-4 md:p-5">
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                          {filteredRows.map((row, idx) => {
                            const rowId = getRecordId(row, idx);
                            const primaryTitle =
                              pickField(row, [
                                "Nombres y Apellidos (Niño/a)",
                                "Nombre Paciente",
                                "Paciente",
                                "Médico Tratante",
                                "Médico Emisor",
                                "Médico",
                                "Nombre",
                                "Descripción",
                                "Diagnóstico",
                              ]) || `${clinicalTab} · ${rowId}`;
                            const statusVal =
                              pickField(row, [
                                "Estado",
                                "ALERTA ALERGIAS / RIESGO",
                              ]) || "";
                            const allergyVal = pickField(row, [
                              "ALERTA ALERGIAS / RIESGO",
                            ]);
                            const previewCols = effectiveHeaders
                              .filter((col) => {
                                const lower = col.toLowerCase();
                                const val = resolveCellValue(row, col);
                                if (!val || val === "—") return false;
                                if (val === rowId || val === primaryTitle) return false;
                                if (lower === "estado") return false;
                                return true;
                              })
                              .slice(0, 6);

                            return (
                              <div
                                key={`${rowId}-${idx}`}
                                onClick={() => openDetailModal(row, idx)}
                                style={{ backgroundColor: theme.surfaceSoftBg }}
                                className={`cursor-pointer rounded-2xl border ${theme.borderClass} p-4 hover:border-sky-400/70 hover:shadow-sm transition flex flex-col justify-between gap-3`}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div
                                      style={{ backgroundColor: theme.accentHex }}
                                      className="h-10 w-10 rounded-xl text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs"
                                    >
                                      {getInitials(primaryTitle)}
                                    </div>
                                    <div className="min-w-0">
                                      <h3 className="text-sm font-bold truncate">
                                        {primaryTitle}
                                      </h3>
                                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                        <span className="font-mono text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-md px-1.5 py-0.5">
                                          {rowId}
                                        </span>
                                        {allergyVal &&
                                          allergyVal !== "—" &&
                                          !allergyVal
                                            .toLowerCase()
                                            .includes("sin alergia") && (
                                            <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 truncate max-w-[200px]">
                                              {allergyVal}
                                            </span>
                                          )}
                                      </div>
                                    </div>
                                  </div>

                                  {statusVal && statusVal !== "—" && (
                                    <span
                                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${badgeStyle(
                                        statusVal
                                      )}`}
                                    >
                                      {statusVal}
                                    </span>
                                  )}
                                </div>

                                {previewCols.length > 0 && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-2 border-t border-slate-200/70 text-xs">
                                    {previewCols.map((col) => (
                                      <div key={col} className="min-w-0">
                                        <span
                                          className={`block text-[10px] font-semibold uppercase tracking-wide ${theme.textMuted}`}
                                        >
                                          {col}
                                        </span>
                                        <span className="font-medium block truncate">
                                          {resolveCellValue(row, col)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                <div
                                  className="pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-end gap-1.5"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() => openDetailModal(row, idx)}
                                    className={`rounded-lg border ${theme.borderClass} px-2.5 py-1 text-[11px] font-semibold hover:opacity-80`}
                                  >
                                    Ver ficha
                                  </button>

                                  {clinicalTab === "Consultas" &&
                                    effectiveClientPermissions.canIssueRecipesAndDocs && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openOrderForConsultationRow(row, idx)
                                        }
                                        className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-700"
                                      >
                                        Orden / PDF
                                      </button>
                                    )}

                                  {canModifyCurrentClinicalTab &&
                                    EDITABLE_MODULES.has(clinicalTab) && (
                                      <button
                                        type="button"
                                        onClick={() => openEditModal(row, idx)}
                                        className={`rounded-lg border ${theme.borderClass} px-2.5 py-1 text-[11px] font-semibold hover:opacity-80`}
                                      >
                                        Editar
                                      </button>
                                    )}

                                  {canModifyCurrentClinicalTab &&
                                    DELETABLE_MODULES.has(clinicalTab) && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleDeleteRow(row, idx)
                                        }
                                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                                      >
                                        Eliminar
                                      </button>
                                    )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="max-h-[65vh] overflow-auto crm-scroll">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="sticky top-0 z-10">
                          <tr
                            style={{ backgroundColor: theme.surfaceSoftBg }}
                            className={`border-b ${theme.borderClass} ${theme.textMuted}`}
                          >
                            {effectiveHeaders.map((col) => (
                              <th
                                key={col}
                                className="py-3 px-4 font-semibold whitespace-nowrap"
                              >
                                {col}
                              </th>
                            ))}
                            <th
                              style={{ backgroundColor: theme.surfaceSoftBg }}
                              className="sticky right-0 py-3 px-4 font-semibold text-right whitespace-nowrap"
                            >
                              Acciones
                            </th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${theme.borderClass}`}>
                          {filteredRows.map((row, idx) => {
                            const rowId = getRecordId(row, idx);
                            return (
                              <tr
                                key={`${rowId}-${idx}`}
                                className="hover:bg-sky-50/40 transition"
                              >
                                {effectiveHeaders.map((col) => {
                                  const val = resolveCellValue(row, col);
                                  const isStatusCol =
                                    col.toLowerCase().includes("estado") ||
                                    col.toLowerCase().includes("alergia");

                                  return (
                                    <td
                                      key={col}
                                      className="py-3 px-4 max-w-[240px] truncate"
                                      title={val}
                                    >
                                      {isStatusCol && val !== "—" ? (
                                        <span
                                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeStyle(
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
                                <td
                                  style={{ backgroundColor: theme.surfaceBg }}
                                  className="sticky right-0 py-3 px-4 text-right space-x-1.5 whitespace-nowrap border-l border-slate-200/60"
                                >
                                  <button
                                    type="button"
                                    onClick={() => openDetailModal(row, idx)}
                                    className={`rounded-lg border ${theme.borderClass} px-2.5 py-1 text-[11px] font-semibold hover:opacity-80`}
                                  >
                                    Ver
                                  </button>

                                  {clinicalTab === "Consultas" &&
                                    effectiveClientPermissions.canIssueRecipesAndDocs && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openOrderForConsultationRow(row, idx)
                                        }
                                        className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-700"
                                      >
                                        Orden / PDF
                                      </button>
                                    )}

                                  {canModifyCurrentClinicalTab &&
                                    EDITABLE_MODULES.has(clinicalTab) && (
                                      <button
                                        type="button"
                                        onClick={() => openEditModal(row, idx)}
                                        className={`rounded-lg border ${theme.borderClass} px-2.5 py-1 text-[11px] font-semibold hover:opacity-80`}
                                      >
                                        Editar
                                      </button>
                                    )}

                                  {canModifyCurrentClinicalTab &&
                                    DELETABLE_MODULES.has(clinicalTab) && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleDeleteRow(row, idx)
                                        }
                                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                                      >
                                        Eliminar
                                      </button>
                                    )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            )}
        </main>
      </div>

      {detailRowModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold">{detailRowModal.title}</h3>
                <p className="text-xs text-slate-500">
                  ID: {detailRowModal.rowId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailRowModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <div className="p-6 max-h-[70vh] overflow-y-auto divide-y divide-slate-100 text-xs">
              {detailRowModal.entries.map((entry) => (
                <div
                  key={entry.label}
                  className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1"
                >
                  <span className="font-semibold text-slate-500">
                    {entry.label}
                  </span>
                  <span className="font-medium text-slate-900 sm:text-right break-words max-w-sm">
                    {entry.value || "—"}
                  </span>
                </div>
              ))}
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailRowModal(null)}
                className="rounded-xl bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {recordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden my-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editingRowId
                  ? `Editar Registro · ${clinicalTab}`
                  : `Nuevo Registro · ${clinicalTab}`}
              </h3>
              <button
                type="button"
                onClick={() => setRecordModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSubmitRecord}
              className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs"
            >
              {clinicalTab !== "Pacientes" && patientOptions.length > 0 && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Autocompletar desde Paciente
                  </label>
                  <select
                    onChange={(e) =>
                      setFormValues((prev) =>
                        applyPatientToRecordForm(e.target.value, prev)
                      )
                    }
                    className="w-full rounded-lg border border-sky-400 bg-sky-50/50 px-3 py-2 text-xs font-semibold text-slate-900"
                  >
                    {patientOptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.id}) · {p.age}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {editableColumns.map((col) => {
                  const lower = col.toLowerCase();
                  const isVaccineField =
                    clinicalTab === "Vacunación" && lower.includes("vacuna");

                  return (
                    <div key={col}>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {col}
                      </label>
                      {isVaccineField ? (
                        <select
                          value={formValues[col] || ""}
                          onChange={(e) =>
                            handleVaccineSelectInModal(e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                        >
                          {VACCINE_CATALOG.map((v) => (
                            <option key={v.id} value={v.name}>
                              {v.name} (${v.priceUsd})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={formValues[col] || ""}
                          onChange={(e) =>
                            setFormValues((prev) => ({
                              ...prev,
                              [col]: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRecordModalOpen(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submittingRecord}
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
                >
                  {submittingRecord ? "Guardando..." : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {billingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden my-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editingBillingId
                  ? `Editar ${editingBillingId}`
                  : "Registrar Cobro / Presupuesto"}
              </h3>
              <button
                type="button"
                onClick={() => setBillingModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSaveBillingRecord}
              className="p-6 space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Paciente
                </label>
                <select
                  value={billingForm.patientId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    const pat = patientOptions.find((p) => p.id === pid);
                    setBillingForm((prev) => ({
                      ...prev,
                      patientId: pid,
                      representative: pat?.representative || prev.representative,
                      phone: pat?.phone || prev.phone,
                    }));
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                >
                  {patientOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.id})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Representante
                  </label>
                  <input
                    type="text"
                    value={billingForm.representative}
                    onChange={(e) =>
                      setBillingForm((prev) => ({
                        ...prev,
                        representative: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Teléfono / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={billingForm.phone}
                    onChange={(e) =>
                      setBillingForm((prev) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Tipo
                  </label>
                  <select
                    value={billingForm.category}
                    onChange={(e) =>
                      setBillingForm((prev) => ({
                        ...prev,
                        category: e.target.value as BillingRecord["category"],
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="Consulta">Consulta</option>
                    <option value="Otro Servicio">Otro Servicio</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Estado
                  </label>
                  <select
                    value={billingForm.status}
                    onChange={(e) =>
                      setBillingForm((prev) => ({
                        ...prev,
                        status: e.target.value as BillingRecord["status"],
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="Pagado">Pagado</option>
                    <option value="Presupuesto">Presupuesto</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Concepto
                </label>
                <input
                  type="text"
                  value={billingForm.concept}
                  onChange={(e) =>
                    setBillingForm((prev) => ({
                      ...prev,
                      concept: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Monto USD ($)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={billingForm.amountUsd}
                    onChange={(e) =>
                      setBillingForm((prev) => ({
                        ...prev,
                        amountUsd: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Método
                  </label>
                  <select
                    value={billingForm.method}
                    onChange={(e) =>
                      setBillingForm((prev) => ({
                        ...prev,
                        method: e.target.value as BillingRecord["method"],
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="Pago Móvil">Pago Móvil</option>
                    <option value="Zelle">Zelle</option>
                    <option value="Efectivo USD">Efectivo USD</option>
                    <option value="Pendiente">Pendiente</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Referencia
                  </label>
                  <input
                    type="text"
                    value={billingForm.reference}
                    onChange={(e) =>
                      setBillingForm((prev) => ({
                        ...prev,
                        reference: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nota de seguimiento
                </label>
                <input
                  type="text"
                  value={billingForm.followUpNote}
                  onChange={(e) =>
                    setBillingForm((prev) => ({
                      ...prev,
                      followUpNote: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBillingModalOpen(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-white"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {receiptBilling && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden p-6 space-y-4 text-xs">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600">
                  Comprobante de Caja
                </span>
                <h3 className="text-base font-bold">
                  {selectedClient?.clientName || "Clínica Pediátrica"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Código: {receiptBilling.id} · Fecha: {receiptBilling.date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptBilling(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1.5">
              <div>
                <strong>Paciente:</strong> {receiptBilling.patientName} (
                {receiptBilling.patientId})
              </div>
              <div>
                <strong>Representante:</strong> {receiptBilling.representative}
              </div>
              <div>
                <strong>Concepto:</strong> {receiptBilling.concept}
              </div>
              <div>
                <strong>Método:</strong> {receiptBilling.method} ·{" "}
                <strong>Ref.:</strong> {receiptBilling.reference}
              </div>
              <div>
                <strong>Estado:</strong> {receiptBilling.status}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between">
              <span className="font-semibold">Total:</span>
              <div className="text-right">
                <div className="text-base font-extrabold text-emerald-700">
                  ${receiptBilling.amountUsd.toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-500">
                  Bs. {formatBs(receiptBilling.amountUsd)}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-xl border border-slate-300 px-3.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
              >
                Imprimir
              </button>
              <button
                type="button"
                onClick={() => setReceiptBilling(null)}
                className="rounded-xl bg-slate-900 px-4 py-1.5 font-semibold text-white"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {inventoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden my-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold">
                {editingInventoryId
                  ? `Editar Ítem · ${editingInventoryId}`
                  : "Nuevo Ítem de Inventario"}
              </h3>
              <button
                type="button"
                onClick={() => setInventoryModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleSaveInventoryItem}
              className="p-6 space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nombre de Vacuna o Insumo
                </label>
                <input
                  type="text"
                  value={inventoryForm.name}
                  onChange={(e) =>
                    setInventoryForm((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Categoría
                  </label>
                  <select
                    value={inventoryForm.category}
                    onChange={(e) =>
                      setInventoryForm((prev) => ({
                        ...prev,
                        category: e.target
                          .value as InventoryItemRecord["category"],
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="Biológicos / Vacunas">
                      Biológicos / Vacunas
                    </option>
                    <option value="Descartables">Descartables</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Lote
                  </label>
                  <input
                    type="text"
                    value={inventoryForm.lot}
                    onChange={(e) =>
                      setInventoryForm((prev) => ({
                        ...prev,
                        lot: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Stock Inicial
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={inventoryForm.initialStock}
                    onChange={(e) =>
                      setInventoryForm((prev) => ({
                        ...prev,
                        initialStock: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Entradas
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={inventoryForm.inQty}
                    onChange={(e) =>
                      setInventoryForm((prev) => ({
                        ...prev,
                        inQty: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Salidas
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={inventoryForm.outQty}
                    onChange={(e) =>
                      setInventoryForm((prev) => ({
                        ...prev,
                        outQty: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Stock Mín.
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={inventoryForm.minStock}
                    onChange={(e) =>
                      setInventoryForm((prev) => ({
                        ...prev,
                        minStock: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Vencimiento
                  </label>
                  <input
                    type="text"
                    value={inventoryForm.expiryDate}
                    onChange={(e) =>
                      setInventoryForm((prev) => ({
                        ...prev,
                        expiryDate: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Costo USD ($)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={inventoryForm.costUsd}
                    onChange={(e) =>
                      setInventoryForm((prev) => ({
                        ...prev,
                        costUsd: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Precio Venta ($)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={inventoryForm.salePriceUsd}
                    onChange={(e) =>
                      setInventoryForm((prev) => ({
                        ...prev,
                        salePriceUsd: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInventoryModalOpen(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-white"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ClinicalDocumentsModal
        open={docsModalOpen}
        onClose={() => setDocsModalOpen(false)}
        patients={patientOptions}
        consultations={consultationOptions}
        doctors={doctorOptions}
        defaultDoctor={clientSession?.userName || doctorOptions[0]}
        clinicHeader={{
          clinicName: selectedClient?.clientName || "Clínica Pediátrica San Diego",
          specialty:
            selectedClient?.specialty || "Pediatría Médica y Puericultura",
          mpps: selectedClient?.mppsCode || "MPPS: 98.412 · CM: 14.205",
          addressPhone:
            selectedClient?.address ||
            "Valencia, Edo. Carabobo · Tel: (0412) 000-0000",
          logoUrl: selectedClient?.logoUrl || "",
        }}
        onSaveDocument={handleSaveClinicalDoc}
        initialDocType={docsInitialType}
        initialPatientId={docsInitialPatientId}
        initialConsultationId={docsInitialConsultationId}
        initialDiagnosisText={docsInitialDiagnosisText}
        initialWeightKg={docsInitialWeightKg}
        initialContentText={docsInitialContentText}
      />
    
      {showOwnPasswordBox && !isOwner && selectedClient && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setShowOwnPasswordBox(false)}
        >
          <div
            style={{ backgroundColor: theme.surfaceBg }}
            className={`w-full max-w-md rounded-2xl border ${theme.borderClass} p-5 shadow-xl space-y-4`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-200/70 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-600">
                  Seguridad de Cuenta
                </p>
                <h3 className="text-base font-bold">Cambiar mi contraseña</h3>
                <p className={`text-xs ${theme.textMuted}`}>
                  @{clientSession?.username || selectedClient.users[0]?.username || "usuario"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOwnPasswordBox(false)}
                className={`rounded-lg border ${theme.borderClass} px-2.5 py-1 text-xs font-semibold`}
              >
                Cerrar
              </button>
            </div>

            <form onSubmit={handleChangeOwnPassword} className="space-y-3 text-xs">
              <div>
                <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                  Contraseña actual
                </label>
                <input
                  type="password"
                  value={ownOldPassword}
                  onChange={(e) => setOwnOldPassword(e.target.value)}
                  className={inputBaseClass}
                  required
                />
              </div>
              <div>
                <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                  Nueva contraseña (mín. 4 caracteres)
                </label>
                <input
                  type="password"
                  value={ownNewPassword}
                  onChange={(e) => setOwnNewPassword(e.target.value)}
                  className={inputBaseClass}
                  required
                />
              </div>
              <div>
                <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                  Confirmar nueva contraseña
                </label>
                <input
                  type="password"
                  value={ownConfirmPassword}
                  onChange={(e) => setOwnConfirmPassword(e.target.value)}
                  className={inputBaseClass}
                  required
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowOwnPasswordBox(false)}
                  className={`rounded-xl border ${theme.borderClass} px-3.5 py-2 font-semibold`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-4 py-2 font-bold text-white"
                >
                  Guardar clave
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {inspectingUser && selectedClient && (() => {
        const currentUsr =
          selectedClient.users.find((item) => item.id === inspectingUser.id) ||
          inspectingUser;
        const canEditUser = canManageClientUsers;
        const knownRoles = [
          "Médico",
          "Médico Pediatra",
          "Recepción",
          "Enfermería",
          "Administrador Cliente",
          "Administrador Clínica",
          "Dirección Médica",
        ];
        const roleOptions = knownRoles.includes(userEditRole)
          ? knownRoles
          : [userEditRole, ...knownRoles];

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            onClick={() => setInspectingUser(null)}
          >
            <div
              style={{ backgroundColor: theme.surfaceBg }}
              className={`w-full max-w-lg rounded-2xl border ${theme.borderClass} p-5 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2 border-b border-slate-200/70 pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sky-600">
                    Ver / Editar Usuario y Permisos
                  </p>
                  <h3 className="text-base font-bold">{currentUsr.name}</h3>
                  <p className={`text-xs ${theme.textMuted}`}>
                    @{currentUsr.username} · {selectedClient.clientName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectingUser(null)}
                  className={`rounded-lg border ${theme.borderClass} px-2.5 py-1 text-xs font-semibold`}
                >
                  Cerrar
                </button>
              </div>

              <form onSubmit={handleSaveEditedUser} className="space-y-3 text-xs">
                <div>
                  <label className={`block font-medium mb-1 ${theme.textMuted}`}>
                    Nombre Completo
                  </label>
                  <input
                    type="text"
                    value={userEditName}
                    onChange={(e) => setUserEditName(e.target.value)}
                    className={inputBaseClass}
                    disabled={!canEditUser}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      className={`block font-medium mb-1 ${theme.textMuted}`}
                    >
                      Rol
                    </label>
                    <select
                      value={userEditRole}
                      onChange={(e) => setUserEditRole(e.target.value)}
                      className={inputBaseClass}
                      disabled={!canEditUser}
                    >
                      {roleOptions.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      className={`block font-medium mb-1 ${theme.textMuted}`}
                    >
                      Estado
                    </label>
                    <select
                      value={userEditActive ? "Activo" : "Inactivo"}
                      onChange={(e) =>
                        setUserEditActive(e.target.value === "Activo")
                      }
                      className={inputBaseClass}
                      disabled={!canEditUser}
                    >
                      <option value="Activo">Activo</option>
                      <option value="Inactivo">Inactivo</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      className={`block font-medium mb-1 ${theme.textMuted}`}
                    >
                      Especialidad
                    </label>
                    <input
                      type="text"
                      value={userEditSpecialty}
                      onChange={(e) => setUserEditSpecialty(e.target.value)}
                      placeholder="Ej. Pediatría y Puericultura"
                      className={inputBaseClass}
                      disabled={!canEditUser}
                    />
                  </div>
                  <div>
                    <label
                      className={`block font-medium mb-1 ${theme.textMuted}`}
                    >
                      Código MPPS
                    </label>
                    <input
                      type="text"
                      value={userEditMpps}
                      onChange={(e) => setUserEditMpps(e.target.value)}
                      placeholder="Ej. MPPS: 98.412"
                      className={inputBaseClass}
                      disabled={!canEditUser}
                    />
                  </div>
                </div>

                <div className={`pt-2 border-t ${theme.borderClass} space-y-2`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-semibold ${theme.textMuted}`}>
                      Permisos Asignados
                    </span>
                    {canEditUser && (
                      <button
                        type="button"
                        onClick={() =>
                          setUserEditPermissions(
                            getPermissionsForRole(userEditRole)
                          )
                        }
                        className="text-[11px] font-semibold text-sky-600 hover:underline"
                      >
                        Restablecer según rol
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PERMISSION_OPTIONS_LIST.map((perm) => {
                      const active = Boolean(userEditPermissions[perm.key]);
                      return (
                        <label
                          key={perm.key}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            active
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-slate-200 bg-slate-50 text-slate-500"
                          } ${!canEditUser ? "cursor-default" : "cursor-pointer hover:opacity-90"}`}
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={active}
                              disabled={!canEditUser}
                              onChange={(e) =>
                                setUserEditPermissions((prev) => ({
                                  ...prev,
                                  [perm.key]: e.target.checked,
                                }))
                              }
                              className="rounded border-slate-300"
                            />
                            <span>{perm.label}</span>
                          </span>
                          <span>{active ? "✓" : "✕"}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/70 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectingUser(null)}
                    className={`rounded-xl border ${theme.borderClass} px-3.5 py-2 font-semibold`}
                  >
                    Cancelar
                  </button>
                  {canEditUser && (
                    <button
                      type="submit"
                      disabled={savingUserEdit}
                      style={{ backgroundColor: theme.accentHex }}
                      className="rounded-xl px-4 py-2 font-bold text-white hover:opacity-95 disabled:opacity-60"
                    >
                      {savingUserEdit ? "Guardando..." : "Guardar Cambios"}
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        );
      })()}
</div>
  );
}
