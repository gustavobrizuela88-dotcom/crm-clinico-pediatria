"use client";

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
      "Información permitida: agenda y ficha base de registro. Permisos: lectura y escritura operativa para hasta 2 usuarios sin administración de equipo.",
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
  },
];

const INITIAL_SAAS_CLIENTS: SaasClientAccount[] = [
  {
    id: "CTA-001",
    clientName: "CLÍNICA PEDIÁTRICA SAN JOSÉ",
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
      {
        id: "USR-103",
        name: "Dr. Gustavo Brizuela",
        username: "gbrizuela.pediatra",
        roleLabel: "Médico Pediatra",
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
        roleLabel: "Administrador Clínica",
        active: true,
      },
      {
        id: "USR-202",
        name: "Enf. Luisa Pérez",
        username: "lperez.vacunas",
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
const CLIENT_ID_STORAGE_KEY = "crm_active_client_id";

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

function normalizeRole(raw: string | null | undefined): string {
  return (raw || "").trim().toLowerCase();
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
    lower.startsWith("esquema de inmunización")
  );
}

function isBannerOrHeaderNoiseRow(row: Record<string, string>): boolean {
  const nonEmptyValues = Object.values(row)
    .map((v) => String(v ?? "").trim())
    .filter(Boolean);

  if (nonEmptyValues.length === 0) return true;

  const firstVal = nonEmptyValues[0].toLowerCase();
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
  ];

  if (
    nonEmptyValues.length <= 2 &&
    noisePrefixes.some((prefix) => firstVal.startsWith(prefix))
  ) {
    return true;
  }

  return false;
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

  const syncPatientAndConsultation = useCallback(
    (
      patientId: string,
      consultationIdOverride?: string,
      activeTypeOverride?: ClinicalDocumentType,
      forceOverwriteText = false
    ) => {
      const patient = patients.find((p) => p.id === patientId) || null;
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
          }) · WhatsApp: ${patient.phone || "—"}.`,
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
      patients,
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

    const targetPatientId = initialPatientId || patients[0]?.id || "";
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
    patients,
    syncPatientAndConsultation,
  ]);

  const currentPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || null,
    [patients, selectedPatientId]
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
            )}) para ${currentPatient.name} en Farmacia y Órdenes.`
          : `Orden "${typesToCreate[0]}" guardada para ${currentPatient.name} en Farmacia y Órdenes.`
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
    .header p { margin: 3px 0 0; font-size: ${
      isHalf ? "10px" : "11px"
    }; color: #cbd5e1; }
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
    <p>${escapeHtml(clinicHeader.specialty)} · ${escapeHtml(
      clinicHeader.mpps
    )}</p>
    <p>${escapeHtml(clinicHeader.addressPhone)}</p>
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

  const handleSendWhatsAppOrder = () => {
    const summaryLines = [
      `*${clinicHeader.clinicName}* — ${docType}`,
      `Paciente: ${currentPatient?.name || "—"} (${
        currentPatient?.id || "—"
      }) · Edad: ${currentPatient?.age || "—"}`,
      `Representante: ${currentPatient?.representative || "—"}`,
      `Diagnóstico: ${diagnosisField || "—"}`,
      `Alergias: ${allergiesText || "Sin alergias registradas"}`,
      `Detalle:\n${composedContentText || "Sin detalles adicionales."}`,
      `Médico: ${doctorName || "Médico Tratante"}`,
    ].join("\n");

    window.open(
      `https://wa.me/?text=${encodeURIComponent(summaryLines)}`,
      "_blank",
      "noopener,noreferrer"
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
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.id})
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
              onClick={handleSendWhatsAppOrder}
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
  const [role, setRole] = useState<string>("cliente");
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

  const [clinicalTab, setClinicalTab] = useState<string>("Pacientes");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [headers, setHeaders] = useState<string[]>(
    DEFAULT_MODULE_FIELDS.Pacientes
  );
  const [records, setRecords] = useState<Record<string, string>[]>(
    INITIAL_SEED_RECORDS.Pacientes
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
    sheetCacheRef.current = {};
    try {
      window.localStorage.setItem(SHEET_ID_STORAGE_KEY, clean);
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
      try {
        window.localStorage.setItem(CLIENT_ID_STORAGE_KEY, nextClientId);
      } catch {
        // Sin acceso a storage
      }
    },
    [clients]
  );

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
      const fallbackRows = INITIAL_SEED_RECORDS[tabName] || [];
      const currentPatients = patientOptionsRef.current;
      const currentDocs = savedDocumentsRef.current;

      if (
        tabName === "Configuracion" ||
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

      const activeSheetId =
        spreadsheetId.trim() ||
        selectedClient?.spreadsheetId ||
        DEFAULT_SPREADSHEET_ID;
      const cacheKey = `${activeSheetId}::${tabName}`;

      if (!forceRefresh && sheetCacheRef.current[cacheKey]) {
        const cached = sheetCacheRef.current[cacheKey];
        setHeaders(cached.headers);
        setRecords(
          tabName === "Farmacia y Órdenes" && localSavedRows.length > 0
            ? [
                ...localSavedRows,
                ...cached.records.filter(
                  (r, idx) =>
                    !localSavedRows.some(
                      (s) => getRecordId(s, 0) === getRecordId(r, idx)
                    )
                ),
              ]
            : cached.records
        );
        setLoadingSheet(false);
        setSheetError("");
        return;
      }

      const mergedFallback = [...localSavedRows, ...fallbackRows];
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

        const normalizedRecords = rawRecords.map((r) =>
          normalizeSheetRow(r, tabName)
        );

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
            nextPatientsList = normalizedRecords.map((r, i) => {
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

              const isCodeOnly = /^pac-\d+$/i.test(fullName);
              const resolvedName =
                fullName && !isCodeOnly ? fullName : baseFallback.name;

              return {
                id: pickField(r, ["ID Paciente", "ID"]) || baseFallback.id,
                name: resolvedName,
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
              };
            });
            setPatientOptions(nextPatientsList);
          }

          const enrichedRows = normalizedRecords.map((r, idx) =>
            enrichRowWithClientInfo(r, idx, nextPatientsList, tabName)
          );

          sheetCacheRef.current[cacheKey] = {
            headers: finalHeaders,
            records: enrichedRows,
          };

          const combined =
            tabName === "Farmacia y Órdenes" && localSavedRows.length > 0
              ? [
                  ...localSavedRows,
                  ...enrichedRows.filter(
                    (r, idx) =>
                      !localSavedRows.some(
                        (s) => getRecordId(s, 0) === getRecordId(r, idx)
                      )
                  ),
                ]
              : enrichedRows;
          setRecords(combined);

          if (tabName === "Consultas") {
            setConsultationOptions(
              normalizedRecords.map((r, i) => {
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
                const cleanName =
                  rawName && !/^pac-\d+$/i.test(rawName)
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
              })
            );
          }

          if (tabName === "Médicos") {
            const names = normalizedRecords
              .map((r) =>
                pickField(r, ["Médico", "Medico", "Nombre", "Nombre Completo"])
              )
              .filter(Boolean);
            if (names.length > 0) {
              setDoctorOptions(Array.from(new Set(names)));
            }
          }
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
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
    [spreadsheetId, selectedClient]
  );

  useEffect(() => {
    if (!roleReady || isOwner) return;
    const controller = new AbortController();
    void loadClinicalSheet(clinicalTab, controller.signal, false);
    return () => controller.abort();
  }, [roleReady, isOwner, clinicalTab, loadClinicalSheet]);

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
        const vacCol = editableColumns.find((c)
