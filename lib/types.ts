export type OwnerMenuKey =
  | "Métricas y Resumen"
  | "Clientes SaaS"
  | "Módulos y Precios"
  | "Caja del Propietario";

export type ViewMode = "table" | "kanban_h" | "kanban_v";

export type ThemePresetId =
  | "zafiro_suave"
  | "menta_clinica"
  | "lavanda_serena"
  | "carbon_pro";

export interface ThemePreset {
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

export interface SaasModuleSpec {
  id: string;
  name: string;
  priceUsd: number;
  maxUsers: number;
  summary: string;
  dataAndPermissions: string;
  includedTabs: string[];
  active: boolean;
}

export type UserPermissionKey =
  | "canCreateUsers"
  | "canChangePassword"
  | "canEditClinicalRecords"
  | "canIssueRecipesAndDocs"
  | "canManagePharmacyOrders"
  | "canViewFinancials";

export type UserPermissionsMap = Record<UserPermissionKey, boolean>;

export interface RegisteredClientUser {
  id: string;
  name: string;
  username: string;
  password?: string;
  roleLabel: string;
  specialty?: string;
  mppsCode?: string;
  permissions?: UserPermissionsMap;
  active: boolean;
}

export interface SaasClientAccount {
  id: string;
  clientName: string;
  ownerName: string;
  email: string;
  accessPassword?: string;
  spreadsheetId: string;
  planName: string;
  moduleId?: string;
  monthlyPriceUsd: number;
  status: "Activo" | "Por vencer" | "Suspendido";
  dueDate: string;
  moduleIds: string[];
  userLimit: number;
  users: RegisteredClientUser[];
  logoUrl?: string;
  specialty?: string;
  mppsCode?: string;
  address?: string;
  notes?: string;
}

export interface OwnerCashMovement {
  id: string;
  date: string;
  type: "Entrada" | "Salida";
  category: string;
  counterparty: string;
  clientId?: string;
  concept: string;
  amountUsd: number;
  bcvRate: number;
  method: "Pago Móvil" | "Zelle" | "Efectivo USD" | "Transferencia" | "Tarjeta / Online";
  reference: string;
  status: "Recibido" | "Pagado" | "Pendiente";
  notes?: string;
}

export interface ClinicalNavItem {
  name: string;
  subtitle: string;
}

export interface SheetsApiResponse {
  headers?: string[];
  records?: Record<string, string>[];
  configMap?: Record<string, string>;
  headerRowIndex?: number;
  sheetMissing?: boolean;
  localOnly?: boolean;
  error?: string;
}

export type ClinicalDocumentType =
  | "Récipe Médico"
  | "Orden de Laboratorio"
  | "Estudios / Eco / Rx"
  | "Constancia Niño Sano"
  | "Justificativo / Reposo"
  | "Informe Médico";

export interface PatientSummaryOption {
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

export interface ConsultationOption {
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

export interface DoctorProfile {
  id: string;
  name: string;
  specialty: string;
  mpps: string;
  college: string;
  office: string;
  feeUsd: string;
}

export interface SavedClinicalDocument {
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

export interface PediatricDrugPreset {
  id: string;
  label: string;
  presentation: string;
  mgPerKgPerDay: number;
  dosesPerDay: number;
  mgPer5Ml: number;
}

export interface VaccineCatalogItem {
  id: string;
  name: string;
  priceUsd: number;
  stock?: number;
  lot: string;
  nextDoseInterval?: string | number;
  defaultDose?: string;
}

export interface BillingRecord {
  id: string;
  date: string;
  patientId: string;
  patientName: string;
  representative: string;
  phone: string;
  category?: string;
  method?: string;
  followUpNote?: string;
  concept: string;
  amountUsd: number;
  bcvRate?: number;
  amountBs?: number;
  paymentMethod?: string;
  status: "Pagado" | "Pendiente" | "Anulado" | string;
  reference: string;
  notes?: string;
}

export interface InventoryItemRecord {
  id: string;
  name: string;
  category: string;
  sku?: string;
  stock?: number;
  initialStock: number;
  inQty: number;
  outQty: number;
  minStock: number;
  unitCostUsd?: number;
  costUsd: number;
  priceUsd?: number;
  salePriceUsd: number;
  lot: string;
  expiryDate?: string;
  expirationDate?: string;
  notes?: string;
}

export interface ServiceCostItem {
  id: string;
  serviceName: string;
  category?: string;
  costUsd?: number;
  priceUsd?: number;
  marginPercent?: number;
  active?: boolean;
  notes?: string;
}

export type InventoryItem = InventoryItemRecord;
