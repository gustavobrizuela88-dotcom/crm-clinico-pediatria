"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BillingView,
  InventoryView,
} from "@/components/BillingAndInventoryViews";
import { ClinicalDocumentsModal } from "@/components/ClinicalDocumentsModal";
import { ClinicalKanbanBoard, ViewModeToggle } from "@/components/KanbanBoard";
import { NavVectorIcon } from "@/components/NavVectorIcon";
import { OwnerWorkspace } from "@/components/OwnerWorkspace";
import {
  ALL_CLINICAL_TABS,
  badgeStyle,
  CLINICAL_NAV,
  computeNextDoseDate,
  DEFAULT_BCV_RATE,
  DEFAULT_MODULE_FIELDS,
  DEFAULT_SAAS_MODULES,
  DEFAULT_SPREADSHEET_ID,
  DELETABLE_MODULES,
  EDITABLE_MODULES,
  enrichRowWithClientInfo,
  formatBcvRate,
  getRecordId,
  INITIAL_BILLING_RECORDS,
  INITIAL_CONSULTATIONS,
  INITIAL_INVENTORY_ITEMS,
  INITIAL_OWNER_CASH_MOVEMENTS,
  INITIAL_PATIENTS,
  INITIAL_SAAS_CLIENTS,
  INITIAL_SEED_RECORDS,
  INITIAL_SERVICE_COSTS,
  isBannerHeaderName,
  isBannerOrHeaderNoiseRow,
  isValidPatientName,
  normalizeKey,
  normalizeRole,
  normalizeSheetRow,
  parseNumericValue,
  patientToRecordRow,
  pickField,
  resolveCellValue,
  THEME_PRESETS,
  VACCINE_CATALOG,
} from "@/lib/crm-data";
import {
  BillingRecord,
  ClinicConfigSettings,
  ClinicalDocumentType,
  ConsultationOption,
  DoctorProfile,
  InventoryItemRecord,
  OwnerCashMovement,
  OwnerMenuKey,
  PatientSummaryOption,
  SaasClientAccount,
  SaasModuleSpec,
  SavedClinicalDocument,
  ServiceCostItem,
  SheetsApiResponse,
  ThemePresetId,
  ViewMode,
} from "@/lib/types";

const ROLE_STORAGE_KEY = "crm_role_mode";
const THEME_STORAGE_KEY = "crm_theme_preset";
const SHEET_ID_STORAGE_KEY = "crm_spreadsheet_id";
const CLIENT_ID_STORAGE_KEY = "crm_active_client_id";
const CLIENTS_STORAGE_KEY = "crm_saas_clients_v2";
const MODULES_STORAGE_KEY = "crm_saas_modules_v2";
const CASH_STORAGE_KEY = "crm_owner_cash_v2";
const BCV_STORAGE_KEY = "crm_bcv_rate_v2";

function safeReadLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWriteLocalJson<T>(key: string, data: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export default function Page() {
  const [role, setRole] = useState<string>("cliente");
  const [roleReady, setRoleReady] = useState<boolean>(false);
  const [ownerViewingClientCrm, setOwnerViewingClientCrm] =
    useState<boolean>(false);
  const [themeId, setThemeId] = useState<ThemePresetId>("zafiro_suave");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [spreadsheetId, setSpreadsheetId] = useState<string>(
    DEFAULT_SPREADSHEET_ID
  );

  const [bcvRate, setBcvRate] = useState<number>(DEFAULT_BCV_RATE);
  const [clinicConfig, setClinicConfig] = useState<ClinicConfigSettings>({
    clinicName: "Clínica del Niño Sano",
    doctorTitular: "Dr. Gustavo Brizuela (Pediatra Puericultor)",
    specialty: "Pediatría Médica y Puericultura",
    mpps: "MPPS 104521 · CMDLT 8452",
    addressPhone: "Caracas / Valencia · Atención Pediátrica Integral",
    bcvRate: DEFAULT_BCV_RATE,
  });

  // Owner SaaS State
  const [ownerMenu, setOwnerMenu] =
    useState<OwnerMenuKey>("Métricas y Resumen");
  const [clients, setClients] =
    useState<SaasClientAccount[]>(INITIAL_SAAS_CLIENTS);
  const [selectedClientId, setSelectedClientId] = useState<string>(
    INITIAL_SAAS_CLIENTS[0].id
  );
  const [modules, setModules] = useState<SaasModuleSpec[]>(DEFAULT_SAAS_MODULES);
  const [cashMovements, setCashMovements] = useState<OwnerCashMovement[]>(
    INITIAL_OWNER_CASH_MOVEMENTS
  );

  const [actionFeedback, setActionFeedback] = useState<string>("");

  // Clinical CRM State
  const [clinicalTab, setClinicalTab] = useState<string>("Consultas");
  const [clinicalViewMode, setClinicalViewMode] = useState<ViewMode>("table");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [headers, setHeaders] = useState<string[]>(
    DEFAULT_MODULE_FIELDS.Consultas
  );
  const [records, setRecords] = useState<Record<string, string>[]>(
    INITIAL_SEED_RECORDS.Consultas
  );
  const [patientOptions, setPatientOptions] =
    useState<PatientSummaryOption[]>(INITIAL_PATIENTS);
  const [consultationOptions, setConsultationOptions] = useState<
    ConsultationOption[]
  >(INITIAL_CONSULTATIONS);
  const [doctorOptions, setDoctorOptions] = useState<string[]>([
    "Dr. Gustavo Brizuela (Pediatra Puericultor)",
    "Dra. Ana Karina Silva (Pediatra Neumonólogo)",
  ]);
  const [doctorProfiles, setDoctorProfiles] = useState<DoctorProfile[]>([]);
  const [savedDocuments, setSavedDocuments] = useState<SavedClinicalDocument[]>(
    []
  );
  const [detailRowModal, setDetailRowModal] = useState<{
    title: string;
    rowId: string;
    entries: { label: string; value: string }[];
  } | null>(null);

  const sheetCacheRef = useRef<
    Record<string, { headers: string[]; records: Record<string, string>[] }>
  >({});

  const patientOptionsRef = useRef<PatientSummaryOption[]>(INITIAL_PATIENTS);
  patientOptionsRef.current = patientOptions;

  const savedDocumentsRef = useRef<SavedClinicalDocument[]>([]);
  savedDocumentsRef.current = savedDocuments;

  // Billing & Inventory State
  const [billingRecords, setBillingRecords] = useState<BillingRecord[]>(
    INITIAL_BILLING_RECORDS
  );
  const [serviceCosts, setServiceCosts] = useState<ServiceCostItem[]>(
    INITIAL_SERVICE_COSTS
  );
  const [billingModalOpen, setBillingModalOpen] = useState<boolean>(false);
  const [editingBillingId, setEditingBillingId] = useState<string | null>(null);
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

  const isOwnerRole = normalizeRole(role) === "propietario";
  const showOwnerDashboard = isOwnerRole && !ownerViewingClientCrm;
  const theme = THEME_PRESETS[themeId] || THEME_PRESETS.zafiro_suave;

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) || clients[0],
    [clients, selectedClientId]
  );

  // Determine allowed clinical tabs for the active client's module
  const allowedClinicalNav = useMemo(() => {
    if (isOwnerRole && ownerViewingClientCrm) {
      return CLINICAL_NAV;
    }
    const matchedMod = modules.find(
      (m) =>
        m.id === selectedClient?.moduleId ||
        m.name === selectedClient?.planName
    );
    const tabs =
      matchedMod?.includedTabs && matchedMod.includedTabs.length > 0
        ? matchedMod.includedTabs
        : ALL_CLINICAL_TABS;
    return CLINICAL_NAV.filter((nav) => tabs.includes(nav.name));
  }, [isOwnerRole, ownerViewingClientCrm, modules, selectedClient]);

  // Initial load from localStorage + SaaS Master Google Sheets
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

      const savedBcv = window.localStorage.getItem(BCV_STORAGE_KEY);
      if (savedBcv) {
        const parsedBcv = parseFloat(savedBcv);
        if (Number.isFinite(parsedBcv) && parsedBcv > 0) {
          setBcvRate(parsedBcv);
        }
      }

      const localClients = safeReadLocalJson<SaasClientAccount[]>(
        CLIENTS_STORAGE_KEY,
        []
      );
      if (localClients.length > 0) setClients(localClients);

      const localMods = safeReadLocalJson<SaasModuleSpec[]>(
        MODULES_STORAGE_KEY,
        []
      );
      if (localMods.length > 0) setModules(localMods);

      const localCash = safeReadLocalJson<OwnerCashMovement[]>(
        CASH_STORAGE_KEY,
        []
      );
      if (localCash.length > 0) setCashMovements(localCash);
    } catch {
      // Ignore storage errors
    } finally {
      setRoleReady(true);
    }
  }, []);

  // Load SaaS master sheets (Clientes_SaaS, Modulos_SaaS, Finanzas_Propietario)
  useEffect(() => {
    if (!roleReady) return;
    let cancelled = false;

    const loadMasterSaas = async () => {
      try {
        const [clientsRes, modsRes, cashRes] = await Promise.all([
          fetch(
            `/api/sheets?sheet=Clientes_SaaS&spreadsheetId=${encodeURIComponent(
              DEFAULT_SPREADSHEET_ID
            )}`,
            { cache: "no-store" }
          ),
          fetch(
            `/api/sheets?sheet=Modulos_SaaS&spreadsheetId=${encodeURIComponent(
              DEFAULT_SPREADSHEET_ID
            )}`,
            { cache: "no-store" }
          ),
          fetch(
            `/api/sheets?sheet=Finanzas_Propietario&spreadsheetId=${encodeURIComponent(
              DEFAULT_SPREADSHEET_ID
            )}`,
            { cache: "no-store" }
          ),
        ]);

        if (cancelled) return;

        if (modsRes.ok) {
          const modsData: SheetsApiResponse = await modsRes.json();
          if (
            Array.isArray(modsData.records) &&
            modsData.records.length > 0
          ) {
            const parsedMods: SaasModuleSpec[] = modsData.records.map(
              (r, i) => {
                const rawTabs = pickField(r, ["Pestañas Incluidas", "Tabs"]);
                const tabs = rawTabs
                  ? rawTabs
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean)
                  : ALL_CLINICAL_TABS;
                return {
                  id: pickField(r, ["ID Módulo", "ID"]) || `MOD-${i + 1}`,
                  name: pickField(r, ["Nombre"]) || `Módulo ${i + 1}`,
                  priceUsd: parseNumericValue(
                    pickField(r, ["Precio USD", "Precio"])
                  ),
                  maxUsers:
                    parseInt(pickField(r, ["Máx Usuarios"]), 10) || 3,
                  summary: pickField(r, ["Resumen"]) || "",
                  dataAndPermissions:
                    pickField(r, ["Permisos y Alcance"]) || "",
                  includedTabs: tabs.length > 0 ? tabs : ALL_CLINICAL_TABS,
                  active:
                    pickField(r, ["Estado"]).toLowerCase() !== "inactivo",
                };
              }
            );
            setModules(parsedMods);
            safeWriteLocalJson(MODULES_STORAGE_KEY, parsedMods);
          }
        }

        if (clientsRes.ok) {
          const clientsData: SheetsApiResponse = await clientsRes.json();
          if (
            Array.isArray(clientsData.records) &&
            clientsData.records.length > 0
          ) {
            const parsedClients: SaasClientAccount[] = clientsData.records.map(
              (r, i) => {
                const rawUsersJson = pickField(r, ["Usuarios JSON"]);
                let parsedUsers: SaasClientAccount["users"] = [];
                if (rawUsersJson) {
                  try {
                    const arr = JSON.parse(rawUsersJson);
                    if (Array.isArray(arr)) parsedUsers = arr;
                  } catch {
                    // Fallback below
                  }
                }
                const cName =
                  pickField(r, ["Nombre Clínica / Médico", "Nombre"]) ||
                  `Clínica ${i + 1}`;
                const cEmail = pickField(r, ["Email Acceso", "Email"]) || "";
                const rawStatus = pickField(r, ["Estado"]) || "Activo";
                const normalizedStatus: SaasClientAccount["status"] =
                  rawStatus.toLowerCase().includes("suspend")
                    ? "Suspendido"
                    : rawStatus.toLowerCase().includes("vencer") ||
                      rawStatus.toLowerCase().includes("pend")
                    ? "Por vencer"
                    : "Activo";

                if (parsedUsers.length === 0) {
                  parsedUsers = [
                    {
                      id: `USR-${i + 1}01`,
                      name: cName,
                      username: (cEmail.split("@")[0] || "admin").toLowerCase(),
                      roleLabel: "Administrador Clínica",
                      active: true,
                    },
                  ];
                }

                return {
                  id: pickField(r, ["ID Cliente", "ID"]) || `CLI-00${i + 1}`,
                  clientName: cName,
                  ownerName:
                    pickField(r, ["Titular", "Responsable", "Nombre Clínica / Médico"]) ||
                    cName,
                  email: cEmail,
                  accessPassword:
                    pickField(r, ["Clave Acceso", "Clave"]) || "Crm2026*",
                  spreadsheetId:
                    pickField(r, ["Spreadsheet ID"]) || DEFAULT_SPREADSHEET_ID,
                  planName:
                    pickField(r, ["Módulo", "Plan"]) ||
                    "Módulo Pediátrico Integral",
                  monthlyPriceUsd:
                    parseNumericValue(pickField(r, ["Precio"])) || 45,
                  status: normalizedStatus,
                  dueDate:
                    pickField(r, ["Fecha Vencimiento"]) || "15/01/2027",
                  moduleIds: ["MOD-1", "MOD-2", "MOD-3"],
                  userLimit:
                    parseInt(pickField(r, ["Límite Usuarios"]), 10) || 5,
                  users: parsedUsers,
                  notes: pickField(r, ["Notas"]) || "",
                };
              }
            );
            setClients(parsedClients);
            safeWriteLocalJson(CLIENTS_STORAGE_KEY, parsedClients);
          }
        }

        if (cashRes.ok) {
          const cashData: SheetsApiResponse = await cashRes.json();
          if (
            Array.isArray(cashData.records) &&
            cashData.records.length > 0
          ) {
            const parsedCash: OwnerCashMovement[] = cashData.records.map(
              (r, i) => {
                const rawType = pickField(r, ["Tipo"]).toLowerCase();
                const rawStat = pickField(r, ["Estado"]).toLowerCase();
                return {
                  id:
                    pickField(r, ["ID Movimiento", "ID"]) ||
                    `FIN-${String(i + 1).padStart(3, "0")}`,
                  date:
                    pickField(r, ["Fecha"]) ||
                    new Date().toLocaleDateString("es-VE"),
                  type: rawType.includes("sal") ? "Salida" : "Entrada",
                  category: pickField(r, ["Categoría"]) || "Suscripción",
                  counterparty:
                    pickField(r, ["Cliente / Proveedor", "Cliente"]) || "—",
                  concept: pickField(r, ["Concepto"]) || "Movimiento",
                  amountUsd: parseNumericValue(
                    pickField(r, ["Monto USD", "Monto"])
                  ),
                  bcvRate:
                    parseNumericValue(pickField(r, ["Tasa BCV"])) ||
                    DEFAULT_BCV_RATE,
                  method:
                    (pickField(r, [
                      "Método de Pago",
                    ]) as OwnerCashMovement["method"]) || "Pago Móvil",
                  reference: pickField(r, ["Referencia"]) || "N/A",
                  status: rawStat.includes("pend")
                    ? "Pendiente"
                    : rawStat.includes("pag")
                    ? "Pagado"
                    : "Recibido",
                  notes: pickField(r, ["Notas"]) || "",
                };
              }
            );
            setCashMovements(parsedCash);
            safeWriteLocalJson(CASH_STORAGE_KEY, parsedCash);
          }
        }
      } catch {
        // Keep localStorage / initial seeds
      }
    };

    void loadMasterSaas();
    return () => {
      cancelled = true;
    };
  }, [roleReady]);

  const persistRole = useCallback((nextRole: string) => {
    const clean = nextRole.trim() || "cliente";
    setRole(clean);
    if (clean.toLowerCase() !== "propietario") {
      setOwnerViewingClientCrm(false);
    }
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, clean);
      window.sessionStorage.setItem(ROLE_STORAGE_KEY, clean);
    } catch {
      // Ignore
    }
  }, []);

  const persistTheme = useCallback((nextTheme: ThemePresetId) => {
    setThemeId(nextTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore
    }
  }, []);

  const persistSpreadsheetId = useCallback((nextId: string) => {
    const clean = nextId.trim() || DEFAULT_SPREADSHEET_ID;
    setSpreadsheetId(clean);
    sheetCacheRef.current = {};
    try {
      window.localStorage.setItem(SHEET_ID_STORAGE_KEY, clean);
    } catch {
      // Ignore
    }
  }, []);

  const persistSelectedClient = useCallback(
    (nextClientId: string) => {
      setSelectedClientId(nextClientId);
      sheetCacheRef.current = {};
      const acc = clients.find((c) => c.id === nextClientId);
      if (acc?.spreadsheetId) {
        setSpreadsheetId(acc.spreadsheetId);
        try {
          window.localStorage.setItem(SHEET_ID_STORAGE_KEY, acc.spreadsheetId);
        } catch {
          // Ignore
        }
      }
      try {
        window.localStorage.setItem(CLIENT_ID_STORAGE_KEY, nextClientId);
      } catch {
        // Ignore
      }
    },
    [clients]
  );

  const handleChangeBcvRate = useCallback(
    async (nextRate: number) => {
      setBcvRate(nextRate);
      setClinicConfig((prev) => ({ ...prev, bcvRate: nextRate }));
      try {
        window.localStorage.setItem(BCV_STORAGE_KEY, String(nextRate));
      } catch {
        // Ignore
      }
      setActionFeedback(
        `Tasa BCV actualizada a Bs. ${formatBcvRate(nextRate)} / USD.`
      );
      try {
        await fetch("/api/sheets", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sheet: "Configuracion",
            spreadsheetId:
              spreadsheetId.trim() ||
              selectedClient?.spreadsheetId ||
              DEFAULT_SPREADSHEET_ID,
            configUpdates: {
              "Tasa BCV Referencia (Bs./USD)": String(nextRate),
            },
          }),
        });
      } catch {
        // Local update applied
      }
    },
    [spreadsheetId, selectedClient]
  );

  // Load clinical sheet data cleanly (no seed contamination over real rows!)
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
      const fallbackRows = (INITIAL_SEED_RECORDS[tabName] || []).filter(
        (r) => !isBannerOrHeaderNoiseRow(r)
      );
      const currentPatients =
        patientOptionsRef.current.length > 0
          ? patientOptionsRef.current
          : INITIAL_PATIENTS;
      const currentDocs = savedDocumentsRef.current;

      const activeSheetId =
        spreadsheetId.trim() ||
        selectedClient?.spreadsheetId ||
        DEFAULT_SPREADSHEET_ID;

      if (tabName === "Configuracion") {
        setLoadingSheet(true);
        setSheetError("");
        try {
          const res = await fetch(
            `/api/sheets?sheet=Configuracion&spreadsheetId=${encodeURIComponent(
              activeSheetId
            )}`,
            { signal, cache: "no-store" }
          );
          const data: SheetsApiResponse = await res.json();
          if (res.ok && data.configMap) {
            const cfg = data.configMap;
            const parsedBcv = parseNumericValue(
              cfg["Tasa BCV Referencia (Bs./USD)"] || cfg["Tasa BCV"]
            );
            setClinicConfig((prev) => ({
              clinicName:
                cfg["Nombre del Centro Clínico"] ||
                selectedClient?.clientName ||
                prev.clinicName,
              doctorTitular: cfg["Pediatra Titular"] || prev.doctorTitular,
              specialty: cfg["Especialidad Médica"] || prev.specialty,
              mpps: cfg["Cédula de Identidad"]
                ? `C.I. ${cfg["Cédula de Identidad"]}`
                : prev.mpps,
              addressPhone: prev.addressPhone,
              bcvRate: parsedBcv > 0 ? parsedBcv : prev.bcvRate,
            }));
            if (parsedBcv > 0) {
              setBcvRate(parsedBcv);
            }
          }
        } catch {
          // Keep defaults
        } finally {
          setLoadingSheet(false);
        }
        return;
      }

      if (tabName === "Presupuestos y Caja") {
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
          if (
            res.ok &&
            Array.isArray(data.records) &&
            data.records.length > 0
          ) {
            const parsedBilling: BillingRecord[] = data.records
              .filter((r) => !isBannerOrHeaderNoiseRow(r))
              .map((r, i) => {
                const pid = pickField(r, ["ID Paciente"]);
                const pat = currentPatients.find((p) => p.id === pid);
                const rawStat = pickField(r, [
                  "Estado de Pago",
                  "Estado",
                ]).toLowerCase();
                const statusVal: BillingRecord["status"] = rawStat.includes(
                  "presupuesto"
                )
                  ? "Presupuesto"
                  : rawStat.includes("pend")
                  ? "Pendiente"
                  : "Pagado";
                const concept =
                  pickField(r, ["Concepto / Servicio", "Concepto"]) ||
                  "Servicio médico";
                return {
                  id:
                    pickField(r, ["ID Cobro", "ID"]) ||
                    `COB-${String(i + 1).padStart(3, "0")}`,
                  date:
                    pickField(r, ["Fecha"]) ||
                    new Date().toLocaleDateString("es-VE"),
                  patientId: pid || pat?.id || "PAC-001",
                  patientName:
                    pickField(r, ["Nombre Paciente", "Paciente"]) ||
                    pat?.name ||
                    "Paciente",
                  representative:
                    pickField(r, ["Representante"]) ||
                    pat?.representative ||
                    "—",
                  phone: pat?.phone || "—",
                  category: concept.toLowerCase().includes("consulta")
                    ? "Consulta"
                    : "Otro Servicio",
                  concept,
                  amountUsd: parseNumericValue(
                    pickField(r, ["Monto USD ($)", "Monto USD"])
                  ),
                  method:
                    (pickField(r, [
                      "Método de Pago",
                      "Método Pago",
                    ]) as BillingRecord["method"]) || "Pago Móvil",
                  reference:
                    pickField(r, ["Referencia / Comprobante", "Referencia"]) ||
                    "Por definir",
                  status: statusVal,
                  followUpNote:
                    pickField(r, [
                      "Seguimiento / Probabilidad",
                      "Seguimiento",
                    ]) || "Registrado en Google Sheets",
                };
              });
            if (parsedBilling.length > 0) {
              setBillingRecords(parsedBilling);
            }
          }
        } catch {
          // Keep local billing records
        } finally {
          setLoadingSheet(false);
        }
        return;
      }

      if (tabName === "Inventario Vacunas e Insumos") {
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
          if (
            res.ok &&
            Array.isArray(data.records) &&
            data.records.length > 0
          ) {
            const parsedInv: InventoryItemRecord[] = data.records
              .filter((r) => !isBannerOrHeaderNoiseRow(r))
              .map((r, i) => {
                const rawCat = pickField(r, ["Categoría"]).toLowerCase();
                return {
                  id:
                    pickField(r, ["Código", "ID"]) ||
                    `INS-${String(i + 1).padStart(3, "0")}`,
                  name:
                    pickField(r, ["Producto / Vacuna / Insumo", "Producto"]) ||
                    "Insumo médico",
                  category: rawCat.includes("descart")
                    ? "Descartables"
                    : rawCat.includes("medicam")
                    ? "Medicamentos Pediátricos"
                    : "Biológicos / Vacunas",
                  lot: pickField(r, ["Lote"]) || "L-001",
                  expiryDate:
                    pickField(r, ["Fecha Vencimiento"]) || "31/12/2026",
                  initialStock: parseNumericValue(
                    pickField(r, ["Stock Inicial"])
                  ),
                  inQty: parseNumericValue(pickField(r, ["Entradas"])),
                  outQty: parseNumericValue(pickField(r, ["Salidas"])),
                  minStock:
                    parseNumericValue(pickField(r, ["Stock Mínimo"])) || 5,
                  costUsd: parseNumericValue(
                    pickField(r, ["Costo Unitario USD"])
                  ),
                  salePriceUsd: parseNumericValue(
                    pickField(r, ["Precio Venta USD"])
                  ),
                };
              });
            if (parsedInv.length > 0) {
              setInventoryItems(parsedInv);
            }
          }
        } catch {
          // Keep local inventory
        } finally {
          setLoadingSheet(false);
        }
        return;
      }

      const localSavedRows: Record<string, string>[] =
        tabName === "Farmacia y Órdenes"
          ? currentDocs.map((doc) => ({
              "ID Orden": doc.id,
              "ID Consulta": doc.consultationId || "—",
              "Fecha Emisión": doc.createdAt,
              "ID Paciente": doc.patientId,
              "Nombre Paciente": doc.patientName,
              "Peso Actual (kg)": doc.weightKg || "—",
              Diagnóstico: `${doc.cie10Code} - ${doc.diagnosisText}`,
              "Tipo de Documento": doc.docType,
              "Medicamentos / Solicitudes": doc.contentText,
              "Posología / Indicaciones": doc.contentText,
              "Observaciones / Reposo": `Alergias: ${doc.allergies}`,
              "Médico Emisor": doc.doctorName,
              Estado: "Emitido",
            }))
          : [];

      const cacheKey = `${activeSheetId}::${tabName}`;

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

      setHeaders(fallbackHeaders);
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

        if (data.localOnly) {
          setRecords([...localSavedRows, ...fallbackRows]);
          setLoadingSheet(false);
          return;
        }

        const rawRecords = (
          Array.isArray(data.records) ? data.records : []
        ).filter((r) => !isBannerOrHeaderNoiseRow(r));

        const normalizedRecords = rawRecords
          .map((r) => normalizeSheetRow(r, tabName))
          .filter((r) => !isBannerOrHeaderNoiseRow(r));

        const rawApiHeaders = Array.isArray(data.headers) ? data.headers : [];
        const cleanApiHeaders = rawApiHeaders.filter((h) => {
          const k = normalizeKey(h);
          return (
            k !== "" &&
            !k.startsWith("unnamed") &&
            !isBannerHeaderName(h)
          );
        });

        const finalHeaders =
          cleanApiHeaders.length > 1 ? cleanApiHeaders : fallbackHeaders;

        setHeaders(finalHeaders);

        let nextPatientsList = currentPatients;

        if (tabName === "Pacientes" && normalizedRecords.length > 0) {
          const parsedPatients: PatientSummaryOption[] = [];

          normalizedRecords.forEach((r) => {
            const fullName = pickField(r, [
              "Nombres y Apellidos (Niño/a)",
              "Nombres y Apellidos",
              "Nombre",
              "Paciente",
              "Nombre Paciente",
            ]);

            if (!isValidPatientName(fullName)) return;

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
                  "Cédula Representante",
                ]) || "—",
              birthDate:
                pickField(r, ["Fecha de Nacimiento", "Fecha Nacimiento"]) ||
                "—",
              age:
                pickField(r, ["Edad Exacta Dinámica", "Edad Exacta", "Edad"]) ||
                "—",
              ageGroup: pickField(r, ["Grupo Etario"]) || "—",
              sex: pickField(r, ["Sexo"]) || "—",
              bloodGroup: pickField(r, ["Grupo Sanguíneo"]) || "—",
              representative:
                pickField(r, [
                  "Nombre del Representante",
                  "Representante",
                ]) || "—",
              representativeIdDoc:
                pickField(r, ["Cédula Representante"]) || "—",
              phone:
                pickField(r, [
                  "WhatsApp (584...)",
                  "WhatsApp",
                  "Teléfono",
                ]) || "—",
              email: pickField(r, ["Correo Electrónico", "Correo"]) || "—",
              address: pickField(r, ["Dirección / Zona", "Dirección"]) || "—",
              gestationalAge: pickField(r, ["EG al Nacer (Sem)"]) || "—",
              birthAnthropometry:
                pickField(r, ["Peso / Talla al Nacer"]) || "—",
              birthApgarScreening:
                pickField(r, ["Parto / Apgar / Tamizaje"]) || "—",
              allergies:
                pickField(r, [
                  "ALERTA ALERGIAS / RIESGO",
                  "Alergias",
                ]) || "Sin alergias registradas",
              weightKg:
                pickField(r, ["Peso Actual (kg)", "Peso (kg)"]) || "",
              heightCm:
                pickField(r, ["Talla Actual (cm)", "Talla (cm)"]) || "",
              headCircCm:
                pickField(r, ["PC Actual (cm)", "Perímetro Cefálico (cm)"]) ||
                "",
              lastDiagnosis:
                pickField(r, ["Último Diagnóstico", "Diagnóstico CIE-10"]) ||
                "Control pediátrico",
              status: pickField(r, ["Estado"]) || "Activo",
              extraFields: r,
            });
          });

          if (parsedPatients.length > 0) {
            nextPatientsList = parsedPatients;
            setPatientOptions(nextPatientsList);
          }
        }

        const enrichedRows = normalizedRecords
          .filter((r) => {
            if (tabName !== "Pacientes") return true;
            const candidateName = pickField(r, [
              "Nombres y Apellidos (Niño/a)",
              "Nombre",
              "Paciente",
              "Nombre Paciente",
            ]);
            return isValidPatientName(candidateName);
          })
          .map((r) => enrichRowWithClientInfo(r, nextPatientsList, tabName));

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

        if (tabName === "Consultas" && enrichedRows.length > 0) {
          setConsultationOptions(
            enrichedRows.map((r, i) => {
              const rawName = pickField(r, [
                "Nombre Paciente",
                "Paciente",
                "Nombre",
              ]);
              const pId = pickField(r, ["ID Paciente"]);
              const matchedPat = nextPatientsList.find(
                (p) =>
                  p.id.toLowerCase() === pId.toLowerCase() ||
                  (rawName && p.name.toLowerCase() === rawName.toLowerCase())
              );
              const cleanName = isValidPatientName(rawName)
                ? rawName
                : matchedPat?.name || "Paciente";

              return {
                id: getRecordId(r, i),
                patientId: pId || matchedPat?.id || "",
                patientName: cleanName,
                date: pickField(r, ["Fecha Consulta", "Fecha"]),
                cie10: pickField(r, ["Código CIE-10", "CIE10"]),
                diagnosis: pickField(r, [
                  "Diagnóstico CIE-10",
                  "Diagnóstico",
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
                doctor: pickField(r, ["Médico Tratante", "Médico"]),
              };
            })
          );
        }

        if (tabName === "Médicos" && normalizedRecords.length > 0) {
          const profiles: DoctorProfile[] = normalizedRecords.map((r, i) => ({
            id: pickField(r, ["ID Médico", "ID"]) || `MED-00${i + 1}`,
            name:
              pickField(r, [
                "Nombre Completo y Título",
                "Médico",
                "Nombre",
              ]) || "Médico",
            specialty:
              pickField(r, ["Especialidad / Subespecialidad", "Especialidad"]) ||
              "Pediatría",
            mpps: pickField(r, ["N° MPPS", "MPPS"]) || "",
            college:
              pickField(r, ["N° Colegio de Médicos", "Colegio Médico"]) || "",
            office: pickField(r, ["Consultorio / Sede"]) || "",
            feeUsd: pickField(r, ["Tarifa Consulta (USD)"]) || "50",
          }));
          setDoctorProfiles(profiles);
          const names = profiles.map((p) => p.name).filter(Boolean);
          if (names.length > 0) {
            setDoctorOptions(Array.from(new Set(names)));
          }
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === "AbortError") return;
        setRecords([...localSavedRows, ...fallbackRows]);
        setSheetError(
          err instanceof Error
            ? `Mostrando respaldo local (${err.message}).`
            : "Mostrando respaldo local."
        );
      } finally {
        setLoadingSheet(false);
      }
    },
    [spreadsheetId, selectedClient]
  );

  // Preload Pacientes & Médicos on startup so Consultas / Orders have full info immediately
  useEffect(() => {
    if (!roleReady || showOwnerDashboard) return;
    const controller = new AbortController();
    void loadClinicalSheet("Pacientes", controller.signal, false);
    void loadClinicalSheet("Médicos", controller.signal, false);
    return () => controller.abort();
  }, [roleReady, showOwnerDashboard, spreadsheetId, loadClinicalSheet]);

  // Load active clinical tab whenever it changes
  useEffect(() => {
    if (!roleReady || showOwnerDashboard) return;
    const controller = new AbortController();
    void loadClinicalSheet(clinicalTab, controller.signal, false);
    return () => controller.abort();
  }, [roleReady, showOwnerDashboard, clinicalTab, loadClinicalSheet]);

  const effectiveHeaders = useMemo(() => {
    const defaults = DEFAULT_MODULE_FIELDS[clinicalTab] || [
      "ID",
      "Paciente",
      "Estado",
    ];
    const clean = headers.filter(
      (h) =>
        !isBannerHeaderName(h) &&
        !h.toLowerCase().includes("enlace pdf") &&
        normalizeKey(h) !== ""
    );
    if (clean.length <= 1) return defaults;
    return clean;
  }, [headers, clinicalTab]);

  const editableColumns = useMemo(() => {
    return effectiveHeaders.filter((col, idx) => {
      const k = col.trim().toLowerCase();
      if (idx === 0 && (k === "id" || k.startsWith("id "))) return false;
      if (clinicalTab === "Farmacia y Órdenes" && k.includes("enlace pdf"))
        return false;
      return true;
    });
  }, [effectiveHeaders, clinicalTab]);

  // Owner SaaS CRUD callbacks synced to Google Sheets & localStorage
  const handleSaveSaasClient = async (
    client: SaasClientAccount,
    isNew: boolean
  ) => {
    setClients((prev) => {
      const next = isNew
        ? [client, ...prev]
        : prev.map((c) => (c.id === client.id ? client : c));
      safeWriteLocalJson(CLIENTS_STORAGE_KEY, next);
      return next;
    });
    if (isNew) {
      persistSelectedClient(client.id);
    }
    setActionFeedback(
      isNew
        ? `Cliente "${client.clientName}" creado y sincronizado.`
        : `Cliente "${client.clientName}" actualizado.`
    );

    try {
      await fetch("/api/sheets", {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Clientes_SaaS",
          spreadsheetId: DEFAULT_SPREADSHEET_ID,
          autoCreate: true,
          id: client.id,
          record: {
            "ID Cliente": client.id,
            "Nombre Clínica / Médico": client.clientName,
            "Email Acceso": client.email,
            "Clave Acceso": client.accessPassword || "Crm2026*",
            "Spreadsheet ID": client.spreadsheetId,
            Módulo: client.planName,
            Plan: client.status,
            Precio: `$${client.monthlyPriceUsd} / mes`,
            Estado: client.status,
            "Fecha Vencimiento": client.dueDate,
            "Permiso Crear Usuarios": "Sí",
            "Límite Usuarios": String(client.userLimit),
            "Usuarios JSON": JSON.stringify(client.users),
            Notas: client.notes || "",
          },
        }),
      });
    } catch {
      // Local saved
    }
  };

  const handleDeleteSaasClient = async (clientId: string) => {
    const target = clients.find((c) => c.id === clientId);
    setClients((prev) => {
      const next = prev.filter((c) => c.id !== clientId);
      safeWriteLocalJson(CLIENTS_STORAGE_KEY, next);
      return next;
    });
    setActionFeedback(
      `Cliente "${target?.clientName || clientId}" eliminado.`
    );
    try {
      await fetch("/api/sheets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Clientes_SaaS",
          spreadsheetId: DEFAULT_SPREADSHEET_ID,
          id: clientId,
        }),
      });
    } catch {
      // Local removed
    }
  };

  const handleSaveSaasModule = async (mod: SaasModuleSpec, isNew: boolean) => {
    setModules((prev) => {
      const next = isNew
        ? [...prev, mod]
        : prev.map((m) => (m.id === mod.id ? mod : m));
      safeWriteLocalJson(MODULES_STORAGE_KEY, next);
      return next;
    });

    // Update monthly price of clients using this module
    setClients((prev) => {
      const next = prev.map((c) =>
        c.moduleId === mod.id || c.planName === mod.name
          ? {
              ...c,
              planName: mod.name,
              moduleId: mod.id,
              monthlyPriceUsd: mod.priceUsd,
              userLimit: Math.max(c.userLimit, mod.maxUsers),
            }
          : c
      );
      safeWriteLocalJson(CLIENTS_STORAGE_KEY, next);
      return next;
    });

    setActionFeedback(
      `Módulo "${mod.name}" guardado ($${mod.priceUsd}/mes).`
    );

    try {
      await fetch("/api/sheets", {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Modulos_SaaS",
          spreadsheetId: DEFAULT_SPREADSHEET_ID,
          autoCreate: true,
          id: mod.id,
          record: {
            "ID Módulo": mod.id,
            Nombre: mod.name,
            "Precio USD": String(mod.priceUsd),
            "Máx Usuarios": String(mod.maxUsers),
            Resumen: mod.summary,
            "Permisos y Alcance": mod.dataAndPermissions,
            "Pestañas Incluidas": mod.includedTabs.join(", "),
            Estado: mod.active ? "Activo" : "Inactivo",
          },
        }),
      });
    } catch {
      // Local saved
    }
  };

  const handleDeleteSaasModule = async (moduleId: string) => {
    setModules((prev) => {
      const next = prev.filter((m) => m.id !== moduleId);
      safeWriteLocalJson(MODULES_STORAGE_KEY, next);
      return next;
    });
    setActionFeedback(`Módulo ${moduleId} eliminado.`);
    try {
      await fetch("/api/sheets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Modulos_SaaS",
          spreadsheetId: DEFAULT_SPREADSHEET_ID,
          id: moduleId,
        }),
      });
    } catch {
      // Local deleted
    }
  };

  const handleUpdateClientUsers = async (
    clientId: string,
    users: SaasClientAccount["users"],
    accessPassword?: string
  ) => {
    let updatedAcc: SaasClientAccount | null = null;
    setClients((prev) => {
      const next = prev.map((c) => {
        if (c.id !== clientId) return c;
        updatedAcc = {
          ...c,
          users,
          accessPassword: accessPassword || c.accessPassword,
        };
        return updatedAcc;
      });
      safeWriteLocalJson(CLIENTS_STORAGE_KEY, next);
      return next;
    });

    if (updatedAcc) {
      const acc: SaasClientAccount = updatedAcc;
      try {
        await fetch("/api/sheets", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sheet: "Clientes_SaaS",
            spreadsheetId: DEFAULT_SPREADSHEET_ID,
            id: acc.id,
            record: {
              "Clave Acceso": acc.accessPassword || "Crm2026*",
              "Usuarios JSON": JSON.stringify(acc.users),
            },
          }),
        });
      } catch {
        // Local updated
      }
    }
  };

  const handleSaveCashMovement = async (
    mov: OwnerCashMovement,
    isNew: boolean
  ) => {
    setCashMovements((prev) => {
      const next = isNew
        ? [mov, ...prev]
        : prev.map((m) => (m.id === mov.id ? mov : m));
      safeWriteLocalJson(CASH_STORAGE_KEY, next);
      return next;
    });
    setActionFeedback(
      `${mov.type} "${mov.concept}" ($${mov.amountUsd.toFixed(2)}) ${
        isNew ? "registrada" : "actualizada"
      }.`
    );

    try {
      await fetch("/api/sheets", {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Finanzas_Propietario",
          spreadsheetId: DEFAULT_SPREADSHEET_ID,
          autoCreate: true,
          id: mov.id,
          record: {
            "ID Movimiento": mov.id,
            Fecha: mov.date,
            Tipo: mov.type,
            Categoría: mov.category,
            "Cliente / Proveedor": mov.counterparty,
            Concepto: mov.concept,
            "Monto USD": String(mov.amountUsd),
            "Tasa BCV": String(mov.bcvRate),
            "Monto Bs.": (mov.amountUsd * mov.bcvRate).toFixed(2),
            "Método de Pago": mov.method,
            Referencia: mov.reference,
            Estado: mov.status,
            Notas: mov.notes || "",
          },
        }),
      });
    } catch {
      // Local saved
    }
  };

  const handleDeleteCashMovement = async (movId: string) => {
    setCashMovements((prev) => {
      const next = prev.filter((m) => m.id !== movId);
      safeWriteLocalJson(CASH_STORAGE_KEY, next);
      return next;
    });
    setActionFeedback(`Movimiento ${movId} eliminado.`);
    try {
      await fetch("/api/sheets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Finanzas_Propietario",
          spreadsheetId: DEFAULT_SPREADSHEET_ID,
          id: movId,
        }),
      });
    } catch {
      // Local removed
    }
  };

  const handleEnterClientCrm = (client: SaasClientAccount) => {
    persistSelectedClient(client.id);
    setOwnerViewingClientCrm(true);
    setClinicalTab("Consultas");
    setSearchTerm("");
    setActionFeedback(
      `Administrando CRM de "${client.clientName}" en modo Propietario.`
    );
  };

  // Clinical Record Helpers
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
        else if (lower.includes("fecha")) updated[col] = todayStr;
        else if (lower.includes("médico") || lower.includes("medico"))
          updated[col] =
            doctorOptions[0] || "Dr. Gustavo Brizuela (Pediatra Puericultor)";
      });

      const w = parseNumericValue(pat.weightKg);
      const hMeters = parseNumericValue(pat.heightCm) / 100;
      if (w > 0 && hMeters > 0) {
        const imcCol = editableColumns.find((c) =>
          c.toLowerCase().includes("imc")
        );
        if (imcCol) {
          updated[imcCol] = (w / (hMeters * hMeters)).toFixed(2);
        }
      }

      if (clinicalTab === "Vacunación") {
        const chosenVac = VACCINE_CATALOG[0];
        const nextDose = computeNextDoseDate(
          todayStr,
          chosenVac.nextDoseInterval
        );
        editableColumns.forEach((col) => {
          const lower = col.toLowerCase();
          if (lower.includes("vacuna") && !lower.includes("alerta"))
            updated[col] = chosenVac.name;
          else if (lower === "dosis") updated[col] = chosenVac.defaultDose;
          else if (lower.includes("fecha aplicación")) updated[col] = todayStr;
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
        if (lower.includes("vacuna") && !lower.includes("alerta"))
          next[col] = found.name;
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
    setEditingRowId(null);
    const initial: Record<string, string> = {};
    editableColumns.forEach((col) => {
      initial[col] = "";
    });
    const firstPatientId = patientOptions[0]?.id || "";
    const autofilled =
      clinicalTab !== "Pacientes" &&
      clinicalTab !== "Médicos" &&
      clinicalTab !== "CIE10" &&
      firstPatientId
        ? applyPatientToRecordForm(firstPatientId, initial)
        : initial;
    setFormValues(autofilled);
    setRecordModalOpen(true);
  };

  const openEditModal = (row: Record<string, string>, idx: number) => {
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
        "Nombre Completo y Título",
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

  const openOrdersModalForConsultationRow = (
    row: Record<string, string>,
    docType: ClinicalDocumentType = "Récipe Médico"
  ) => {
    const consId = getRecordId(row, 0);
    const pId = pickField(row, ["ID Paciente"]);
    const pName = pickField(row, ["Nombre Paciente", "Paciente"]);
    const matchedPat =
      patientOptions.find(
        (p) =>
          (pId && p.id.toLowerCase() === pId.toLowerCase()) ||
          (pName && p.name.toLowerCase() === pName.toLowerCase())
      ) || patientOptions[0];

    const cie = pickField(row, ["Código CIE-10", "CIE10"]);
    const diag = pickField(row, ["Diagnóstico CIE-10", "Diagnóstico"]);
    const combinedDiag = [cie, diag].filter(Boolean).join(" - ");
    const weight = pickField(row, ["Peso (kg)", "Peso"]);
    const plan = pickField(row, ["Plan Terapéutico e Indicaciones"]);

    // Ensure consultation is registered in consultationOptions for modal sync
    const consOpt: ConsultationOption = {
      id: consId,
      patientId: matchedPat?.id || pId,
      patientName: matchedPat?.name || pName,
      date: pickField(row, ["Fecha Consulta", "Fecha"]),
      cie10: cie,
      diagnosis: diag,
      weightKg: weight,
      heightCm: pickField(row, ["Talla (cm)", "Talla"]),
      headCircCm: pickField(row, ["Perímetro Cefálico (cm)", "PC (cm)"]),
      vitals: pickField(row, ["Signos Vitales (T°/FC/FR/SatO2)"]),
      anamnesis: pickField(row, ["Motivo y Anamnesis"]),
      physicalExam: pickField(row, ["Examen Físico por Sistemas"]),
      plan,
      nextControl: pickField(row, ["Próximo Control"]),
      doctor: pickField(row, ["Médico Tratante", "Médico"]),
    };

    setConsultationOptions((prev) => {
      const exists = prev.some((c) => c.id === consOpt.id);
      return exists
        ? prev.map((c) => (c.id === consOpt.id ? consOpt : c))
        : [consOpt, ...prev];
    });

    setDocsInitialType(docType);
    setDocsInitialPatientId(matchedPat?.id);
    setDocsInitialConsultationId(consId);
    setDocsInitialDiagnosisText(combinedDiag || matchedPat?.lastDiagnosis);
    setDocsInitialWeightKg(weight || matchedPat?.weightKg);
    setDocsInitialContentText(
      docType === "Récipe Médico" ? plan || undefined : undefined
    );
    setDocsModalOpen(true);
  };

  const handleQuickStatusChange = async (
    row: Record<string, string>,
    idx: number,
    targetField: string,
    newValue: string
  ) => {
    const rowId = getRecordId(row, idx);
    const activeSheetId =
      spreadsheetId.trim() ||
      selectedClient?.spreadsheetId ||
      DEFAULT_SPREADSHEET_ID;

    const updatedRow = { ...row, [targetField]: newValue };

    setRecords((prev) => {
      const updated = prev.map((r, i) =>
        getRecordId(r, i) === rowId ? updatedRow : r
      );
      const cacheKey = `${activeSheetId}::${clinicalTab}`;
      if (sheetCacheRef.current[cacheKey]) {
        sheetCacheRef.current[cacheKey] = {
          ...sheetCacheRef.current[cacheKey],
          records: updated,
        };
      }
      return updated;
    });

    setActionFeedback(`"${rowId}" movido a "${newValue}" en ${clinicalTab}.`);

    try {
      await fetch("/api/sheets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: clinicalTab,
          spreadsheetId: activeSheetId,
          id: rowId,
          record: { [targetField]: newValue },
        }),
      });
    } catch {
      // Local state updated
    }
  };

  const handleDeleteRow = async (row: Record<string, string>, idx: number) => {
    const rowId = getRecordId(row, idx);
    const activeSheetId =
      spreadsheetId.trim() ||
      selectedClient?.spreadsheetId ||
      DEFAULT_SPREADSHEET_ID;

    setRecords((prev) => {
      const updated = prev.filter((r, i) => getRecordId(r, i) !== rowId);
      const cacheKey = `${activeSheetId}::${clinicalTab}`;
      if (sheetCacheRef.current[cacheKey]) {
        sheetCacheRef.current[cacheKey] = {
          ...sheetCacheRef.current[cacheKey],
          records: updated,
        };
      }
      return updated;
    });

    setSavedDocuments((prev) => prev.filter((d) => d.id !== rowId));

    if (clinicalTab === "Pacientes") {
      setPatientOptions((prev) => prev.filter((p) => p.id !== rowId));
    } else if (clinicalTab === "Consultas") {
      setConsultationOptions((prev) => prev.filter((c) => c.id !== rowId));
    }

    try {
      await fetch("/api/sheets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: clinicalTab,
          spreadsheetId: activeSheetId,
          id: rowId,
        }),
      });
    } catch {
      // Local updated
    }

    setActionFeedback(`Registro "${rowId}" eliminado en ${clinicalTab}.`);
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
          return k === "id" || k.startsWith("id ") || k.startsWith("código");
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

      const enrichedPayload = enrichRowWithClientInfo(
        payload,
        patientOptionsRef.current,
        clinicalTab
      );

      setRecords((prev) => {
        const nextList = isEditing
          ? prev.map((r, i) =>
              getRecordId(r, i) === editingRowId ? enrichedPayload : r
            )
          : [enrichedPayload, ...prev];

        const cacheKey = `${activeSheetId}::${clinicalTab}`;
        sheetCacheRef.current[cacheKey] = {
          headers: effectiveHeaders,
          records: nextList,
        };
        return nextList;
      });

      if (clinicalTab === "Pacientes") {
        const fullName =
          pickField(payload, [
            "Nombres y Apellidos (Niño/a)",
            "Nombre",
            "Paciente",
          ]) || `Paciente ${newId}`;

        const newPatOption: PatientSummaryOption = {
          id: newId,
          name: fullName,
          cedula: pickField(payload, ["Cédula / Partida", "Cédula"]) || "—",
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
            pickField(payload, ["WhatsApp (584...)", "Teléfono"]) || "—",
          email: pickField(payload, ["Correo Electrónico", "Correo"]) || "—",
          address: pickField(payload, ["Dirección / Zona", "Dirección"]) || "—",
          gestationalAge: pickField(payload, ["EG al Nacer (Sem)"]) || "—",
          birthAnthropometry:
            pickField(payload, ["Peso / Talla al Nacer"]) || "—",
          birthApgarScreening:
            pickField(payload, ["Parto / Apgar / Tamizaje"]) || "—",
          allergies:
            pickField(payload, ["ALERTA ALERGIAS / RIESGO", "Alergias"]) ||
            "Sin alergias registradas",
          weightKg: pickField(payload, ["Peso Actual (kg)", "Peso"]) || "",
          heightCm: pickField(payload, ["Talla Actual (cm)", "Talla"]) || "",
          headCircCm:
            pickField(payload, ["PC Actual (cm)", "Perímetro Cefálico (cm)"]) ||
            "",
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
          return updatedPatients;
        });
      }

      if (clinicalTab === "Consultas") {
        const pId = pickField(payload, ["ID Paciente"]) || "PAC-001";
        const pName =
          pickField(payload, ["Nombre Paciente", "Paciente"]) ||
          patientOptionsRef.current[0]?.name ||
          "Paciente";
        const nextCons: ConsultationOption = {
          id: newId,
          patientId: pId,
          patientName: pName,
          date:
            pickField(payload, ["Fecha Consulta", "Fecha"]) ||
            new Date().toLocaleDateString("es-VE"),
          cie10: pickField(payload, ["Código CIE-10", "CIE10"]) || "Z00.1",
          diagnosis:
            pickField(payload, ["Diagnóstico CIE-10", "Diagnóstico"]) ||
            "Control pediátrico",
          weightKg: pickField(payload, ["Peso (kg)", "Peso"]),
          heightCm: pickField(payload, ["Talla (cm)", "Talla"]),
          headCircCm: pickField(payload, ["Perímetro Cefálico (cm)"]),
          vitals: pickField(payload, ["Signos Vitales (T°/FC/FR/SatO2)"]),
          anamnesis: pickField(payload, ["Motivo y Anamnesis"]),
          physicalExam: pickField(payload, ["Examen Físico por Sistemas"]),
          plan: pickField(payload, ["Plan Terapéutico e Indicaciones"]),
          nextControl: pickField(payload, ["Próximo Control"]),
          doctor:
            pickField(payload, ["Médico Tratante", "Médico"]) ||
            doctorOptions[0],
        };
        setConsultationOptions((prev) =>
          isEditing
            ? prev.map((c) => (c.id === newId ? nextCons : c))
            : [nextCons, ...prev.filter((c) => c.id !== newId)]
        );
      }

      if (clinicalTab === "Médicos") {
        const medName = pickField(payload, [
          "Nombre Completo y Título",
          "Médico",
          "Nombre",
        ]);
        if (medName) {
          setDoctorOptions((prev) => Array.from(new Set([medName, ...prev])));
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
        // Local update applied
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
    setSavedDocuments((prev) => {
      const nextDocs = [doc, ...prev.filter((item) => item.id !== doc.id)];
      savedDocumentsRef.current = nextDocs;
      return nextDocs;
    });

    const respaldoRow: Record<string, string> = {
      "ID Orden": doc.id,
      "ID Consulta": doc.consultationId || "—",
      "Fecha Emisión": doc.createdAt,
      "ID Paciente": doc.patientId,
      "Nombre Paciente": doc.patientName,
      "Peso Actual (kg)": doc.weightKg || "—",
      Diagnóstico: `${doc.cie10Code} - ${doc.diagnosisText}`,
      "Tipo de Documento": doc.docType,
      "Medicamentos / Solicitudes": doc.contentText,
      "Posología / Indicaciones": doc.contentText,
      "Observaciones / Reposo": `Alergias: ${doc.allergies}`,
      "Médico Emisor": doc.doctorName,
      Estado: "Emitido",
    };

    const activeSheetId =
      spreadsheetId.trim() ||
      selectedClient?.spreadsheetId ||
      DEFAULT_SPREADSHEET_ID;
    const ordersCacheKey = `${activeSheetId}::Farmacia y Órdenes`;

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
      // Session backup maintained
    }
  };

  // Billing CRUD with Google Sheets Sync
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

  const handleSaveBillingRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const pat =
      patientOptions.find((p) => p.id === billingForm.patientId) ||
      INITIAL_PATIENTS[0];
    const amt = Math.max(0, parseFloat(billingForm.amountUsd) || 0);
    const isEditing = Boolean(editingBillingId);
    const nextId =
      editingBillingId || `COB-${String(billingRecords.length + 1).padStart(3, "0")}`;

    const recordObj: BillingRecord = {
      id: nextId,
      date: new Date().toLocaleDateString("es-VE"),
      patientId: pat.id,
      patientName: pat.name,
      representative: billingForm.representative.trim() || pat.representative,
      phone: billingForm.phone.trim() || pat.phone,
      category: billingForm.category,
      concept: billingForm.concept.trim() || "Servicio médico",
      amountUsd: amt,
      method: billingForm.method,
      reference: billingForm.reference.trim() || "Por definir",
      status: billingForm.status,
      followUpNote: billingForm.followUpNote.trim() || "Seguimiento",
    };

    setBillingRecords((prev) =>
      isEditing
        ? prev.map((b) => (b.id === nextId ? recordObj : b))
        : [...prev, recordObj]
    );
    setBillingModalOpen(false);
    setActionFeedback(
      isEditing
        ? `Cobro/Presupuesto ${nextId} actualizado.`
        : `Cobro/Presupuesto ${nextId} registrado.`
    );

    const activeSheetId =
      spreadsheetId.trim() ||
      selectedClient?.spreadsheetId ||
      DEFAULT_SPREADSHEET_ID;

    try {
      await fetch("/api/sheets", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Presupuestos y Caja",
          spreadsheetId: activeSheetId,
          id: nextId,
          record: {
            "ID Cobro": recordObj.id,
            Fecha: recordObj.date,
            "ID Paciente": recordObj.patientId,
            "Nombre Paciente": recordObj.patientName,
            Representante: recordObj.representative,
            "Concepto / Servicio": recordObj.concept,
            "Monto USD ($)": String(recordObj.amountUsd),
            "Tasa BCV": String(bcvRate),
            "Monto Bs.": (recordObj.amountUsd * bcvRate).toFixed(2),
            "Método de Pago": recordObj.method,
            "Referencia / Comprobante": recordObj.reference,
            "Estado de Pago": recordObj.status,
            "Seguimiento / Probabilidad": recordObj.followUpNote,
          },
        }),
      });
    } catch {
      // Local updated
    }
  };

  const handleDeleteBillingRecord = async (id: string) => {
    setBillingRecords((prev) => prev.filter((b) => b.id !== id));
    setBillingModalOpen(false);
    setActionFeedback(`Registro ${id} eliminado de Presupuestos y Caja.`);
    try {
      await fetch("/api/sheets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Presupuestos y Caja",
          spreadsheetId:
            spreadsheetId.trim() ||
            selectedClient?.spreadsheetId ||
            DEFAULT_SPREADSHEET_ID,
          id,
        }),
      });
    } catch {
      // Local removed
    }
  };

  const handleQuickChangeBillingStatus = async (
    item: BillingRecord,
    nextStatus: BillingRecord["status"]
  ) => {
    setBillingRecords((prev) =>
      prev.map((b) => (b.id === item.id ? { ...b, status: nextStatus } : b))
    );
    setActionFeedback(`Cobro ${item.id} cambiado a ${nextStatus}.`);
    try {
      await fetch("/api/sheets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Presupuestos y Caja",
          spreadsheetId:
            spreadsheetId.trim() ||
            selectedClient?.spreadsheetId ||
            DEFAULT_SPREADSHEET_ID,
          id: item.id,
          record: { "Estado de Pago": nextStatus },
        }),
      });
    } catch {
      // Local updated
    }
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

  // Inventory CRUD with Google Sheets Sync
  const syncInventoryItemToSheet = async (
    item: InventoryItemRecord,
    isNew: boolean
  ) => {
    const stock = Math.max(0, item.initialStock + item.inQty - item.outQty);
    const stateLabel =
      stock <= item.minStock ? "⚠️ Stock Crítico" : "✅ Disponible";
    try {
      await fetch("/api/sheets", {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Inventario Vacunas e Insumos",
          spreadsheetId:
            spreadsheetId.trim() ||
            selectedClient?.spreadsheetId ||
            DEFAULT_SPREADSHEET_ID,
          id: item.id,
          record: {
            Código: item.id,
            "Producto / Vacuna / Insumo": item.name,
            Categoría: item.category,
            Lote: item.lot,
            "Fecha Vencimiento": item.expiryDate,
            "Stock Inicial": String(item.initialStock),
            Entradas: String(item.inQty),
            Salidas: String(item.outQty),
            "Stock Actual": String(stock),
            "Stock Mínimo": String(item.minStock),
            "Estado Stock": stateLabel,
            "Costo Unitario USD": String(item.costUsd),
            "Precio Venta USD": String(item.salePriceUsd),
            "Valor Total Stock USD": (stock * item.costUsd).toFixed(2),
          },
        }),
      });
    } catch {
      // Local updated
    }
  };

  const handleAdjustStock = (id: string, deltaIn: number, deltaOut: number) => {
    let updatedItem: InventoryItemRecord | null = null;
    setInventoryItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        updatedItem = {
          ...item,
          inQty: Math.max(0, item.inQty + deltaIn),
          outQty: Math.max(0, item.outQty + deltaOut),
        };
        return updatedItem;
      })
    );
    if (updatedItem) {
      void syncInventoryItemToSheet(updatedItem, false);
    }
  };

  const handleCommitInlineCost = (id: string, nextCost: number) => {
    let updatedItem: InventoryItemRecord | null = null;
    setInventoryItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        updatedItem = { ...item, costUsd: nextCost };
        return updatedItem;
      })
    );
    setActionFeedback(`Costo actualizado a $${nextCost.toFixed(2)} para ${id}.`);
    if (updatedItem) {
      void syncInventoryItemToSheet(updatedItem, false);
    }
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

  const handleSaveInventoryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inventoryForm.name.trim()) return;
    const isEditing = Boolean(editingInventoryId);
    const payload: InventoryItemRecord = {
      id:
        editingInventoryId ||
        `INS-${String(inventoryItems.length + 1).padStart(3, "0")}`,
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

    setInventoryItems((prev) =>
      isEditing
        ? prev.map((i) => (i.id === editingInventoryId ? payload : i))
        : [...prev, payload]
    );
    setInventoryModalOpen(false);
    setActionFeedback(
      `Ítem ${payload.id} ${isEditing ? "actualizado" : "agregado"} al inventario.`
    );
    void syncInventoryItemToSheet(payload, !isEditing);
  };

  const handleDeleteInventoryItem = async (id: string) => {
    setInventoryItems((prev) => prev.filter((item) => item.id !== id));
    setInventoryModalOpen(false);
    setActionFeedback(`Ítem ${id} eliminado del inventario.`);
    try {
      await fetch("/api/sheets", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheet: "Inventario Vacunas e Insumos",
          spreadsheetId:
            spreadsheetId.trim() ||
            selectedClient?.spreadsheetId ||
            DEFAULT_SPREADSHEET_ID,
          id,
        }),
      });
    } catch {
      // Local removed
    }
  };

  const toggleNavigationMenu = () => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileMenuOpen((prev) => !prev);
    } else {
      setSidebarOpen((prev) => !prev);
    }
  };

  const inputBaseClass = `w-full rounded-lg border px-3 py-2 text-xs outline-none transition ${
    theme.borderClass
  } ${
    theme.isDark
      ? "bg-slate-800/90 text-slate-100 placeholder-slate-400 focus:border-sky-400"
      : "bg-slate-50/90 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-sky-500"
  }`;

  const OWNER_MENU_ITEMS_LIST: { key: OwnerMenuKey; label: string }[] = [
    { key: "Métricas y Resumen", label: "Métricas y Resumen" },
    { key: "Clientes SaaS", label: "Clientes SaaS" },
    { key: "Módulos y Precios", label: "Módulos y Precios" },
    { key: "Caja del Propietario", label: "Caja del Propietario" },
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

    const items = showOwnerDashboard
      ? OWNER_MENU_ITEMS_LIST
      : allowedClinicalNav.map((n) => ({ key: n.name, label: n.name }));

    const activeClientName =
      selectedClient?.clientName || "Clínica del Niño Sano";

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
                {showOwnerDashboard
                  ? "Administración SaaS"
                  : ownerViewingClientCrm
                  ? "Supervisión Propietario"
                  : "CRM Clínico · Institución"}
              </span>
              <h2 className="text-sm font-bold leading-snug break-words">
                {showOwnerDashboard ? "Panel Propietario" : activeClientName}
              </h2>
              {!showOwnerDashboard && selectedClient?.ownerName && (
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
              ✕
            </button>
          )}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {items.map((item) => {
            const active = showOwnerDashboard
              ? ownerMenu === item.key
              : clinicalTab === item.key;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  if (showOwnerDashboard) {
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
                    ? "font-semibold shadow-sm"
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
          {!showOwnerDashboard && (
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

          {ownerViewingClientCrm ? (
            <button
              type="button"
              onClick={() => {
                setOwnerViewingClientCrm(false);
                setMobileMenuOpen(false);
              }}
              style={{ backgroundColor: theme.accentHex }}
              className="w-full rounded-xl px-3 py-2 text-xs font-bold text-white hover:opacity-95 transition"
            >
              ← Volver al Panel Propietario
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (isOwnerRole) {
                  persistRole("cliente");
                } else {
                  persistRole("propietario");
                }
              }}
              style={{ borderColor: theme.sidebarBorder }}
              className="w-full rounded-xl border px-3 py-2 text-xs font-semibold hover:bg-white/10 transition"
            >
              {isOwnerRole ? "Cambiar a Vista Cliente" : "Cambiar a Propietario"}
            </button>
          )}
        </div>
      </aside>
    );
  };

  if (showOwnerDashboard) {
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
              className={`border ${theme.borderClass} rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm`}
            >
              <div className="flex items-center gap-3">
                {!sidebarOpen && renderHamburgerButton(false)}
                <div>
                  <span
                    style={{ color: theme.accentHex }}
                    className="text-[11px] font-bold uppercase tracking-wider block"
                  >
                    Panel Propietario SaaS · Control Total
                  </span>
                  <h1 className="text-lg md:text-xl font-bold">{ownerMenu}</h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOwnerMenu("Caja del Propietario")}
                  className={`rounded-xl border ${theme.borderClass} px-3.5 py-2 text-xs font-semibold hover:bg-slate-50/70`}
                >
                  + Movimiento de Dinero
                </button>
                <button
                  type="button"
                  onClick={() => setOwnerMenu("Clientes SaaS")}
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95"
                >
                  + Nuevo Cliente SaaS
                </button>
              </div>
            </header>

            <OwnerWorkspace
              ownerMenu={ownerMenu}
              setOwnerMenu={setOwnerMenu}
              theme={theme}
              bcvRate={bcvRate}
              onChangeBcvRate={(r) => void handleChangeBcvRate(r)}
              clients={clients}
              selectedClientId={selectedClientId}
              onSelectClient={persistSelectedClient}
              onSaveClient={(acc, isNew) => void handleSaveSaasClient(acc, isNew)}
              onDeleteClient={(id) => void handleDeleteSaasClient(id)}
              onEnterClientCrm={handleEnterClientCrm}
              modules={modules}
              onSaveModule={(mod, isNew) => void handleSaveSaasModule(mod, isNew)}
              onDeleteModule={(id) => void handleDeleteSaasModule(id)}
              onUpdateClientUsers={(cid, users, pwd) =>
                void handleUpdateClientUsers(cid, users, pwd)
              }
              cashMovements={cashMovements}
              onSaveCashMovement={(mov, isNew) =>
                void handleSaveCashMovement(mov, isNew)
              }
              onDeleteCashMovement={(id) => void handleDeleteCashMovement(id)}
              actionFeedback={actionFeedback}
              setActionFeedback={setActionFeedback}
            />
          </main>
        </div>
      </div>
    );
  }

  const canEditCurrentModule = EDITABLE_MODULES.has(clinicalTab);
  const canDeleteCurrentModule = DELETABLE_MODULES.has(clinicalTab);
  const activeClientName =
    selectedClient?.clientName || clinicConfig.clinicName || "Clínica Pediátrica";
  const currentTabMeta = CLINICAL_NAV.find((n) => n.name === clinicalTab);

  const sourceRecordsForTab =
    records.length > 0
      ? records
      : clinicalTab === "Pacientes"
      ? patientOptions.map(patientToRecordRow)
      : INITIAL_SEED_RECORDS[clinicalTab] || [];

  const enrichedStandardRecords = sourceRecordsForTab
    .filter((row) => !isBannerOrHeaderNoiseRow(row))
    .map((row) => enrichRowWithClientInfo(row, patientOptions, clinicalTab));

  const filteredStandardRecords = enrichedStandardRecords.filter((row) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return Object.values(row).some((val) =>
      String(val ?? "")
        .toLowerCase()
        .includes(q)
    );
  });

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

      {ownerViewingClientCrm && (
        <div className="bg-slate-900 text-white px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-sky-600 px-2 py-0.5 text-[10px] font-extrabold uppercase">
              Modo Propietario
            </span>
            <span>
              Viendo y administrando el CRM interno de:{" "}
              <strong>{activeClientName}</strong> ({selectedClient?.planName})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOwnerViewingClientCrm(false)}
            className="rounded-lg bg-white text-slate-900 px-3 py-1 text-[11px] font-bold hover:bg-slate-100"
          >
            ← Volver al Panel Propietario
          </button>
        </div>
      )}

      <div className="flex min-h-screen">
        {renderSidebar(false)}

        <main className="flex-1 max-w-7xl mx-auto p-4 md:p-6 space-y-5 min-w-0">
          {clinicalTab === "Presupuestos y Caja" ? (
            <BillingView
              activeClientName={activeClientName}
              planName={selectedClient?.planName || "Módulo Pediátrico Integral"}
              bcvRate={bcvRate}
              theme={theme}
              billingRecords={billingRecords}
              serviceCosts={serviceCosts}
              patientOptions={patientOptions}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              onUpdateServiceCostPrice={handleUpdateServiceCostPrice}
              onOpenNewBilling={openNewBillingModal}
              onOpenEditBilling={openEditBillingModal}
              onQuickChangeBillingStatus={(item, st) =>
                void handleQuickChangeBillingStatus(item, st)
              }
              onRefreshFromSheets={() =>
                void loadClinicalSheet("Presupuestos y Caja", undefined, true)
              }
              sidebarOpen={sidebarOpen}
              renderHamburgerButton={renderHamburgerButton}
              actionFeedback={actionFeedback}
              setActionFeedback={setActionFeedback}
              inputBaseClass={inputBaseClass}
            />
          ) : clinicalTab === "Inventario Vacunas e Insumos" ? (
            <InventoryView
              activeClientName={activeClientName}
              planName={selectedClient?.planName || "Módulo Pediátrico Integral"}
              theme={theme}
              inventoryItems={inventoryItems}
              patientOptions={patientOptions}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              onAdjustStock={handleAdjustStock}
              onCommitInlineCost={handleCommitInlineCost}
              onOpenNewInventory={openNewInventoryModal}
              onOpenEditInventory={openEditInventoryModal}
              onRefreshFromSheets={() =>
                void loadClinicalSheet(
                  "Inventario Vacunas e Insumos",
                  undefined,
                  true
                )
              }
              sidebarOpen={sidebarOpen}
              renderHamburgerButton={renderHamburgerButton}
              actionFeedback={actionFeedback}
              setActionFeedback={setActionFeedback}
              inputBaseClass={inputBaseClass}
            />
          ) : clinicalTab === "Configuracion" ? (
            <section
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-6`}
            >
              <div className="flex items-center gap-3">
                {!sidebarOpen && renderHamburgerButton(false)}
                <div>
                  <h2 className="text-base font-bold">
                    Configuración — {activeClientName}
                  </h2>
                  <p className={`text-xs ${theme.textMuted}`}>
                    Personaliza la apariencia ejecutiva, datos de cabecera médica para PDFs, tasa BCV y Google Sheets.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Tema Visual del CRM
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {Object.values(THEME_PRESETS).map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => persistTheme(preset.id)}
                      className={`rounded-xl border p-3.5 text-left transition ${
                        themeId === preset.id
                          ? "border-sky-600 ring-2 ring-sky-500/20"
                          : theme.borderClass
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span
                          style={{ backgroundColor: preset.sidebarBg }}
                          className="w-5 h-5 rounded-md inline-block"
                        />
                        <span
                          style={{ backgroundColor: preset.accentHex }}
                          className="w-5 h-5 rounded-md inline-block"
                        />
                      </div>
                      <p className="text-xs font-bold">{preset.name}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200/80">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nombre del Consultorio / Clínica (para PDFs)
                  </label>
                  <input
                    type="text"
                    value={clinicConfig.clinicName}
                    onChange={(e) =>
                      setClinicConfig((p) => ({
                        ...p,
                        clinicName: e.target.value,
                      }))
                    }
                    className={inputBaseClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Especialidad / Subtítulo
                  </label>
                  <input
                    type="text"
                    value={clinicConfig.specialty}
                    onChange={(e) =>
                      setClinicConfig((p) => ({
                        ...p,
                        specialty: e.target.value,
                      }))
                    }
                    className={inputBaseClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Credenciales (MPPS / Colegio)
                  </label>
                  <input
                    type="text"
                    value={clinicConfig.mpps}
                    onChange={(e) =>
                      setClinicConfig((p) => ({ ...p, mpps: e.target.value }))
                    }
                    className={inputBaseClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Dirección y Teléfono
                  </label>
                  <input
                    type="text"
                    value={clinicConfig.addressPhone}
                    onChange={(e) =>
                      setClinicConfig((p) => ({
                        ...p,
                        addressPhone: e.target.value,
                      }))
                    }
                    className={inputBaseClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200/80">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Tasa BCV Oficial (Bs. / USD)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.01"
                      value={bcvRate}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (Number.isFinite(val) && val > 0) {
                          void handleChangeBcvRate(val);
                        }
                      }}
                      className={`${inputBaseClass} max-w-xs`}
                    />
                    <span className="self-center text-xs font-bold text-sky-700">
                      Bs. {formatBcvRate(bcvRate)}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    ID de Hoja de Cálculo (Google Sheets)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={spreadsheetId}
                      onChange={(e) => persistSpreadsheetId(e.target.value)}
                      className={`${inputBaseClass} flex-1`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        void loadClinicalSheet("Consultas", undefined, true);
                        setClinicalTab("Consultas");
                      }}
                      style={{ backgroundColor: theme.accentHex }}
                      className="rounded-xl px-4 py-2 text-xs font-bold text-white"
                    >
                      Recargar desde Sheets
                    </button>
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <>
              <header
                style={{ backgroundColor: theme.surfaceBg }}
                className={`border ${theme.borderClass} rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {!sidebarOpen && renderHamburgerButton(false)}
                  <div>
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
                        {selectedClient?.planName ||
                          "Módulo Pediátrico Integral"}
                      </span>
                    </div>
                    <h1 className="text-lg md:text-xl font-bold mt-0.5">
                      {clinicalTab}
                    </h1>
                    <p className={`text-xs ${theme.textMuted}`}>
                      {currentTabMeta?.subtitle ||
                        "Gestión operativa de la clínica"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void loadClinicalSheet(clinicalTab, undefined, true)
                    }
                    className={`rounded-xl border ${theme.borderClass} px-3.5 py-2 text-xs font-semibold hover:bg-slate-50/70`}
                  >
                    Actualizar
                  </button>

                  {canEditCurrentModule && (
                    <button
                      type="button"
                      onClick={openCreateModal}
                      style={{ backgroundColor: theme.accentHex }}
                      className="rounded-xl px-4 py-2 text-xs font-bold text-white hover:opacity-95"
                    >
                      + Nuevo Registro
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const matchedPatient =
                        patientOptions.find(
                          (p) =>
                            p.name.toLowerCase() ===
                            searchTerm.trim().toLowerCase()
                        ) || patientOptions[0];

                      const initialType: ClinicalDocumentType =
                        clinicalTab === "Farmacia y Órdenes"
                          ? "Orden de Laboratorio"
                          : "Récipe Médico";

                      setDocsInitialType(initialType);
                      setDocsInitialPatientId(matchedPatient?.id);
                      setDocsInitialConsultationId(undefined);
                      setDocsInitialDiagnosisText(
                        matchedPatient?.lastDiagnosis
                      );
                      setDocsInitialWeightKg(matchedPatient?.weightKg);
                      setDocsInitialContentText(undefined);
                      setDocsModalOpen(true);
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900 hover:bg-slate-50"
                  >
                    Récipes y Órdenes (PDF)
                  </button>
                </div>
              </header>

              {actionFeedback && (
                <div
                  style={{ backgroundColor: theme.surfaceBg }}
                  className={`border ${theme.borderClass} rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3`}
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

              <section
                style={{ backgroundColor: theme.surfaceBg }}
                className={`border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-4`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold">{clinicalTab}</h2>
                    <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
                      {filteredStandardRecords.length} registro(s)
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <ViewModeToggle
                      value={clinicalViewMode}
                      onChange={setClinicalViewMode}
                      theme={theme}
                    />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={`Buscar en ${clinicalTab}...`}
                      className={`${inputBaseClass} sm:w-64`}
                    />
                  </div>
                </div>

                {loadingSheet && filteredStandardRecords.length === 0 && (
                  <p className={`text-xs ${theme.textMuted}`}>
                    Cargando registros de {clinicalTab} desde Google Sheets...
                  </p>
                )}

                {sheetError && (
                  <p className="text-xs font-medium text-amber-700">
                    {sheetError}
                  </p>
                )}

                {!loadingSheet && filteredStandardRecords.length === 0 ? (
                  <p className={`text-xs ${theme.textMuted}`}>
                    No hay registros en «{clinicalTab}».
                  </p>
                ) : clinicalViewMode !== "table" ? (
                  <ClinicalKanbanBoard
                    tabName={clinicalTab}
                    records={filteredStandardRecords}
                    orientation={
                      clinicalViewMode === "kanban_h"
                        ? "horizontal"
                        : "vertical"
                    }
                    theme={theme}
                    canEdit={canEditCurrentModule}
                    canDelete={canDeleteCurrentModule}
                    onViewDetail={openDetailModal}
                    onEditRow={openEditModal}
                    onDeleteRow={(row, idx) => void handleDeleteRow(row, idx)}
                    onQuickStatusChange={(row, idx, field, newVal) =>
                      void handleQuickStatusChange(row, idx, field, newVal)
                    }
                    onOpenOrderForConsultation={
                      clinicalTab === "Consultas"
                        ? openOrdersModalForConsultationRow
                        : undefined
                    }
                  />
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider text-[11px]">
                        <tr>
                          {effectiveHeaders.map((h) => (
                            <th
                              key={h}
                              className="py-3 px-3.5 whitespace-nowrap"
                            >
                              {h}
                            </th>
                          ))}
                          {(canEditCurrentModule ||
                            canDeleteCurrentModule ||
                            clinicalTab === "Consultas") && (
                            <th className="py-3 px-3.5 text-right whitespace-nowrap">
                              Acciones / Órdenes PDF
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStandardRecords.map((row, rIdx) => {
                          const rowId = getRecordId(row, rIdx);
                          return (
                            <tr
                              key={`${rowId}-${rIdx}`}
                              onClick={() => openDetailModal(row, rIdx)}
                              className="cursor-pointer hover:bg-sky-50/40 transition-colors"
                            >
                              {effectiveHeaders.map((col, cIdx) => {
                                const val = resolveCellValue(row, col);
                                const lowerCol = col.toLowerCase();
                                const isStatusCol =
                                  lowerCol.includes("estado") ||
                                  lowerCol.includes("inmunización") ||
                                  lowerCol.includes("alergia") ||
                                  lowerCol.includes("tipo de documento");
                                const isPrimaryPatientCol =
                                  cIdx === 1 ||
                                  lowerCol.includes("nombres y apellidos") ||
                                  lowerCol.includes("nombre paciente") ||
                                  lowerCol === "paciente";

                                return (
                                  <td
                                    key={`${rowId}-${col}-${cIdx}`}
                                    className="py-3.5 px-3.5 align-top max-w-xs"
                                  >
                                    {isStatusCol && val !== "—" ? (
                                      <span
                                        className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${badgeStyle(
                                          val
                                        )}`}
                                      >
                                        {val}
                                      </span>
                                    ) : isPrimaryPatientCol ? (
                                      <span className="font-bold">
                                        {val}
                                      </span>
                                    ) : (
                                      <span className="line-clamp-2">
                                        {val}
                                      </span>
                                    )}
                                  </td>
                                );
                              })}

                              {(canEditCurrentModule ||
                                canDeleteCurrentModule ||
                                clinicalTab === "Consultas") && (
                                <td
                                  className="py-3.5 px-3.5 whitespace-nowrap text-right align-top"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                    {clinicalTab === "Consultas" && (
                                      <div className="inline-flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            openOrdersModalForConsultationRow(
                                              row,
                                              "Récipe Médico"
                                            )
                                          }
                                          style={{
                                            backgroundColor: theme.accentHex,
                                          }}
                                          className="rounded-lg px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-95"
                                          title="Crear Récipes, Informes, Laboratorio, Rx o Justificativo en PDF para esta consulta"
                                        >
                                          📄 Crear Orden PDF
                                        </button>
                                        <select
                                          value=""
                                          aria-label="Tipo rápido de orden PDF"
                                          onChange={(e) => {
                                            if (e.target.value) {
                                              openOrdersModalForConsultationRow(
                                                row,
                                                e.target
                                                  .value as ClinicalDocumentType
                                              );
                                            }
                                          }}
                                          className="rounded-lg border border-sky-300 bg-sky-50 px-1.5 py-1 text-[10px] font-bold text-sky-900"
                                        >
                                          <option value="">+ Tipo PDF</option>
                                          <option value="Récipe Médico">
                                            Récipe Médico
                                          </option>
                                          <option value="Informe Médico">
                                            Informe Médico
                                          </option>
                                          <option value="Orden de Laboratorio">
                                            Orden Laboratorio
                                          </option>
                                          <option value="Estudios / Eco / Rx">
                                            Estudios / Eco / Rx
                                          </option>
                                          <option value="Justificativo / Reposo">
                                            Justificativo / Reposo
                                          </option>
                                          <option value="Constancia Niño Sano">
                                            Constancia Niño Sano
                                          </option>
                                        </select>
                                      </div>
                                    )}
                                    {canEditCurrentModule && (
                                      <button
                                        type="button"
                                        onClick={() => openEditModal(row, rIdx)}
                                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                                      >
                                        Editar
                                      </button>
                                    )}
                                    {canDeleteCurrentModule && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          void handleDeleteRow(row, rIdx)
                                        }
                                        className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                                      >
                                        Eliminar
                                      </button>
                                    )}
                                  </div>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {/* Row Detail Modal */}
      {detailRowModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                  Ficha Completa · {detailRowModal.rowId}
                </span>
                <h2 className="text-base font-bold">{detailRowModal.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDetailRowModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ✕
              </button>
            </div>
            <div className="p-6 max-h-[70vh] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {detailRowModal.entries.map((entry) => (
                <div
                  key={entry.label}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {entry.label}
                  </p>
                  <p className="mt-1 font-medium text-slate-900 break-words">
                    {entry.value}
                  </p>
                </div>
              ))}
            </div>
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              {(clinicalTab === "Pacientes" || clinicalTab === "Consultas") && (
                <button
                  type="button"
                  onClick={() => {
                    const rowId = detailRowModal.rowId;
                    setDetailRowModal(null);
                    if (clinicalTab === "Consultas") {
                      const foundRow = filteredStandardRecords.find(
                        (r, i) => getRecordId(r, i) === rowId
                      );
                      if (foundRow) {
                        openOrdersModalForConsultationRow(
                          foundRow,
                          "Récipe Médico"
                        );
                        return;
                      }
                    }
                    setDocsInitialType("Récipe Médico");
                    setDocsInitialPatientId(rowId);
                    setDocsInitialConsultationId(undefined);
                    const pat = patientOptions.find((p) => p.id === rowId);
                    setDocsInitialDiagnosisText(pat?.lastDiagnosis);
                    setDocsInitialWeightKg(pat?.weightKg);
                    setDocsModalOpen(true);
                  }}
                  className="rounded-xl bg-sky-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
                >
                  Emitir Récipe / Orden PDF
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailRowModal(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Record Modal */}
      {recordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden my-auto">
            <form onSubmit={(e) => void handleSubmitRecord(e)}>
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-bold">
                  {editingRowId
                    ? `Editar Registro (${editingRowId}) · ${clinicalTab}`
                    : `Nuevo Registro · ${clinicalTab}`}
                </h2>
                <button
                  type="button"
                  onClick={() => setRecordModalOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-3 max-h-[70vh] overflow-y-auto text-xs">
                {clinicalTab !== "Pacientes" &&
                  clinicalTab !== "Médicos" &&
                  clinicalTab !== "CIE10" &&
                  patientOptions.length > 0 && (
                    <div className="rounded-xl bg-sky-50 border border-sky-200 p-3">
                      <label className="block font-bold text-sky-900 mb-1">
                        Seleccionar Paciente (autocompleta datos y cálculo)
                      </label>
                      <select
                        value={
                          editableColumns.find((c) =>
                            c.toLowerCase().includes("id paciente")
                          )
                            ? formValues[
                                editableColumns.find((c) =>
                                  c.toLowerCase().includes("id paciente")
                                ) || ""
                              ] || ""
                            : ""
                        }
                        onChange={(e) =>
                          setFormValues((prev) =>
                            applyPatientToRecordForm(e.target.value, prev)
                          )
                        }
                        className="w-full rounded-lg border border-sky-400 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
                      >
                        {patientOptions.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.id}) · {p.weightKg || "—"} kg
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                {editableColumns.map((col) => {
                  const lower = col.toLowerCase();
                  const isVaccineSelect =
                    clinicalTab === "Vacunación" &&
                    lower.includes("vacuna") &&
                    !lower.includes("alerta");

                  return (
                    <div key={col}>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {col}
                      </label>
                      {isVaccineSelect ? (
                        <select
                          value={formValues[col] || VACCINE_CATALOG[0].name}
                          onChange={(e) =>
                            handleVaccineSelectInModal(e.target.value)
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                        >
                          {VACCINE_CATALOG.map((v) => (
                            <option key={v.id} value={v.name}>
                              {v.name} — ${v.priceUsd} (Próx.{" "}
                              {v.nextDoseInterval})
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
                          placeholder={col}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-sky-500"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setRecordModalOpen(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submittingRecord}
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-4 py-1.5 font-bold text-white hover:opacity-95 disabled:opacity-60"
                >
                  {submittingRecord ? "Guardando..." : "Guardar Registro"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Billing Modal */}
      {billingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden my-auto">
            <form onSubmit={(e) => void handleSaveBillingRecord(e)}>
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-bold">
                  {editingBillingId
                    ? `Editar Cobro / Presupuesto (${editingBillingId})`
                    : "Registrar Cobro o Presupuesto"}
                </h2>
                <button
                  type="button"
                  onClick={() => setBillingModalOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Paciente
                  </label>
                  <select
                    value={billingForm.patientId}
                    onChange={(e) => {
                      const pat = patientOptions.find(
                        (p) => p.id === e.target.value
                      );
                      setBillingForm((prev) => ({
                        ...prev,
                        patientId: e.target.value,
                        representative: pat?.representative || "",
                        phone: pat?.phone || "",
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                      <option value="Pendiente">Pendiente</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Concepto / Servicio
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

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Monto USD ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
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
                      Método Pago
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
                      <option value="Transferencia">Transferencia</option>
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
              </div>

              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div>
                  {editingBillingId && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleDeleteBillingRecord(editingBillingId)
                      }
                      className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBillingModalOpen(false)}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{ backgroundColor: theme.accentHex }}
                    className="rounded-xl px-4 py-1.5 font-bold text-white hover:opacity-95"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inventory Modal */}
      {inventoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden my-auto">
            <form onSubmit={handleSaveInventoryItem}>
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-base font-bold">
                  {editingInventoryId
                    ? `Editar Ítem de Inventario (${editingInventoryId})`
                    : "Nuevo Ítem de Vacunas / Insumos"}
                </h2>
                <button
                  type="button"
                  onClick={() => setInventoryModalOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-3 text-xs">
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
                    placeholder="Ej. Vacuna Hexavalente Pediátrica"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                      <option value="Medicamentos Pediátricos">
                        Medicamentos Pediátricos
                      </option>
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
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Stock Inicial
                    </label>
                    <input
                      type="number"
                      value={inventoryForm.initialStock}
                      onChange={(e) =>
                        setInventoryForm((prev) => ({
                          ...prev,
                          initialStock: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Entradas (+)
                    </label>
                    <input
                      type="number"
                      value={inventoryForm.inQty}
                      onChange={(e) =>
                        setInventoryForm((prev) => ({
                          ...prev,
                          inQty: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Salidas (-)
                    </label>
                    <input
                      type="number"
                      value={inventoryForm.outQty}
                      onChange={(e) =>
                        setInventoryForm((prev) => ({
                          ...prev,
                          outQty: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Stock Mínimo
                    </label>
                    <input
                      type="number"
                      value={inventoryForm.minStock}
                      onChange={(e) =>
                        setInventoryForm((prev) => ({
                          ...prev,
                          minStock: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Costo Unitario USD ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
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
                      Precio Venta USD ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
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
              </div>

              <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div>
                  {editingInventoryId && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleDeleteInventoryItem(editingInventoryId)
                      }
                      className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInventoryModalOpen(false)}
                    className="rounded-xl border border-slate-300 bg-white px-4 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{ backgroundColor: theme.accentHex }}
                    className="rounded-xl px-4 py-1.5 font-bold text-white hover:opacity-95"
                  >
                    Guardar Ítem
                  </button>
                </div>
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
        doctorProfiles={doctorProfiles}
        defaultDoctor={doctorOptions[0]}
        clinicHeader={{
          clinicName: activeClientName,
          specialty: clinicConfig.specialty,
          mpps: clinicConfig.mpps,
          addressPhone: clinicConfig.addressPhone,
        }}
        onSaveDocument={handleSaveClinicalDoc}
        initialDocType={docsInitialType}
        initialPatientId={docsInitialPatientId}
        initialConsultationId={docsInitialConsultationId}
        initialDiagnosisText={docsInitialDiagnosisText}
        initialWeightKg={docsInitialWeightKg}
        initialContentText={docsInitialContentText}
      />
    </div>
  );
}
