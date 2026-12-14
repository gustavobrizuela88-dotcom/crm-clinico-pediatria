import {
  BillingRecord,
  ClinicalDocumentType,
  ClinicalNavItem,
  ConsultationOption,
  InventoryItemRecord,
  OwnerCashMovement,
  PatientSummaryOption,
  PediatricDrugPreset,
  SaasClientAccount,
  SaasModuleSpec,
  ServiceCostItem,
  ThemePreset,
  ThemePresetId,
  VaccineCatalogItem,
} from "./types";

export const DEFAULT_SPREADSHEET_ID =
  "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0";

export const DEFAULT_BCV_RATE = 48.5;

export function parseNumericValue(raw: string | number | undefined | null): number {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
  const str = String(raw || "")
    .replace(/[$Bs.\s]/gi, "")
    .replace(/,/g, ".")
    .trim();
  const num = parseFloat(str);
  return Number.isFinite(num) ? num : 0;
}

export function formatBs(usdAmount: number, bcvRate = DEFAULT_BCV_RATE): string {
  return (usdAmount * bcvRate).toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatBcvRate(bcvRate = DEFAULT_BCV_RATE): string {
  return bcvRate.toLocaleString("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const EDITABLE_MODULES = new Set([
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

export const DELETABLE_MODULES = new Set([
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

export const DEFAULT_MODULE_FIELDS: Record<string, string[]> = {
  Agenda: [
    "ID Cita",
    "Fecha Cita",
    "Hora Inicio",
    "ID Paciente",
    "Nombre Paciente",
    "Representante",
    "Teléfono WhatsApp",
    "Motivo / Tipo Cita",
    "Médico Asignado",
    "Estado Cita",
    "Recordatorio WhatsApp",
    "Estado Sync Calendar",
  ],
  Pacientes: [
    "ID Paciente",
    "Nombres y Apellidos (Niño/a)",
    "Fecha de Nacimiento",
    "Edad Exacta Dinámica",
    "Grupo Etario",
    "Sexo",
    "Grupo Sanguíneo",
    "Nombre del Representante",
    "Cédula Representante",
    "WhatsApp (584...)",
    "Correo Electrónico",
    "Dirección / Zona",
    "EG al Nacer (Sem)",
    "Peso / Talla al Nacer",
    "Parto / Apgar / Tamizaje",
    "ALERTA ALERGIAS / RIESGO",
    "Estado",
  ],
  Consultas: [
    "ID Consulta",
    "Fecha Consulta",
    "ID Paciente",
    "Nombre Paciente",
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
    "Dosis",
    "Fecha Aplicación",
    "Lote / Laboratorio",
    "Fecha Próxima Dosis",
    "Estado Inmunización",
    "Alerta WhatsApp Vacuna",
  ],
  "Farmacia y Órdenes": [
    "ID Orden",
    "ID Consulta",
    "Fecha Emisión",
    "ID Paciente",
    "Nombre Paciente",
    "Peso Actual (kg)",
    "Diagnóstico",
    "Tipo de Documento",
    "Medicamentos / Solicitudes",
    "Posología / Indicaciones",
    "Observaciones / Reposo",
    "Médico Emisor",
    "Estado",
  ],
  "Presupuestos y Caja": [
    "ID Cobro",
    "Fecha",
    "ID Paciente",
    "Nombre Paciente",
    "Representante",
    "Concepto / Servicio",
    "Monto USD ($)",
    "Tasa BCV",
    "Monto Bs.",
    "Método de Pago",
    "Referencia / Comprobante",
    "Estado de Pago",
    "Seguimiento / Probabilidad",
  ],
  "Inventario Vacunas e Insumos": [
    "Código",
    "Producto / Vacuna / Insumo",
    "Categoría",
    "Lote",
    "Fecha Vencimiento",
    "Stock Inicial",
    "Entradas",
    "Salidas",
    "Stock Actual",
    "Stock Mínimo",
    "Estado Stock",
    "Costo Unitario USD",
    "Precio Venta USD",
  ],
  Médicos: [
    "ID Médico",
    "Nombre Completo y Título",
    "Especialidad / Subespecialidad",
    "N° MPPS",
    "N° Colegio de Médicos",
    "Consultorio / Sede",
    "Tarifa Consulta (USD)",
    "Enlace Firma/Sello Digital",
  ],
  CIE10: ["Código CIE-10", "Descripción Clínica", "Categoría"],
};

export const INITIAL_PATIENTS: PatientSummaryOption[] = [
  {
    id: "PAC-001",
    name: "Camila Sofía Mendoza Ramos",
    cedula: "V-34.812.901",
    birthDate: "06/10/2026",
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
    weightKg: "8.8",
    heightCm: "71.5",
    headCircCm: "44.5",
    lastDiagnosis:
      "Z00.1 - Control de salud de rutina del niño (Puericultura / Niño Sano)",
    status: "Activo",
  },
  {
    id: "PAC-002",
    name: "Santiago Andrés Colmenares Ruiz",
    cedula: "V-33.409.118",
    birthDate: "13/12/2019",
    age: "7a 0m 0d",
    ageGroup: "Escolar",
    sex: "Masculino",
    bloodGroup: "A+",
    representative: "Carlos Colmenares",
    representativeIdDoc: "V-16.782.345",
    phone: "4124419120",
    email: "carlos.colmenares@gmail.com",
    address: "Las Mercedes, Caracas",
    gestationalAge: "38 sem",
    birthAnthropometry: "3.450 kg / 51 cm",
    birthApgarScreening: "Cesárea / Apgar 8-9 / Tamizaje Normal",
    allergies: "ALERGIA A PENICILINA (Exantema severo)",
    weightKg: "16.2",
    heightCm: "102.0",
    headCircCm: "50.0",
    lastDiagnosis: "J00 - Rinofaringitis aguda (Resfriado común)",
    status: "Activo",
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
];

export const patientToRecordRow = (p: PatientSummaryOption): Record<string, string> => ({
  "ID Paciente": p.id,
  "Nombres y Apellidos (Niño/a)": p.name,
  "Fecha de Nacimiento": p.birthDate,
  "Edad Exacta Dinámica": p.age,
  "Grupo Etario": p.ageGroup,
  Sexo: p.sex,
  "Grupo Sanguíneo": p.bloodGroup,
  "Nombre del Representante": p.representative,
  "Cédula Representante": p.representativeIdDoc,
  "WhatsApp (584...)": p.phone,
  "Correo Electrónico": p.email,
  "Dirección / Zona": p.address,
  "EG al Nacer (Sem)": p.gestationalAge,
  "Peso / Talla al Nacer": p.birthAnthropometry,
  "Parto / Apgar / Tamizaje": p.birthApgarScreening,
  "ALERTA ALERGIAS / RIESGO": p.allergies,
  Estado: p.status,
  ...(p.extraFields || {}),
});

export const INITIAL_CONSULTATIONS: ConsultationOption[] = [
  {
    id: "CON-001",
    patientId: "PAC-001",
    patientName: "Camila Sofía Mendoza Ramos",
    date: "12/06/2026",
    cie10: "Z00.1",
    diagnosis: "Control de salud de rutina del niño (Puericultura / Niño Sano)",
    weightKg: "8.8",
    heightCm: "71.5",
    headCircCm: "44.5",
    vitals: "36.6 °C / 110 lpm / 28 rpm / 99%",
    anamnesis:
      "Control rutinario de puericultura de los 9 meses. Adecuada progresión alimentaria.",
    physicalExam:
      "Normocéfalo, fontanela anterior normotensa. Cardiopulmonar rítmico sin soplos. Abdomen blando depresible.",
    plan: "Mantener alimentación variada rica en hierro. Vitamina D3 400 UI/día. Estimulación del lenguaje y gateo.",
    nextControl: "04/01/2027",
    doctor: "Dr. Gustavo Brizuela (Pediatra Puericultor)",
  },
  {
    id: "CON-002",
    patientId: "PAC-002",
    patientName: "Santiago Andrés Colmenares Ruiz",
    date: "11/12/2026",
    cie10: "J00",
    diagnosis: "Rinofaringitis aguda (Resfriado común)",
    weightKg: "16.2",
    heightCm: "102.0",
    headCircCm: "50.0",
    vitals: "38.4 °C / 105 lpm / 22 rpm / 98%",
    anamnesis:
      "Fiebre de 48h de evolución (38.5°C), odinofagia moderada y rinorrea serosa.",
    physicalExam:
      "Mucosa nasal congestiva, hipertrofia amigdalina bilateral Grado II eritematosa sin placas. Otoscopia normal.",
    plan: "Lavados nasales con solución fisiológica c/6h. Paracetamol 120mg/5ml: 10ml c/6h por fiebre. ¡Alérgico a Penicilina!",
    nextControl: "15/12/2026",
    doctor: "Dr. Gustavo Brizuela (Pediatra Puericultor)",
  },
];

export const INITIAL_SEED_RECORDS: Record<string, Record<string, string>[]> = {
  Agenda: [
    {
      "ID Cita": "CIT-001",
      "Fecha Cita": "13/12/2026",
      "Hora Inicio": "09:00 AM",
      "ID Paciente": "PAC-001",
      "Nombre Paciente": "Camila Sofía Mendoza Ramos",
      Representante: "María Elena Ramos",
      "Teléfono WhatsApp": "584243191347",
      "Motivo / Tipo Cita": "Control Niño Sano / Puericultura",
      "Médico Asignado": "Dr. Gustavo Brizuela (Pediatra Puericultor)",
      "Estado Cita": "Confirmada",
      "Recordatorio WhatsApp": "Pendiente",
      "Estado Sync Calendar": "Sincronizado",
    },
    {
      "ID Cita": "CIT-002",
      "Fecha Cita": "13/12/2026",
      "Hora Inicio": "10:15 AM",
      "ID Paciente": "PAC-002",
      "Nombre Paciente": "Santiago Andrés Colmenares Ruiz",
      Representante: "Carlos Colmenares",
      "Teléfono WhatsApp": "4124419120",
      "Motivo / Tipo Cita": "Control Niño Sano",
      "Médico Asignado": "Dr. Gustavo Brizuela (Pediatra Puericultor)",
      "Estado Cita": "En Espera",
      "Recordatorio WhatsApp": "💬 WA",
      "Estado Sync Calendar": "📅 Calendar",
    },
  ],
  Pacientes: INITIAL_PATIENTS.map(patientToRecordRow),
  Consultas: INITIAL_CONSULTATIONS.map((c) => ({
    "ID Consulta": c.id,
    "Fecha Consulta": c.date || "12/12/2026",
    "ID Paciente": c.patientId || "",
    "Nombre Paciente": c.patientName || "",
    "Edad en Consulta": c.patientId === "PAC-001" ? "9 meses" : "4 años",
    "Tipo de Consulta":
      c.cie10 === "Z00.1"
        ? "Control Niño Sano / Puericultura"
        : "Consulta Patológica / Urgencia",
    "Médico Tratante": c.doctor || "Dr. Gustavo Brizuela",
    "Peso (kg)": c.weightKg || "",
    "Talla (cm)": c.heightCm || "",
    "Perímetro Cefálico (cm)": c.headCircCm || "",
    "IMC Automático": c.patientId === "PAC-001" ? "17.21" : "15.57",
    "Signos Vitales (T°/FC/FR/SatO2)": c.vitals || "",
    "Tipo de Alimentación":
      c.patientId === "PAC-001"
        ? "Lactancia Materna + AC (BLW)"
        : "Dieta completa familiar",
    "Hitos Desarrollo Psicomotor":
      c.patientId === "PAC-001"
        ? "Sedestación estable, gateo activo"
        : "Desarrollo acorde a edad preescolar",
    "Estado Nutricional (OMS)": "Eutrófico",
    "Motivo y Anamnesis": c.anamnesis || "",
    "Examen Físico por Sistemas": c.physicalExam || "",
    "Código CIE-10": c.cie10 || "",
    "Diagnóstico CIE-10": c.diagnosis || "",
    "Plan Terapéutico e Indicaciones": c.plan || "",
    "Próximo Control": c.nextControl || "",
    Estado: "Atendida",
  })),
  Vacunación: [
    {
      "ID Vacuna": "VAC-001",
      "ID Paciente": "PAC-001",
      "Nombre Paciente": "Camila Sofía Mendoza Ramos",
      Representante: "María Elena Ramos",
      Teléfono: "584243191347",
      "Vacuna (PAI / SVPP)": "Pentavalente (DTP-HepB-Hib)",
      Dosis: "3ra Dosis",
      "Fecha Aplicación": "14/10/2026",
      "Lote / Laboratorio": "Lote P-8821 / Sanofi",
      "Fecha Próxima Dosis": "11/02/2027",
      "Estado Inmunización": "Programada",
      "Alerta WhatsApp Vacuna": "Al día",
    },
    {
      "ID Vacuna": "VAC-002",
      "ID Paciente": "PAC-002",
      "Nombre Paciente": "Santiago Andrés Colmenares Ruiz",
      Representante: "Carlos Colmenares",
      Teléfono: "4124419120",
      "Vacuna (PAI / SVPP)": "SRP (Sarampión, Rubéola, Parotiditis)",
      Dosis: "1er Refuerzo (4 años)",
      "Fecha Aplicación": "14/09/2026",
      "Lote / Laboratorio": "Lote SRP-401 / GSK",
      "Fecha Próxima Dosis": "28/11/2026",
      "Estado Inmunización": "Vencida / Atrasada",
      "Alerta WhatsApp Vacuna": "⚠️ Enviar Recordatorio",
    },
  ],
  "Farmacia y Órdenes": [
    {
      "ID Orden": "ORD-001",
      "ID Consulta": "CON-002",
      "Fecha Emisión": "12/07/2026",
      "ID Paciente": "PAC-002",
      "Nombre Paciente": "Santiago Andrés Colmenares Ruiz",
      "Peso Actual (kg)": "16.2",
      Diagnóstico: "J00 - Rinofaringitis aguda (Resfriado común)",
      "Tipo de Documento": "Récipe Médico",
      "Medicamentos / Solicitudes":
        "Paracetamol (Acetaminofén) jarabe 120mg/5ml + Solución salina nasal 0.9%",
      "Posología / Indicaciones":
        "Tomar 10 ml vía oral cada 6 horas si fiebre > 38.0°C.",
      "Observaciones / Reposo": "Reposo escolar 72 horas. Alérgico a Penicilina.",
      "Médico Emisor": "Dr. Gustavo Brizuela",
      Estado: "Emitido",
    },
  ],
  Médicos: [
    {
      "ID Médico": "MED-001",
      "Nombre Completo y Título": "Dr. Gustavo Brizuela (Pediatra Puericultor)",
      "Especialidad / Subespecialidad": "Pediatría General y Puericultura",
      "N° MPPS": "MPPS 104521",
      "N° Colegio de Médicos": "CMDLT 8452",
      "Consultorio / Sede": "Consultorio 3B - Torre Médica Caracas",
      "Tarifa Consulta (USD)": "50.00",
      "Enlace Firma/Sello Digital": "",
    },
    {
      "ID Médico": "MED-002",
      "Nombre Completo y Título": "Dra. Ana Karina Silva (Pediatra Neumonólogo)",
      "Especialidad / Subespecialidad": "Pediatría y Neumonología Infantil",
      "N° MPPS": "MPPS 112340",
      "N° Colegio de Médicos": "CMDLT 9104",
      "Consultorio / Sede": "Consultorio 4A - Centro Clínico del Este",
      "Tarifa Consulta (USD)": "60.00",
      "Enlace Firma/Sello Digital": "",
    },
  ],
  CIE10: [
    {
      "Código CIE-10": "Z00.1",
      "Descripción Clínica":
        "Control de salud de rutina del niño (Puericultura / Niño Sano)",
      Categoría: "Puericultura y Salud Preventiva",
    },
    {
      "Código CIE-10": "J00",
      "Descripción Clínica": "Rinofaringitis aguda (Resfriado común)",
      Categoría: "Respiratorio",
    },
    {
      "Código CIE-10": "J02.9",
      "Descripción Clínica": "Faringitis aguda, no especificada",
      Categoría: "Respiratorio",
    },
  ],
};

export const VACCINE_CATALOG: VaccineCatalogItem[] = [
  {
    id: "VAC-PENT",
    name: "Pentavalente (DTP-HepB-Hib)",
    priceUsd: 45,
    lot: "L-PENT-204",
    nextDoseInterval: "60 días",
    defaultDose: "1ra Dosis",
  },
  {
    id: "VAC-NEUM",
    name: "Neumococo Conjugada (13V)",
    priceUsd: 85,
    lot: "L-NEUM-881",
    nextDoseInterval: "60 días",
    defaultDose: "1ra Dosis",
  },
  {
    id: "VAC-ROTA",
    name: "Rotavirus Monovalente",
    priceUsd: 50,
    lot: "L-ROTA-774",
    nextDoseInterval: "60 días",
    defaultDose: "1ra Dosis",
  },
  {
    id: "VAC-SRP",
    name: "SRP (Sarampión, Rubéola, Parotiditis)",
    priceUsd: 40,
    lot: "L-SRP-4402",
    nextDoseInterval: "180 días",
    defaultDose: "1ra Dosis",
  },
  {
    id: "VAC-INF",
    name: "Influenza Pediátrica Tetravalente",
    priceUsd: 35,
    lot: "L-INF-2026",
    nextDoseInterval: "30 días",
    defaultDose: "Dosis Anual",
  },
  {
    id: "VAC-HEPA",
    name: "Hepatitis A Pediátrica (Havrix)",
    priceUsd: 55,
    lot: "L-HEPA-302",
    nextDoseInterval: "180 días",
    defaultDose: "1ra Dosis",
  },
  {
    id: "VAC-VARI",
    name: "Varicela (Varivax)",
    priceUsd: 65,
    lot: "L-VARI-115",
    nextDoseInterval: "90 días",
    defaultDose: "1ra Dosis",
  },
];

export const INITIAL_SERVICE_COSTS: ServiceCostItem[] = [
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

export const INITIAL_BILLING_RECORDS: BillingRecord[] = [
  {
    id: "COB-001",
    date: "13/12/2026",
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
    followUpNote: "Cobrado en consulta presencial",
  },
  {
    id: "COB-002",
    date: "13/12/2026",
    patientId: "PAC-002",
    patientName: "Santiago Andrés Colmenares Ruiz",
    representative: "Carlos Colmenares",
    phone: "4124419120",
    category: "Consulta",
    concept: "Consulta Patológica Urgencia",
    amountUsd: 60,
    method: "Zelle",
    reference: "ZL-774019",
    status: "Pagado",
    followUpNote: "Cobrado en consulta presencial",
  },
  {
    id: "COB-004",
    date: "13/12/2026",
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

export const INITIAL_INVENTORY_ITEMS: InventoryItemRecord[] = [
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
];

export const THEME_PRESETS: Record<ThemePresetId, ThemePreset> = {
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

export const ALL_CLINICAL_TABS = [
  "Agenda",
  "Pacientes",
  "Consultas",
  "Vacunación",
  "Farmacia y Órdenes",
  "Presupuestos y Caja",
  "Inventario Vacunas e Insumos",
  "Médicos",
  "CIE10",
  "Configuracion",
];

export const DEFAULT_SAAS_MODULES: SaasModuleSpec[] = [
  {
    id: "MOD-1",
    name: "Módulo Esencial Clínico",
    priceUsd: 25,
    maxUsers: 2,
    summary:
      "Base operativa para consultorio individual: agenda, expediente de pacientes y consultas básicas.",
    dataAndPermissions:
      "Lectura y escritura operativa para hasta 2 usuarios.",
    includedTabs: ["Agenda", "Pacientes", "Consultas", "CIE10", "Configuracion"],
    active: true,
  },
  {
    id: "MOD-2",
    name: "Módulo Pediátrico Integral",
    priceUsd: 45,
    maxUsers: 3,
    summary:
      "Gestión pediátrica completa: consultas, vacunación PAI/SVPP, órdenes/PDF y control de caja.",
    dataAndPermissions:
      "Historial clínico, vacunación, órdenes PDF y presupuestos/caja para hasta 3 usuarios.",
    includedTabs: [
      "Agenda",
      "Pacientes",
      "Consultas",
      "Vacunación",
      "Farmacia y Órdenes",
      "Presupuestos y Caja",
      "CIE10",
      "Configuracion",
    ],
    active: true,
  },
  {
    id: "MOD-3",
    name: "Módulo 3 - Clínica Multi-Médico",
    priceUsd: 75,
    maxUsers: 5,
    summary:
      "Suite completa con inventario de vacunas e insumos, directorio médico multi-especialista y hasta 5 usuarios.",
    dataAndPermissions:
      "Operación completa con inventario, múltiples médicos, órdenes PDF y administración total.",
    includedTabs: ALL_CLINICAL_TABS,
    active: true,
  },
];

export const INITIAL_SAAS_CLIENTS: SaasClientAccount[] = [
  {
    id: "CLI-001",
    clientName: "Clínica del Niño Sano",
    ownerName: "Dra. Vanessa Rojas",
    email: "rojassudanivanessa@gmail.com",
    accessPassword: "Rcb2025*",
    spreadsheetId: DEFAULT_SPREADSHEET_ID,
    planName: "Módulo 3 - Clínica Multi-Médico",
    moduleId: "MOD-3",
    monthlyPriceUsd: 45,
    status: "Activo",
    dueDate: "10/01/2027",
    moduleIds: ["MOD-1", "MOD-2", "MOD-3"],
    userLimit: 5,
    users: [
      {
        id: "USR-101",
        name: "Dra. Vanessa Rojas",
        username: "vrojas.admin",
        roleLabel: "Administrador Clínica",
        active: true,
      },
      {
        id: "USR-102",
        name: "Dr. Gustavo Brizuela",
        username: "gbrizuela.pediatra",
        roleLabel: "Médico Pediatra",
        active: true,
      },
    ],
    notes: "Cuenta conectada a Google Sheets principal.",
  },
];

export const INITIAL_OWNER_CASH_MOVEMENTS: OwnerCashMovement[] = [
  {
    id: "FIN-001",
    date: "10/12/2026",
    type: "Entrada",
    category: "Suscripción Mensual SaaS",
    counterparty: "Clínica del Niño Sano",
    clientId: "CLI-001",
    concept: "Mensualidad Módulo 3 - Clínica Multi-Médico (Diciembre 2026)",
    amountUsd: 45,
    bcvRate: DEFAULT_BCV_RATE,
    method: "Zelle",
    reference: "ZL-904122",
    status: "Recibido",
    notes: "Pago verificado del cliente principal.",
  },
  {
    id: "FIN-002",
    date: "11/12/2026",
    type: "Salida",
    category: "Infraestructura / Hosting",
    counterparty: "Vercel Inc.",
    concept: "Plan Hosting y Despliegue Cloud SaaS",
    amountUsd: 20,
    bcvRate: DEFAULT_BCV_RATE,
    method: "Tarjeta / Online",
    reference: "VCL-2026-12",
    status: "Pagado",
    notes: "Renovación mensual plataforma web.",
  },
  {
    id: "FIN-003",
    date: "12/12/2026",
    type: "Salida",
    category: "Dominio / Google Workspace",
    counterparty: "Google / Registrador Dominio",
    concept: "Reserva mensual dominio + APIs",
    amountUsd: 6,
    bcvRate: DEFAULT_BCV_RATE,
    method: "Tarjeta / Online",
    reference: "GWS-1206",
    status: "Pagado",
    notes: "Prorrateo mensual de dominio y servicios.",
  },
];

export const CLINICAL_NAV: ClinicalNavItem[] = [
  { name: "Agenda", subtitle: "Citas programadas, horarios y confirmación" },
  {
    name: "Pacientes",
    subtitle: "Expedientes completos, representantes y alertas",
  },
  {
    name: "Consultas",
    subtitle: "Evoluciones, antropometría, CIE-10 y emisión directa de órdenes PDF",
  },
  { name: "Vacunación", subtitle: "Inmunizaciones PAI/SVPP y refuerzos" },
  { name: "Farmacia y Órdenes", subtitle: "Récipes, exámenes, informes y PDF" },
  { name: "Presupuestos y Caja", subtitle: "Cobros, presupuestos y tasa BCV" },
  {
    name: "Inventario Vacunas e Insumos",
    subtitle: "Existencias, lotes e insumos",
  },
  { name: "Médicos", subtitle: "Equipo médico habilitado y credenciales" },
  { name: "CIE10", subtitle: "Catálogo de diagnósticos pediátricos" },
  {
    name: "Configuracion",
    subtitle: "Apariencia del CRM, cabecera médica, tasa BCV y conexión Sheets",
  },
];

export const MODAL_DOCUMENT_TYPES: ClinicalDocumentType[] = [
  "Récipe Médico",
  "Orden de Laboratorio",
  "Estudios / Eco / Rx",
  "Constancia Niño Sano",
  "Justificativo / Reposo",
  "Informe Médico",
];

export const MODAL_PEDIATRIC_DRUGS: PediatricDrugPreset[] = [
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
    id: "azitromicina",
    label: "Azitromicina Suspensión 200 mg / 5 mL",
    presentation: "Suspensión 200 mg / 5 mL",
    mgPerKgPerDay: 10,
    dosesPerDay: 1,
    mgPer5Ml: 200,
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

export const MODAL_LAB_ITEMS = [
  "Hematología Completa + Plaquetas",
  "Proteína C Reactiva (PCR) Cuantitativa",
  "Velocidad de Sedimentación Globular (VSG)",
  "Examen General de Orina (Uroanálisis)",
  "Urocultivo y Antibiograma",
  "Coproanálisis y Sangre Oculta",
  "Perfil Tiroideo (TSH, T4 Libre)",
  "Glicemia, Urea y Creatinina",
  "Hierro Sérico y Ferritina",
];

export const MODAL_IMAGING_ITEMS = [
  "Radiografía de Tórax (PA y Lateral Pediátrica)",
  "Radiografía de Cavum Faríngeo",
  "Radiografía de Senos Paranasales",
  "Radiografía de Pelvis / Caderas (Despistaje displasia)",
  "Eco Renal y Vías Urinarias",
  "Eco Abdominal Pediátrico",
  "Eco Transfontanelar",
];

export const MODAL_CIE10_OPTIONS = [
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

export function normalizeRole(raw: string | null | undefined): string {
  return (raw || "").trim().toLowerCase();
}

export function normalizeKey(str: string): string {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function isBannerHeaderName(header: string): boolean {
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

export function isBannerOrHeaderNoiseRow(row: Record<string, string>): boolean {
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
    "control de consultas, antropometría",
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

export function isValidPatientName(name: string): boolean {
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

export function badgeStyle(status: string): string {
  const s = status.trim().toLowerCase();
  if (
    s.includes("activo") ||
    s.includes("confirmada") ||
    s.includes("atendida") ||
    s.includes("complet") ||
    s.includes("pagad") ||
    s.includes("recibido") ||
    s.includes("disponible") ||
    s.includes("al día") ||
    s.includes("al dia") ||
    s.includes("habilitado") ||
    s.includes("emitido") ||
    s.includes("sincronizado") ||
    s.includes("entrada")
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
    s.includes("sospecha") ||
    s.includes("programada") ||
    s.includes("reprogramada")
  ) {
    return "bg-amber-50 text-amber-800 border-amber-200";
  }
  if (
    s.includes("vacun") ||
    s.includes("control") ||
    s.includes("puericultura") ||
    s.includes("récipe") ||
    s.includes("recipe") ||
    s.includes("laboratorio")
  ) {
    return "bg-sky-50 text-sky-700 border-sky-200";
  }
  return "bg-rose-50 text-rose-700 border-rose-200";
}

export function getRecordId(row: Record<string, string>, fallbackIdx: number): string {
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

export function pickField(row: Record<string, string>, candidates: string[]): string {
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

export function resolveCellValue(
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

export function normalizeSheetRow(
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

/**
 * Enriches a row ONLY with real matching patient details (phone, representative,
 * allergies, cedula) without injecting unrelated fake seed data from other records.
 */
export function enrichRowWithClientInfo(
  rawRow: Record<string, string>,
  patients: PatientSummaryOption[],
  tabName: string
): Record<string, string> {
  const row = normalizeSheetRow(rawRow, tabName);

  const pid = pickField(row, ["ID Paciente", "Paciente ID"]);
  const pname = pickField(row, [
    "Nombres y Apellidos (Niño/a)",
    "Nombre Paciente",
    "Paciente",
    "Nombre",
  ]).toLowerCase();

  const matchedPatient =
    patients.find(
      (p) =>
        (pid && p.id.toLowerCase() === pid.toLowerCase()) ||
        (pname && p.name.toLowerCase() === pname)
    ) || null;

  const merged: Record<string, string> = { ...row };

  if (matchedPatient) {
    if (!merged["ID Paciente"] && !pickField(merged, ["ID Paciente"])) {
      merged["ID Paciente"] = matchedPatient.id;
    }
    if (!pickField(merged, ["Representante", "Nombre del Representante"])) {
      merged["Representante"] = matchedPatient.representative;
    }
    if (
      !pickField(merged, [
        "Teléfono",
        "Teléfono WhatsApp",
        "WhatsApp (584...)",
      ])
    ) {
      merged["Teléfono"] = matchedPatient.phone;
    }
    if (!pickField(merged, ["Alergias", "ALERTA ALERGIAS / RIESGO"])) {
      merged["Alergias"] = matchedPatient.allergies;
    }
  }

  return merged;
}

export function formatClinicalSentence(raw: string): string {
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

export function escapeHtml(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function addDaysToDateStr(baseStr: string, daysToAdd: number): string {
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

export function computeNextDoseDate(
  appDateStr: string,
  intervalLabel: string
): string {
  const lower = intervalLabel.toLowerCase();
  if (lower.includes("180")) return addDaysToDateStr(appDateStr, 180);
  if (lower.includes("90")) return addDaysToDateStr(appDateStr, 90);
  if (lower.includes("30")) return addDaysToDateStr(appDateStr, 30);
  return addDaysToDateStr(appDateStr, 60);
}
