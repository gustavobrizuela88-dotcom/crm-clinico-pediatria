"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  Syringe,
  Pill,
  FileText,
  Package,
  UserCheck,
  Search,
  Plus,
  Calendar,
  Phone,
  AlertCircle,
  CheckCircle2,
  Clock,
  DollarSign,
  TrendingUp,
  Printer,
  Share2,
  Trash2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ShieldCheck,
  Building2,
  Settings,
  Lock,
  Unlock,
  Check,
  Sparkles,
  Activity,
  HeartPulse,
  Baby,
  Thermometer,
  Weight,
  Ruler,
  ClipboardList,
  Receipt,
  CreditCard,
  AlertTriangle,
  RefreshCw,
  LogOut,
  Eye,
  EyeOff,
  Sliders,
  Layers,
  Award,
  ArrowUpRight,
  Menu,
  X,
  Mail,
  KeyRound,
  UserPlus,
  Shield,
  BadgeCheck,
  Palette,
} from "lucide-react";

// ============================================================================
// TIPOS DE DATOS - ARQUITECTURA SAAS MULTI-TENANT & CLÍNICA PEDIÁTRICA
// ============================================================================

type ModuloCodigo = "MOD-1" | "MOD-2" | "MOD-3";

type ThemeId = "zafiro" | "esmeralda" | "indigo" | "carbon";

interface ThemeConfig {
  id: ThemeId;
  nombre: string;
  descripcion: string;
  swatch: string;
  sidebarBg: string;
  sidebarBorder: string;
  sidebarText: string;
  sidebarMuted: string;
  sidebarHover: string;
  activeNavBg: string;
  activeNavText: string;
  activeNavIcon: string;
  activeNavIndicator: string;
  accentBg: string;
  accentHover: string;
  accentText: string;
  accentSoftBg: string;
  accentSoftBorder: string;
  accentRing: string;
}

const THEMES: Record<ThemeId, ThemeConfig> = {
  zafiro: {
    id: "zafiro",
    nombre: "Zafiro Clínico",
    descripcion: "Azul marino ejecutivo y acentos cian médicos",
    swatch: "#0284c7",
    sidebarBg: "bg-[#0B192C]",
    sidebarBorder: "border-slate-800",
    sidebarText: "text-slate-100",
    sidebarMuted: "text-slate-400",
    sidebarHover: "hover:bg-slate-800/70 hover:text-white",
    activeNavBg: "bg-sky-500/15",
    activeNavText: "text-sky-300",
    activeNavIcon: "text-sky-400",
    activeNavIndicator: "bg-sky-400",
    accentBg: "bg-sky-600",
    accentHover: "hover:bg-sky-700",
    accentText: "text-sky-600",
    accentSoftBg: "bg-sky-50",
    accentSoftBorder: "border-sky-200",
    accentRing: "focus:ring-sky-500",
  },
  esmeralda: {
    id: "esmeralda",
    nombre: "Esmeralda Pediátrico",
    descripcion: "Verde bosque sereno y detalles menta hospitalarios",
    swatch: "#059669",
    sidebarBg: "bg-[#06241B]",
    sidebarBorder: "border-emerald-900/70",
    sidebarText: "text-emerald-50",
    sidebarMuted: "text-emerald-300/70",
    sidebarHover: "hover:bg-emerald-900/50 hover:text-white",
    activeNavBg: "bg-emerald-500/20",
    activeNavText: "text-emerald-300",
    activeNavIcon: "text-emerald-400",
    activeNavIndicator: "bg-emerald-400",
    accentBg: "bg-emerald-600",
    accentHover: "hover:bg-emerald-700",
    accentText: "text-emerald-600",
    accentSoftBg: "bg-emerald-50",
    accentSoftBorder: "border-emerald-200",
    accentRing: "focus:ring-emerald-500",
  },
  indigo: {
    id: "indigo",
    nombre: "Índigo Moderno",
    descripcion: "Pizarra violeta contemporáneo de alta legibilidad",
    swatch: "#4f46e5",
    sidebarBg: "bg-[#14132B]",
    sidebarBorder: "border-indigo-950",
    sidebarText: "text-indigo-50",
    sidebarMuted: "text-indigo-300/70",
    sidebarHover: "hover:bg-indigo-900/50 hover:text-white",
    activeNavBg: "bg-indigo-500/20",
    activeNavText: "text-indigo-300",
    activeNavIcon: "text-indigo-400",
    activeNavIndicator: "bg-indigo-400",
    accentBg: "bg-indigo-600",
    accentHover: "hover:bg-indigo-700",
    accentText: "text-indigo-600",
    accentSoftBg: "bg-indigo-50",
    accentSoftBorder: "border-indigo-200",
    accentRing: "focus:ring-indigo-500",
  },
  carbon: {
    id: "carbon",
    nombre: "Carbón & Ámbar",
    descripcion: "Grafito neutro minimalista con contraste cálido",
    swatch: "#d97706",
    sidebarBg: "bg-[#18181B]",
    sidebarBorder: "border-zinc-800",
    sidebarText: "text-zinc-100",
    sidebarMuted: "text-zinc-400",
    sidebarHover: "hover:bg-zinc-800/80 hover:text-white",
    activeNavBg: "bg-amber-500/15",
    activeNavText: "text-amber-300",
    activeNavIcon: "text-amber-400",
    activeNavIndicator: "bg-amber-400",
    accentBg: "bg-amber-600",
    accentHover: "hover:bg-amber-700",
    accentText: "text-amber-600",
    accentSoftBg: "bg-amber-50",
    accentSoftBorder: "border-amber-200",
    accentRing: "focus:ring-amber-500",
  },
};

interface ModuloPlan {
  codigo: ModuloCodigo;
  nombre: string;
  precioMensualUSD: number;
  descripcion: string;
  badgeColor: string;
  caracteristicas: string[];
}

interface ClienteSaaS {
  id: string;
  nombreClinica: string;
  medicoTitular: string;
  especialidad: string;
  ciudad: string;
  telefono: string;
  email: string;
  moduloCodigo: ModuloCodigo;
  estadoSuscripcion: "ACTIVO" | "TRIAL" | "SUSPENDIDO";
  fechaRenovacion: string;
  pacientesActivos: number;
  consultasMes: number;
  spreadsheetId?: string;
}

interface UsuarioSaaS {
  id: string;
  nombre: string;
  email: string;
  password: string;
  rol: "OWNER" | "ADMIN_CLINICA" | "MEDICO";
  clienteId?: string;
  activo: boolean;
  ultimoAcceso: string;
}

interface Paciente {
  id: string;
  nombre: string;
  fechaNacimiento: string;
  edadTexto: string;
  sexo: "M" | "F";
  pesoKg: number;
  tallaCm: number;
  pcCm: number;
  grupoSanguineo: string;
  alergias: string;
  representante: string;
  cedulaRep: string;
  telefonoRep: string;
  ultimaVisita: string;
  estado: "Activo" | "Control Pendiente";
}

interface Cita {
  id: string;
  fecha: string;
  hora: string;
  pacienteId: string;
  pacienteNombre: string;
  edadTexto: string;
  motivo: string;
  tipo: "Control Niño Sano" | "Consulta Morbilidad" | "Vacunación" | "Emergencia";
  medico: string;
  estado: "Confirmada" | "En Sala" | "Atendida" | "Pendiente";
}

interface ConsultaMedica {
  id: string;
  fecha: string;
  pacienteId: string;
  pacienteNombre: string;
  pesoKg: number;
  tallaCm: number;
  pcCm: number;
  tempC: number;
  fc: number;
  fr: number;
  motivo: string;
  examenFisico: string;
  diagnosticoCie10: string;
  planTratamiento: string;
  proximoControl: string;
}

interface VacunaRegistro {
  id: string;
  pacienteId: string;
  pacienteNombre: string;
  vacuna: string;
  dosis: string;
  edadRecomendada: string;
  fechaAplicacion: string;
  lote: string;
  proximaDosis: string;
  estado: "Aplicada" | "Pendiente" | "Próxima";
}

interface Medicamento {
  id: string;
  nombre: string;
  presentacion: string;
  concentracionMg: number;
  concentracionMl: number;
  dosisMgKgDia: number;
  tomasDia: number;
  indicacion: string;
  stock: number;
  precioUSD: number;
}

interface ItemReceta {
  medicamento: string;
  dosisCalculada: string;
  frecuencia: string;
  duracion: string;
}

interface PresupuestoFactura {
  id: string;
  fecha: string;
  pacienteNombre: string;
  representante: string;
  concepto: string;
  montoUSD: number;
  tasaBCV: number;
  montoBs: number;
  metodoPago: "Zelle" | "Pago Móvil" | "Efectivo USD" | "Punto de Venta";
  estado: "Pagado" | "Pendiente";
}

// ============================================================================
// DATOS INICIALES REALISTAS - VENEZUELA
// ============================================================================

const MODULOS_SAAS: ModuloPlan[] = [
  {
    codigo: "MOD-1",
    nombre: "Módulo Esencial Clínico",
    precioMensualUSD: 25,
    descripcion: "Gestión básica para consultorio individual en inicio.",
    badgeColor: "bg-slate-100 text-slate-700 border-slate-300",
    caracteristicas: [
      "Agenda de citas y control de sala",
      "Directorio de pacientes y representantes",
      "Historia clínica básica",
    ],
  },
  {
    codigo: "MOD-2",
    nombre: "Módulo Pediátrico Integral",
    precioMensualUSD: 45,
    descripcion: "Control completo de puericultura, crecimiento y vacunas.",
    badgeColor: "bg-sky-50 text-sky-700 border-sky-300",
    caracteristicas: [
      "Todo lo del Módulo Esencial",
      "Antropometría y curvas OMS (Peso/Talla/PC)",
      "Esquema Nacional de Vacunación (PAI)",
      "Calculadora de dosis pediátrica y récipes PDF",
    ],
  },
  {
    codigo: "MOD-3",
    nombre: "Módulo Multi-Consultorio Pro",
    precioMensualUSD: 75,
    descripcion: "Suite completa con facturación BCV, inventario y staff médico.",
    badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-300",
    caracteristicas: [
      "Todo lo del Módulo Pediátrico Integral",
      "Presupuestos y caja multimoneda (USD / Bs BCV)",
      "Inventario de vacunas e insumos clínicos",
      "Staff médico multi-especialista y catálogo CIE-10",
    ],
  },
];

const INITIAL_CLIENTES_SAAS: ClienteSaaS[] = [
  {
    id: "CTA-001",
    nombreClinica: "Consultorio Infantil Naguanagua",
    medicoTitular: "Dra. Valeria Mendoza",
    especialidad: "Pediatría y Puericultura",
    ciudad: "Naguanagua, Carabobo",
    telefono: "+58 414-4528910",
    email: "dra.mendoza@pediacare.ve",
    moduloCodigo: "MOD-1",
    estadoSuscripcion: "ACTIVO",
    fechaRenovacion: "2026-06-15",
    pacientesActivos: 142,
    consultasMes: 68,
  },
  {
    id: "CTA-002",
    nombreClinica: "Clínica Pediátrica San Diego",
    medicoTitular: "Dr. Carlos Alberto Rivas",
    especialidad: "Pediatría / Neonatología",
    ciudad: "San Diego, Carabobo",
    telefono: "+58 412-8893412",
    email: "crivas@clinicapiedras.ve",
    moduloCodigo: "MOD-3",
    estadoSuscripcion: "ACTIVO",
    fechaRenovacion: "2026-06-22",
    pacientesActivos: 485,
    consultasMes: 215,
  },
  {
    id: "CTA-003",
    nombreClinica: "Unidad Médica Infantil El Viñedo",
    medicoTitular: "Dra. Gabriela Solórzano",
    especialidad: "Pediatría General",
    ciudad: "Valencia, Carabobo",
    telefono: "+58 424-3190045",
    email: "gsolorzano@vinedokids.ve",
    moduloCodigo: "MOD-2",
    estadoSuscripcion: "ACTIVO",
    fechaRenovacion: "2026-06-28",
    pacientesActivos: 290,
    consultasMes: 134,
  },
  {
    id: "CTA-004",
    nombreClinica: "Centro Pediátrico Los Samanes",
    medicoTitular: "Dr. Andrés Villalobos",
    especialidad: "Pediatría y Alergología",
    ciudad: "Maracay, Aragua",
    telefono: "+58 414-9451120",
    email: "avillalobos@samanesped.ve",
    moduloCodigo: "MOD-1",
    estadoSuscripcion: "TRIAL",
    fechaRenovacion: "2026-06-05",
    pacientesActivos: 54,
    consultasMes: 29,
  },
];

const INITIAL_USUARIOS_SAAS: UsuarioSaaS[] = [
  {
    id: "USR-001",
    nombre: "Gustavo Brizuela (Propietario SaaS)",
    email: "admin@pediacrm.ve",
    password: "123",
    rol: "OWNER",
    activo: true,
    ultimoAcceso: "Hoy, 09:15 AM",
  },
  {
    id: "USR-002",
    nombre: "Dra. Valeria Mendoza",
    email: "dra.mendoza@pediacare.ve",
    password: "123",
    rol: "ADMIN_CLINICA",
    clienteId: "CTA-001",
    activo: true,
    ultimoAcceso: "Ayer, 04:30 PM",
  },
  {
    id: "USR-003",
    nombre: "Dr. Carlos Alberto Rivas",
    email: "crivas@clinicapiedras.ve",
    password: "123",
    rol: "ADMIN_CLINICA",
    clienteId: "CTA-002",
    activo: true,
    ultimoAcceso: "Hoy, 08:40 AM",
  },
  {
    id: "USR-004",
    nombre: "Dra. Gabriela Solórzano",
    email: "gsolorzano@vinedokids.ve",
    password: "123",
    rol: "ADMIN_CLINICA",
    clienteId: "CTA-003",
    activo: true,
    ultimoAcceso: "Hoy, 08:10 AM",
  },
];

const INITIAL_PACIENTES: Paciente[] = [
  {
    id: "PAC-001",
    nombre: "Santiago Andrés Morales",
    fechaNacimiento: "2024-02-14",
    edadTexto: "2 años, 3 meses",
    sexo: "M",
    pesoKg: 13.4,
    tallaCm: 90.5,
    pcCm: 48.8,
    grupoSanguineo: "O+",
    alergias: "Ninguna conocida",
    representante: "María Fernanda Morales",
    cedulaRep: "V-21.456.789",
    telefonoRep: "+58 414-4829103",
    ultimaVisita: "2026-05-12",
    estado: "Activo",
  },
  {
    id: "PAC-002",
    nombre: "Camila Valentina Rojas",
    fechaNacimiento: "2025-09-20",
    edadTexto: "8 meses",
    sexo: "F",
    pesoKg: 8.2,
    tallaCm: 70.0,
    pcCm: 44.2,
    grupoSanguineo: "A+",
    alergias: "Proteína de leche de vaca (APLV)",
    representante: "José Gregorio Rojas",
    cedulaRep: "V-19.834.120",
    telefonoRep: "+58 412-9043312",
    ultimaVisita: "2026-05-18",
    estado: "Control Pendiente",
  },
  {
    id: "PAC-003",
    nombre: "Mateo Alejandro Pérez",
    fechaNacimiento: "2021-11-05",
    edadTexto: "4 años, 6 meses",
    sexo: "M",
    pesoKg: 17.8,
    tallaCm: 106.5,
    pcCm: 50.8,
    grupoSanguineo: "B+",
    alergias: "Dipirona (rash cutáneo)",
    representante: "Carolina Sánchez de Pérez",
    cedulaRep: "V-20.112.945",
    telefonoRep: "+58 424-4119087",
    ultimaVisita: "2026-05-10",
    estado: "Activo",
  },
  {
    id: "PAC-004",
    nombre: "Sofía Isabel Delgado",
    fechaNacimiento: "2026-01-12",
    edadTexto: "4 meses",
    sexo: "F",
    pesoKg: 6.5,
    tallaCm: 62.5,
    pcCm: 41.0,
    grupoSanguineo: "O-",
    alergias: "Ninguna conocida",
    representante: "Andrea Delgado",
    cedulaRep: "V-24.678.321",
    telefonoRep: "+58 414-3409821",
    ultimaVisita: "2026-05-15",
    estado: "Activo",
  },
];

const INITIAL_CITAS: Cita[] = [
  {
    id: "CIT-101",
    fecha: "2026-05-20",
    hora: "08:30 AM",
    pacienteId: "PAC-002",
    pacienteNombre: "Camila Valentina Rojas",
    edadTexto: "8 meses",
    motivo: "Control mensual de crecimiento y alimentación complementaria",
    tipo: "Control Niño Sano",
    medico: "Dr. Carlos Alberto Rivas",
    estado: "En Sala",
  },
  {
    id: "CIT-102",
    fecha: "2026-05-20",
    hora: "09:15 AM",
    pacienteId: "PAC-001",
    pacienteNombre: "Santiago Andrés Morales",
    edadTexto: "2 años, 3 meses",
    motivo: "Fiebre de 38.5°C y rinorrea hialina de 24h",
    tipo: "Consulta Morbilidad",
    medico: "Dr. Carlos Alberto Rivas",
    estado: "Confirmada",
  },
  {
    id: "CIT-103",
    fecha: "2026-05-20",
    hora: "10:00 AM",
    pacienteId: "PAC-004",
    pacienteNombre: "Sofía Isabel Delgado",
    edadTexto: "4 meses",
    motivo: "Aplicación 2da dosis Pentavalente + Neumococo + Rotavirus",
    tipo: "Vacunación",
    medico: "Dra. Mariana Torres",
    estado: "Pendiente",
  },
  {
    id: "CIT-104",
    fecha: "2026-05-20",
    hora: "11:00 AM",
    pacienteId: "PAC-003",
    pacienteNombre: "Mateo Alejandro Pérez",
    edadTexto: "4 años, 6 meses",
    motivo: "Evaluación preescolar y certificado médico",
    tipo: "Control Niño Sano",
    medico: "Dr. Carlos Alberto Rivas",
    estado: "Pendiente",
  },
];

const INITIAL_CONSULTAS: ConsultaMedica[] = [
  {
    id: "CON-501",
    fecha: "2026-05-12",
    pacienteId: "PAC-001",
    pacienteNombre: "Santiago Andrés Morales",
    pesoKg: 13.4,
    tallaCm: 90.5,
    pcCm: 48.8,
    tempC: 36.7,
    fc: 105,
    fr: 24,
    motivo: "Control de niño sano 2 años y 3 meses",
    examenFisico: "Paciente activo, hidratado, eutrófico (P50 peso/talla). Cardiopulmonar sin agregados. Orofaringe normal.",
    diagnosticoCie10: "Z00.1 - Control de salud de rutina del niño",
    planTratamiento: "1. Mantener alimentación balanceada. 2. Vitamina D3 600 UI VO OD. 3. Control en 3 meses.",
    proximoControl: "2026-08-12",
  },
  {
    id: "CON-502",
    fecha: "2026-05-18",
    pacienteId: "PAC-002",
    pacienteNombre: "Camila Valentina Rojas",
    pesoKg: 8.2,
    tallaCm: 70.0,
    pcCm: 44.2,
    tempC: 36.8,
    fc: 118,
    fr: 30,
    motivo: "Seguimiento APLV y tolerancia a papillas",
    examenFisico: "Buena ganancia ponderal (+450g en 4 semanas). Piel sin lesiones eccematosas. Abdomen blando, depresible.",
    diagnosticoCie10: "K52.2 - Gastroenteritis y colitis alérgicas y dietéticas",
    planTratamiento: "1. Continuar fórmula extensamente hidrolizada. 2. Introducir proteínas cárnicas (pollo/res) licuadas.",
    proximoControl: "2026-06-18",
  },
];

const INITIAL_VACUNAS: VacunaRegistro[] = [
  {
    id: "VAC-01",
    pacienteId: "PAC-004",
    pacienteNombre: "Sofía Isabel Delgado",
    vacuna: "Pentavalente (DPT + HB + Hib)",
    dosis: "2da Dosis",
    edadRecomendada: "4 meses",
    fechaAplicacion: "2026-05-20",
    lote: "L-9042B",
    proximaDosis: "2026-07-20 (3ra Dosis)",
    estado: "Próxima",
  },
  {
    id: "VAC-02",
    pacienteId: "PAC-004",
    pacienteNombre: "Sofía Isabel Delgado",
    vacuna: "Neumococo Conjugada 13V",
    dosis: "2da Dosis",
    edadRecomendada: "4 meses",
    fechaAplicacion: "2026-05-20",
    lote: "N-3310A",
    proximaDosis: "2026-07-20 (3ra Dosis)",
    estado: "Próxima",
  },
  {
    id: "VAC-03",
    pacienteId: "PAC-002",
    pacienteNombre: "Camila Valentina Rojas",
    vacuna: "Influenza Pediátrica",
    dosis: "1ra Dosis",
    edadRecomendada: "6 - 23 meses",
    fechaAplicacion: "2026-04-15",
    lote: "INF-2026",
    proximaDosis: "2026-05-22 (Refuerzo)",
    estado: "Aplicada",
  },
  {
    id: "VAC-04",
    pacienteId: "PAC-001",
    pacienteNombre: "Santiago Andrés Morales",
    vacuna: "Trivalente Viral (SRP)",
    dosis: "Refuerzo",
    edadRecomendada: "18 meses",
    fechaAplicacion: "2025-08-20",
    lote: "SRP-778",
    proximaDosis: "5 años",
    estado: "Aplicada",
  },
];

const MEDICAMENTOS_PEDIATRICOS: Medicamento[] = [
  {
    id: "MED-01",
    nombre: "Acetaminofén (Paracetamol)",
    presentacion: "Jarabe 120 mg / 5 ml",
    concentracionMg: 120,
    concentracionMl: 5,
    dosisMgKgDia: 60, // 15 mg/kg/dosis cada 6h
    tomasDia: 4,
    indicacion: "Antipirético / Analgésico (15 mg/kg/dosis c/6h)",
    stock: 34,
    precioUSD: 4.5,
  },
  {
    id: "MED-02",
    nombre: "Ibuprofeno Pediátrico",
    presentacion: "Suspensión 100 mg / 5 ml",
    concentracionMg: 100,
    concentracionMl: 5,
    dosisMgKgDia: 30, // 10 mg/kg/dosis cada 8h
    tomasDia: 3,
    indicacion: "Antiinflamatorio / Antipirético (>6 meses, 10 mg/kg c/8h)",
    stock: 22,
    precioUSD: 6.0,
  },
  {
    id: "MED-03",
    nombre: "Amoxicilina + Ácido Clavulánico",
    presentacion: "Suspensión 400 mg / 5 ml",
    concentracionMg: 400,
    concentracionMl: 5,
    dosisMgKgDia: 45, // 45 mg/kg/día dividido c/12h
    tomasDia: 2,
    indicacion: "Antibiótico respiratorio / ORL (45 mg/kg/día c/12h)",
    stock: 18,
    precioUSD: 12.5,
  },
  {
    id: "MED-04",
    nombre: "Cetirizina Pediátrica",
    presentacion: "Jarabe 5 mg / 5 ml",
    concentracionMg: 5,
    concentracionMl: 5,
    dosisMgKgDia: 0.25,
    tomasDia: 1,
    indicacion: "Antihistamínico (0.25 mg/kg/día OD)",
    stock: 29,
    precioUSD: 5.5,
  },
];

const INITIAL_PRESUPUESTOS: PresupuestoFactura[] = [
  {
    id: "FAC-2026-089",
    fecha: "2026-05-20",
    pacienteNombre: "Camila Valentina Rojas",
    representante: "José Gregorio Rojas",
    concepto: "Consulta Pediátrica Especializada + Evaluación Nutricional",
    montoUSD: 40,
    tasaBCV: 94.85,
    montoBs: 3794.0,
    metodoPago: "Zelle",
    estado: "Pagado",
  },
  {
    id: "FAC-2026-090",
    fecha: "2026-05-20",
    pacienteNombre: "Sofía Isabel Delgado",
    representante: "Andrea Delgado",
    concepto: "Paquete Inmunización 4 Meses (Pentavalente + Neumococo)",
    montoUSD: 85,
    tasaBCV: 94.85,
    montoBs: 8062.25,
    metodoPago: "Pago Móvil",
    estado: "Pendiente",
  },
  {
    id: "FAC-2026-091",
    fecha: "2026-05-19",
    pacienteNombre: "Santiago Andrés Morales",
    representante: "María Fernanda Morales",
    concepto: "Control Niño Sano + Certificado Médico Escolar",
    montoUSD: 35,
    tasaBCV: 94.85,
    montoBs: 3319.75,
    metodoPago: "Efectivo USD",
    estado: "Pagado",
  },
];

const CATALOGO_CIE10_PEDIATRICO = [
  { codigo: "Z00.1", descripcion: "Control de salud de rutina del niño (Puericultura)" },
  { codigo: "J00", descripcion: "Rinofaringitis aguda (resfriado común)" },
  { codigo: "J02.9", descripcion: "Faringitis aguda, no especificada" },
  { codigo: "J03.9", descripcion: "Amigdalitis aguda, no especificada" },
  { codigo: "H66.9", descripcion: "Otitis media, no especificada" },
  { codigo: "J21.9", descripcion: "Bronquiolitis aguda, no especificada" },
  { codigo: "A09", descripcion: "Diarrea y gastroenteritis de presunto origen infeccioso" },
  { codigo: "K52.2", descripcion: "Gastroenteritis y colitis alérgicas y dietéticas (APLV)" },
  { codigo: "L20.9", descripcion: "Dermatitis atópica, no especificada" },
  { codigo: "B34.9", descripcion: "Infección viral, no especificada" },
];

const STAFF_MEDICO = [
  {
    id: "MED-STF-1",
    nombre: "Dr. Carlos Alberto Rivas",
    especialidad: "Pediatría y Neonatología",
    mpps: "MPPS 84.912",
    cm: "CM Carabobo 9.410",
    horario: "Lun - Vie | 8:00 AM - 2:00 PM",
    pacientesMes: 145,
  },
  {
    id: "MED-STF-2",
    nombre: "Dra. Mariana Torres",
    especialidad: "Pediatría / Inmunizaciones",
    mpps: "MPPS 92.304",
    cm: "CM Carabobo 11.205",
    horario: "Mar - Sáb | 9:00 AM - 3:00 PM",
    pacientesMes: 70,
  },
];

const STORAGE_KEY = "pediacrm_saas_hubspot_v1";

// ============================================================================
// HELPER NORMALIZACIÓN DE CÓDIGO DE MÓDULO
// ============================================================================
function normalizeModulo(mod?: string): ModuloCodigo {
  const clean = String(mod || "MOD-1").trim().toUpperCase();
  if (clean === "MOD-3" || clean.includes("PRO")) return "MOD-3";
  if (clean === "MOD-2" || clean.includes("PEDI")) return "MOD-2";
  return "MOD-1";
}

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

export default function PediaCRMSaaSPage() {
  // Autenticación y Vista Global (OWNER = Propietario SaaS | CLIENT = Clínica)
  const [authUser, setAuthUser] = useState<UsuarioSaaS | null>(null);
  const [portalMode, setPortalMode] = useState<"CLIENT" | "OWNER">("CLIENT");

  // Estados de Formulario de Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Estados SaaS Multi-Tenant
  const [clientes, setClientes] = useState<ClienteSaaS[]>(INITIAL_CLIENTES_SAAS);
  const [usuarios, setUsuarios] = useState<UsuarioSaaS[]>(INITIAL_USUARIOS_SAAS);
  const [activeClientId, setActiveClientId] = useState<string>("CTA-002");
  const [hydrated, setHydrated] = useState(false);

  // Navegación del CRM Clínico
  const [activeTab, setActiveTab] = useState<string>("agenda");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Tema visual personalizable
  const [themeId, setThemeId] = useState<ThemeId>("zafiro");
  const [themeMenuOpen, setThemeMenuOpen] = useState<boolean>(false);
  const theme = THEMES[themeId];

  // Datos Clínicos operativos
  const [pacientes, setPacientes] = useState<Paciente[]>(INITIAL_PACIENTES);
  const [citas, setCitas] = useState<Cita[]>(INITIAL_CITAS);
  const [consultas, setConsultas] = useState<ConsultaMedica[]>(INITIAL_CONSULTAS);
  const [vacunas, setVacunas] = useState<VacunaRegistro[]>(INITIAL_VACUNAS);
  const [medicamentos, setMedicamentos] = useState<Medicamento[]>(MEDICAMENTOS_PEDIATRICOS);
  const [presupuestos, setPresupuestos] = useState<PresupuestoFactura[]>(INITIAL_PRESUPUESTOS);

  // Tasa BCV Venezuela
  const [tasaBCV, setTasaBCV] = useState<number>(94.85);
  const [bcvLoading, setBcvLoading] = useState<boolean>(false);
  const [bcvFuente, setBcvFuente] = useState<string>("BCV Oficial");
  const [bcvFecha, setBcvFecha] = useState<string>("Actualizada");
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState<boolean>(false);

  // Búsquedas y Filtros
  const [searchPaciente, setSearchPaciente] = useState("");
  const [selectedPacienteId, setSelectedPacienteId] = useState<string>("PAC-001");
  const [searchCie10, setSearchCie10] = useState("");

  // Modales / Formularios rápidos
  const [showNewPacienteModal, setShowNewPacienteModal] = useState(false);
  const [showNewCitaModal, setShowNewCitaModal] = useState(false);
  const [showNewClienteSaaSModal, setShowNewClienteSaaSModal] = useState(false);
  const [showNewUsuarioModal, setShowNewUsuarioModal] = useState(false);
  const [visibleUserPasswords, setVisibleUserPasswords] = useState<Record<string, boolean>>({});

  // Formulario Nuevo Usuario SaaS
  const [newUserForm, setNewUserForm] = useState({
    nombre: "",
    email: "",
    password: "",
    rol: "ADMIN_CLINICA" as UsuarioSaaS["rol"],
    clienteId: "CTA-002",
  });

  // Formulario Nueva Consulta
  const [nuevaConsulta, setNuevaConsulta] = useState({
    pacienteId: "PAC-001",
    pesoKg: "13.6",
    tallaCm: "91.0",
    pcCm: "49.0",
    tempC: "36.8",
    fc: "102",
    fr: "24",
    motivo: "",
    examenFisico: "",
    diagnosticoCie10: "Z00.1 - Control de salud de rutina del niño",
    planTratamiento: "",
    proximoControl: "2026-08-20",
  });

  // Calculadora Dosis Pediátrica & Récipe
  const [calcPacienteId, setCalcPacienteId] = useState("PAC-001");
  const [calcMedId, setCalcMedId] = useState("MED-01");
  const [recetaItems, setRecetaItems] = useState<ItemReceta[]>([]);

  // Formulario Nuevo Paciente
  const [newPacForm, setNewPacForm] = useState({
    nombre: "",
    fechaNacimiento: "2024-05-10",
    edadTexto: "2 años",
    sexo: "M" as "M" | "F",
    pesoKg: "12.5",
    tallaCm: "87.0",
    pcCm: "48.0",
    grupoSanguineo: "O+",
    alergias: "Ninguna conocida",
    representante: "",
    cedulaRep: "",
    telefonoRep: "+58 414-",
  });

  // Formulario Nueva Cita
  const [newCitaForm, setNewCitaForm] = useState({
    pacienteId: "PAC-001",
    fecha: "2026-05-20",
    hora: "02:00 PM",
    tipo: "Control Niño Sano" as Cita["tipo"],
    motivo: "",
    medico: "Dr. Carlos Alberto Rivas",
  });

  // Formulario Nuevo Cliente SaaS (Owner)
  const [newSaasClient, setNewSaasClient] = useState({
    nombreClinica: "",
    medicoTitular: "",
    especialidad: "Pediatría y Puericultura",
    ciudad: "Valencia, Carabobo",
    telefono: "+58 414-",
    email: "",
    moduloCodigo: "MOD-2" as ModuloCodigo,
    passwordInicial: "123456",
  });

  // Formulario Nuevo Presupuesto
  const [newPresupuesto, setNewPresupuesto] = useState({
    pacienteNombre: "Santiago Andrés Morales",
    representante: "María Fernanda Morales",
    concepto: "Consulta Pediátrica Especializada",
    montoUSD: "45",
    metodoPago: "Zelle" as PresupuestoFactura["metodoPago"],
  });

  // ============================================================================
  // PERSISTENCIA LOCALSTORAGE + SINCRONIZACIÓN CON GOOGLE SHEETS
  // ============================================================================
  useEffect(() => {
    let savedUser: UsuarioSaaS | null = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.clientes) && parsed.clientes.length > 0) {
          setClientes(
            parsed.clientes.map((c: ClienteSaaS) => ({
              ...c,
              id: String(c.id).trim(),
              moduloCodigo: normalizeModulo(c.moduloCodigo),
            }))
          );
        }
        if (Array.isArray(parsed.usuarios) && parsed.usuarios.length > 0) {
          setUsuarios(parsed.usuarios);
        }
        if (parsed.activeClientId) {
          setActiveClientId(String(parsed.activeClientId).trim());
        }
        if (parsed.themeId && THEMES[parsed.themeId as ThemeId]) {
          setThemeId(parsed.themeId as ThemeId);
        }
        if (parsed.authUser) {
          savedUser = parsed.authUser;
          setAuthUser(parsed.authUser);
          if (parsed.authUser.rol === "OWNER") {
            setPortalMode("OWNER");
          } else {
            setPortalMode("CLIENT");
            if (parsed.authUser.clienteId) {
              setActiveClientId(String(parsed.authUser.clienteId).trim());
            }
          }
        }
      }
    } catch {
      // Ignorar errores de almacenamiento local
    } finally {
      setHydrated(true);
    }

    // Sincronizar catálogo SaaS con Google Sheets
    fetch("/api/saas-crm")
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok) {
          const cloudClientes: ClienteSaaS[] = Array.isArray(data.clientes) ? data.clientes : [];
          const cloudUsuarios: UsuarioSaaS[] = Array.isArray(data.usuarios) ? data.usuarios : [];

          if (cloudClientes.length > 0) {
            const normalizedClientes = cloudClientes.map((c) => ({
              ...c,
              id: String(c.id).trim(),
              moduloCodigo: normalizeModulo(c.moduloCodigo),
            }));
            setClientes(normalizedClientes);

            // Asegurar que si hay un usuario cliente logueado, activeClientId apunte siempre a su cliente actualizado
            if (savedUser && savedUser.rol !== "OWNER" && savedUser.clienteId) {
              const targetClientId = String(savedUser.clienteId).trim();
              if (normalizedClientes.some((c) => c.id === targetClientId)) {
                setActiveClientId(targetClientId);
              }
            }
          }

          if (cloudUsuarios.length > 0) {
            setUsuarios(cloudUsuarios);
          }
        }
      })
      .catch(() => {
        // Fallback silencioso a datos locales si no hay conexión
      });
  }, []);

  // Obtener tasa oficial BCV en tiempo real al iniciar
  const fetchTasaBCV = async (manual = false) => {
    setBcvLoading(true);
    try {
      const res = await fetch("/api/bcv");
      const data = await res.json();
      if (data?.ok && data?.tasa > 0) {
        const nuevaTasa = Number(data.tasa);
        setTasaBCV(nuevaTasa);
        setBcvFuente(data.fuente || "BCV Oficial");
        if (data.fechaActualizacion) {
          const d = new Date(data.fechaActualizacion);
          if (!isNaN(d.getTime())) {
            setBcvFecha(
              d.toLocaleDateString("es-VE", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })
            );
          }
        }
        setPresupuestos((prev) =>
          prev.map((p) => ({
            ...p,
            tasaBCV: nuevaTasa,
            montoBs: Number((p.montoUSD * nuevaTasa).toFixed(2)),
          }))
        );
        if (manual) showToast(`Tasa BCV actualizada: Bs. ${nuevaTasa.toFixed(2)}`);
      }
    } catch {
      if (manual) showToast("No se pudo conectar con BCV, usando tasa actual");
    } finally {
      setBcvLoading(false);
    }
  };

  useEffect(() => {
    fetchTasaBCV(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ clientes, usuarios, activeClientId, authUser, themeId })
      );
    } catch {
      // Ignorar
    }
  }, [clientes, usuarios, activeClientId, authUser, themeId, hydrated]);

  // Sincronización automática con Google Sheets del cliente activo
  useEffect(() => {
    if (!hydrated || !authUser) return;
    const currentClient =
      clientes.find((c) => String(c.id).trim() === String(activeClientId).trim()) || clientes[0];
    if (!currentClient?.spreadsheetId) return;

    fetch(`/api/sheets?spreadsheetId=${encodeURIComponent(currentClient.spreadsheetId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok) {
          if (Array.isArray(data.pacientes) && data.pacientes.length > 0) {
            setPacientes(data.pacientes);
            setSelectedPacienteId(data.pacientes[0].id);
            setCalcPacienteId(data.pacientes[0].id);
          }
          if (Array.isArray(data.citas) && data.citas.length > 0) {
            setCitas(data.citas);
          }
          if (Array.isArray(data.consultas) && data.consultas.length > 0) {
            setConsultas(data.consultas);
          }
          if (Array.isArray(data.vacunas) && data.vacunas.length > 0) {
            setVacunas(data.vacunas);
          }
          if (Array.isArray(data.presupuestos) && data.presupuestos.length > 0) {
            setPresupuestos(data.presupuestos);
          }
          if (Array.isArray(data.medicamentos) && data.medicamentos.length > 0) {
            setMedicamentos(data.medicamentos);
          }
          showToast(`Sincronizado con Google Sheets (${currentClient.nombreClinica})`);
        }
      })
      .catch(() => {
        // Fallback silencioso a datos en memoria
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeClientId, hydrated, authUser]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // ============================================================================
  // DERIVADOS Y CONTROL DE ACCESO POR MÓDULO
  // ============================================================================
  const activeClient = useMemo(() => {
    const targetId = String(
      authUser && authUser.rol !== "OWNER" && authUser.clienteId
        ? authUser.clienteId
        : activeClientId || ""
    ).trim();
    const found = clientes.find((c) => String(c.id).trim() === targetId);
    const client = found || clientes[0];
    return {
      ...client,
      id: String(client.id).trim(),
      moduloCodigo: normalizeModulo(client.moduloCodigo),
    };
  }, [clientes, activeClientId, authUser]);

  const activeModuloPlan =
    MODULOS_SAAS.find((m) => m.codigo === activeClient.moduloCodigo) || MODULOS_SAAS[0];

  const NAV_ITEMS = [
    {
      id: "agenda",
      label: "Agenda y Sala",
      icon: Calendar,
      modulos: ["MOD-1", "MOD-2", "MOD-3"] as ModuloCodigo[],
      badge: citas.filter((c) => c.estado !== "Atendida").length,
    },
    {
      id: "pacientes",
      label: "Pacientes",
      icon: Users,
      modulos: ["MOD-1", "MOD-2", "MOD-3"] as ModuloCodigo[],
      badge: pacientes.length,
    },
    {
      id: "consultas",
      label: "Consultas y Crecimiento",
      icon: Stethoscope,
      modulos: ["MOD-1", "MOD-2", "MOD-3"] as ModuloCodigo[],
    },
    {
      id: "vacunas",
      label: "Vacunación (PAI)",
      icon: Syringe,
      modulos: ["MOD-2", "MOD-3"] as ModuloCodigo[],
    },
    {
      id: "farmacia",
      label: "Dosis y Récipes PDF",
      icon: Pill,
      modulos: ["MOD-2", "MOD-3"] as ModuloCodigo[],
    },
    {
      id: "presupuestos",
      label: "Presupuestos y Caja BCV",
      icon: Receipt,
      modulos: ["MOD-3"] as ModuloCodigo[],
    },
    {
      id: "inventario",
      label: "Inventario Clínico",
      icon: Package,
      modulos: ["MOD-3"] as ModuloCodigo[],
    },
    {
      id: "medicos",
      label: "Staff Médico",
      icon: UserCheck,
      modulos: ["MOD-3"] as ModuloCodigo[],
    },
    {
      id: "cie10",
      label: "Catálogo CIE-10",
      icon: ClipboardList,
      modulos: ["MOD-2", "MOD-3"] as ModuloCodigo[],
    },
  ];

  const visibleNavItems = useMemo(() => {
    const mod = normalizeModulo(activeClient.moduloCodigo);
    return NAV_ITEMS.filter((item) => item.modulos.includes(mod));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeClient, citas, pacientes]);

  // Si cambia el cliente y su módulo no incluye la pestaña actual, volver a agenda
  useEffect(() => {
    const mod = normalizeModulo(activeClient.moduloCodigo);
    const allowed = NAV_ITEMS.some((n) => n.id === activeTab && n.modulos.includes(mod));
    if (!allowed) {
      setActiveTab("agenda");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeClient]);

  // Métricas SaaS Owner
  const saasMetrics = useMemo(() => {
    const activos = clientes.filter((c) => c.estadoSuscripcion === "ACTIVO");
    const mrr = activos.reduce((acc, c) => {
      const mod = MODULOS_SAAS.find((m) => m.codigo === normalizeModulo(c.moduloCodigo));
      return acc + (mod ? mod.precioMensualUSD : 0);
    }, 0);
    const totalPacientes = clientes.reduce((acc, c) => acc + c.pacientesActivos, 0);
    const totalConsultas = clientes.reduce((acc, c) => acc + c.consultasMes, 0);
    return {
      totalClientes: clientes.length,
      activosCount: activos.length,
      mrr,
      totalPacientes,
      totalConsultas,
    };
  }, [clientes]);

  // ============================================================================
  // MANEJADORES DE AUTENTICACIÓN & ADMINISTRACIÓN SAAS
  // ============================================================================

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    const cleanEmail = loginEmail.trim().toLowerCase();
    const cleanPass = loginPassword.trim();

    // 1. Intentar autenticar contra Google Sheets (/api/saas-crm)
    try {
      const res = await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", email: cleanEmail, password: cleanPass }),
      });
      const data = await res.json();

      if (data?.ok && data?.usuario) {
        const user: UsuarioSaaS = {
          ...data.usuario,
          clienteId: data.usuario.clienteId ? String(data.usuario.clienteId).trim() : undefined,
        };

        let nextClientes = [...clientes];
        let nextActiveClientId = activeClientId;

        if (data.cliente) {
          const freshClient: ClienteSaaS = {
            ...data.cliente,
            id: String(data.cliente.id).trim(),
            moduloCodigo: normalizeModulo(data.cliente.moduloCodigo),
          };
          const idx = nextClientes.findIndex((c) => String(c.id).trim() === freshClient.id);
          if (idx >= 0) {
            nextClientes[idx] = freshClient;
          } else {
            nextClientes = [...nextClientes, freshClient];
          }
          nextActiveClientId = freshClient.id;
          user.clienteId = freshClient.id;
        } else if (user.clienteId) {
          nextActiveClientId = user.clienteId;
        }

        const nextUsuarios = usuarios.some((u) => u.email.toLowerCase() === user.email.toLowerCase())
          ? usuarios.map((u) => (u.email.toLowerCase() === user.email.toLowerCase() ? user : u))
          : [...usuarios, user];

        setClientes(nextClientes);
        setUsuarios(nextUsuarios);
        setAuthUser(user);
        setLoginPassword("");

        if (user.rol === "OWNER") {
          setPortalMode("OWNER");
        } else {
          setPortalMode("CLIENT");
          setActiveClientId(nextActiveClientId);
          setActiveTab("agenda");
        }

        try {
          localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
              clientes: nextClientes,
              usuarios: nextUsuarios,
              activeClientId: nextActiveClientId,
              authUser: user,
              themeId,
            })
          );
        } catch {
          // Ignorar
        }

        setLoginLoading(false);
        return;
      }

      if (data?.error) {
        setLoginError(data.error);
        setLoginLoading(false);
        return;
      }
    } catch {
      // Fallback a validación local si no hay conexión con Google Sheets
    }

    // 2. Fallback local
    const found = usuarios.find(
      (u) => u.email.trim().toLowerCase() === cleanEmail && u.password === cleanPass
    );
    setLoginLoading(false);
    if (!found) {
      setLoginError("Correo o contraseña incorrectos. Verifica tus credenciales.");
      return;
    }
    if (!found.activo) {
      setLoginError("Este usuario se encuentra suspendido. Contacta al administrador.");
      return;
    }

    setAuthUser(found);
    setLoginPassword("");
    if (found.rol === "OWNER") {
      setPortalMode("OWNER");
    } else {
      setPortalMode("CLIENT");
      if (found.clienteId) setActiveClientId(String(found.clienteId).trim());
      setActiveTab("agenda");
    }
  };

  const handleLogout = () => {
    setAuthUser(null);
    setPortalMode("CLIENT");
    setLoginEmail("");
    setLoginPassword("");
    setLoginError("");
  };

  const handleAssignModulo = async (clienteId: string, nuevoModulo: ModuloCodigo) => {
    const cleanId = String(clienteId).trim();
    const cleanMod = normalizeModulo(nuevoModulo);
    setClientes((prev) =>
      prev.map((c) => (String(c.id).trim() === cleanId ? { ...c, moduloCodigo: cleanMod } : c))
    );
    showToast(`Módulo ${cleanMod} asignado a ${cleanId}`);
    try {
      await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_modulo",
          clienteId: cleanId,
          moduloCodigo: cleanMod,
        }),
      });
    } catch {
      // Ignorar
    }
  };

  const handleToggleEstadoCliente = async (clienteId: string) => {
    const cleanId = String(clienteId).trim();
    const target = clientes.find((c) => String(c.id).trim() === cleanId);
    if (!target) return;
    const nuevoEstado: ClienteSaaS["estadoSuscripcion"] =
      target.estadoSuscripcion === "ACTIVO" ? "SUSPENDIDO" : "ACTIVO";

    setClientes((prev) =>
      prev.map((c) =>
        String(c.id).trim() === cleanId ? { ...c, estadoSuscripcion: nuevoEstado } : c
      )
    );
    showToast(`Estado de ${cleanId} actualizado a ${nuevoEstado}`);
    try {
      await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_estado",
          clienteId: cleanId,
          estadoSuscripcion: nuevoEstado,
        }),
      });
    } catch {
      // Ignorar
    }
  };

  const handleCreateSaasClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSaasClient.nombreClinica || !newSaasClient.medicoTitular || !newSaasClient.email) return;

    const cleanEmail = newSaasClient.email.trim().toLowerCase();
    const cleanPass = newSaasClient.passwordInicial.trim() || "123456";
    const cleanMod = normalizeModulo(newSaasClient.moduloCodigo);
    const localClienteId = `CTA-00${clientes.length + 1}`;

    showToast("Creando cliente en Google Sheets y generando base de datos...");

    try {
      const res = await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_cliente",
          nombreClinica: newSaasClient.nombreClinica,
          medicoTitular: newSaasClient.medicoTitular,
          especialidad: newSaasClient.especialidad,
          ciudad: newSaasClient.ciudad,
          telefono: newSaasClient.telefono,
          email: cleanEmail,
          moduloCodigo: cleanMod,
          passwordInicial: cleanPass,
        }),
      });
      const data = await res.json();

      if (data?.ok && data?.cliente && data?.usuario) {
        const createdClient: ClienteSaaS = {
          ...data.cliente,
          id: String(data.cliente.id).trim(),
          moduloCodigo: normalizeModulo(data.cliente.moduloCodigo),
        };
        setClientes((prev) => [...prev, createdClient]);
        setUsuarios((prev) => [...prev, data.usuario]);
        setShowNewClienteSaaSModal(false);
        setNewSaasClient({
          nombreClinica: "",
          medicoTitular: "",
          especialidad: "Pediatría y Puericultura",
          ciudad: "Valencia, Carabobo",
          telefono: "+58 414-",
          email: "",
          moduloCodigo: "MOD-2",
          passwordInicial: "123456",
        });
        showToast(
          data.spreadsheetCreated
            ? `Clínica y Google Sheet creados (${createdClient.id})`
            : `Clínica guardada en Google Sheets (${createdClient.id})`
        );
        return;
      }
    } catch {
      // Fallback local si no hay red
    }

    const nuevo: ClienteSaaS = {
      id: localClienteId,
      nombreClinica: newSaasClient.nombreClinica,
      medicoTitular: newSaasClient.medicoTitular,
      especialidad: newSaasClient.especialidad,
      ciudad: newSaasClient.ciudad,
      telefono: newSaasClient.telefono,
      email: cleanEmail,
      moduloCodigo: cleanMod,
      estadoSuscripcion: "ACTIVO",
      fechaRenovacion: "2026-07-01",
      pacientesActivos: 1,
      consultasMes: 1,
    };
    const nuevoUsuario: UsuarioSaaS = {
      id: `USR-00${usuarios.length + 1}`,
      nombre: newSaasClient.medicoTitular,
      email: cleanEmail,
      password: cleanPass,
      rol: "ADMIN_CLINICA",
      clienteId: localClienteId,
      activo: true,
      ultimoAcceso: "Recién creado",
    };

    setClientes((prev) => [...prev, nuevo]);
    setUsuarios((prev) => [...prev, nuevoUsuario]);
    setShowNewClienteSaaSModal(false);
    setNewSaasClient({
      nombreClinica: "",
      medicoTitular: "",
      especialidad: "Pediatría y Puericultura",
      ciudad: "Valencia, Carabobo",
      telefono: "+58 414-",
      email: "",
      moduloCodigo: "MOD-2",
      passwordInicial: "123456",
    });
    showToast(`Clínica "${nuevo.nombreClinica}" creada (modo local)`);
  };

  const handleCreateUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserForm.nombre || !newUserForm.email || !newUserForm.password) return;
    const cleanEmail = newUserForm.email.trim().toLowerCase();
    if (usuarios.some((u) => u.email.toLowerCase() === cleanEmail)) {
      showToast("Ya existe un usuario con ese correo electrónico.");
      return;
    }

    try {
      const res = await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_usuario",
          nombre: newUserForm.nombre,
          email: cleanEmail,
          password: newUserForm.password,
          rol: newUserForm.rol,
          clienteId: newUserForm.rol === "OWNER" ? undefined : newUserForm.clienteId,
        }),
      });
      const data = await res.json();
      if (data?.ok && data?.usuario) {
        setUsuarios((prev) => [...prev, data.usuario]);
        setShowNewUsuarioModal(false);
        setNewUserForm({
          nombre: "",
          email: "",
          password: "",
          rol: "ADMIN_CLINICA",
          clienteId: clientes[0]?.id || "CTA-001",
        });
        showToast(`Usuario guardado en Google Sheets: ${cleanEmail}`);
        return;
      }
    } catch {
      // Fallback local
    }

    const nuevoUsr: UsuarioSaaS = {
      id: `USR-00${usuarios.length + 1}`,
      nombre: newUserForm.nombre,
      email: cleanEmail,
      password: newUserForm.password,
      rol: newUserForm.rol,
      clienteId: newUserForm.rol === "OWNER" ? undefined : newUserForm.clienteId,
      activo: true,
      ultimoAcceso: "Sin ingresos aún",
    };
    setUsuarios((prev) => [...prev, nuevoUsr]);
    setShowNewUsuarioModal(false);
    setNewUserForm({
      nombre: "",
      email: "",
      password: "",
      rol: "ADMIN_CLINICA",
      clienteId: clientes[0]?.id || "CTA-001",
    });
    showToast(`Usuario creado para ${nuevoUsr.email}`);
  };

  const handleToggleUsuarioActivo = async (userId: string) => {
    if (userId === "USR-001") {
      showToast("No se puede suspender al Propietario Principal.");
      return;
    }
    const target = usuarios.find((u) => u.id === userId);
    if (!target) return;
    const nuevoActivo = !target.activo;

    setUsuarios((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, activo: nuevoActivo } : u))
    );
    showToast(`Estado de usuario ${userId} actualizado`);
    try {
      await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_usuario",
          userId,
          activo: nuevoActivo,
        }),
      });
    } catch {
      // Ignorar
    }
  };

  const handleResetPassword = async (userId: string) => {
    const newPass = window.prompt("Ingresa la nueva contraseña para este usuario:");
    if (!newPass || newPass.trim().length < 3) return;
    const cleanPass = newPass.trim();

    setUsuarios((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, password: cleanPass } : u))
    );
    showToast("Contraseña actualizada en Google Sheets.");
    try {
      await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_password",
          userId,
          password: cleanPass,
        }),
      });
    } catch {
      // Ignorar
    }
  };

  // ============================================================================
  // MANEJADORES CLÍNICOS
  // ============================================================================
  const syncRecordToGoogleSheets = async (sheet: string, record: unknown) => {
    if (!activeClient?.spreadsheetId) return;
    try {
      await fetch("/api/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          spreadsheetId: activeClient.spreadsheetId,
          sheet,
          record,
        }),
      });
    } catch {
      // Ignorar si falla la red
    }
  };

  const handleCreatePaciente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPacForm.nombre || !newPacForm.representante) return;
    const nuevo: Paciente = {
      id: `PAC-00${pacientes.length + 1}`,
      nombre: newPacForm.nombre,
      fechaNacimiento: newPacForm.fechaNacimiento,
      edadTexto: newPacForm.edadTexto,
      sexo: newPacForm.sexo,
      pesoKg: parseFloat(newPacForm.pesoKg) || 10,
      tallaCm: parseFloat(newPacForm.tallaCm) || 75,
      pcCm: parseFloat(newPacForm.pcCm) || 45,
      grupoSanguineo: newPacForm.grupoSanguineo,
      alergias: newPacForm.alergias || "Ninguna conocida",
      representante: newPacForm.representante,
      cedulaRep: newPacForm.cedulaRep || "V-00.000.000",
      telefonoRep: newPacForm.telefonoRep,
      ultimaVisita: "2026-05-20",
      estado: "Activo",
    };
    setPacientes((prev) => [nuevo, ...prev]);
    setSelectedPacienteId(nuevo.id);
    setShowNewPacienteModal(false);
    setNewPacForm({
      nombre: "",
      fechaNacimiento: "2024-05-10",
      edadTexto: "2 años",
      sexo: "M",
      pesoKg: "12.5",
      tallaCm: "87.0",
      pcCm: "48.0",
      grupoSanguineo: "O+",
      alergias: "Ninguna conocida",
      representante: "",
      cedulaRep: "",
      telefonoRep: "+58 414-",
    });
    showToast(`Paciente ${nuevo.nombre} registrado en el expediente`);
    await syncRecordToGoogleSheets("Pacientes", nuevo);
  };

  const handleCreateCita = async (e: React.FormEvent) => {
    e.preventDefault();
    const pac = pacientes.find((p) => p.id === newCitaForm.pacienteId) || pacientes[0];
    const nueva: Cita = {
      id: `CIT-${100 + citas.length + 1}`,
      fecha: newCitaForm.fecha,
      hora: newCitaForm.hora,
      pacienteId: pac.id,
      pacienteNombre: pac.nombre,
      edadTexto: pac.edadTexto,
      motivo: newCitaForm.motivo || "Control pediátrico programado",
      tipo: newCitaForm.tipo,
      medico: newCitaForm.medico,
      estado: "Confirmada",
    };
    setCitas((prev) => [...prev, nueva]);
    setShowNewCitaModal(false);
    showToast(`Cita agendada para ${pac.nombre} a las ${nueva.hora}`);
    await syncRecordToGoogleSheets("Agenda", nueva);
  };

  const handleUpdateCitaEstado = (citaId: string, estado: Cita["estado"]) => {
    setCitas((prev) => prev.map((c) => (c.id === citaId ? { ...c, estado } : c)));
    showToast(`Estado de cita actualizado a: ${estado}`);
  };

  const handleSaveConsulta = async (e: React.FormEvent) => {
    e.preventDefault();
    const pac = pacientes.find((p) => p.id === nuevaConsulta.pacienteId) || pacientes[0];
    const peso = parseFloat(nuevaConsulta.pesoKg) || pac.pesoKg;
    const talla = parseFloat(nuevaConsulta.tallaCm) || pac.tallaCm;
    const pc = parseFloat(nuevaConsulta.pcCm) || pac.pcCm;

    const reg: ConsultaMedica = {
      id: `CON-${500 + consultas.length + 1}`,
      fecha: "2026-05-20",
      pacienteId: pac.id,
      pacienteNombre: pac.nombre,
      pesoKg: peso,
      tallaCm: talla,
      pcCm: pc,
      tempC: parseFloat(nuevaConsulta.tempC) || 36.8,
      fc: parseInt(nuevaConsulta.fc, 10) || 100,
      fr: parseInt(nuevaConsulta.fr, 10) || 24,
      motivo: nuevaConsulta.motivo || "Control pediátrico",
      examenFisico:
        nuevaConsulta.examenFisico || "Paciente activo, hidratado, sin signos de alarma.",
      diagnosticoCie10: nuevaConsulta.diagnosticoCie10,
      planTratamiento:
        nuevaConsulta.planTratamiento || "Medidas generales, hidratación y control.",
      proximoControl: nuevaConsulta.proximoControl,
    };

    setConsultas((prev) => [reg, ...prev]);
    setPacientes((prev) =>
      prev.map((p) =>
        p.id === pac.id
          ? { ...p, pesoKg: peso, tallaCm: talla, pcCm: pc, ultimaVisita: "2026-05-20" }
          : p
      )
    );
    setNuevaConsulta((prev) => ({ ...prev, motivo: "", examenFisico: "", planTratamiento: "" }));
    showToast(`Consulta clínica guardada para ${pac.nombre}`);
    await syncRecordToGoogleSheets("Consultas", reg);
  };

  const handleAplicarVacuna = (vacId: string) => {
    setVacunas((prev) =>
      prev.map((v) =>
        v.id === vacId ? { ...v, estado: "Aplicada", fechaAplicacion: "2026-05-20" } : v
      )
    );
    showToast("Vacuna registrada como APLICADA en el carnet PAI");
  };

  // Cálculo automático de dosis pediátrica por peso
  const dosisCalculadaObj = useMemo(() => {
    const pac = pacientes.find((p) => p.id === calcPacienteId) || pacientes[0];
    const med =
      medicamentos.find((m) => m.id === calcMedId) || medicamentos[0];
    const mgDiaTotal = pac.pesoKg * med.dosisMgKgDia;
    const mgPorToma = mgDiaTotal / med.tomasDia;
    const mlPorToma = (mgPorToma * med.concentracionMl) / med.concentracionMg;
    const cadaHoras = Math.round(24 / med.tomasDia);
    return {
      paciente: pac,
      medicamento: med,
      mgPorToma: mgPorToma.toFixed(1),
      mlPorToma: mlPorToma.toFixed(1),
      cadaHoras,
    };
  }, [calcPacienteId, calcMedId, pacientes, medicamentos]);

  const handleAgregarAReceta = () => {
    const item: ItemReceta = {
      medicamento: `${dosisCalculadaObj.medicamento.nombre} (${dosisCalculadaObj.medicamento.presentacion})`,
      dosisCalculada: `${dosisCalculadaObj.mlPorToma} ml (${dosisCalculadaObj.mgPorToma} mg) vía oral`,
      frecuencia: `Cada ${dosisCalculadaObj.cadaHoras} horas`,
      duracion: "Por 5 días",
    };
    setRecetaItems((prev) => [...prev, item]);
    showToast("Medicamento agregado al récipe médico");
  };

  const handleAddPresupuesto = async (e: React.FormEvent) => {
    e.preventDefault();
    const usd = parseFloat(newPresupuesto.montoUSD) || 0;
    if (usd <= 0) return;
    const nuevo: PresupuestoFactura = {
      id: `FAC-2026-0${92 + presupuestos.length}`,
      fecha: "2026-05-20",
      pacienteNombre: newPresupuesto.pacienteNombre,
      representante: newPresupuesto.representante,
      concepto: newPresupuesto.concepto,
      montoUSD: usd,
      tasaBCV,
      montoBs: Number((usd * tasaBCV).toFixed(2)),
      metodoPago: newPresupuesto.metodoPago,
      estado: "Pagado",
    };
    setPresupuestos((prev) => [nuevo, ...prev]);
    showToast(`Comprobante ${nuevo.id} emitido ($${usd} / Bs. ${nuevo.montoBs.toLocaleString("es-VE")})`);
    await syncRecordToGoogleSheets("Presupuestos", nuevo);
  };

  const handleWhatsAppShare = (telefono: string, texto: string) => {
    const cleanPhone = telefono.replace(/[^0-9]/g, "");
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(texto)}`;
    window.open(url, "_blank");
  };

  // ============================================================================
  // PANTALLA DE LOGIN / CONTROL DE ACCESO (SI NO HAY SESIÓN ACTIVA)
  // ============================================================================
  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#0B192C] flex items-center justify-center text-white">
        <div className="flex items-center gap-3 text-sm font-medium text-sky-300">
          <RefreshCw className="w-5 h-5 animate-spin" />
          Cargando entorno clínico PediaCRM...
        </div>
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="min-h-screen bg-[#F4F7FA] flex flex-col lg:flex-row">
        {/* Panel Izquierdo Institucional */}
        <div className="lg:w-1/2 bg-[#0B192C] text-white p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-sky-500 flex items-center justify-center text-white font-bold shadow-lg shadow-sky-500/30">
                <Baby className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">PediaCRM Venezuela</h1>
                <p className="text-xs text-sky-400 font-medium">
                  Plataforma Clínica Pediátrica Multi-Tenant
                </p>
              </div>
            </div>

            <div className="mt-12 max-w-md">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-semibold mb-4">
                <ShieldCheck className="w-3.5 h-3.5" /> Acceso Seguro por Roles y Módulos
              </span>
              <h2 className="text-3xl font-bold leading-tight text-white">
                Gestión pediátrica integral, puericultura y control administrativo.
              </h2>
              <p className="mt-4 text-sm text-slate-300 leading-relaxed">
                Cada consultorio accede exclusivamente a su entorno clínico, historia médica,
                esquema de vacunación PAI, calculadora de dosis y facturación BCV según el
                plan contratado.
              </p>
            </div>
          </div>

          {/* Credenciales rápidas de demostración para pruebas */}
          <div className="relative z-10 mt-10 bg-slate-900/80 border border-slate-800 rounded-xl p-4 max-w-md">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400 mb-2.5 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" /> Accesos Rápidos de Prueba (Clic para rellenar)
            </div>
            <div className="space-y-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setLoginEmail("admin@pediacrm.ve");
                  setLoginPassword("123");
                  setLoginError("");
                }}
                className="w-full text-left p-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 flex items-center justify-between transition"
              >
                <div>
                  <span className="font-semibold text-amber-300 block">
                    Propietario SaaS (Panel Admin)
                  </span>
                  <span className="text-slate-400">admin@pediacrm.ve</span>
                </div>
                <span className="text-[11px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-mono">
                  OWNER
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoginEmail("crivas@clinicapiedras.ve");
                  setLoginPassword("123");
                  setLoginError("");
                }}
                className="w-full text-left p-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 flex items-center justify-between transition"
              >
                <div>
                  <span className="font-semibold text-emerald-300 block">
                    Clínica Pediátrica San Diego
                  </span>
                  <span className="text-slate-400">crivas@clinicapiedras.ve</span>
                </div>
                <span className="text-[11px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono">
                  MOD-3
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoginEmail("dra.mendoza@pediacare.ve");
                  setLoginPassword("123");
                  setLoginError("");
                }}
                className="w-full text-left p-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 flex items-center justify-between transition"
              >
                <div>
                  <span className="font-semibold text-sky-300 block">
                    Consultorio Naguanagua
                  </span>
                  <span className="text-slate-400">dra.mendoza@pediacare.ve</span>
                </div>
                <span className="text-[11px] bg-sky-500/20 text-sky-300 px-2 py-0.5 rounded font-mono">
                  MOD-1
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Panel Derecho: Formulario de Inicio de Sesión */}
        <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-900">Iniciar Sesión</h2>
              <p className="text-sm text-slate-500 mt-1">
                Ingresa tus credenciales autorizadas para acceder al sistema.
              </p>
            </div>

            {loginError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Correo Electrónico Institucional
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="usuario@clinica.ve"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Contraseña de Acceso
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm transition shadow-sm flex items-center justify-center gap-2 mt-2"
              >
                {loginLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Verificando en Google Sheets...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" /> Ingresar al Sistema
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-400">
              PediaCRM SaaS Multi-Tenant • Protección de Historias Clínicas
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Paciente seleccionado para expediente
  const selectedPaciente =
    pacientes.find((p) => p.id === selectedPacienteId) || pacientes[0];

  const isOwner = authUser.rol === "OWNER";

  // ============================================================================
  // RENDERIZADO PRINCIPAL
  // ============================================================================

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-slate-800 flex flex-col lg:flex-row font-sans">
      {/* NOTIFICACIÓN FLOTANTE (TOAST) */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-xl border border-slate-700 flex items-center gap-2.5 text-sm animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ==================================================================== */}
      {/* SIDEBAR COLAPSABLE ESTILO HUBSPOT                                     */}
      {/* ==================================================================== */}
      <aside
        className={`${theme.sidebarBg} ${theme.sidebarText} flex flex-col transition-all duration-200 shrink-0 border-r ${theme.sidebarBorder} ${
          sidebarCollapsed ? "lg:w-20" : "lg:w-64"
        } ${mobileMenuOpen ? "fixed inset-y-0 left-0 z-40 w-64" : "hidden lg:flex"}`}
      >
        {/* Logo / Marca */}
        <div className={`h-16 px-4 flex items-center justify-between border-b ${theme.sidebarBorder}`}>
          <div className="flex items-center gap-3 overflow-hidden">
            <div className={`w-9 h-9 rounded-lg ${theme.accentBg} flex items-center justify-center text-white font-bold shrink-0 shadow-sm`}>
              <Baby className="w-5 h-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="truncate">
                <div className="font-bold text-sm tracking-tight text-white flex items-center gap-1.5">
                  PediaCRM <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${theme.activeNavBg} ${theme.activeNavText}`}>VE</span>
                </div>
                <div className={`text-[11px] ${theme.sidebarMuted} truncate`}>
                  {isOwner && portalMode === "OWNER" ? "Consola Propietario SaaS" : activeClient.nombreClinica}
                </div>
              </div>
            )}
          </div>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={`hidden lg:flex p-1.5 rounded-md ${theme.sidebarMuted} ${theme.sidebarHover}`}
            title={sidebarCollapsed ? "Expandir menú" : "Colapsar menú"}
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className={`lg:hidden p-1.5 rounded-md ${theme.sidebarMuted} hover:text-white`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Selector de Modo: Solo visible si el usuario autenticado es OWNER */}
        {isOwner && (
          <div className={`p-3 border-b ${theme.sidebarBorder}`}>
            {!sidebarCollapsed ? (
              <div className="bg-black/25 p-1 rounded-lg grid grid-cols-2 gap-1 text-xs font-medium">
                <button
                  onClick={() => setPortalMode("CLIENT")}
                  className={`py-1.5 px-2 rounded-md flex items-center justify-center gap-1.5 transition ${
                    portalMode === "CLIENT"
                      ? `${theme.accentBg} text-white shadow-sm`
                      : `${theme.sidebarMuted} hover:text-white`
                  }`}
                >
                  <Stethoscope className="w-3.5 h-3.5" />
                  Clínica
                </button>
                <button
                  onClick={() => setPortalMode("OWNER")}
                  className={`py-1.5 px-2 rounded-md flex items-center justify-center gap-1.5 transition ${
                    portalMode === "OWNER"
                      ? "bg-amber-500 text-slate-950 font-semibold shadow-sm"
                      : `${theme.sidebarMuted} hover:text-white`
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin SaaS
                </button>
              </div>
            ) : (
              <button
                onClick={() => setPortalMode(portalMode === "CLIENT" ? "OWNER" : "CLIENT")}
                className="w-full py-2 rounded-lg bg-black/25 flex items-center justify-center text-amber-400 hover:bg-black/40"
                title="Cambiar entre Vista Clínica y Admin SaaS"
              >
                <ShieldCheck className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        {/* Navegación Lateral */}
        <nav className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto">
          {portalMode === "CLIENT" ? (
            <>
              {!sidebarCollapsed && (
                <div className={`px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider ${theme.sidebarMuted}`}>
                  Gestión Clínica ({activeClient.moduloCodigo})
                </div>
              )}
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition relative ${
                      active
                        ? `${theme.activeNavBg} ${theme.activeNavText}`
                        : `${theme.sidebarText} opacity-85 ${theme.sidebarHover}`
                    }`}
                  >
                    {active && (
                      <span className={`absolute left-0 top-1.5 bottom-1.5 w-1 ${theme.activeNavIndicator} rounded-r`} />
                    )}
                    <div className="flex items-center gap-3 truncate">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? theme.activeNavIcon : theme.sidebarMuted}`} />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </div>
                    {!sidebarCollapsed && item.badge !== undefined && (
                      <span
                        className={`text-[11px] px-1.5 py-0.5 rounded-full font-semibold ${
                          active ? `${theme.accentBg} text-white` : "bg-black/30 text-slate-300"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Indicador de Módulos Bloqueados si el cliente no tiene MOD-3 */}
              {!sidebarCollapsed && activeClient.moduloCodigo !== "MOD-3" && (
                <div className="mt-6 mx-1 p-3 rounded-lg bg-black/25 border border-white/10">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 mb-1">
                    <Lock className="w-3.5 h-3.5" />
                    Módulos Adicionales
                  </div>
                  <p className={`text-[11px] ${theme.sidebarMuted} leading-relaxed`}>
                    {activeClient.moduloCodigo === "MOD-1"
                      ? "Vacunación PAI, Dosis PDF y Caja BCV disponibles en planes superiores."
                      : "Caja Multimoneda BCV, Inventario y Staff Médico disponibles en MOD-3."}
                  </p>
                  {isOwner && (
                    <button
                      onClick={() => setPortalMode("OWNER")}
                      className={`mt-2 w-full py-1.5 rounded text-xs font-medium bg-white/10 ${theme.activeNavText} hover:bg-white/20 transition`}
                    >
                      Actualizar Plan en Admin
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-1">
              {!sidebarCollapsed && (
                <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-amber-400/90">
                  Administración SaaS
                </div>
              )}
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium bg-amber-500/15 text-amber-300 relative"
              >
                <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-amber-400 rounded-r" />
                <Layers className="w-4 h-4 text-amber-400 shrink-0" />
                {!sidebarCollapsed && <span>Cuentas y Módulos</span>}
              </button>
            </div>
          )}
        </nav>

        {/* Footer Usuario + Cerrar Sesión */}
        <div className={`p-3 border-t ${theme.sidebarBorder} text-xs space-y-2`}>
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2.5 px-1">
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center font-bold text-white shrink-0">
                {authUser.nombre.charAt(0).toUpperCase()}
              </div>
              <div className="truncate flex-1">
                <div className="font-semibold text-white truncate">{authUser.nombre}</div>
                <div className={`${theme.sidebarMuted} text-[11px] truncate`}>{authUser.email}</div>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-white/10 hover:bg-rose-500/20 text-slate-200 hover:text-rose-300 font-medium transition"
            title="Cerrar Sesión"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span>Cerrar Sesión</span>}
          </button>
        </div>
      </aside>

      {/* ==================================================================== */}
      {/* ÁREA DE CONTENIDO PRINCIPAL                                          */}
      {/* ==================================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOPBAR EJECUTIVO */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            {portalMode === "CLIENT" ? (
              <div className="flex items-center gap-2.5">
                <Building2 className={`w-4 h-4 ${theme.accentText} hidden sm:block`} />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm sm:text-base">
                      {activeClient.nombreClinica}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${activeModuloPlan.badgeColor}`}
                    >
                      {activeClient.moduloCodigo} • {activeModuloPlan.nombre}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 hidden sm:block">
                    {activeClient.medicoTitular} • {activeClient.ciudad}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-amber-500" />
                <div>
                  <h1 className="font-bold text-slate-900 text-sm sm:text-base">
                    Panel Propietario SaaS — Gestión de Clientes y Módulos
                  </h1>
                  <p className="text-xs text-slate-500 hidden sm:block">
                    Control centralizado de suscripciones, licencias y asignación de módulos clínicos
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Controles Derecha: Selector de Tema, Selector Cliente (solo OWNER) y Tasa BCV */}
          <div className="flex items-center gap-2.5">
            {/* Selector de Tema Visual */}
            <div className="relative">
              <button
                onClick={() => setThemeMenuOpen(!themeMenuOpen)}
                className="flex items-center gap-1.5 text-xs font-medium bg-slate-50 hover:bg-slate-100 border border-slate-200 px-2.5 py-1.5 rounded-lg text-slate-700 transition"
                title="Cambiar tema visual"
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0 border border-black/10"
                  style={{ backgroundColor: theme.swatch }}
                />
                <Palette className="w-3.5 h-3.5 text-slate-500 hidden sm:inline" />
                <span className="hidden md:inline">{theme.nombre}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {themeMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setThemeMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl border border-slate-200 shadow-lg p-2 z-40">
                    <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Apariencia del Sistema
                    </div>
                    <div className="space-y-1 mt-1">
                      {(Object.values(THEMES) as ThemeConfig[]).map((t) => {
                        const selected = t.id === themeId;
                        return (
                          <button
                            key={t.id}
                            onClick={() => {
                              setThemeId(t.id);
                              setThemeMenuOpen(false);
                              showToast(`Tema cambiado a ${t.nombre}`);
                            }}
                            className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between transition ${
                              selected ? "bg-slate-100 font-semibold" : "hover:bg-slate-50"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="w-4 h-4 rounded-full shrink-0 border border-black/15 shadow-xs"
                                style={{ backgroundColor: t.swatch }}
                              />
                              <div className="truncate">
                                <div className="text-xs text-slate-900 truncate">{t.nombre}</div>
                                <div className="text-[10px] text-slate-500 truncate">
                                  {t.descripcion}
                                </div>
                              </div>
                            </div>
                            {selected && <Check className="w-4 h-4 text-slate-700 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            {isOwner && portalMode === "CLIENT" && (
              <div className="hidden md:flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                <span className="text-[11px] font-medium text-slate-500">Cuenta:</span>
                <select
                  value={activeClient.id}
                  onChange={(e) => setActiveClientId(e.target.value)}
                  className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
                >
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombreClinica} ({c.moduloCodigo})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Indicador Tasa BCV en vivo */}
            <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-lg">
              <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
              <div className="flex flex-col leading-none">
                <span className="text-[11px] font-bold text-emerald-800">
                  BCV: Bs. {tasaBCV.toFixed(2)}
                </span>
                <span className="text-[9px] text-emerald-600 hidden sm:inline">
                  {bcvFuente} • {bcvFecha}
                </span>
              </div>
              <button
                onClick={() => fetchTasaBCV(true)}
                disabled={bcvLoading}
                className="ml-1 p-1 rounded hover:bg-emerald-100 text-emerald-700 transition disabled:opacity-50"
                title="Sincronizar tasa oficial BCV ahora"
              >
                <RefreshCw className={`w-3 h-3 ${bcvLoading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>
        </header>

        {/* ================================================================== */}
        {/* VISTA 1: PANEL DE PROPIETARIO SAAS (ADMIN DE CUENTAS Y MÓDULOS)    */}
        {/* ================================================================== */}
        {isOwner && portalMode === "OWNER" ? (
          <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            {/* KPIs SaaS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                  <span>Ingresos Recurrentes (MRR)</span>
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="mt-2 text-2xl font-bold text-slate-900">
                  ${saasMetrics.mrr} <span className="text-xs font-normal text-slate-500">USD / mes</span>
                </div>
                <div className="mt-1 text-xs text-emerald-600 font-medium">
                  ≈ Bs. {(saasMetrics.mrr * tasaBCV).toLocaleString("es-VE", { maximumFractionDigits: 2 })} al BCV
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                  <span>Clínicas Suscritas</span>
                  <Building2 className="w-4 h-4 text-sky-600" />
                </div>
                <div className="mt-2 text-2xl font-bold text-slate-900">
                  {saasMetrics.activosCount}{" "}
                  <span className="text-sm font-normal text-slate-500">
                    activas de {saasMetrics.totalClientes}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-500">Venezuela (Carabobo / Aragua)</div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                  <span>Pacientes Pediátricos</span>
                  <Baby className="w-4 h-4 text-indigo-600" />
                </div>
                <div className="mt-2 text-2xl font-bold text-slate-900">
                  {saasMetrics.totalPacientes}
                </div>
                <div className="mt-1 text-xs text-slate-500">Expedientes activos en la nube</div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase">
                  <span>Consultas del Mes</span>
                  <Activity className="w-4 h-4 text-amber-500" />
                </div>
                <div className="mt-2 text-2xl font-bold text-slate-900">
                  {saasMetrics.totalConsultas}
                </div>
                <div className="mt-1 text-xs text-slate-500">Atenciones pediátricas registradas</div>
              </div>
            </div>

            {/* Catálogo de Planes / Módulos SaaS */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Arquitectura de Módulos Comerciales
                  </h2>
                  <p className="text-xs text-slate-500">
                    Asigna cualquiera de estos 3 niveles a cada consultorio o clínica desde la tabla inferior.
                  </p>
                </div>
                <button
                  onClick={() => setShowNewClienteSaaSModal(true)}
                  className="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-xs transition"
                >
                  <Plus className="w-4 h-4" /> Registrar Nuevo Cliente Clínico
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {MODULOS_SAAS.map((plan) => (
                  <div
                    key={plan.codigo}
                    className="border border-slate-200 rounded-xl p-4 bg-slate-50/60 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${plan.badgeColor}`}
                        >
                          {plan.codigo}
                        </span>
                        <span className="text-lg font-extrabold text-slate-900">
                          ${plan.precioMensualUSD}
                          <span className="text-xs font-normal text-slate-500">/mes</span>
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-slate-900">{plan.nombre}</h3>
                      <p className="text-xs text-slate-500 mt-1">{plan.descripcion}</p>
                      <ul className="mt-3 space-y-1.5">
                        {plan.caracteristicas.map((feat, i) => (
                          <li key={i} className="text-xs text-slate-700 flex items-start gap-1.5">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tabla de Cuentas Clientes y Asignación de Módulos */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Cuentas Activas y Asignación de Módulos por Cliente
                </h2>
                <span className="text-xs text-slate-500">{clientes.length} organizaciones</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                      <th className="py-3 px-4">ID / Clínica</th>
                      <th className="py-3 px-4">Médico Titular</th>
                      <th className="py-3 px-4">Módulo Asignado</th>
                      <th className="py-3 px-4">Suscripción</th>
                      <th className="py-3 px-4">Uso (Pac / Cons)</th>
                      <th className="py-3 px-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {clientes.map((cli) => {
                      const cleanMod = normalizeModulo(cli.moduloCodigo);
                      const modObj =
                        MODULOS_SAAS.find((m) => m.codigo === cleanMod) || MODULOS_SAAS[0];
                      return (
                        <tr key={cli.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{cli.nombreClinica}</div>
                            <div className="text-xs text-slate-500">
                              {cli.id} • {cli.ciudad}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-slate-800">{cli.medicoTitular}</div>
                            <div className="text-xs text-slate-500">{cli.telefono}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              value={cleanMod}
                              onChange={(e) =>
                                handleAssignModulo(cli.id, e.target.value as ModuloCodigo)
                              }
                              className="text-xs font-semibold border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-800 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                            >
                              <option value="MOD-1">MOD-1: Esencial ($25/mes)</option>
                              <option value="MOD-2">MOD-2: Pediátrico ($45/mes)</option>
                              <option value="MOD-3">MOD-3: Multi-Consultorio Pro ($75/mes)</option>
                            </select>
                            <div className="text-[11px] text-slate-500 mt-1">
                              Tarifa: ${modObj.precioMensualUSD}/mes
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                cli.estadoSuscripcion === "ACTIVO"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : cli.estadoSuscripcion === "TRIAL"
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : "bg-rose-50 text-rose-700 border border-rose-200"
                              }`}
                            >
                              {cli.estadoSuscripcion}
                            </span>
                            <div className="text-[11px] text-slate-400 mt-1">
                              Renueva: {cli.fechaRenovacion}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-700">
                            <div>
                              <strong>{cli.pacientesActivos}</strong> pacientes
                            </div>
                            <div className="text-slate-500">{cli.consultasMes} consultas/mes</div>
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-2">
                            <button
                              onClick={() => {
                                setActiveClientId(cli.id);
                                setPortalMode("CLIENT");
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 transition"
                            >
                              Abrir CRM <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleToggleEstadoCliente(cli.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                              title="Activar o suspender suscripción"
                            >
                              {cli.estadoSuscripcion === "ACTIVO" ? "Suspender" : "Activar"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ============================================================== */}
            {/* GESTIÓN DE USUARIOS, ROLES Y CONTRASEÑAS (SOLO OWNER)          */}
            {/* ============================================================== */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-sky-600" />
                    Control de Usuarios y Credenciales de Acceso
                  </h2>
                  <p className="text-xs text-slate-500">
                    Administra quién puede iniciar sesión en cada clínica y restablece contraseñas.
                  </p>
                </div>
                <button
                  onClick={() => setShowNewUsuarioModal(true)}
                  className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2.5 rounded-lg shadow-xs transition"
                >
                  <UserPlus className="w-4 h-4" /> Crear Nuevo Usuario
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                      <th className="py-3 px-4">Usuario / Correo</th>
                      <th className="py-3 px-4">Rol de Sistema</th>
                      <th className="py-3 px-4">Clínica Asignada</th>
                      <th className="py-3 px-4">Contraseña</th>
                      <th className="py-3 px-4">Estado</th>
                      <th className="py-3 px-4 text-right">Gestión</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {usuarios.map((usr) => {
                      const clinicaAsig = clientes.find(
                        (c) => String(c.id).trim() === String(usr.clienteId || "").trim()
                      );
                      const isPassVisible = !!visibleUserPasswords[usr.id];
                      return (
                        <tr key={usr.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{usr.nombre}</div>
                            <div className="text-xs text-slate-500">{usr.email}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                                usr.rol === "OWNER"
                                  ? "bg-amber-50 text-amber-700 border-amber-300"
                                  : usr.rol === "ADMIN_CLINICA"
                                  ? "bg-sky-50 text-sky-700 border-sky-300"
                                  : "bg-slate-100 text-slate-700 border-slate-300"
                              }`}
                            >
                              {usr.rol}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            {usr.rol === "OWNER" ? (
                              <span className="font-semibold text-amber-700">
                                Acceso Global (Todas las Clínicas)
                              </span>
                            ) : clinicaAsig ? (
                              <div>
                                <div className="font-semibold text-slate-800">
                                  {clinicaAsig.nombreClinica}
                                </div>
                                <div className="text-slate-400">
                                  {clinicaAsig.id} • {clinicaAsig.moduloCodigo}
                                </div>
                              </div>
                            ) : (
                              <span className="text-rose-500">Sin clínica asignada</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="inline-flex items-center gap-2 bg-slate-100 px-2.5 py-1 rounded font-mono text-xs text-slate-800">
                              <span>{isPassVisible ? usr.password : "••••••"}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setVisibleUserPasswords((prev) => ({
                                    ...prev,
                                    [usr.id]: !prev[usr.id],
                                  }))
                                }
                                className="text-slate-500 hover:text-slate-800"
                                title={isPassVisible ? "Ocultar" : "Ver contraseña"}
                              >
                                {isPassVisible ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                usr.activo
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-rose-50 text-rose-700 border border-rose-200"
                              }`}
                            >
                              {usr.activo ? "Activo" : "Suspendido"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => handleResetPassword(usr.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                            >
                              <KeyRound className="w-3.5 h-3.5" /> Cambiar Clave
                            </button>
                            {usr.rol !== "OWNER" && (
                              <button
                                type="button"
                                onClick={() => handleToggleUsuarioActivo(usr.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition"
                              >
                                {usr.activo ? "Suspender" : "Habilitar"}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </main>
        ) : (
          /* ================================================================ */
          /* VISTA 2: WORKSPACE CLÍNICO DEL CLIENTE SEGÚN MÓDULO CONTRATADO   */
          /* ================================================================ */
          <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto space-y-6">
            {/* Banner si la suscripción del cliente está suspendida */}
            {activeClient.estadoSuscripcion === "SUSPENDIDO" && (
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center justify-between text-rose-800 text-sm">
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  <span>
                    <strong>Cuenta Suspendida:</strong> Esta clínica tiene la suscripción pausada.
                    {isOwner ? " Puedes reactivarla desde el Panel Admin SaaS." : " Contacta al soporte administrativo."}
                  </span>
                </div>
                {isOwner && (
                  <button
                    onClick={() => handleToggleEstadoCliente(activeClient.id)}
                    className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-xs font-semibold hover:bg-rose-700"
                  >
                    Reactivar Cuenta
                  </button>
                )}
              </div>
            )}

            {/* -------------------------------------------------------------- */}
            {/* MÓDULO: AGENDA DE CITAS Y CONTROL DE SALA                      */}
            {/* -------------------------------------------------------------- */}
            {activeTab === "agenda" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Agenda Pediátrica del Día</h2>
                    <p className="text-xs text-slate-500">
                      Control de flujo en sala de espera, confirmaciones WhatsApp y consultas programadas
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowNewPacienteModal(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
                    >
                      <Plus className="w-4 h-4" /> Nuevo Paciente
                    </button>
                    <button
                      onClick={() => setShowNewCitaModal(true)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${theme.accentBg} ${theme.accentHover} text-white shadow-xs transition`}
                    >
                      <Calendar className="w-4 h-4" /> Agendar Cita
                    </button>
                  </div>
                </div>

                {/* KPIs rápidos del día */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="text-xs text-slate-500 font-medium">Citas Hoy</div>
                    <div className="text-2xl font-bold text-slate-900 mt-1">{citas.length}</div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="text-xs text-slate-500 font-medium">En Sala de Espera</div>
                    <div className="text-2xl font-bold text-amber-600 mt-1">
                      {citas.filter((c) => c.estado === "En Sala").length}
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="text-xs text-slate-500 font-medium">Atendidos</div>
                    <div className="text-2xl font-bold text-emerald-600 mt-1">
                      {citas.filter((c) => c.estado === "Atendida").length}
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-slate-200">
                    <div className="text-xs text-slate-500 font-medium">Pacientes Registrados</div>
                    <div className={`text-2xl font-bold ${theme.accentText} mt-1`}>{pacientes.length}</div>
                  </div>
                </div>

                {/* Lista de Citas */}
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                  <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Turnos Programados — Hoy
                    </span>
                    <span className="text-xs text-slate-500">{activeClient.medicoTitular}</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {citas.map((cita) => {
                      const pac = pacientes.find((p) => p.id === cita.pacienteId);
                      return (
                        <div
                          key={cita.id}
                          className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/80 transition"
                        >
                          <div className="flex items-start gap-3.5">
                            <div className={`${theme.accentSoftBg} ${theme.accentText} border ${theme.accentSoftBorder} px-3 py-2 rounded-lg text-center min-w-[84px]`}>
                              <div className="text-xs font-bold">{cita.hora}</div>
                              <div className="text-[10px] opacity-75">{cita.id}</div>
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-slate-900 text-sm">
                                  {cita.pacienteNombre}
                                </span>
                                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                                  {cita.edadTexto}
                                </span>
                                <span className="text-xs font-medium text-sky-700 bg-sky-50 px-2 py-0.5 rounded">
                                  {cita.tipo}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 mt-1">{cita.motivo}</p>
                              {pac && (
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  Rep: {pac.representante} ({pac.telefonoRep})
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            <select
                              value={cita.estado}
                              onChange={(e) =>
                                handleUpdateCitaEstado(cita.id, e.target.value as Cita["estado"])
                              }
                              className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border focus:outline-none ${
                                cita.estado === "Atendida"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : cita.estado === "En Sala"
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-white text-slate-700 border-slate-300"
                              }`}
                            >
                              <option value="Pendiente">Pendiente</option>
                              <option value="Confirmada">Confirmada</option>
                              <option value="En Sala">En Sala</option>
                              <option value="Atendida">Atendida</option>
                            </select>

                            {pac && (
                              <button
                                onClick={() =>
                                  handleWhatsAppShare(
                                    pac.telefonoRep,
                                    `Hola ${pac.representante}, le recordamos la cita pediátrica de ${pac.nombre} hoy a las ${cita.hora} en ${activeClient.nombreClinica}.`
                                  )
                                }
                                className="p-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                                title="Enviar recordatorio WhatsApp"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <button
                              onClick={() => {
                                setSelectedPacienteId(cita.pacienteId);
                                setNuevaConsulta((prev) => ({
                                  ...prev,
                                  pacienteId: cita.pacienteId,
                                  motivo: cita.motivo,
                                }));
                                setActiveTab("consultas");
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${theme.accentBg} ${theme.accentHover} text-white transition`}
                            >
                              Atender
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* -------------------------------------------------------------- */}
            {/* MÓDULO: EXPEDIENTE DE PACIENTES ESTILO HUBSPOT 3 COLUMNAS       */}
            {/* -------------------------------------------------------------- */}
            {activeTab === "pacientes" && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Directorio y Expediente Pediátrico
                    </h2>
                    <p className="text-xs text-slate-500">
                      Vista unificada de datos antropométricos, alergias, representante e historial clínico
                    </p>
                  </div>
                  <button
                    onClick={() => setShowNewPacienteModal(true)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold ${theme.accentBg} ${theme.accentHover} text-white shadow-xs`}
                  >
                    <Plus className="w-4 h-4" /> Registrar Paciente
                  </button>
                </div>

                {/* Layout HubSpot 3 Columnas */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  {/* Columna 1: Lista filtrable de pacientes */}
                  <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-3 flex flex-col h-fit">
                    <div className="relative mb-3">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Buscar niño o representante..."
                        value={searchPaciente}
                        onChange={(e) => setSearchPaciente(e.target.value)}
                        className={`w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 ${theme.accentRing}`}
                      />
                    </div>
                    <div className="space-y-1.5 max-h-[520px] overflow-y-auto">
                      {pacientes
                        .filter(
                          (p) =>
                            p.nombre.toLowerCase().includes(searchPaciente.toLowerCase()) ||
                            p.representante.toLowerCase().includes(searchPaciente.toLowerCase())
                        )
                        .map((pac) => (
                          <button
                            key={pac.id}
                            onClick={() => setSelectedPacienteId(pac.id)}
                            className={`w-full text-left p-2.5 rounded-lg border transition ${
                              selectedPaciente.id === pac.id
                                ? `${theme.accentSoftBg} ${theme.accentSoftBorder}`
                                : "border-transparent hover:bg-slate-50"
                            }`}
                          >
                            <div className="font-bold text-xs text-slate-900">{pac.nombre}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {pac.edadTexto} • {pac.sexo === "M" ? "Niño" : "Niña"}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                              Rep: {pac.representante}
                            </div>
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* Columna 2: Ficha Central + Historial Clínico */}
                  <div className="lg:col-span-6 space-y-4">
                    <div className="bg-white rounded-xl border border-slate-200 p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div className={`w-12 h-12 rounded-full ${theme.accentSoftBg} ${theme.accentText} flex items-center justify-center font-bold text-lg`}>
                            {selectedPaciente.nombre.charAt(0)}
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-slate-900">
                              {selectedPaciente.nombre}
                            </h3>
                            <p className="text-xs text-slate-500">
                              {selectedPaciente.id} • Nac: {selectedPaciente.fechaNacimiento} (
                              {selectedPaciente.edadTexto}) • Grupo {selectedPaciente.grupoSanguineo}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {selectedPaciente.estado}
                        </span>
                      </div>

                      {/* Alerta de Alergias */}
                      <div
                        className={`mt-4 p-3 rounded-lg border text-xs flex items-center gap-2 ${
                          selectedPaciente.alergias !== "Ninguna conocida"
                            ? "bg-rose-50 border-rose-200 text-rose-800 font-semibold"
                            : "bg-slate-50 border-slate-200 text-slate-600"
                        }`}
                      >
                        <AlertTriangle
                          className={`w-4 h-4 shrink-0 ${
                            selectedPaciente.alergias !== "Ninguna conocida"
                              ? "text-rose-600"
                              : "text-slate-400"
                          }`}
                        />
                        <span>Alergias registradas: {selectedPaciente.alergias}</span>
                      </div>

                      {/* Antropometría Actual */}
                      <div className="grid grid-cols-3 gap-3 mt-4">
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                          <div className="text-[11px] text-slate-500 flex items-center gap-1">
                            <Weight className="w-3.5 h-3.5 text-sky-600" /> Peso Actual
                          </div>
                          <div className="text-base font-bold text-slate-900 mt-0.5">
                            {selectedPaciente.pesoKg} kg
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                          <div className="text-[11px] text-slate-500 flex items-center gap-1">
                            <Ruler className="w-3.5 h-3.5 text-emerald-600" /> Talla / Longitud
                          </div>
                          <div className="text-base font-bold text-slate-900 mt-0.5">
                            {selectedPaciente.tallaCm} cm
                          </div>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                          <div className="text-[11px] text-slate-500 flex items-center gap-1">
                            <Baby className="w-3.5 h-3.5 text-indigo-600" /> Perím. Cefálico
                          </div>
                          <div className="text-base font-bold text-slate-900 mt-0.5">
                            {selectedPaciente.pcCm} cm
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Timeline de Consultas del Paciente */}
                    <div className="bg-white rounded-xl border border-slate-200 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-slate-900">
                          Evoluciones Clínicas Recientes
                        </h4>
                        <button
                          onClick={() => {
                            setNuevaConsulta((prev) => ({
                              ...prev,
                              pacienteId: selectedPaciente.id,
                            }));
                            setActiveTab("consultas");
                          }}
                          className={`text-xs font-semibold ${theme.accentText} hover:underline`}
                        >
                          + Nueva Evolución
                        </button>
                      </div>
                      <div className="space-y-3">
                        {consultas
                          .filter((c) => c.pacienteId === selectedPaciente.id)
                          .map((con) => (
                            <div
                              key={con.id}
                              className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className={`font-bold ${theme.accentText}`}>{con.fecha}</span>
                                <span className="font-semibold text-slate-700">
                                  {con.diagnosticoCie10}
                                </span>
                              </div>
                              <p className="text-xs text-slate-700">
                                <strong>Motivo:</strong> {con.motivo}
                              </p>
                              <p className="text-xs text-slate-600">
                                <strong>Examen:</strong> {con.examenFisico}
                              </p>
                              <p className="text-xs text-slate-600">
                                <strong>Plan:</strong> {con.planTratamiento}
                              </p>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>

                  {/* Columna 3: Datos del Representante y Acciones Rápidas */}
                  <div className="lg:col-span-3 space-y-4">
                    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Representante Legal
                      </h4>
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {selectedPaciente.representante}
                        </div>
                        <div className="text-xs text-slate-500">{selectedPaciente.cedulaRep}</div>
                        <div className="text-xs text-slate-700 font-medium mt-1">
                          {selectedPaciente.telefonoRep}
                        </div>
                      </div>
                      <button
                        onClick={() =>
                          handleWhatsAppShare(
                            selectedPaciente.telefonoRep,
                            `Hola ${selectedPaciente.representante}, le saludamos desde ${activeClient.nombreClinica} respecto al control de ${selectedPaciente.nombre}.`
                          )
                        }
                        className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                      >
                        <Share2 className="w-3.5 h-3.5" /> Contactar por WhatsApp
                      </button>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Acciones Clínicas
                      </h4>
                      <button
                        onClick={() => {
                          setCalcPacienteId(selectedPaciente.id);
                          setActiveTab("farmacia");
                        }}
                        disabled={activeClient.moduloCodigo === "MOD-1"}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium bg-slate-50 hover:bg-slate-100 text-slate-800 flex items-center justify-between disabled:opacity-50"
                      >
                        <span>Calcular Dosis y Récipe</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setActiveTab("vacunas")}
                        disabled={activeClient.moduloCodigo === "MOD-1"}
                        className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium bg-slate-50 hover:bg-slate-100 text-slate-800 flex items-center justify-between disabled:opacity-50"
                      >
                        <span>Ver Carnet Vacunación</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* -------------------------------------------------------------- */}
            {/* MÓDULO: CONSULTAS Y CRECIMIENTO OMS                            */}
            {/* -------------------------------------------------------------- */}
            {activeTab === "consultas" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5">
                  <h2 className="text-lg font-bold text-slate-900 mb-1">
                    Registrar Consulta Pediátrica
                  </h2>
                  <p className="text-xs text-slate-500 mb-4">
                    Actualiza automáticamente la antropometría del paciente y su historial CIE-10
                  </p>

                  <form onSubmit={handleSaveConsulta} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Paciente Pediátrico
                      </label>
                      <select
                        value={nuevaConsulta.pacienteId}
                        onChange={(e) =>
                          setNuevaConsulta({ ...nuevaConsulta, pacienteId: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                      >
                        {pacientes.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre} ({p.edadTexto} — Peso ref: {p.pesoKg} kg)
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Signos Vitales y Antropometría */}
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">Peso (kg)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={nuevaConsulta.pesoKg}
                          onChange={(e) =>
                            setNuevaConsulta({ ...nuevaConsulta, pesoKg: e.target.value })
                          }
                          className="w-full mt-1 border border-slate-300 rounded px-2 py-1 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">Talla (cm)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={nuevaConsulta.tallaCm}
                          onChange={(e) =>
                            setNuevaConsulta({ ...nuevaConsulta, tallaCm: e.target.value })
                          }
                          className="w-full mt-1 border border-slate-300 rounded px-2 py-1 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">PC (cm)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={nuevaConsulta.pcCm}
                          onChange={(e) =>
                            setNuevaConsulta({ ...nuevaConsulta, pcCm: e.target.value })
                          }
                          className="w-full mt-1 border border-slate-300 rounded px-2 py-1 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">Temp (°C)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={nuevaConsulta.tempC}
                          onChange={(e) =>
                            setNuevaConsulta({ ...nuevaConsulta, tempC: e.target.value })
                          }
                          className="w-full mt-1 border border-slate-300 rounded px-2 py-1 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">FC (lpm)</label>
                        <input
                          type="number"
                          value={nuevaConsulta.fc}
                          onChange={(e) =>
                            setNuevaConsulta({ ...nuevaConsulta, fc: e.target.value })
                          }
                          className="w-full mt-1 border border-slate-300 rounded px-2 py-1 text-xs bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500">FR (rpm)</label>
                        <input
                          type="number"
                          value={nuevaConsulta.fr}
                          onChange={(e) =>
                            setNuevaConsulta({ ...nuevaConsulta, fr: e.target.value })
                          }
                          className="w-full mt-1 border border-slate-300 rounded px-2 py-1 text-xs bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Motivo de Consulta y Enfermedad Actual
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ej: Control de puericultura o cuadro febril de 48h..."
                        value={nuevaConsulta.motivo}
                        onChange={(e) =>
                          setNuevaConsulta({ ...nuevaConsulta, motivo: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Examen Físico Pediátrico
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Hallazgos cardiopulmonares, ORL, abdomen, hidratación..."
                        value={nuevaConsulta.examenFisico}
                        onChange={(e) =>
                          setNuevaConsulta({ ...nuevaConsulta, examenFisico: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Diagnóstico CIE-10
                      </label>
                      <select
                        value={nuevaConsulta.diagnosticoCie10}
                        onChange={(e) =>
                          setNuevaConsulta({ ...nuevaConsulta, diagnosticoCie10: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
                      >
                        {CATALOGO_CIE10_PEDIATRICO.map((c) => (
                          <option key={c.codigo} value={`${c.codigo} - ${c.descripcion}`}>
                            {c.codigo} — {c.descripcion}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Plan Terapéutico e Indicaciones
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Indicaciones generales, signos de alarma, alimentación..."
                        value={nuevaConsulta.planTratamiento}
                        onChange={(e) =>
                          setNuevaConsulta({ ...nuevaConsulta, planTratamiento: e.target.value })
                        }
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                      />
                    </div>

                    <button
                      type="submit"
                      className={`w-full py-2.5 rounded-lg ${theme.accentBg} ${theme.accentHover} text-white font-semibold text-xs shadow-xs transition`}
                    >
                      Guardar Evolución Clínica
                    </button>
                  </form>
                </div>

                {/* Historial de últimas consultas */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-white rounded-xl border border-slate-200 p-5">
                    <h3 className="text-sm font-bold text-slate-900 mb-3">
                      Últimas Consultas Registradas
                    </h3>
                    <div className="space-y-3 max-h-[560px] overflow-y-auto">
                      {consultas.map((c) => (
                        <div
                          key={c.id}
                          className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-slate-900">
                              {c.pacienteNombre}
                            </span>
                            <span className="text-[11px] text-slate-500">{c.fecha}</span>
                          </div>
                          <div className={`text-[11px] font-semibold ${theme.accentText}`}>
                            {c.diagnosticoCie10}
                          </div>
                          <div className="text-[11px] text-slate-600">
                            Peso: {c.pesoKg} kg • Talla: {c.tallaCm} cm • Temp: {c.tempC}°C
                          </div>
                          <p className="text-xs text-slate-700 pt-1">{c.planTratamiento}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* -------------------------------------------------------------- */}
            {/* MÓDULO: VACUNACIÓN PAI VENEZUELA                               */}
            {/* -------------------------------------------------------------- */}
            {activeTab === "vacunas" && (
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Control de Inmunizaciones (Esquema PAI Venezuela)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Registro de dosis aplicadas, lotes y recordatorios de refuerzos
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                        <th className="py-3 px-4">Paciente</th>
                        <th className="py-3 px-4">Biológico / Vacuna</th>
                        <th className="py-3 px-4">Dosis / Edad</th>
                        <th className="py-3 px-4">Lote</th>
                        <th className="py-3 px-4">Próxima Dosis</th>
                        <th className="py-3 px-4">Estado</th>
                        <th className="py-3 px-4 text-right">Acción</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {vacunas.map((v) => (
                        <tr key={v.id} className="hover:bg-slate-50">
                          <td className="py-3.5 px-4 font-bold text-slate-900">
                            {v.pacienteNombre}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-slate-800">{v.vacuna}</td>
                          <td className="py-3.5 px-4 text-slate-600">
                            {v.dosis} ({v.edadRecomendada})
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-600">{v.lote}</td>
                          <td className="py-3.5 px-4 text-slate-600">{v.proximaDosis}</td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-semibold ${
                                v.estado === "Aplicada"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {v.estado}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {v.estado !== "Aplicada" ? (
                              <button
                                onClick={() => handleAplicarVacuna(v.id)}
                                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                              >
                                Registrar Aplicación
                              </button>
                            ) : (
                              <span className="text-slate-400">Aplicada ({v.fechaAplicacion})</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* -------------------------------------------------------------- */}
            {/* MÓDULO: CALCULADORA DE DOSIS PEDIÁTRICA Y RÉCIPE MÉDICO        */}
            {/* -------------------------------------------------------------- */}
            {activeTab === "farmacia" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Calculadora por Peso */}
                <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-4 h-fit">
                  <div className="flex items-center gap-2">
                    <Pill className={`w-5 h-5 ${theme.accentText}`} />
                    <h2 className="text-base font-bold text-slate-900">
                      Calculadora de Dosis por Peso
                    </h2>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Seleccionar Paciente
                    </label>
                    <select
                      value={calcPacienteId}
                      onChange={(e) => setCalcPacienteId(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
                    >
                      {pacientes.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre} — Peso: {p.pesoKg} kg ({p.edadTexto})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Medicamento Pediátrico
                    </label>
                    <select
                      value={calcMedId}
                      onChange={(e) => setCalcMedId(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
                    >
                      {medicamentos.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nombre} ({m.presentacion})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={`p-4 rounded-xl ${theme.accentSoftBg} border ${theme.accentSoftBorder} space-y-2`}>
                    <div className={`text-xs font-semibold ${theme.accentText}`}>
                      Resultado Calculado ({dosisCalculadaObj.paciente.pesoKg} kg)
                    </div>
                    <div className="text-2xl font-extrabold text-slate-900">
                      {dosisCalculadaObj.mlPorToma} ml{" "}
                      <span className="text-sm font-normal text-slate-600">
                        ({dosisCalculadaObj.mgPorToma} mg) cada {dosisCalculadaObj.cadaHoras} horas
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {dosisCalculadaObj.medicamento.indicacion}
                    </p>
                  </div>

                  <button
                    onClick={handleAgregarAReceta}
                    className={`w-full py-2.5 rounded-lg ${theme.accentBg} ${theme.accentHover} text-white font-semibold text-xs flex items-center justify-center gap-1.5`}
                  >
                    <Plus className="w-4 h-4" /> Agregar al Récipe Médico
                  </button>
                </div>

                {/* Vista Previa del Récipe */}
                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">
                        {activeClient.nombreClinica}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {activeClient.medicoTitular} • {activeClient.especialidad}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                      >
                        <Printer className="w-3.5 h-3.5" /> Imprimir / PDF
                      </button>
                      <button
                        onClick={() => {
                          const texto = `Récipe Médico - ${activeClient.nombreClinica}\nPaciente: ${dosisCalculadaObj.paciente.nombre}\n${recetaItems
                            .map((r, i) => `${i + 1}. ${r.medicamento}: ${r.dosisCalculada} ${r.frecuencia} ${r.duracion}`)
                            .join("\n")}`;
                          handleWhatsAppShare(dosisCalculadaObj.paciente.telefonoRep, texto);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        <Share2 className="w-3.5 h-3.5" /> WhatsApp
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg flex flex-wrap justify-between gap-2">
                    <span>
                      <strong>Paciente:</strong> {dosisCalculadaObj.paciente.nombre}
                    </span>
                    <span>
                      <strong>Peso:</strong> {dosisCalculadaObj.paciente.pesoKg} kg
                    </span>
                    <span>
                      <strong>Fecha:</strong> 20/05/2026
                    </span>
                  </div>

                  {recetaItems.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
                      Calcula una dosis en el panel izquierdo y haz clic en &ldquo;Agregar al Récipe Médico&rdquo;.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {recetaItems.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg border border-slate-200 flex items-start justify-between gap-3"
                        >
                          <div className="text-xs">
                            <div className="font-bold text-slate-900">
                              {idx + 1}. {item.medicamento}
                            </div>
                            <div className={`${theme.accentText} font-semibold mt-0.5`}>
                              Administrar: {item.dosisCalculada} — {item.frecuencia} ({item.duracion})
                            </div>
                          </div>
                          <button
                            onClick={() =>
                              setRecetaItems((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* -------------------------------------------------------------- */}
            {/* MÓDULO: PRESUPUESTOS Y CAJA MULTIMONEDA BCV (SOLO MOD-3)       */}
            {/* -------------------------------------------------------------- */}
            {activeTab === "presupuestos" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Emitir Comprobante */}
                  <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 h-fit">
                    <h2 className="text-base font-bold text-slate-900 mb-3">
                      Registrar Cobro / Presupuesto
                    </h2>
                    <form onSubmit={handleAddPresupuesto} className="space-y-3 text-xs">
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Paciente</label>
                        <input
                          type="text"
                          value={newPresupuesto.pacienteNombre}
                          onChange={(e) =>
                            setNewPresupuesto({ ...newPresupuesto, pacienteNombre: e.target.value })
                          }
                          className="w-full border border-slate-300 rounded-lg px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="font-semibold text-slate-700 block mb-1">Concepto</label>
                        <input
                          type="text"
                          value={newPresupuesto.concepto}
                          onChange={(e) =>
                            setNewPresupuesto({ ...newPresupuesto, concepto: e.target.value })
                          }
                          className="w-full border border-slate-300 rounded-lg px-3 py-2"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="font-semibold text-slate-700 block mb-1">Monto USD</label>
                          <input
                            type="number"
                            value={newPresupuesto.montoUSD}
                            onChange={(e) =>
                              setNewPresupuesto({ ...newPresupuesto, montoUSD: e.target.value })
                            }
                            className="w-full border border-slate-300 rounded-lg px-3 py-2"
                          />
                        </div>
                        <div>
                          <label className="font-semibold text-slate-700 block mb-1">Método</label>
                          <select
                            value={newPresupuesto.metodoPago}
                            onChange={(e) =>
                              setNewPresupuesto({
                                ...newPresupuesto,
                                metodoPago: e.target.value as PresupuestoFactura["metodoPago"],
                              })
                            }
                            className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                          >
                            <option value="Zelle">Zelle</option>
                            <option value="Pago Móvil">Pago Móvil</option>
                            <option value="Efectivo USD">Efectivo USD</option>
                            <option value="Punto de Venta">Punto de Venta</option>
                          </select>
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                        Equivalente BCV: Bs.{" "}
                        {((parseFloat(newPresupuesto.montoUSD) || 0) * tasaBCV).toLocaleString(
                          "es-VE",
                          { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                        )}
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                      >
                        Emitir Recibo de Caja
                      </button>
                    </form>
                  </div>

                  {/* Listado de Movimientos */}
                  <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">
                        Movimientos de Caja (USD / Bs BCV)
                      </h3>
                      <span className="text-xs font-semibold text-emerald-700">
                        Total: $
                        {presupuestos.reduce((acc, p) => acc + p.montoUSD, 0).toFixed(2)} USD
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                            <th className="py-3 px-4">Recibo</th>
                            <th className="py-3 px-4">Paciente / Concepto</th>
                            <th className="py-3 px-4">USD</th>
                            <th className="py-3 px-4">Bolívares (BCV)</th>
                            <th className="py-3 px-4">Método</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {presupuestos.map((f) => (
                            <tr key={f.id} className="hover:bg-slate-50">
                              <td className="py-3 px-4 font-mono font-semibold">{f.id}</td>
                              <td className="py-3 px-4">
                                <div className="font-bold text-slate-900">{f.pacienteNombre}</div>
                                <div className="text-slate-500">{f.concepto}</div>
                              </td>
                              <td className="py-3 px-4 font-bold text-slate-900">
                                ${f.montoUSD.toFixed(2)}
                              </td>
                              <td className="py-3 px-4 text-emerald-700 font-semibold">
                                Bs. {f.montoBs.toLocaleString("es-VE", { minimumFractionDigits: 2 })}
                              </td>
                              <td className="py-3 px-4">{f.metodoPago}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* -------------------------------------------------------------- */}
            {/* MÓDULO: INVENTARIO CLÍNICO (SOLO MOD-3)                        */}
            {/* -------------------------------------------------------------- */}
            {activeTab === "inventario" && (
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h2 className="text-lg font-bold text-slate-900">
                    Inventario de Medicamentos y Biológicos
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                        <th className="py-3 px-4">Código</th>
                        <th className="py-3 px-4">Producto</th>
                        <th className="py-3 px-4">Presentación</th>
                        <th className="py-3 px-4">Stock</th>
                        <th className="py-3 px-4">Ref. USD</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {medicamentos.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono">{m.id}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">{m.nombre}</td>
                          <td className="py-3 px-4 text-slate-600">{m.presentacion}</td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                              {m.stock} unid.
                            </span>
                          </td>
                          <td className="py-3 px-4 font-semibold">${m.precioUSD.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* -------------------------------------------------------------- */}
            {/* MÓDULO: STAFF MÉDICO (SOLO MOD-3)                              */}
            {/* -------------------------------------------------------------- */}
            {activeTab === "medicos" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {STAFF_MEDICO.map((med) => (
                  <div
                    key={med.id}
                    className="bg-white rounded-xl border border-slate-200 p-5 flex items-start gap-4"
                  >
                    <div className={`w-12 h-12 rounded-xl ${theme.accentSoftBg} ${theme.accentText} flex items-center justify-center font-bold`}>
                      <Stethoscope className="w-6 h-6" />
                    </div>
                    <div className="space-y-1 text-xs">
                      <h3 className="text-base font-bold text-slate-900">{med.nombre}</h3>
                      <p className={`${theme.accentText} font-semibold`}>{med.especialidad}</p>
                      <p className="text-slate-500">
                        {med.mpps} • {med.cm}
                      </p>
                      <p className="text-slate-600">Horario: {med.horario}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* -------------------------------------------------------------- */}
            {/* MÓDULO: CATÁLOGO CIE-10 PEDIÁTRICO                             */}
            {/* -------------------------------------------------------------- */}
            {activeTab === "cie10" && (
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-slate-900">
                    Catálogo Rápido CIE-10 Pediátrico
                  </h2>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Buscar código o patología..."
                      value={searchCie10}
                      onChange={(e) => setSearchCie10(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
                <div className="divide-y divide-slate-100">
                  {CATALOGO_CIE10_PEDIATRICO.filter(
                    (c) =>
                      c.codigo.toLowerCase().includes(searchCie10.toLowerCase()) ||
                      c.descripcion.toLowerCase().includes(searchCie10.toLowerCase())
                  ).map((item) => (
                    <div key={item.codigo} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <span className={`font-mono font-bold ${theme.accentText} mr-2`}>
                          {item.codigo}
                        </span>
                        <span className="text-slate-800 font-medium">{item.descripcion}</span>
                      </div>
                      <button
                        onClick={() => {
                          setNuevaConsulta((prev) => ({
                            ...prev,
                            diagnosticoCie10: `${item.codigo} - ${item.descripcion}`,
                          }));
                          setActiveTab("consultas");
                          showToast(`Diagnóstico ${item.codigo} seleccionado para consulta`);
                        }}
                        className="text-sky-600 hover:underline font-semibold"
                      >
                        Usar en consulta
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </main>
        )}
      </div>

      {/* ==================================================================== */}
      {/* MODAL: NUEVO PACIENTE                                                */}
      {/* ==================================================================== */}
      {showNewPacienteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900">Registrar Nuevo Paciente Pediátrico</h3>
              <button onClick={() => setShowNewPacienteModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreatePaciente} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Nombre del Niño(a)*</label>
                  <input
                    type="text"
                    required
                    value={newPacForm.nombre}
                    onChange={(e) => setNewPacForm({ ...newPacForm, nombre: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Edad Descriptiva</label>
                  <input
                    type="text"
                    value={newPacForm.edadTexto}
                    onChange={(e) => setNewPacForm({ ...newPacForm, edadTexto: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Peso (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newPacForm.pesoKg}
                    onChange={(e) => setNewPacForm({ ...newPacForm, pesoKg: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Talla (cm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newPacForm.tallaCm}
                    onChange={(e) => setNewPacForm({ ...newPacForm, tallaCm: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Sexo</label>
                  <select
                    value={newPacForm.sexo}
                    onChange={(e) =>
                      setNewPacForm({ ...newPacForm, sexo: e.target.value as "M" | "F" })
                    }
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                  >
                    <option value="M">Masculino</option>
                    <option value="F">Femenino</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Representante*</label>
                  <input
                    type="text"
                    required
                    value={newPacForm.representante}
                    onChange={(e) =>
                      setNewPacForm({ ...newPacForm, representante: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Teléfono WhatsApp</label>
                  <input
                    type="text"
                    value={newPacForm.telefonoRep}
                    onChange={(e) => setNewPacForm({ ...newPacForm, telefonoRep: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Alergias Conocidas</label>
                <input
                  type="text"
                  value={newPacForm.alergias}
                  onChange={(e) => setNewPacForm({ ...newPacForm, alergias: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewPacienteModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-lg ${theme.accentBg} text-white font-semibold`}
                >
                  Guardar Paciente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: NUEVA CITA                                                    */}
      {/* ==================================================================== */}
      {showNewCitaModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900">Agendar Nueva Cita</h3>
              <button onClick={() => setShowNewCitaModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateCita} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Paciente</label>
                <select
                  value={newCitaForm.pacienteId}
                  onChange={(e) => setNewCitaForm({ ...newCitaForm, pacienteId: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                >
                  {pacientes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} ({p.edadTexto})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Hora</label>
                  <input
                    type="text"
                    value={newCitaForm.hora}
                    onChange={(e) => setNewCitaForm({ ...newCitaForm, hora: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tipo</label>
                  <select
                    value={newCitaForm.tipo}
                    onChange={(e) =>
                      setNewCitaForm({ ...newCitaForm, tipo: e.target.value as Cita["tipo"] })
                    }
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                  >
                    <option value="Control Niño Sano">Control Niño Sano</option>
                    <option value="Consulta Morbilidad">Consulta Morbilidad</option>
                    <option value="Vacunación">Vacunación</option>
                    <option value="Emergencia">Emergencia</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Motivo</label>
                <input
                  type="text"
                  value={newCitaForm.motivo}
                  onChange={(e) => setNewCitaForm({ ...newCitaForm, motivo: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewCitaModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-lg ${theme.accentBg} text-white font-semibold`}
                >
                  Confirmar Cita
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: REGISTRAR CLIENTE SAAS (SOLO OWNER)                           */}
      {/* ==================================================================== */}
      {isOwner && showNewClienteSaaSModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900">
                Registrar Nueva Clínica / Consultorio SaaS
              </h3>
              <button onClick={() => setShowNewClienteSaaSModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateSaasClient} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Nombre de la Clínica*
                  </label>
                  <input
                    type="text"
                    required
                    value={newSaasClient.nombreClinica}
                    onChange={(e) =>
                      setNewSaasClient({ ...newSaasClient, nombreClinica: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Médico Titular*</label>
                  <input
                    type="text"
                    required
                    value={newSaasClient.medicoTitular}
                    onChange={(e) =>
                      setNewSaasClient({ ...newSaasClient, medicoTitular: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Correo de Acceso (Login)*
                  </label>
                  <input
                    type="email"
                    required
                    value={newSaasClient.email}
                    onChange={(e) => setNewSaasClient({ ...newSaasClient, email: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Contraseña Inicial
                  </label>
                  <input
                    type="text"
                    value={newSaasClient.passwordInicial}
                    onChange={(e) =>
                      setNewSaasClient({ ...newSaasClient, passwordInicial: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Ciudad / Estado</label>
                  <input
                    type="text"
                    value={newSaasClient.ciudad}
                    onChange={(e) => setNewSaasClient({ ...newSaasClient, ciudad: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Módulo Contratado</label>
                  <select
                    value={newSaasClient.moduloCodigo}
                    onChange={(e) =>
                      setNewSaasClient({
                        ...newSaasClient,
                        moduloCodigo: e.target.value as ModuloCodigo,
                      })
                    }
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white font-semibold"
                  >
                    <option value="MOD-1">MOD-1: Esencial ($25/mes)</option>
                    <option value="MOD-2">MOD-2: Pediátrico ($45/mes)</option>
                    <option value="MOD-3">MOD-3: Multi-Consultorio Pro ($75/mes)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewClienteSaaSModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-sky-600 text-white font-semibold"
                >
                  Crear Clínica y Usuario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: CREAR NUEVO USUARIO (SOLO OWNER)                              */}
      {/* ==================================================================== */}
      {isOwner && showNewUsuarioModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900">Crear Nuevo Usuario de Acceso</h3>
              <button onClick={() => setShowNewUsuarioModal(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreateUsuario} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nombre Completo*</label>
                <input
                  type="text"
                  required
                  value={newUserForm.nombre}
                  onChange={(e) => setNewUserForm({ ...newUserForm, nombre: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Correo Electrónico*</label>
                <input
                  type="email"
                  required
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contraseña*</label>
                <input
                  type="text"
                  required
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Rol</label>
                  <select
                    value={newUserForm.rol}
                    onChange={(e) =>
                      setNewUserForm({
                        ...newUserForm,
                        rol: e.target.value as UsuarioSaaS["rol"],
                      })
                    }
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                  >
                    <option value="ADMIN_CLINICA">Admin Clínica</option>
                    <option value="MEDICO">Médico</option>
                    <option value="OWNER">Propietario SaaS</option>
                  </select>
                </div>
                {newUserForm.rol !== "OWNER" && (
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Clínica</label>
                    <select
                      value={newUserForm.clienteId}
                      onChange={(e) =>
                        setNewUserForm({ ...newUserForm, clienteId: e.target.value })
                      }
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                    >
                      {clientes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombreClinica}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewUsuarioModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold"
                >
                  Guardar Usuario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
