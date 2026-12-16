"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ALL_CLINICAL_TABS,
  badgeStyle,
  DEFAULT_SPREADSHEET_ID,
  formatBcvRate,
  formatBs,
} from "@/lib/crm-data";
import {
  OwnerCashMovement,
  OwnerMenuKey,
  SaasClientAccount,
  SaasModuleSpec,
  ThemePreset,
  ViewMode,
} from "@/lib/types";
import { ViewModeToggle } from "./KanbanBoard";

const CLIENT_CRM_URL = "https://crm-clinico-pediatria-iota.vercel.app/";
const STORAGE_CLIENTS_KEY = "crm_saas_owner_clients_v1";
const STORAGE_ACTIVE_SESSION_KEY = "crm_active_client_session";

export type SpecialPermissionKey =
  | "canCreateUsers"
  | "canChangePassword"
  | "canEditClinicalRecords"
  | "canIssueRecipesAndDocs"
  | "canManagePharmacyOrders"
  | "canViewFinancials";

export interface SpecialPermissionsConfig {
  canCreateUsers: boolean;
  canChangePassword: boolean;
  canEditClinicalRecords: boolean;
  canIssueRecipesAndDocs: boolean;
  canManagePharmacyOrders: boolean;
  canViewFinancials: boolean;
}

const DEFAULT_PERMISSIONS_BY_ROLE: Record<string, SpecialPermissionsConfig> = {
  "Administrador Clínica": {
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

const PERMISSION_LABELS: { key: SpecialPermissionKey; label: string }[] = [
  { key: "canCreateUsers", label: "Crear/gestionar usuarios" },
  { key: "canChangePassword", label: "Cambiar clave" },
  { key: "canEditClinicalRecords", label: "Editar historias/consultas" },
  { key: "canIssueRecipesAndDocs", label: "Emitir récipes/documentos" },
  { key: "canManagePharmacyOrders", label: "Gestionar farmacia/órdenes" },
  { key: "canViewFinancials", label: "Ver caja/finanzas" },
];

export type EnrichedClientAccount = SaasClientAccount & {
  address?: string;
  clinicAddress?: string;
  logoUrl?: string;
};

type ClientUserRecord = SaasClientAccount["users"][number] & {
  clinicAddress?: string;
  logoUrl?: string;
  permissions?: SpecialPermissionsConfig;
};

interface OwnerWorkspaceProps {
  ownerMenu: OwnerMenuKey;
  setOwnerMenu: (menu: OwnerMenuKey) => void;
  theme: ThemePreset;
  bcvRate: number;
  onChangeBcvRate: (nextRate: number) => void;
  clients: SaasClientAccount[];
  selectedClientId: string;
  onSelectClient: (clientId: string) => void;
  onSaveClient: (client: SaasClientAccount, isNew: boolean) => void;
  onDeleteClient: (clientId: string) => void;
  onEnterClientCrm: (client: SaasClientAccount) => void;
  modules: SaasModuleSpec[];
  onSaveModule: (mod: SaasModuleSpec, isNew: boolean) => void;
  onDeleteModule: (moduleId: string) => void;
  onUpdateClientUsers: (
    clientId: string,
    users: SaasClientAccount["users"],
    accessPassword?: string
  ) => void;
  cashMovements: OwnerCashMovement[];
  onSaveCashMovement: (mov: OwnerCashMovement, isNew: boolean) => void;
  onDeleteCashMovement: (movId: string) => void;
  actionFeedback: string;
  setActionFeedback: (msg: string) => void;
}

const EXPENSE_CATEGORIES = [
  "Infraestructura / Hosting (Vercel)",
  "Dominio / SSL / DNS",
  "Google Workspace / APIs",
  "Publicidad y Marketing",
  "Soporte Técnico / Desarrollo",
  "Impuestos / Comisiones",
  "Otros Servicios",
];

const INCOME_CATEGORIES = [
  "Suscripción Mensual SaaS",
  "Implementación / Onboarding",
  "Módulo Adicional / Upgrade",
  "Soporte Personalizado",
  "Otro Ingreso",
];

const SAFE_ALL_TABS: string[] = Array.isArray(ALL_CLINICAL_TABS)
  ? [...ALL_CLINICAL_TABS]
  : [];

function normalizeTabsList(tabs: unknown): string[] {
  if (Array.isArray(tabs)) {
    return tabs.filter((item): item is string => typeof item === "string");
  }
  return [...SAFE_ALL_TABS];
}

function normalizeModuleSpec(
  raw: unknown,
  fallbackIndex = 0
): SaasModuleSpec {
  const obj: Record<string, unknown> =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const id =
    typeof obj.id === "string" && obj.id.trim()
      ? obj.id.trim()
      : `MOD-${fallbackIndex + 1}`;
  const name =
    typeof obj.name === "string" && obj.name.trim()
      ? obj.name.trim()
      : "Módulo Clínico";
  const priceUsd =
    typeof obj.priceUsd === "number" && Number.isFinite(obj.priceUsd)
      ? obj.priceUsd
      : Number(obj.priceUsd) || 0;
  const maxUsers =
    typeof obj.maxUsers === "number" && Number.isFinite(obj.maxUsers)
      ? Math.max(1, Math.floor(obj.maxUsers))
      : Math.max(1, parseInt(String(obj.maxUsers ?? "1"), 10) || 1);
  const summary = typeof obj.summary === "string" ? obj.summary : "";
  const dataAndPermissions =
    typeof obj.dataAndPermissions === "string" ? obj.dataAndPermissions : "";
  const includedTabs: string[] = normalizeTabsList(obj.includedTabs);
  const active = typeof obj.active === "boolean" ? obj.active : true;

  return {
    id,
    name,
    priceUsd,
    maxUsers,
    summary,
    dataAndPermissions,
    includedTabs,
    active,
  };
}

function getNormalizedPermissions(
  roleLabel: string,
  existing?: Partial<SpecialPermissionsConfig>
): SpecialPermissionsConfig {
  const base =
    DEFAULT_PERMISSIONS_BY_ROLE[roleLabel] ||
    DEFAULT_PERMISSIONS_BY_ROLE["Médico"];
  return {
    canCreateUsers: existing?.canCreateUsers ?? base.canCreateUsers,
    canChangePassword: existing?.canChangePassword ?? base.canChangePassword,
    canEditClinicalRecords:
      existing?.canEditClinicalRecords ?? base.canEditClinicalRecords,
    canIssueRecipesAndDocs:
      existing?.canIssueRecipesAndDocs ?? base.canIssueRecipesAndDocs,
    canManagePharmacyOrders:
      existing?.canManagePharmacyOrders ?? base.canManagePharmacyOrders,
    canViewFinancials: existing?.canViewFinancials ?? base.canViewFinancials,
  };
}

function getClientAddress(c: SaasClientAccount | null | undefined): string {
  if (!c) return "";
  const ext = c as EnrichedClientAccount;
  return String(ext.clinicAddress || ext.address || "").trim();
}

function getClientLogo(c: SaasClientAccount | null | undefined): string {
  if (!c) return "";
  const ext = c as EnrichedClientAccount;
  return String(ext.logoUrl || "").trim();
}

export function OwnerWorkspace({
  ownerMenu,
  setOwnerMenu,
  theme,
  bcvRate,
  onChangeBcvRate,
  clients,
  selectedClientId,
  onSelectClient,
  onSaveClient,
  onDeleteClient,
  onEnterClientCrm,
  modules,
  onSaveModule,
  onDeleteModule,
  onUpdateClientUsers,
  cashMovements,
  onSaveCashMovement,
  onDeleteCashMovement,
  actionFeedback,
  setActionFeedback,
}: OwnerWorkspaceProps) {
  const safeModules = useMemo<SaasModuleSpec[]>(() => {
    const list = Array.isArray(modules) ? modules : [];
    return list.map((m, idx) => normalizeModuleSpec(m, idx));
  }, [modules]);

  const [clientViewMode, setClientViewMode] = useState<ViewMode>("table");
  const [cashViewMode, setCashViewMode] = useState<ViewMode>("table");
  const [clientSearch, setClientSearch] = useState("");
  const [confirmDeleteClientId, setConfirmDeleteClientId] = useState<
    string | null
  >(null);
  const [confirmDeleteMovId, setConfirmDeleteMovId] = useState<string | null>(
    null
  );

  const [persistedOverrides, setPersistedOverrides] = useState<
    Record<
      string,
      { clinicAddress?: string; logoUrl?: string; password?: string }
    >
  >({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_CLIENTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          setPersistedOverrides(parsed);
        }
      }
    } catch {
      // Ignora errores de storage
    }
  }, []);

  useEffect(() => {
    setBcvInput(String(bcvRate));
  }, [bcvRate]);

  const saveOverrideToStorage = (
    clientId: string,
    patch: { clinicAddress?: string; logoUrl?: string; password?: string }
  ) => {
    setPersistedOverrides((prev) => {
      const next = {
        ...prev,
        [clientId]: {
          ...(prev[clientId] || {}),
          ...patch,
        },
      };
      try {
        window.localStorage.setItem(STORAGE_CLIENTS_KEY, JSON.stringify(next));
      } catch {
        // Ignora errores de cuota
      }
      return next;
    });
  };

  const enrichedClients: EnrichedClientAccount[] = useMemo(() => {
    return (Array.isArray(clients) ? clients : []).map((c) => {
      const ov = persistedOverrides[c.id] || {};
      const addr = ov.clinicAddress || getClientAddress(c) || "";
      const logo = ov.logoUrl || getClientLogo(c) || "";
      const pass = ov.password || c.accessPassword || "";
      return {
        ...c,
        address: addr,
        clinicAddress: addr,
        logoUrl: logo,
        accessPassword: pass,
        users: (Array.isArray(c.users) ? c.users : []).map((u) => {
          const rec = u as ClientUserRecord;
          return {
            ...rec,
            clinicAddress: addr || rec.clinicAddress || "",
            logoUrl: logo || rec.logoUrl || "",
            permissions: getNormalizedPermissions(
              rec.roleLabel,
              rec.permissions
            ),
          };
        }),
      };
    });
  }, [clients, persistedOverrides]);

  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [clientName, setClientName] = useState("");
  const [clinicAddress, setClinicAddress] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [accessPassword, setAccessPassword] = useState("Crm2026*");
  const [clientSheetId, setClientSheetId] = useState(DEFAULT_SPREADSHEET_ID);
  const [selectedFormModuleId, setSelectedFormModuleId] = useState(
    safeModules[0]?.id || "MOD-2"
  );
  const [status, setStatus] = useState<SaasClientAccount["status"]>("Activo");
  const [dueDate, setDueDate] = useState("15/01/2027");
  const [userLimit, setUserLimit] = useState(5);
  const [clientNotes, setClientNotes] = useState("");
  const [isSavingClient, setIsSavingClient] = useState(false);

  const [editingModuleId, setEditingModuleId] = useState<string | null>(
    safeModules[0]?.id || null
  );
  const [modForm, setModForm] = useState<SaasModuleSpec>(() =>
    normalizeModuleSpec(
      safeModules[0] || {
        id: "MOD-NEW",
        name: "Nuevo Módulo",
        priceUsd: 35,
        maxUsers: 3,
        summary: "",
        dataAndPermissions: "",
        includedTabs: SAFE_ALL_TABS,
        active: true,
      },
      0
    )
  );
  const [isCreatingModule, setIsCreatingModule] = useState(false);

  const [newUserName, setNewUserName] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newUserRole, setNewUserRole] = useState("Médico");
  const [newUserPermissions, setNewUserPermissions] =
    useState<SpecialPermissionsConfig>(() =>
      getNormalizedPermissions("Médico")
    );
  const [passwordTargetUserId, setPasswordTargetUserId] = useState("");
  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);
  const [nextPasswordValue, setNextPasswordValue] = useState("");

  const [clientSelfCodeInput, setClientSelfCodeInput] = useState("");
  const [clientNewPasswordInput, setClientNewPasswordInput] = useState("");
  const [clientConfirmPasswordInput, setClientConfirmPasswordInput] =
    useState("");

  const [cashFilter, setCashFilter] = useState<
    "Todos" | "Entrada" | "Salida" | "Pendiente"
  >("Todos");
  const [cashSearch, setCashSearch] = useState("");
  const [editingMovId, setEditingMovId] = useState<string | null>(null);
  const [movForm, setMovForm] = useState<{
    date: string;
    type: "Entrada" | "Salida";
    category: string;
    counterparty: string;
    clientId: string;
    concept: string;
    amountUsd: string;
    method: OwnerCashMovement["method"];
    reference: string;
    status: OwnerCashMovement["status"];
    notes: string;
  }>({
    date: new Date().toLocaleDateString("es-VE"),
    type: "Entrada",
    category: INCOME_CATEGORIES[0],
    counterparty: enrichedClients[0]?.clientName || "",
    clientId: enrichedClients[0]?.id || "",
    concept: "Mensualidad SaaS",
    amountUsd: String(enrichedClients[0]?.monthlyPriceUsd || 45),
    method: "Pago Móvil",
    reference: "",
    status: "Recibido",
    notes: "",
  });

  const [bcvInput, setBcvInput] = useState(String(bcvRate));

  const selectedClient = useMemo(
    () =>
      enrichedClients.find((c) => c.id === selectedClientId) ||
      enrichedClients[0] ||
      null,
    [enrichedClients, selectedClientId]
  );

  const inputBaseClass = `w-full rounded-lg border px-3 py-2 text-xs outline-none transition ${
    theme.borderClass
  } ${
    theme.isDark
      ? "bg-slate-800/90 text-slate-100 placeholder-slate-400 focus:border-sky-400"
      : "bg-slate-50/90 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-sky-500"
  }`;

  const metrics = useMemo(() => {
    const safeCash = Array.isArray(cashMovements) ? cashMovements : [];
    const activeClients = enrichedClients.filter((c) => c.status === "Activo");
    const pendingClients = enrichedClients.filter((c) => c.status !== "Activo");
    const totalMrr = enrichedClients
      .filter((c) => c.status !== "Suspendido")
      .reduce((sum, c) => sum + c.monthlyPriceUsd, 0);
    const totalUsers = enrichedClients.reduce(
      (sum, c) => sum + c.users.length,
      0
    );

    const totalEntradasRecibidas = safeCash
      .filter((m) => m.type === "Entrada" && m.status !== "Pendiente")
      .reduce((sum, m) => sum + m.amountUsd, 0);

    const totalEntradasPendientes = safeCash
      .filter((m) => m.type === "Entrada" && m.status === "Pendiente")
      .reduce((sum, m) => sum + m.amountUsd, 0);

    const totalSalidasPagadas = safeCash
      .filter((m) => m.type === "Salida" && m.status !== "Pendiente")
      .reduce((sum, m) => sum + m.amountUsd, 0);

    const totalSalidasPendientes = safeCash
      .filter((m) => m.type === "Salida" && m.status === "Pendiente")
      .reduce((sum, m) => sum + m.amountUsd, 0);

    const balanceNeto = totalEntradasRecibidas - totalSalidasPagadas;

    const expenseByCategory: Record<string, number> = {};
    safeCash
      .filter((m) => m.type === "Salida")
      .forEach((m) => {
        expenseByCategory[m.category] =
          (expenseByCategory[m.category] || 0) + m.amountUsd;
      });

    const incomeByClient: Record<string, number> = {};
    safeCash
      .filter((m) => m.type === "Entrada")
      .forEach((m) => {
        const key = m.counterparty || "Otros";
        incomeByClient[key] = (incomeByClient[key] || 0) + m.amountUsd;
      });

    return {
      activeCount: activeClients.length,
      pendingCount: pendingClients.length,
      totalMrr,
      totalUsers,
      totalEntradasRecibidas,
      totalEntradasPendientes,
      totalSalidasPagadas,
      totalSalidasPendientes,
      balanceNeto,
      expenseByCategory: Object.entries(expenseByCategory).sort(
        (a, b) => b[1] - a[1]
      ),
      incomeByClient: Object.entries(incomeByClient).sort(
        (a, b) => b[1] - a[1]
      ),
    };
  }, [enrichedClients, cashMovements]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return enrichedClients;
    return enrichedClients.filter((c) => {
      const addr = getClientAddress(c);
      return (
        c.clientName.toLowerCase().includes(q) ||
        addr.toLowerCase().includes(q) ||
        c.ownerName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.planName.toLowerCase().includes(q)
      );
    });
  }, [enrichedClients, clientSearch]);

  const filteredMovements = useMemo(() => {
    const safeCash = Array.isArray(cashMovements) ? cashMovements : [];
    return safeCash.filter((m) => {
      const matchesFilter =
        cashFilter === "Todos"
          ? true
          : cashFilter === "Pendiente"
          ? m.status === "Pendiente"
          : m.type === cashFilter;
      const q = cashSearch.trim().toLowerCase();
      if (!q) return matchesFilter;
      return (
        matchesFilter &&
        (m.counterparty.toLowerCase().includes(q) ||
          m.concept.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.reference.toLowerCase().includes(q) ||
          m.id.toLowerCase().includes(q))
      );
    });
  }, [cashMovements, cashFilter, cashSearch]);

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const triggerEnterClientModule = (acc: EnrichedClientAccount) => {
    const finalAddr = getClientAddress(acc);
    const finalLogo = getClientLogo(acc);
    saveOverrideToStorage(acc.id, {
      clinicAddress: finalAddr,
      logoUrl: finalLogo,
      password: acc.accessPassword || "",
    });
    try {
      window.localStorage.setItem(
        STORAGE_ACTIVE_SESSION_KEY,
        JSON.stringify({
          id: acc.id,
          clientId: acc.id,
          clientName: acc.clientName,
          clinicAddress: finalAddr,
          logoUrl: finalLogo,
          moduleId: acc.moduleId,
          planName: acc.planName,
          spreadsheetId: acc.spreadsheetId,
        })
      );
    } catch {
      // Ignora errores de storage
    }
    onSelectClient(acc.id);
    onEnterClientCrm({
      ...acc,
      address: finalAddr,
      clinicAddress: finalAddr,
      logoUrl: finalLogo,
    } as SaasClientAccount);
  };

  const resetClientForm = () => {
    setEditingClientId(null);
    setClientName("");
    setClinicAddress("");
    setLogoUrl("");
    setOwnerName("");
    setEmail("");
    setAccessPassword("Crm2026*");
    setClientSheetId(DEFAULT_SPREADSHEET_ID);
    setSelectedFormModuleId(safeModules[1]?.id || safeModules[0]?.id || "MOD-2");
    setStatus("Activo");
    setDueDate("15/01/2027");
    setUserLimit(5);
    setClientNotes("");
  };

  const openEditClient = (acc: EnrichedClientAccount) => {
    const matchedMod =
      safeModules.find(
        (m) => m.id === acc.moduleId || m.name === acc.planName
      ) || safeModules[0];
    setEditingClientId(acc.id);
    setClientName(acc.clientName);
    setClinicAddress(getClientAddress(acc));
    setLogoUrl(getClientLogo(acc));
    setOwnerName(acc.ownerName);
    setEmail(acc.email);
    setAccessPassword(acc.accessPassword || "");
    setClientSheetId(acc.spreadsheetId || DEFAULT_SPREADSHEET_ID);
    setSelectedFormModuleId(matchedMod?.id || "MOD-2");
    setStatus(acc.status);
    setDueDate(acc.dueDate);
    setUserLimit(acc.userLimit);
    setClientNotes(acc.notes || "");
    setOwnerMenu("Clientes SaaS");
    setActionFeedback("");
  };

  const handleSubmitClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) return;

    const modSpec =
      safeModules.find((m) => m.id === selectedFormModuleId) || safeModules[0];
    const cleanLimit = Math.max(1, Math.min(20, Number(userLimit) || 3));
    const existing = editingClientId
      ? enrichedClients.find((c) => c.id === editingClientId)
      : null;

    const nextId =
      editingClientId ||
      `CLI-${String(enrichedClients.length + 1).padStart(3, "0")}`;

    const finalEmail = email.trim() || "acceso@clinica.com";
    const finalPassword =
      accessPassword.trim() || existing?.accessPassword || "Crm2026*";
    const finalAddress = clinicAddress.trim();
    const finalLogo = logoUrl.trim() || getClientLogo(existing) || "";

    const defaultAdminUser: ClientUserRecord = {
      id: `USR-${Date.now()}`,
      name: ownerName.trim() || clientName.trim(),
      username: `${clientName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 10)}.admin`,
      password: finalPassword,
      roleLabel: "Administrador Clínica",
      active: true,
      clinicAddress: finalAddress,
      logoUrl: finalLogo,
      permissions: getNormalizedPermissions("Administrador Clínica"),
    };

    const normalizedUsers: ClientUserRecord[] = (
      existing?.users && existing.users.length > 0
        ? existing.users
        : [defaultAdminUser]
    ).map((u) => {
      const rec = u as ClientUserRecord;
      return {
        ...rec,
        clinicAddress: finalAddress || rec.clinicAddress || "",
        logoUrl: finalLogo || rec.logoUrl || "",
        permissions: getNormalizedPermissions(rec.roleLabel, rec.permissions),
      };
    });

    const account: EnrichedClientAccount = {
      id: nextId,
      clientName: clientName.trim(),
      address: finalAddress,
      clinicAddress: finalAddress,
      logoUrl: finalLogo,
      ownerName: ownerName.trim() || "Titular de cuenta",
      email: finalEmail,
      accessPassword: finalPassword,
      spreadsheetId: clientSheetId.trim() || DEFAULT_SPREADSHEET_ID,
      planName: modSpec?.name || "Módulo Pediátrico Integral",
      moduleId: modSpec?.id || "MOD-2",
      monthlyPriceUsd: modSpec?.priceUsd || 45,
      status,
      dueDate: dueDate.trim() || "15/01/2027",
      moduleIds: existing?.moduleIds || [modSpec?.id || "MOD-2"],
      userLimit: cleanLimit,
      users: normalizedUsers,
      notes: clientNotes.trim(),
    };

    saveOverrideToStorage(nextId, {
      clinicAddress: finalAddress,
      logoUrl: finalLogo,
      password: finalPassword,
    });

    setIsSavingClient(true);
    try {
      const res = await fetch("/api/owner/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idCliente: account.id,
          nombreClinica: account.clientName,
          direccionClinica: finalAddress,
          address: finalAddress,
          logoUrl: finalLogo,
          emailAcceso: account.email,
          claveAcceso: account.accessPassword,
          spreadsheetId: account.spreadsheetId,
          modulo: account.planName,
          plan: account.planName,
          precio: `$${account.monthlyPriceUsd} / mes`,
          estado: account.status,
          fechaVencimiento: account.dueDate,
          permisoCrearUsuarios: "Sí",
          usuarios: account.users,
          notas: account.notes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      onSaveClient(account, !editingClientId);
      resetClientForm();
      if (res.ok) {
        setActionFeedback(
          `Acceso guardado (${
            data?.client?.idCliente || account.id
          }). Link: ${CLIENT_CRM_URL} | Correo: ${finalEmail} | Clave: ${finalPassword}`
        );
      } else {
        setActionFeedback(
          `Cliente guardado en panel (logo y dirección persistidos). Aviso Sheets: ${
            data?.error || "revisa la conexión con /api/owner/clients"
          }`
        );
      }
    } catch {
      onSaveClient(account, !editingClientId);
      resetClientForm();
      setActionFeedback(
        `Cliente guardado en panel (logo y dirección persistidos). Link: ${CLIENT_CRM_URL} | Correo: ${finalEmail} | Clave: ${finalPassword}`
      );
    } finally {
      setIsSavingClient(false);
    }
  };

  const selectModuleToEdit = (mod: SaasModuleSpec) => {
    const normalized = normalizeModuleSpec(mod);
    setIsCreatingModule(false);
    setEditingModuleId(normalized.id);
    setModForm({
      ...normalized,
      includedTabs: normalizeTabsList(normalized.includedTabs),
    });
  };

  const startCreateNewModule = () => {
    setIsCreatingModule(true);
    setEditingModuleId(null);
    setModForm({
      id: `MOD-${safeModules.length + 1}`,
      name: "",
      priceUsd: 55,
      maxUsers: 4,
      summary: "",
      dataAndPermissions: "",
      includedTabs: [...SAFE_ALL_TABS],
      active: true,
    });
  };

  const handleToggleModuleTab = (tab: string) => {
    setModForm((prev) => {
      const current: string[] = normalizeTabsList(prev.includedTabs);
      const nextTabs: string[] = current.includes(tab)
        ? current.filter((t) => t !== tab)
        : [...current, tab];
      return {
        ...prev,
        includedTabs: nextTabs,
      };
    });
  };

  const handleSubmitModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modForm.name.trim()) return;
    const cleanMod: SaasModuleSpec = {
      ...modForm,
      id: modForm.id.trim() || `MOD-${Date.now().toString().slice(-3)}`,
      name: modForm.name.trim(),
      priceUsd: Math.max(0, Number(modForm.priceUsd) || 0),
      maxUsers: Math.max(1, Number(modForm.maxUsers) || 1),
      includedTabs: normalizeTabsList(modForm.includedTabs),
    };
    onSaveModule(cleanMod, isCreatingModule);
    setIsCreatingModule(false);
    setEditingModuleId(cleanMod.id);
  };

  const handleToggleNewUserPermission = (permKey: SpecialPermissionKey) => {
    setNewUserPermissions((prev) => ({
      ...prev,
      [permKey]: !prev[permKey],
    }));
  };

  const handleCreateUserForClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    if (selectedClient.users.length >= selectedClient.userLimit) {
      setActionFeedback(
        `Este cliente alcanzó su límite de ${selectedClient.userLimit} usuarios.`
      );
      return;
    }
    if (!newUserName.trim() || !newUsername.trim()) return;

    const cleanAddress = getClientAddress(selectedClient);
    const cleanLogo = getClientLogo(selectedClient);

    const newUser: ClientUserRecord = {
      id: `USR-${Date.now().toString().slice(-5)}`,
      name: newUserName.trim(),
      username: newUsername.trim().toLowerCase(),
      password: nextPasswordValue.trim() || "Crm2026*",
      roleLabel: newUserRole,
      active: true,
      clinicAddress: cleanAddress,
      logoUrl: cleanLogo,
      permissions: { ...newUserPermissions },
    };

    onUpdateClientUsers(selectedClient.id, [...selectedClient.users, newUser]);
    setPasswordTargetUserId(newUser.id);
    setNewUserName("");
    setNewUsername("");
    setActionFeedback(
      `Usuario "${newUser.username}" creado en ${selectedClient.clientName} con permisos especiales configurados.`
    );
  };

  const handleToggleExistingUserPermission = (
    userId: string,
    permKey: SpecialPermissionKey
  ) => {
    if (!selectedClient) return;
    const updatedUsers = selectedClient.users.map((u) => {
      if (u.id !== userId) return u;
      const rec = u as ClientUserRecord;
      const currentPerms = getNormalizedPermissions(
        rec.roleLabel,
        rec.permissions
      );
      return {
        ...rec,
        permissions: {
          ...currentPerms,
          [permKey]: !currentPerms[permKey],
        },
      };
    });
    onUpdateClientUsers(selectedClient.id, updatedUsers);
    setActionFeedback(
      `Permisos especiales actualizados para el usuario en ${selectedClient.clientName}.`
    );
  };

  const handleChangeUserPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    if (!nextPasswordValue.trim() || nextPasswordValue.trim().length < 4) {
      setActionFeedback("Ingresa una clave de al menos 4 caracteres.");
      return;
    }

    if (passwordTargetUserId === "__CLIENT_MASTER__") {
      saveOverrideToStorage(selectedClient.id, {
        password: nextPasswordValue.trim(),
      });
      onUpdateClientUsers(
        selectedClient.id,
        selectedClient.users,
        nextPasswordValue.trim()
      );
      setNextPasswordValue("");
      setActionFeedback(
        `Clave principal de acceso actualizada para ${selectedClient.clientName}.`
      );
      return;
    }

    const updatedUsers = selectedClient.users.map((u) =>
      u.id === passwordTargetUserId
        ? { ...u, password: nextPasswordValue.trim() }
        : u
    );
    onUpdateClientUsers(selectedClient.id, updatedUsers);
    setNextPasswordValue("");
    setActionFeedback(
      `Contraseña actualizada y guardada para el usuario en ${selectedClient.clientName}.`
    );
  };

  const handleClientSelfPasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;

    const cleanNewPass = clientNewPasswordInput.trim();
    const cleanConfirmPass = clientConfirmPasswordInput.trim();

    if (cleanNewPass.length < 4) {
      setActionFeedback("La nueva clave debe tener al menos 4 caracteres.");
      return;
    }
    if (cleanNewPass !== cleanConfirmPass) {
      setActionFeedback("La confirmación de clave no coincide.");
      return;
    }

    const codeFilter = clientSelfCodeInput.trim().toLowerCase();
    const matchingUsers = selectedClient.users.filter((u) => {
      if (!codeFilter) return true;
      return (
        u.username.toLowerCase().includes(codeFilter) ||
        u.id.toLowerCase().includes(codeFilter) ||
        selectedClient.id.toLowerCase().includes(codeFilter)
      );
    });

    const updatedUsers =
      matchingUsers.length > 0
        ? selectedClient.users.map((u) =>
            matchingUsers.some((m) => m.id === u.id)
              ? { ...u, password: cleanNewPass }
              : u
          )
        : selectedClient.users;

    saveOverrideToStorage(selectedClient.id, { password: cleanNewPass });
    onUpdateClientUsers(selectedClient.id, updatedUsers, cleanNewPass);
    setClientSelfCodeInput("");
    setClientNewPasswordInput("");
    setClientConfirmPasswordInput("");
    setActionFeedback(
      `Clave cambiada exitosamente para ${selectedClient.clientName}.`
    );
  };

  const handleToggleUserActive = (userId: string) => {
    if (!selectedClient) return;
    const updatedUsers = selectedClient.users.map((u) =>
      u.id === userId ? { ...u, active: !u.active } : u
    );
    onUpdateClientUsers(selectedClient.id, updatedUsers);
  };

  const handleDeleteUser = (userId: string) => {
    if (!selectedClient) return;
    const updatedUsers = selectedClient.users.filter((u) => u.id !== userId);
    onUpdateClientUsers(selectedClient.id, updatedUsers);
    setActionFeedback("Usuario eliminado de la cuenta cliente.");
  };

  const openRegisterClientPayment = (acc: EnrichedClientAccount) => {
    setEditingMovId(null);
    setMovForm({
      date: new Date().toLocaleDateString("es-VE"),
      type: "Entrada",
      category: INCOME_CATEGORIES[0],
      counterparty: acc.clientName,
      clientId: acc.id,
      concept: `Mensualidad ${acc.planName}`,
      amountUsd: String(acc.monthlyPriceUsd),
      method: "Pago Móvil",
      reference: "",
      status: "Recibido",
      notes: `Cobro registrado desde ficha de ${acc.clientName}`,
    });
    setOwnerMenu("Caja del Propietario");
  };

  const openEditMovement = (m: OwnerCashMovement) => {
    setEditingMovId(m.id);
    setMovForm({
      date: m.date,
      type: m.type,
      category: m.category,
      counterparty: m.counterparty,
      clientId: m.clientId || "",
      concept: m.concept,
      amountUsd: String(m.amountUsd),
      method: m.method,
      reference: m.reference,
      status: m.status,
      notes: m.notes || "",
    });
  };

  const resetMovForm = () => {
    setEditingMovId(null);
    setMovForm({
      date: new Date().toLocaleDateString("es-VE"),
      type: "Entrada",
      category: INCOME_CATEGORIES[0],
      counterparty: enrichedClients[0]?.clientName || "",
      clientId: enrichedClients[0]?.id || "",
      concept: "",
      amountUsd: "45",
      method: "Pago Móvil",
      reference: "",
      status: "Recibido",
      notes: "",
    });
  };

  const handleSubmitMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!movForm.concept.trim()) return;
    const safeCash = Array.isArray(cashMovements) ? cashMovements : [];
    const amount = Math.max(0, parseFloat(movForm.amountUsd) || 0);
    const mov: OwnerCashMovement = {
      id:
        editingMovId ||
        `FIN-${String(safeCash.length + 1).padStart(3, "0")}-${Date.now()
          .toString()
          .slice(-3)}`,
      date: movForm.date.trim() || new Date().toLocaleDateString("es-VE"),
      type: movForm.type,
      category: movForm.category,
      counterparty: movForm.counterparty.trim() || "General",
      clientId: movForm.clientId || undefined,
      concept: movForm.concept.trim(),
      amountUsd: amount,
      bcvRate,
      method: movForm.method,
      reference: movForm.reference.trim() || "N/A",
      status: movForm.status,
      notes: movForm.notes.trim(),
    };
    onSaveCashMovement(mov, !editingMovId);
    resetMovForm();
  };

  const maxBarScale = Math.max(
    1,
    metrics.totalEntradasRecibidas,
    metrics.totalSalidasPagadas,
    metrics.totalMrr
  );

  const activeModuleTabs: string[] = normalizeTabsList(modForm.includedTabs);

  return (
    <div className="space-y-5">
      {actionFeedback && (
        <div
          style={{ backgroundColor: theme.surfaceBg }}
          className={`border ${theme.borderClass} rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3 shadow-sm`}
        >
          <span>{actionFeedback}</span>
          <button
            type="button"
            onClick={() => setActionFeedback("")}
            className={`${theme.textMuted} hover:opacity-75`}
          >
            Cerrar
          </button>
        </div>
      )}

      {ownerMenu === "Métricas y Resumen" && (
        <div className="space-y-5">
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            <div
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
            >
              <p className={`text-[11px] font-bold uppercase ${theme.textMuted}`}>
                Entradas Recibidas
              </p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                +${metrics.totalEntradasRecibidas.toFixed(2)}
              </p>
              <p className={`text-[11px] mt-1 ${theme.textMuted}`}>
                Bs. {formatBs(metrics.totalEntradasRecibidas, bcvRate)}
              </p>
            </div>

            <div
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
            >
              <p className={`text-[11px] font-bold uppercase ${theme.textMuted}`}>
                Salidas / Servicios Pagados
              </p>
              <p className="text-2xl font-extrabold text-rose-600 mt-1">
                -${metrics.totalSalidasPagadas.toFixed(2)}
              </p>
              <p className={`text-[11px] mt-1 ${theme.textMuted}`}>
                Bs. {formatBs(metrics.totalSalidasPagadas, bcvRate)}
              </p>
            </div>

            <div
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
            >
              <p className={`text-[11px] font-bold uppercase ${theme.textMuted}`}>
                Utilidad / Balance Neto
              </p>
              <p
                className={`text-2xl font-extrabold mt-1 ${
                  metrics.balanceNeto >= 0 ? "text-sky-600" : "text-rose-600"
                }`}
              >
                ${metrics.balanceNeto.toFixed(2)}
              </p>
              <p className={`text-[11px] mt-1 ${theme.textMuted}`}>
                Bs. {formatBs(metrics.balanceNeto, bcvRate)} neto en caja
              </p>
            </div>

            <div
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
            >
              <p className={`text-[11px] font-bold uppercase ${theme.textMuted}`}>
                MRR Proyectado Mensual
              </p>
              <p className="text-2xl font-extrabold mt-1">
                ${metrics.totalMrr.toFixed(2)}
              </p>
              <p className={`text-[11px] mt-1 ${theme.textMuted}`}>
                {metrics.activeCount} activas · {metrics.pendingCount} atención
              </p>
            </div>

            <div
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
            >
              <p className={`text-[11px] font-bold uppercase ${theme.textMuted}`}>
                Tasa BCV Oficial
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-sm font-bold">Bs.</span>
                <input
                  type="number"
                  step="0.01"
                  value={bcvInput}
                  onChange={(e) => setBcvInput(e.target.value)}
                  className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm font-extrabold text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    const parsed = parseFloat(bcvInput);
                    if (Number.isFinite(parsed) && parsed > 0) {
                      onChangeBcvRate(parsed);
                    }
                  }}
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white"
                >
                  Fijar
                </button>
              </div>
              <p className={`text-[11px] mt-1 ${theme.textMuted}`}>
                Actual: Bs. {formatBcvRate(bcvRate)} / $
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section
              style={{ backgroundColor: theme.surfaceBg }}
              className={`lg:col-span-6 border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-4`}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold">
                    Flujo de Dinero: Entradas vs. Salidas y MRR
                  </h2>
                  <p className={`text-xs ${theme.textMuted}`}>
                    Control real de ingresos de clientes contra pagos de servicios
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOwnerMenu("Caja del Propietario")}
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  Gestionar Caja
                </button>
              </div>

              <div className="space-y-3 pt-1">
                {[
                  {
                    label: "Entradas Recibidas (Clientes)",
                    amount: metrics.totalEntradasRecibidas,
                    color: "bg-emerald-500",
                    textColor: "text-emerald-700",
                  },
                  {
                    label: "Salidas / Servicios Pagados",
                    amount: metrics.totalSalidasPagadas,
                    color: "bg-rose-500",
                    textColor: "text-rose-700",
                  },
                  {
                    label: "Balance Neto en Caja",
                    amount: Math.max(0, metrics.balanceNeto),
                    color: "bg-sky-500",
                    textColor: "text-sky-700",
                  },
                  {
                    label: "Facturación Mensual Recurrente (MRR)",
                    amount: metrics.totalMrr,
                    color: "bg-indigo-500",
                    textColor: "text-indigo-700",
                  },
                ].map((bar) => {
                  const pct = Math.min(
                    100,
                    Math.round((bar.amount / maxBarScale) * 100)
                  );
                  return (
                    <div key={bar.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{bar.label}</span>
                        <span className={`font-extrabold ${bar.textColor}`}>
                          ${bar.amount.toFixed(2)} · Bs.{" "}
                          {formatBs(bar.amount, bcvRate)}
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-slate-200/70 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${bar.color}`}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/70 text-xs">
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                  <p className="font-semibold text-amber-900">
                    Por Cobrar (Clientes)
                  </p>
                  <p className="text-lg font-extrabold text-amber-800">
                    ${metrics.totalEntradasPendientes.toFixed(2)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                  <p className="font-semibold text-slate-700">
                    Servicios por Pagar
                  </p>
                  <p className="text-lg font-extrabold text-slate-900">
                    ${metrics.totalSalidasPendientes.toFixed(2)}
                  </p>
                </div>
              </div>
            </section>

            <section
              style={{ backgroundColor: theme.surfaceBg }}
              className={`lg:col-span-6 border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-4`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">
                  Desglose por Cliente y Categoría de Servicios
                </h2>
                <span className={`text-[11px] ${theme.textMuted}`}>
                  {(Array.isArray(cashMovements) ? cashMovements : []).length}{" "}
                  movimientos
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-2">
                  <h3 className="font-bold text-emerald-900">
                    Top Ingresos por Cliente
                  </h3>
                  {metrics.incomeByClient.length === 0 ? (
                    <p className={theme.textMuted}>Sin entradas registradas.</p>
                  ) : (
                    metrics.incomeByClient.slice(0, 5).map(([name, val]) => (
                      <div
                        key={name}
                        className="flex items-center justify-between gap-2 border-b border-emerald-200/60 pb-1 last:border-0"
                      >
                        <span className="truncate font-medium text-slate-800">
                          {name}
                        </span>
                        <span className="font-bold text-emerald-700 shrink-0">
                          +${val.toFixed(2)}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-3.5 space-y-2">
                  <h3 className="font-bold text-rose-900">
                    Gastos / Pago de Servicios
                  </h3>
                  {metrics.expenseByCategory.length === 0 ? (
                    <p className={theme.textMuted}>Sin gastos registrados.</p>
                  ) : (
                    metrics.expenseByCategory.slice(0, 5).map(([cat, val]) => (
                      <div
                        key={cat}
                        className="flex items-center justify-between gap-2 border-b border-rose-200/60 pb-1 last:border-0"
                      >
                        <span className="truncate font-medium text-slate-800">
                          {cat}
                        </span>
                        <span className="font-bold text-rose-700 shrink-0">
                          -${val.toFixed(2)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>

          <section
            style={{ backgroundColor: theme.surfaceBg }}
            className={`border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-3`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold">
                Acceso Directo a CRMs de Clientes ({enrichedClients.length})
              </h2>
              <button
                type="button"
                onClick={() => setOwnerMenu("Clientes SaaS")}
                className="text-xs font-bold text-sky-600 hover:underline"
              >
                Administrar todos los clientes →
              </button>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-3.5">Cliente / Consultorio</th>
                    <th className="py-3 px-3.5">Módulo</th>
                    <th className="py-3 px-3.5">Mensualidad</th>
                    <th className="py-3 px-3.5">Estado</th>
                    <th className="py-3 px-3.5 text-right">
                      Acciones Propietario
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrichedClients.map((acc) => {
                    const addr = getClientAddress(acc);
                    const logo = getClientLogo(acc);
                    return (
                      <tr
                        key={acc.id}
                        className="hover:bg-sky-50/40 transition-colors"
                      >
                        <td className="py-3 px-3.5">
                          <div className="flex items-center gap-2.5">
                            {logo ? (
                              <img
                                src={logo}
                                alt={acc.clientName}
                                className="h-9 w-9 rounded-lg object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                              />
                            ) : (
                              <div className="h-9 w-9 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-[10px] font-bold text-slate-400 shrink-0">
                                LOGO
                              </div>
                            )}
                            <div>
                              <div className="font-bold">{acc.clientName}</div>
                              <div className={`text-[11px] ${theme.textMuted}`}>
                                {acc.id} · {acc.ownerName} · {acc.email}
                              </div>
                              {addr && (
                                <div className={`text-[11px] ${theme.textMuted}`}>
                                  Dir.: {addr}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3.5">{acc.planName}</td>
                        <td className="py-3 px-3.5 font-bold">
                          ${acc.monthlyPriceUsd}/mes
                        </td>
                        <td className="py-3 px-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badgeStyle(
                              acc.status
                            )}`}
                          >
                            {acc.status} · {acc.dueDate}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => triggerEnterClientModule(acc)}
                              style={{ backgroundColor: theme.accentHex }}
                              className="rounded-lg px-2.5 py-1 text-[11px] font-bold text-white hover:opacity-95"
                            >
                              Entrar al módulo del cliente
                            </button>
                            <button
                              type="button"
                              onClick={() => openRegisterClientPayment(acc)}
                              className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                            >
                              + Cobro
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditClient(acc)}
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Editar
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {ownerMenu === "Clientes SaaS" && (
        <div className="space-y-5">
          <form
            onSubmit={handleSubmitClient}
            style={{ backgroundColor: theme.surfaceBg }}
            className={`border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">
                  {editingClientId
                    ? `Editar Cliente SaaS (${editingClientId})`
                    : "Registrar Nuevo Cliente / Consultorio / Doctor"}
                </h2>
                <p className={`text-[11px] ${theme.textMuted}`}>
                  Link de acceso para el cliente: {CLIENT_CRM_URL}
                </p>
              </div>
              {editingClientId && (
                <button
                  type="button"
                  onClick={resetClientForm}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  + Cambiar a nuevo registro
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Nombre de Clínica / Doctor
                </label>
                <input
                  type="text"
                  placeholder="Ej. Clínica Pediátrica San Diego"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  className={inputBaseClass}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Dirección del Cliente / Consultorio
                </label>
                <input
                  type="text"
                  placeholder="Ej. Av. Don Julio Centeno, C.C. San Diego..."
                  value={clinicAddress}
                  onChange={(e) => setClinicAddress(e.target.value)}
                  className={inputBaseClass}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Logo del Cliente / Clínica (Portada CRM y Récipe PDF)
                </label>
                <div className="flex items-center gap-2.5">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Vista previa logo"
                      className="h-10 w-10 rounded-lg object-contain border border-slate-300 bg-white p-0.5 shrink-0"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-[10px] font-semibold text-slate-400 shrink-0">
                      Sin logo
                    </div>
                  )}
                  <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0">
                    Subir Logo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoFileChange}
                      className="hidden"
                    />
                  </label>
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoUrl("")}
                      className="text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      Quitar
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Responsable / Titular
                </label>
                <input
                  type="text"
                  placeholder="Ej. Dra. Vanessa Rojas"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className={inputBaseClass}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Correo de Contacto
                </label>
                <input
                  type="email"
                  placeholder="admin@clinica.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputBaseClass}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Clave de Acceso del Cliente
                </label>
                <input
                  type="text"
                  placeholder="Clave del cliente"
                  value={accessPassword}
                  onChange={(e) => setAccessPassword(e.target.value)}
                  className={inputBaseClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold mb-1">
                  Spreadsheet ID (Google Sheets del Cliente)
                </label>
                <input
                  type="text"
                  placeholder={DEFAULT_SPREADSHEET_ID}
                  value={clientSheetId}
                  onChange={(e) => setClientSheetId(e.target.value)}
                  className={inputBaseClass}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Módulo Asignado
                </label>
                <select
                  value={selectedFormModuleId}
                  onChange={(e) => {
                    setSelectedFormModuleId(e.target.value);
                    const found = safeModules.find(
                      (m) => m.id === e.target.value
                    );
                    if (found) setUserLimit(found.maxUsers);
                  }}
                  className={inputBaseClass}
                >
                  {safeModules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (${m.priceUsd}/mes)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">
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
                <label className="block text-[11px] font-semibold mb-1">
                  Vencimiento / Límite Usuarios
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    placeholder="dd/mm/aaaa"
                    className={inputBaseClass}
                  />
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={userLimit}
                    onChange={(e) =>
                      setUserLimit(parseInt(e.target.value, 10) || 1)
                    }
                    className={`${inputBaseClass} w-16`}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                type="text"
                value={clientNotes}
                onChange={(e) => setClientNotes(e.target.value)}
                placeholder="Notas internas del propietario (ej. condiciones especiales, teléfono de soporte...)"
                className={`${inputBaseClass} md:max-w-lg`}
              />
              <div className="flex items-center gap-2">
                {editingClientId && (
                  <button
                    type="button"
                    onClick={resetClientForm}
                    className={`rounded-xl border ${theme.borderClass} px-4 py-2 text-xs font-semibold`}
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSavingClient}
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
                >
                  {isSavingClient
                    ? "Guardando..."
                    : editingClientId
                    ? "Guardar Cambios"
                    : "Crear Cuenta Cliente"}
                </button>
              </div>
            </div>
          </form>

          <section
            style={{ backgroundColor: theme.surfaceBg }}
            className={`border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold">
                Directorio de Clientes SaaS ({filteredClients.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <ViewModeToggle
                  value={clientViewMode}
                  onChange={setClientViewMode}
                  theme={theme}
                />
                <input
                  type="text"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Buscar clínica, dirección, doctor, correo..."
                  className={`${inputBaseClass} sm:w-64`}
                />
              </div>
            </div>

            {clientViewMode === "table" ? (
              <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-3.5">Cliente y Dirección</th>
                      <th className="py-3 px-3.5">Titular y Contacto</th>
                      <th className="py-3 px-3.5">Módulo y Mensualidad</th>
                      <th className="py-3 px-3.5">Usuarios</th>
                      <th className="py-3 px-3.5">Estado</th>
                      <th className="py-3 px-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredClients.map((acc) => {
                      const addr = getClientAddress(acc);
                      const logo = getClientLogo(acc);
                      return (
                        <tr
                          key={acc.id}
                          className="hover:bg-sky-50/40 transition-colors"
                        >
                          <td className="py-3.5 px-3.5">
                            <div className="flex items-start gap-2.5">
                              {logo ? (
                                <img
                                  src={logo}
                                  alt={acc.clientName}
                                  className="h-10 w-10 rounded-lg object-contain border border-slate-200 bg-white p-0.5 shrink-0 mt-0.5"
                                />
                              ) : (
                                <div className="h-10 w-10 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-[10px] font-bold text-slate-400 shrink-0 mt-0.5">
                                  LOGO
                                </div>
                              )}
                              <div>
                                <div className="text-[11px] font-bold text-sky-700">
                                  {acc.id}
                                </div>
                                <div className="font-bold text-sm">
                                  {acc.clientName}
                                </div>
                                {addr && (
                                  <div className={`text-[11px] ${theme.textMuted}`}>
                                    {addr}
                                  </div>
                                )}
                                <div className={`text-[10px] ${theme.textMuted}`}>
                                  Sheet: {acc.spreadsheetId.slice(0, 14)}...
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3.5">
                            <div className="font-medium">{acc.ownerName}</div>
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              {acc.email}
                            </div>
                          </td>
                          <td className="py-3.5 px-3.5">
                            <div className="font-semibold">{acc.planName}</div>
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              ${acc.monthlyPriceUsd}/mes · Vence {acc.dueDate}
                            </div>
                          </td>
                          <td className="py-3.5 px-3.5">
                            <div className="font-semibold">
                              {acc.users.length} / {acc.userLimit}
                            </div>
                            <div className={`text-[11px] ${theme.textMuted}`}>
                              {acc.users.map((u) => u.username).join(", ") ||
                                "—"}
                            </div>
                          </td>
                          <td className="py-3.5 px-3.5">
                            <span
                              className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold ${badgeStyle(
                                acc.status
                              )}`}
                            >
                              {acc.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => triggerEnterClientModule(acc)}
                                style={{ backgroundColor: theme.accentHex }}
                                className="rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white hover:opacity-95"
                              >
                                Entrar al módulo del cliente
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectClient(acc.id);
                                  setOwnerMenu("Módulos y Precios");
                                }}
                                className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1.5 text-[11px] font-bold text-sky-700 hover:bg-sky-100"
                              >
                                Módulos y Usuarios
                              </button>
                              <button
                                type="button"
                                onClick={() => openRegisterClientPayment(acc)}
                                className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
                              >
                                + Cobro
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditClient(acc)}
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                Editar
                              </button>
                              {confirmDeleteClientId === acc.id ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteClient(acc.id);
                                    setConfirmDeleteClientId(null);
                                  }}
                                  className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
                                >
                                  Confirmar Eliminar
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteClientId(acc.id)}
                                  className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                                >
                                  Eliminar
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div
                className={
                  clientViewMode === "kanban_h"
                    ? "flex gap-4 overflow-x-auto pb-2"
                    : "space-y-4"
                }
              >
                {(["Activo", "Por vencer", "Suspendido"] as const).map(
                  (laneStatus) => {
                    const laneClients = filteredClients.filter(
                      (c) => c.status === laneStatus
                    );
                    return (
                      <div
                        key={laneStatus}
                        className={`${
                          clientViewMode === "kanban_h"
                            ? "w-80 shrink-0"
                            : "w-full"
                        } rounded-2xl border ${theme.borderClass} p-3.5 space-y-3 ${
                          theme.isDark ? "bg-slate-900/60" : "bg-slate-50/90"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${badgeStyle(
                              laneStatus
                            )}`}
                          >
                            {laneStatus}
                          </span>
                          <span className="text-xs font-bold text-slate-500">
                            {laneClients.length}
                          </span>
                        </div>
                        <div
                          className={
                            clientViewMode === "kanban_v"
                              ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"
                              : "space-y-2.5"
                          }
                        >
                          {laneClients.map((acc) => {
                            const addr = getClientAddress(acc);
                            const logo = getClientLogo(acc);
                            return (
                              <div
                                key={acc.id}
                                style={{ backgroundColor: theme.surfaceBg }}
                                className={`rounded-xl border ${theme.borderClass} p-3.5 shadow-sm space-y-2 text-xs`}
                              >
                                <div className="flex justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    {logo && (
                                      <img
                                        src={logo}
                                        alt={acc.clientName}
                                        className="h-8 w-8 rounded object-contain border border-slate-200 bg-white p-0.5"
                                      />
                                    )}
                                    <div>
                                      <span className="text-[10px] font-bold text-sky-600">
                                        {acc.id}
                                      </span>
                                      <h4 className="font-bold text-sm">
                                        {acc.clientName}
                                      </h4>
                                    </div>
                                  </div>
                                  <span className="font-extrabold text-emerald-600">
                                    ${acc.monthlyPriceUsd}/m
                                  </span>
                                </div>
                                {addr && (
                                  <p className={`text-[11px] ${theme.textMuted}`}>
                                    {addr}
                                  </p>
                                )}
                                <p className={`text-[11px] ${theme.textMuted}`}>
                                  {acc.ownerName} · {acc.planName}
                                </p>
                                <p className={`text-[11px] ${theme.textMuted}`}>
                                  Vence: {acc.dueDate} · Usuarios:{" "}
                                  {acc.users.length}/{acc.userLimit}
                                </p>
                                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/70">
                                  <button
                                    type="button"
                                    onClick={() => triggerEnterClientModule(acc)}
                                    style={{ backgroundColor: theme.accentHex }}
                                    className="rounded-lg px-2.5 py-1 text-[11px] font-bold text-white"
                                  >
                                    Entrar al módulo del cliente
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditClient(acc)}
                                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                                  >
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openRegisterClientPayment(acc)}
                                    className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"
                                  >
                                    + Cobro
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteClient(acc.id)}
                                    className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700"
                                  >
                                    Eliminar
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {ownerMenu === "Módulos y Precios" && (
        <div className="space-y-5">
          <section
            style={{ backgroundColor: theme.surfaceBg }}
            className={`border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold">
                  Catálogo de Módulos SaaS y Precios ({safeModules.length})
                </h2>
                <p className={`text-xs ${theme.textMuted}`}>
                  Modifica nombres, precios en USD, límite de usuarios y
                  pestañas habilitadas por módulo.
                </p>
              </div>
              <button
                type="button"
                onClick={startCreateNewModule}
                style={{ backgroundColor: theme.accentHex }}
                className="rounded-xl px-3.5 py-2 text-xs font-bold text-white"
              >
                + Nuevo Módulo
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {safeModules.map((mod) => {
                const modTabs = normalizeTabsList(mod.includedTabs);
                const selected =
                  !isCreatingModule && editingModuleId === mod.id;
                return (
                  <div
                    key={mod.id}
                    onClick={() => selectModuleToEdit(mod)}
                    className={`cursor-pointer rounded-xl border p-4 space-y-2 text-xs transition ${
                      selected
                        ? "border-sky-600 bg-sky-50/40 ring-1 ring-sky-600"
                        : `${theme.borderClass} hover:bg-slate-50/60`
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sky-600">{mod.id}</span>
                      <span className="font-extrabold text-sm text-emerald-700">
                        ${mod.priceUsd}/mes
                      </span>
                    </div>
                    <h3 className="font-bold text-sm">{mod.name}</h3>
                    <p className={theme.textMuted}>{mod.summary}</p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        Hasta {mod.maxUsers} usuarios
                      </span>
                      <span className="rounded bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                        {modTabs.length} pestañas
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSubmitModule}
              className={`rounded-xl border ${theme.borderClass} p-4 space-y-3 ${
                theme.isDark ? "bg-slate-900/50" : "bg-slate-50/80"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  {isCreatingModule
                    ? "Crear Nuevo Módulo SaaS"
                    : `Editando Módulo: ${modForm.id}`}
                </h3>
                {!isCreatingModule && safeModules.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteModule(modForm.id)}
                    className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    Eliminar Módulo
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold mb-1">
                    Nombre del Módulo
                  </label>
                  <input
                    type="text"
                    value={modForm.name}
                    onChange={(e) =>
                      setModForm((p) => ({ ...p, name: e.target.value }))
                    }
                    className={inputBaseClass}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Precio Mensual (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={modForm.priceUsd}
                    onChange={(e) =>
                      setModForm((p) => ({
                        ...p,
                        priceUsd: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className={inputBaseClass}
                    required
                  />
                  <span className={`text-[10px] ${theme.textMuted}`}>
                    ≈ Bs. {formatBs(modForm.priceUsd || 0, bcvRate)}
                  </span>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Límite de Usuarios
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={modForm.maxUsers}
                    onChange={(e) =>
                      setModForm((p) => ({
                        ...p,
                        maxUsers: parseInt(e.target.value, 10) || 1,
                      }))
                    }
                    className={inputBaseClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Descripción / Resumen
                  </label>
                  <input
                    type="text"
                    value={modForm.summary}
                    onChange={(e) =>
                      setModForm((p) => ({ ...p, summary: e.target.value }))
                    }
                    className={inputBaseClass}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">
                    Permisos y Alcance
                  </label>
                  <input
                    type="text"
                    value={modForm.dataAndPermissions}
                    onChange={(e) =>
                      setModForm((p) => ({
                        ...p,
                        dataAndPermissions: e.target.value,
                      }))
                    }
                    className={inputBaseClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1.5">
                  Pestañas y Funciones Habilitadas en este Módulo
                </label>
                <div className="flex flex-wrap gap-2">
                  {SAFE_ALL_TABS.map((tab) => {
                    const checked = activeModuleTabs.includes(tab);
                    return (
                      <label
                        key={tab}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                          checked
                            ? "border-sky-500 bg-sky-50 text-sky-900"
                            : "border-slate-300 bg-white text-slate-600"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleModuleTab(tab)}
                        />
                        <span>{tab}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  style={{ backgroundColor: theme.accentHex }}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-white"
                >
                  {isCreatingModule
                    ? "Guardar Nuevo Módulo"
                    : "Guardar Cambios del Módulo"}
                </button>
              </div>
            </form>
          </section>

          {selectedClient && (
            <section
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-4`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  {getClientLogo(selectedClient) && (
                    <img
                      src={getClientLogo(selectedClient)}
                      alt={selectedClient.clientName}
                      className="h-11 w-11 rounded-lg object-contain border border-slate-200 bg-white p-0.5"
                    />
                  )}
                  <div>
                    <h2 className="text-base font-bold">
                      Usuarios, Permisos Especiales y Claves de:{" "}
                      {selectedClient.clientName}
                    </h2>
                    <p className={`text-xs ${theme.textMuted}`}>
                      Plan: {selectedClient.planName} ($
                      {selectedClient.monthlyPriceUsd}/mes) · Usuarios:{" "}
                      {selectedClient.users.length} de {selectedClient.userLimit}
                      {getClientAddress(selectedClient)
                        ? ` · Dir.: ${getClientAddress(selectedClient)}`
                        : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerEnterClientModule(selectedClient)}
                    style={{ backgroundColor: theme.accentHex }}
                    className="rounded-xl px-3 py-2 text-xs font-bold text-white"
                  >
                    Entrar al módulo del cliente
                  </button>
                  <select
                    value={selectedClient.id}
                    onChange={(e) => onSelectClient(e.target.value)}
                    className={`${inputBaseClass} sm:w-64`}
                  >
                    {enrichedClients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.clientName} ({c.users.length} usuarios)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-2.5 px-3.5">Nombre</th>
                      <th className="py-2.5 px-3.5">Usuario</th>
                      <th className="py-2.5 px-3.5">Rol</th>
                      <th className="py-2.5 px-3.5">Permisos Especiales</th>
                      <th className="py-2.5 px-3.5">Estado</th>
                      <th className="py-2.5 px-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedClient.users.map((u) => {
                      const rec = u as ClientUserRecord;
                      const perms = getNormalizedPermissions(
                        rec.roleLabel,
                        rec.permissions
                      );
                      const activeCount = PERMISSION_LABELS.filter((p) => Boolean(perms[p.key])).length;
                      return (
                        <tr
                          key={u.id}
                          onClick={() => setInspectedUserId(u.id)}
                          className="hover:bg-sky-50/50 cursor-pointer transition"
                        >
                          <td className="py-2.5 px-3.5 font-bold">
                            <div>{u.name}</div>
                            <div className="text-[10px] font-normal text-sky-700">
                              Clic para ver permisos ({activeCount}/{PERMISSION_LABELS.length})
                            </div>
                          </td>
                          <td className="py-2.5 px-3.5">@{u.username}</td>
                          <td className="py-2.5 px-3.5">{u.roleLabel}</td>
                          <td className="py-2.5 px-3.5" onClick={(e) => e.stopPropagation()}>
                            <div className="flex flex-wrap gap-1.5">
                              {PERMISSION_LABELS.map((p) => {
                                const enabled = Boolean(perms[p.key]);
                                return (
                                  <button
                                    key={p.key}
                                    type="button"
                                    onClick={() =>
                                      handleToggleExistingUserPermission(
                                        u.id,
                                        p.key
                                      )
                                    }
                                    className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
                                      enabled
                                        ? "border-sky-300 bg-sky-50 text-sky-800"
                                        : "border-slate-200 bg-slate-50 text-slate-400 line-through"
                                    }`}
                                    title={`Alternar permiso: ${p.label}`}
                                  >
                                    {p.label}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="py-2.5 px-3.5" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => handleToggleUserActive(u.id)}
                              className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                                u.active
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-rose-50 text-rose-700 border-rose-200"
                              }`}
                            >
                              {u.active ? "Activo" : "Suspendido"}
                            </button>
                          </td>
                          <td className="py-2.5 px-3.5 text-right space-x-1.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => setInspectedUserId(u.id)}
                              className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-100"
                            >
                              Ver permisos
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.id)}
                              className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              Eliminar
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <form
                onSubmit={handleCreateUserForClient}
                className="space-y-3 pt-3 border-t border-slate-200"
              >
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    placeholder="Nombre completo del usuario"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className={inputBaseClass}
                    required
                  />
                  <input
                    type="text"
                    placeholder="Usuario login (ej. jperez.medico)"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className={inputBaseClass}
                    required
                  />
                  <select
                    value={newUserRole}
                    onChange={(e) => {
                      const role = e.target.value;
                      setNewUserRole(role);
                      setNewUserPermissions(getNormalizedPermissions(role));
                    }}
                    className={inputBaseClass}
                  >
                    <option value="Médico">Médico</option>
                    <option value="Recepción">Recepción</option>
                    <option value="Enfermería">Enfermería</option>
                    <option value="Administrador Clínica">
                      Administrador Clínica
                    </option>
                  </select>
                  <button
                    type="submit"
                    style={{ backgroundColor: theme.accentHex }}
                    className="rounded-xl px-4 py-2 text-xs font-bold text-white"
                  >
                    + Crear Usuario con Permisos
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-1.5">
                  <span className="block text-[11px] font-bold text-slate-700">
                    Permisos Especiales del Nuevo Usuario:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {PERMISSION_LABELS.map((p) => {
                      const checked = Boolean(newUserPermissions[p.key]);
                      return (
                        <label
                          key={p.key}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleNewUserPermission(p.key)}
                          />
                          <span>{p.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </form>

              <form
                onSubmit={handleChangeUserPassword}
                className="flex flex-wrap gap-2 pt-3 border-t border-slate-200"
              >
                <select
                  value={
                    passwordTargetUserId ||
                    selectedClient.users[0]?.id ||
                    "__CLIENT_MASTER__"
                  }
                  onChange={(e) => setPasswordTargetUserId(e.target.value)}
                  className={`${inputBaseClass} max-w-xs`}
                >
                  <option value="__CLIENT_MASTER__">
                    Cuenta Principal ({selectedClient.email})
                  </option>
                  {selectedClient.users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} (@{u.username})
                    </option>
                  ))}
                </select>
                <input
                  type="password"
                  placeholder="Nueva clave de acceso"
                  value={nextPasswordValue}
                  onChange={(e) => setNextPasswordValue(e.target.value)}
                  className={`${inputBaseClass} max-w-xs`}
                />
                <button
                  type="submit"
                  className={`rounded-xl border ${theme.borderClass} px-4 py-2 text-xs font-bold`}
                >
                  Actualizar Clave
                </button>
              </form>

              <form
                onSubmit={handleClientSelfPasswordChange}
                className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 space-y-2"
              >
                <p className="text-xs font-bold text-slate-900">
                  Cambiar Clave del Cliente (por código o usuario)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    placeholder={`Código o usuario (ej. ${selectedClient.id})`}
                    value={clientSelfCodeInput}
                    onChange={(e) => setClientSelfCodeInput(e.target.value)}
                    className={inputBaseClass}
                  />
                  <input
                    type="password"
                    placeholder="Nueva clave"
                    value={clientNewPasswordInput}
                    onChange={(e) => setClientNewPasswordInput(e.target.value)}
                    className={inputBaseClass}
                    required
                  />
                  <input
                    type="password"
                    placeholder="Confirmar nueva clave"
                    value={clientConfirmPasswordInput}
                    onChange={(e) =>
                      setClientConfirmPasswordInput(e.target.value)
                    }
                    className={inputBaseClass}
                    required
                  />
                  <button
                    type="submit"
                    style={{ backgroundColor: theme.accentHex }}
                    className="rounded-xl px-4 py-2 text-xs font-bold text-white"
                  >
                    Cambiar Clave
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      )}

      {ownerMenu === "Caja del Propietario" && (
        <div className="space-y-5">
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
            >
              <p className={`text-xs font-semibold ${theme.textMuted}`}>
                Total Entradas (Clientes)
              </p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                +${metrics.totalEntradasRecibidas.toFixed(2)}
              </p>
              <p className={`text-[11px] ${theme.textMuted}`}>
                Bs. {formatBs(metrics.totalEntradasRecibidas, bcvRate)} ·
                Pendiente: ${metrics.totalEntradasPendientes.toFixed(2)}
              </p>
            </div>
            <div
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
            >
              <p className={`text-xs font-semibold ${theme.textMuted}`}>
                Total Salidas (Pago de Servicios)
              </p>
              <p className="text-2xl font-extrabold text-rose-600 mt-1">
                -${metrics.totalSalidasPagadas.toFixed(2)}
              </p>
              <p className={`text-[11px] ${theme.textMuted}`}>
                Bs. {formatBs(metrics.totalSalidasPagadas, bcvRate)} · Por pagar:
                ${metrics.totalSalidasPendientes.toFixed(2)}
              </p>
            </div>
            <div
              style={{ backgroundColor: theme.surfaceBg }}
              className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
            >
              <p className={`text-xs font-semibold ${theme.textMuted}`}>
                Balance Neto Disponible
              </p>
              <p
                className={`text-2xl font-extrabold mt-1 ${
                  metrics.balanceNeto >= 0 ? "text-sky-600" : "text-rose-600"
                }`}
              >
                ${metrics.balanceNeto.toFixed(2)}
              </p>
              <p className={`text-[11px] ${theme.textMuted}`}>
                Bs. {formatBs(metrics.balanceNeto, bcvRate)} (Tasa{" "}
                {formatBcvRate(bcvRate)})
              </p>
            </div>
          </section>

          <form
            onSubmit={handleSubmitMovement}
            style={{ backgroundColor: theme.surfaceBg }}
            className={`border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-4`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">
                {editingMovId
                  ? `Editar Movimiento (${editingMovId})`
                  : "Registrar Entrada de Cliente o Pago de Servicio"}
              </h2>
              {editingMovId && (
                <button
                  type="button"
                  onClick={resetMovForm}
                  className="text-xs font-semibold text-slate-500"
                >
                  Cancelar edición
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Tipo de Movimiento
                </label>
                <select
                  value={movForm.type}
                  onChange={(e) => {
                    const nextType = e.target.value as "Entrada" | "Salida";
                    setMovForm((p) => ({
                      ...p,
                      type: nextType,
                      category:
                        nextType === "Entrada"
                          ? INCOME_CATEGORIES[0]
                          : EXPENSE_CATEGORIES[0],
                      status: nextType === "Entrada" ? "Recibido" : "Pagado",
                    }));
                  }}
                  className={inputBaseClass}
                >
                  <option value="Entrada">Entrada (+) Cobro Cliente</option>
                  <option value="Salida">Salida (-) Pago Servicio</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Categoría
                </label>
                <select
                  value={movForm.category}
                  onChange={(e) =>
                    setMovForm((p) => ({ ...p, category: e.target.value }))
                  }
                  className={inputBaseClass}
                >
                  {(movForm.type === "Entrada"
                    ? INCOME_CATEGORIES
                    : EXPENSE_CATEGORIES
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  {movForm.type === "Entrada"
                    ? "Cliente / Consultorio"
                    : "Proveedor / Servicio"}
                </label>
                {movForm.type === "Entrada" ? (
                  <select
                    value={movForm.clientId}
                    onChange={(e) => {
                      const c = enrichedClients.find(
                        (x) => x.id === e.target.value
                      );
                      setMovForm((p) => ({
                        ...p,
                        clientId: e.target.value,
                        counterparty: c?.clientName || p.counterparty,
                        amountUsd: c
                          ? String(c.monthlyPriceUsd)
                          : p.amountUsd,
                      }));
                    }}
                    className={inputBaseClass}
                  >
                    <option value="">-- Otro / Manual --</option>
                    {enrichedClients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.clientName} (${c.monthlyPriceUsd})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    placeholder="Ej. Vercel, Namecheap, Google..."
                    value={movForm.counterparty}
                    onChange={(e) =>
                      setMovForm((p) => ({
                        ...p,
                        counterparty: e.target.value,
                      }))
                    }
                    className={inputBaseClass}
                  />
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Fecha
                </label>
                <input
                  type="text"
                  value={movForm.date}
                  onChange={(e) =>
                    setMovForm((p) => ({ ...p, date: e.target.value }))
                  }
                  className={inputBaseClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold mb-1">
                  Concepto / Detalle
                </label>
                <input
                  type="text"
                  placeholder="Ej. Mensualidad Diciembre o Pago servidor Vercel"
                  value={movForm.concept}
                  onChange={(e) =>
                    setMovForm((p) => ({ ...p, concept: e.target.value }))
                  }
                  className={inputBaseClass}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Monto USD ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={movForm.amountUsd}
                  onChange={(e) =>
                    setMovForm((p) => ({ ...p, amountUsd: e.target.value }))
                  }
                  className={inputBaseClass}
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Método / Referencia
                </label>
                <div className="flex gap-1.5">
                  <select
                    value={movForm.method}
                    onChange={(e) =>
                      setMovForm((p) => ({
                        ...p,
                        method: e.target.value as OwnerCashMovement["method"],
                      }))
                    }
                    className={inputBaseClass}
                  >
                    <option value="Pago Móvil">Pago Móvil</option>
                    <option value="Zelle">Zelle</option>
                    <option value="Efectivo USD">Efectivo USD</option>
                    <option value="Transferencia">Transferencia</option>
                    <option value="Tarjeta / Online">Tarjeta / Online</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Estado
                </label>
                <select
                  value={movForm.status}
                  onChange={(e) =>
                    setMovForm((p) => ({
                      ...p,
                      status: e.target.value as OwnerCashMovement["status"],
                    }))
                  }
                  className={inputBaseClass}
                >
                  <option value="Recibido">Recibido</option>
                  <option value="Pagado">Pagado</option>
                  <option value="Pendiente">Pendiente</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2 flex-1">
                <input
                  type="text"
                  placeholder="Referencia / Nro Comprobante"
                  value={movForm.reference}
                  onChange={(e) =>
                    setMovForm((p) => ({ ...p, reference: e.target.value }))
                  }
                  className={`${inputBaseClass} sm:w-56`}
                />
                <input
                  type="text"
                  placeholder="Observaciones"
                  value={movForm.notes}
                  onChange={(e) =>
                    setMovForm((p) => ({ ...p, notes: e.target.value }))
                  }
                  className={`${inputBaseClass} sm:flex-1`}
                />
              </div>
              <button
                type="submit"
                style={{ backgroundColor: theme.accentHex }}
                className="rounded-xl px-4 py-2 text-xs font-bold text-white"
              >
                {editingMovId ? "Actualizar Movimiento" : "Registrar Movimiento"}
              </button>
            </div>
          </form>

          <section
            style={{ backgroundColor: theme.surfaceBg }}
            className={`border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-4`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(["Todos", "Entrada", "Salida", "Pendiente"] as const).map(
                  (f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setCashFilter(f)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        cashFilter === f
                          ? "bg-sky-600 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {f === "Entrada"
                        ? "Entradas (+)"
                        : f === "Salida"
                        ? "Salidas (-)"
                        : f}
                    </button>
                  )
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <ViewModeToggle
                  value={cashViewMode}
                  onChange={setCashViewMode}
                  theme={theme}
                />
                <input
                  type="text"
                  value={cashSearch}
                  onChange={(e) => setCashSearch(e.target.value)}
                  placeholder="Buscar cliente, servicio, ref..."
                  className={`${inputBaseClass} sm:w-64`}
                />
              </div>
            </div>

            {cashViewMode === "table" ? (
              <div className="overflow-x-auto rounded-xl border border-slate-200/80">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-3 px-3.5">Fecha / ID</th>
                      <th className="py-3 px-3.5">Tipo / Categoría</th>
                      <th className="py-3 px-3.5">Cliente / Proveedor</th>
                      <th className="py-3 px-3.5">Concepto</th>
                      <th className="py-3 px-3.5">Monto</th>
                      <th className="py-3 px-3.5">Estado</th>
                      <th className="py-3 px-3.5 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredMovements.map((m) => (
                      <tr
                        key={m.id}
                        className="hover:bg-sky-50/40 transition-colors"
                      >
                        <td className="py-3 px-3.5">
                          <div className="font-bold">{m.date}</div>
                          <div className={`text-[11px] ${theme.textMuted}`}>
                            {m.id}
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                              m.type === "Entrada"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}
                          >
                            {m.type === "Entrada" ? "+ Entrada" : "- Salida"}
                          </span>
                          <div className={`text-[11px] mt-0.5 ${theme.textMuted}`}>
                            {m.category}
                          </div>
                        </td>
                        <td className="py-3 px-3.5 font-semibold">
                          {m.counterparty}
                        </td>
                        <td className="py-3 px-3.5">
                          <div>{m.concept}</div>
                          <div className={`text-[11px] ${theme.textMuted}`}>
                            {m.method} · {m.reference}
                          </div>
                        </td>
                        <td className="py-3 px-3.5 whitespace-nowrap">
                          <div
                            className={`font-extrabold ${
                              m.type === "Entrada"
                                ? "text-emerald-700"
                                : "text-rose-700"
                            }`}
                          >
                            {m.type === "Entrada" ? "+" : "-"}$
                            {m.amountUsd.toFixed(2)}
                          </div>
                          <div className={`text-[11px] ${theme.textMuted}`}>
                            Bs. {formatBs(m.amountUsd, m.bcvRate || bcvRate)}
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badgeStyle(
                              m.status
                            )}`}
                          >
                            {m.status}
                          </span>
                        </td>
                        <td className="py-3 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditMovement(m)}
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Editar
                            </button>
                            {confirmDeleteMovId === m.id ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteCashMovement(m.id);
                                  setConfirmDeleteMovId(null);
                                }}
                                className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                              >
                                Confirmar
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteMovId(m.id)}
                                className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700"
                              >
                                Eliminar
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div
                className={
                  cashViewMode === "kanban_h"
                    ? "flex gap-4 overflow-x-auto pb-2"
                    : "space-y-4"
                }
              >
                {(["Entrada", "Salida"] as const).map((laneType) => {
                  const laneItems = filteredMovements.filter(
                    (m) => m.type === laneType
                  );
                  return (
                    <div
                      key={laneType}
                      className={`${
                        cashViewMode === "kanban_h"
                          ? "w-96 shrink-0"
                          : "w-full"
                      } rounded-2xl border ${theme.borderClass} p-3.5 space-y-3 ${
                        theme.isDark ? "bg-slate-900/60" : "bg-slate-50/90"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${
                            laneType === "Entrada"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {laneType === "Entrada"
                            ? "Entradas de Clientes (+)"
                            : "Salidas / Servicios Pagados (-)"}
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          {laneItems.length}
                        </span>
                      </div>
                      <div
                        className={
                          cashViewMode === "kanban_v"
                            ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"
                            : "space-y-2.5"
                        }
                      >
                        {laneItems.map((m) => (
                          <div
                            key={m.id}
                            style={{ backgroundColor: theme.surfaceBg }}
                            className={`rounded-xl border ${theme.borderClass} p-3.5 shadow-sm space-y-2 text-xs`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className={`text-[10px] ${theme.textMuted}`}>
                                  {m.id} · {m.date}
                                </span>
                                <h4 className="font-bold">{m.counterparty}</h4>
                              </div>
                              <span
                                className={`font-extrabold ${
                                  m.type === "Entrada"
                                    ? "text-emerald-700"
                                    : "text-rose-700"
                                }`}
                              >
                                {m.type === "Entrada" ? "+" : "-"}$
                                {m.amountUsd.toFixed(2)}
                              </span>
                            </div>
                            <p className={theme.textMuted}>{m.concept}</p>
                            <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                              <span
                                className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badgeStyle(
                                  m.status
                                )}`}
                              >
                                {m.status}
                              </span>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditMovement(m)}
                                  className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteCashMovement(m.id)}
                                  className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700"
                                >
                                  Eliminar
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    
      {inspectedUserId && (() => {
        const targetUsr = selectedClient?.users.find((item) => item.id === inspectedUserId) as ClientUserRecord | undefined;
        if (!targetUsr || !selectedClient) return null;
        const usrPerms = getNormalizedPermissions(targetUsr.roleLabel, targetUsr.permissions);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            onClick={() => setInspectedUserId(null)}
          >
            <div
              className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl space-y-4 text-slate-800"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-sky-600">
                    Detalle y Permisos de Usuario · {selectedClient.clientName}
                  </p>
                  <h3 className="text-base font-bold text-slate-900">{targetUsr.name}</h3>
                  <p className="text-xs text-slate-500">
                    Usuario: <span className="font-mono">@{targetUsr.username}</span> · Rol: <strong>{targetUsr.roleLabel}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedUserId(null)}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cerrar
                </button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700">
                  Permisos del usuario (haz clic para activar o desactivar):
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PERMISSION_LABELS.map((perm) => {
                    const active = Boolean(usrPerms[perm.key]);
                    return (
                      <button
                        key={perm.key}
                        type="button"
                        onClick={() => handleToggleExistingUserPermission(targetUsr.id, perm.key)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 bg-slate-50 text-slate-500"
                        }`}
                      >
                        <span>{perm.label}</span>
                        <span>{active ? "✓ Permitido" : "✕ Denegado"}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
</div>
  );
}
