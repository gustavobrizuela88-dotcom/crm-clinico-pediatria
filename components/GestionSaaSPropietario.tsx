"use client";

import React, { useEffect, useState } from "react";
import {
  ClienteRegistro,
  MODULOS_SAAS,
  ModuloCodigo,
  UsuarioRegistro,
} from "../lib/crmSaaSData";

const STORAGE_SAAS_KEY = "crm_saas_propietario_persist_v1";

export type UserPermissionKey =
  | "canCreateUsers"
  | "canChangePassword"
  | "canEditClinicalRecords"
  | "canIssueRecipesAndDocs"
  | "canManagePharmacyOrders"
  | "canViewFinancials";

export type UserPermissionsMap = Record<UserPermissionKey, boolean>;

export type EstadoCuentaCliente = "Activo" | "Por vencer";

export type ExtendedCliente = Omit<
  ClienteRegistro,
  "estado" | "direccionClinica" | "logoUrl"
> & {
  estado: EstadoCuentaCliente;
  direccion?: string;
  direccionClinica: string;
  logoUrl: string;
};

export type ExtendedUsuario = UsuarioRegistro & {
  direccionClinica?: string;
  logoUrl?: string;
  permisos?: UserPermissionsMap;
  creadoPor?: "propietario" | "cliente";
};

const PERMISSION_ITEMS: { key: UserPermissionKey; label: string }[] = [
  { key: "canCreateUsers", label: "Crear usuarios" },
  { key: "canChangePassword", label: "Cambiar clave" },
  { key: "canEditClinicalRecords", label: "Editar historias" },
  { key: "canIssueRecipesAndDocs", label: "Emitir récipes" },
  { key: "canManagePharmacyOrders", label: "Farmacia/Órdenes" },
  { key: "canViewFinancials", label: "Ver finanzas" },
];

function getDefaultPermissionsByRole(
  rol: UsuarioRegistro["rol"]
): UserPermissionsMap {
  if (rol === "Administrador Clínica") {
    return {
      canCreateUsers: true,
      canChangePassword: true,
      canEditClinicalRecords: true,
      canIssueRecipesAndDocs: true,
      canManagePharmacyOrders: true,
      canViewFinancials: true,
    };
  }
  if (rol === "Médico") {
    return {
      canCreateUsers: false,
      canChangePassword: true,
      canEditClinicalRecords: true,
      canIssueRecipesAndDocs: true,
      canManagePharmacyOrders: true,
      canViewFinancials: false,
    };
  }
  return {
    canCreateUsers: false,
    canChangePassword: true,
    canEditClinicalRecords: false,
    canIssueRecipesAndDocs: false,
    canManagePharmacyOrders: true,
    canViewFinancials: false,
  };
}

function normalizeEstadoCuenta(estado: unknown): EstadoCuentaCliente {
  return estado === "Por vencer" ? "Por vencer" : "Activo";
}

function normalizeModuloCodigo(codigo: unknown): ModuloCodigo {
  if (codigo === "MOD-1" || codigo === "MOD-2" || codigo === "MOD-3") {
    return codigo;
  }
  return "MOD-2";
}

function normalizeExtendedCliente(
  raw: Partial<ExtendedCliente> & { id?: string; nombreClinica?: string },
  fallback?: Partial<ExtendedCliente>
): ExtendedCliente {
  const cleanAddress = String(
    raw.direccionClinica ??
      raw.direccion ??
      fallback?.direccionClinica ??
      fallback?.direccion ??
      ""
  ).trim();

  const cleanLogo = String(raw.logoUrl ?? fallback?.logoUrl ?? "").trim();
  const resolvedId = String(raw.id ?? fallback?.id ?? `CLI-${Date.now()}`);
  const resolvedName = String(
    raw.nombreClinica ?? fallback?.nombreClinica ?? "Clínica sin nombre"
  );

  return {
    ...(fallback as ClienteRegistro),
    ...(raw as ClienteRegistro),
    id: resolvedId,
    nombreClinica: resolvedName,
    responsable: String(raw.responsable ?? fallback?.responsable ?? ""),
    correo: String(raw.correo ?? fallback?.correo ?? ""),
    moduloCodigo: normalizeModuloCodigo(
      raw.moduloCodigo ?? fallback?.moduloCodigo
    ),
    estado: normalizeEstadoCuenta(raw.estado ?? fallback?.estado),
    proximoVencimiento: String(
      raw.proximoVencimiento ?? fallback?.proximoVencimiento ?? "15/01/2027"
    ),
    limiteUsuarios: Number(
      raw.limiteUsuarios ?? fallback?.limiteUsuarios ?? 3
    ),
    direccion: cleanAddress,
    direccionClinica: cleanAddress,
    logoUrl: cleanLogo,
  };
}

function OjoBoton({
  visible,
  onToggle,
}: {
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={visible ? "Ocultar clave" : "Ver clave"}
      title={visible ? "Ocultar clave" : "Ver clave"}
      className="inline-flex items-center justify-center rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
    >
      {visible ? (
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.85 21.85 0 0 1-2.16 3.19" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      ) : (
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  );
}

export default function GestionSaaSPropietario() {
  const [vista, setVista] = useState<"propietario" | "login" | "crm_cliente">(
    "propietario"
  );
  const [clientes, setClientes] = useState<ExtendedCliente[]>([]);
  const [usuarios, setUsuarios] = useState<ExtendedUsuario[]>([]);
  const [clavesVisibles, setClavesVisibles] = useState<Record<string, boolean>>(
    {}
  );
  const [aviso, setAviso] = useState("");
  const [cargando, setCargando] = useState(false);

  // Alta de cliente (incluye dirección de la clínica + logo) + usuario y clave inicial
  const [nombreClinica, setNombreClinica] = useState("");
  const [direccionClinica, setDireccionClinica] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [responsable, setResponsable] = useState("");
  const [correo, setCorreo] = useState("");
  const [moduloCodigo, setModuloCodigo] = useState<ModuloCodigo>("MOD-2");
  const [estadoCuenta, setEstadoCuenta] =
    useState<EstadoCuentaCliente>("Activo");
  const [proximoVencimiento, setProximoVencimiento] = useState("15/01/2027");
  const [limiteUsuarios, setLimiteUsuarios] = useState(3);
  const [usuarioInicial, setUsuarioInicial] = useState("");
  const [claveInicial, setClaveInicial] = useState("");
  const [verClaveInicial, setVerClaveInicial] = useState(false);

  // Crear o actualizar usuario/clave + permisos especiales de cualquier cliente
  const [clienteDestinoId, setClienteDestinoId] = useState("");
  const [nuevoNombreUsr, setNuevoNombreUsr] = useState("");
  const [nuevoLoginUsr, setNuevoLoginUsr] = useState("");
  const [nuevaClaveUsr, setNuevaClaveUsr] = useState("");
  const [verNuevaClaveUsr, setVerNuevaClaveUsr] = useState(false);
  const [nuevoRolUsr, setNuevoRolUsr] =
    useState<UsuarioRegistro["rol"]>("Médico");
  const [permisosNuevoUsr, setPermisosNuevoUsr] = useState<UserPermissionsMap>(
    () => getDefaultPermissionsByRole("Médico")
  );

  // Cambio de clave dentro de la sesión del cliente
  const [codigoClienteCambio, setCodigoClienteCambio] = useState("");
  const [claveActualCambio, setClaveActualCambio] = useState("");
  const [nuevaClaveCambio, setNuevaClaveCambio] = useState("");
  const [confirmarClaveCambio, setConfirmarClaveCambio] = useState("");
  const [mensajeCambioClave, setMensajeCambioClave] = useState("");

  // Login de cliente con ojo
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [verLoginPass, setVerLoginPass] = useState(false);
  const [errorLogin, setErrorLogin] = useState("");
  const [sesionActiva, setSesionActiva] = useState<{
    usuario: ExtendedUsuario;
    cliente: ExtendedCliente | null;
  } | null>(null);

  function guardarSnapshotLocal(
    nextClientes: ExtendedCliente[],
    nextUsuarios: ExtendedUsuario[]
  ) {
    try {
      const normalizedClients = nextClientes.map((c) =>
        normalizeExtendedCliente(c)
      );
      window.localStorage.setItem(
        STORAGE_SAAS_KEY,
        JSON.stringify({ clientes: normalizedClients, usuarios: nextUsuarios })
      );
    } catch {
      // Ignora errores de storage
    }
  }

  function leerSnapshotLocal(): {
    clientes: ExtendedCliente[];
    usuarios: ExtendedUsuario[];
  } | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_SAAS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.clientes)) {
        return {
          clientes: parsed.clientes.map((c: Partial<ExtendedCliente>) =>
            normalizeExtendedCliente(c)
          ),
          usuarios: Array.isArray(parsed.usuarios) ? parsed.usuarios : [],
        };
      }
    } catch {
      // Ignora errores de lectura
    }
    return null;
  }

  async function cargarDatos() {
    setCargando(true);
    const localSnap = leerSnapshotLocal();
    if (localSnap && localSnap.clientes.length > 0) {
      setClientes(localSnap.clientes);
      setUsuarios(localSnap.usuarios);
      if (!clienteDestinoId) {
        setClienteDestinoId(localSnap.clientes[0].id);
      }
    }

    try {
      const res = await fetch("/api/saas-crm");
      const data = await res.json();
      if (data.ok) {
        const apiClients: ExtendedCliente[] = Array.isArray(data.clientes)
          ? data.clientes
          : [];
        const apiUsers: ExtendedUsuario[] = Array.isArray(data.usuarios)
          ? data.usuarios
          : [];

        const mergedClients: ExtendedCliente[] = apiClients.map((c) => {
          const localMatch = localSnap?.clientes.find((lc) => lc.id === c.id);
          return normalizeExtendedCliente(c, localMatch);
        });

        if (localSnap?.clientes) {
          for (const lc of localSnap.clientes) {
            if (!mergedClients.some((mc) => mc.id === lc.id)) {
              mergedClients.push(normalizeExtendedCliente(lc));
            }
          }
        }

        const mergedUsers: ExtendedUsuario[] = apiUsers.map((u) => {
          const localUser = localSnap?.usuarios.find(
            (lu) => lu.id === u.id || lu.usuario === u.usuario
          );
          const cliMatch = mergedClients.find((c) => c.id === u.clienteId);
          return {
            ...u,
            clave: localUser?.clave || u.clave,
            direccionClinica:
              u.direccionClinica ||
              cliMatch?.direccionClinica ||
              localUser?.direccionClinica ||
              "",
            logoUrl:
              u.logoUrl || cliMatch?.logoUrl || localUser?.logoUrl || "",
            permisos:
              u.permisos ||
              localUser?.permisos ||
              getDefaultPermissionsByRole(u.rol || "Médico"),
            creadoPor: u.creadoPor || localUser?.creadoPor || "propietario",
          };
        });

        if (localSnap?.usuarios) {
          for (const lu of localSnap.usuarios) {
            if (
              !mergedUsers.some(
                (mu) => mu.id === lu.id || mu.usuario === lu.usuario
              )
            ) {
              mergedUsers.push(lu);
            }
          }
        }

        setClientes(mergedClients);
        setUsuarios(mergedUsers);
        guardarSnapshotLocal(mergedClients, mergedUsers);
        if (!clienteDestinoId && mergedClients.length > 0) {
          setClienteDestinoId(mergedClients[0].id);
        }
      }
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void cargarDatos();
  }, []);

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function entrarAlModuloDeCliente(
    cli: ExtendedCliente,
    usuarioEspecifico?: ExtendedUsuario
  ) {
    const normalizedCli = normalizeExtendedCliente(cli);
    const usrsCliente = usuarios.filter((u) => u.clienteId === normalizedCli.id);
    const chosenUser: ExtendedUsuario = usuarioEspecifico ||
      usrsCliente[0] || {
        id: `USR-${normalizedCli.id}`,
        clienteId: normalizedCli.id,
        nombre: normalizedCli.responsable || normalizedCli.nombreClinica,
        usuario: normalizedCli.correo || normalizedCli.id.toLowerCase(),
        clave: "",
        rol: "Administrador Clínica",
        estado: "Activo",
        direccionClinica: normalizedCli.direccionClinica,
        logoUrl: normalizedCli.logoUrl,
        permisos: getDefaultPermissionsByRole("Administrador Clínica"),
      };

    setSesionActiva({
      usuario: {
        ...chosenUser,
        direccionClinica:
          chosenUser.direccionClinica || normalizedCli.direccionClinica,
        logoUrl: chosenUser.logoUrl || normalizedCli.logoUrl,
      },
      cliente: normalizedCli,
    });
    setCodigoClienteCambio(normalizedCli.id);
    setMensajeCambioClave("");
    setVista("crm_cliente");
  }

  async function handleRegistrarCliente(e: React.FormEvent) {
    e.preventDefault();
    setAviso("");
    const cleanAddr = direccionClinica.trim();
    const cleanLogo = logoUrl.trim();

    const res = await fetch("/api/saas-crm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accion: "crear_cliente",
        nombreClinica,
        direccionClinica: cleanAddr,
        direccion: cleanAddr,
        logoUrl: cleanLogo,
        responsable,
        correo,
        moduloCodigo,
        estado: estadoCuenta,
        proximoVencimiento,
        limiteUsuarios,
        usuarioInicial,
        claveInicial,
        permisosIniciales: getDefaultPermissionsByRole(
          "Administrador Clínica"
        ),
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      setAviso(data.error || "No se pudo guardar el cliente.");
      return;
    }

    const rawClients: ExtendedCliente[] = Array.isArray(data.clientes)
      ? data.clientes
      : [];
    const updatedClients: ExtendedCliente[] = rawClients.map((c) => {
      const prevCli = clientes.find((pc) => pc.id === c.id);
      const isNewOrTarget =
        c.id === data.cliente?.id ||
        c.nombreClinica.trim().toLowerCase() ===
          nombreClinica.trim().toLowerCase();

      return normalizeExtendedCliente(c, {
        ...prevCli,
        direccionClinica: isNewOrTarget
          ? cleanAddr
          : prevCli?.direccionClinica || "",
        logoUrl: isNewOrTarget
          ? cleanLogo || prevCli?.logoUrl || ""
          : prevCli?.logoUrl || "",
      });
    });

    const rawUsers: ExtendedUsuario[] = Array.isArray(data.usuarios)
      ? data.usuarios
      : [];
    const updatedUsers: ExtendedUsuario[] = rawUsers.map((u) => {
      const cliMatch = updatedClients.find((c) => c.id === u.clienteId);
      const isTargetUser = u.clienteId === data.cliente?.id;
      return {
        ...u,
        direccionClinica: isTargetUser
          ? cleanAddr
          : u.direccionClinica || cliMatch?.direccionClinica || "",
        logoUrl: isTargetUser
          ? cleanLogo || u.logoUrl || cliMatch?.logoUrl || ""
          : u.logoUrl || cliMatch?.logoUrl || "",
        permisos:
          u.permisos || getDefaultPermissionsByRole(u.rol || "Médico"),
        creadoPor: u.creadoPor || "propietario",
      };
    });

    setClientes(updatedClients);
    setUsuarios(updatedUsers);
    guardarSnapshotLocal(updatedClients, updatedUsers);
    setNombreClinica("");
    setDireccionClinica("");
    setLogoUrl("");
    setResponsable("");
    setCorreo("");
    setUsuarioInicial("");
    setClaveInicial("");
    setAviso(
      "Cliente con logo persistente, dirección, usuario y clave guardados correctamente."
    );
  }

  async function handleGuardarUsuario(e: React.FormEvent) {
    e.preventDefault();
    setAviso("");
    const cliObj = clientes.find((c) => c.id === clienteDestinoId);
    const addr = cliObj?.direccionClinica || cliObj?.direccion || "";
    const logo = cliObj?.logoUrl || "";

    const res = await fetch("/api/saas-crm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accion: "guardar_usuario",
        clienteId: clienteDestinoId,
        nombre: nuevoNombreUsr,
        usuario: nuevoLoginUsr,
        clave: nuevaClaveUsr,
        rol: nuevoRolUsr,
        estado: "Activo",
        direccionClinica: addr,
        logoUrl: logo,
        permisos: permisosNuevoUsr,
        creadoPor: "propietario",
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      setAviso(data.error || "No se pudo guardar el usuario.");
      return;
    }

    const cleanLogin = nuevoLoginUsr.trim().toLowerCase().replace(/^@+/, "");
    const rawClients: ExtendedCliente[] = Array.isArray(data.clientes)
      ? data.clientes
      : clientes;
    const nextClients: ExtendedCliente[] = rawClients.map((c) => {
      const prevCli = clientes.find((pc) => pc.id === c.id);
      return normalizeExtendedCliente(c, prevCli);
    });

    const rawUsers: ExtendedUsuario[] = Array.isArray(data.usuarios)
      ? data.usuarios
      : [];
    const nextUsers: ExtendedUsuario[] = rawUsers.map((u) => {
      const cliMatch = nextClients.find((c) => c.id === u.clienteId);
      if (u.usuario === cleanLogin) {
        return {
          ...u,
          direccionClinica: addr,
          logoUrl: logo,
          permisos: { ...permisosNuevoUsr },
          creadoPor: "propietario",
        };
      }
      return {
        ...u,
        direccionClinica:
          u.direccionClinica || cliMatch?.direccionClinica || "",
        logoUrl: u.logoUrl || cliMatch?.logoUrl || "",
        permisos:
          u.permisos || getDefaultPermissionsByRole(u.rol || "Médico"),
      };
    });

    setClientes(nextClients);
    setUsuarios(nextUsers);
    guardarSnapshotLocal(nextClients, nextUsers);
    setClavesVisibles((prev) => ({
      ...prev,
      [cleanLogin]: true,
    }));
    setNuevoNombreUsr("");
    setNuevoLoginUsr("");
    setNuevaClaveUsr("");
    setAviso("Usuario, permisos especiales y clave guardados.");
  }

  async function handleTogglePermisoUsuario(
    usuarioTarget: ExtendedUsuario,
    permKey: UserPermissionKey
  ) {
    const currentPerms =
      usuarioTarget.permisos || getDefaultPermissionsByRole(usuarioTarget.rol);
    const nextPerms: UserPermissionsMap = {
      ...currentPerms,
      [permKey]: !currentPerms[permKey],
    };

    const nextUsers = usuarios.map((u) =>
      u.id === usuarioTarget.id ? { ...u, permisos: nextPerms } : u
    );
    setUsuarios(nextUsers);
    guardarSnapshotLocal(clientes, nextUsers);

    await fetch("/api/saas-crm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accion: "guardar_usuario",
        clienteId: usuarioTarget.clienteId,
        nombre: usuarioTarget.nombre,
        usuario: usuarioTarget.usuario,
        clave: usuarioTarget.clave,
        rol: usuarioTarget.rol,
        estado: usuarioTarget.estado || "Activo",
        permisos: nextPerms,
      }),
    }).catch(() => {});

    setAviso(`Permisos actualizados para @${usuarioTarget.usuario}.`);
  }

  async function handleEliminarCliente(clienteId: string) {
    setAviso("");
    const res = await fetch("/api/saas-crm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accion: "eliminar_cliente", clienteId }),
    });
    const data = await res.json();
    if (data.ok) {
      const nextCli: ExtendedCliente[] = Array.isArray(data.clientes)
        ? data.clientes.map((c: Partial<ExtendedCliente>) =>
            normalizeExtendedCliente(c)
          )
        : [];
      const nextUsr: ExtendedUsuario[] = Array.isArray(data.usuarios)
        ? data.usuarios
        : [];
      setClientes(nextCli);
      setUsuarios(nextUsr);
      guardarSnapshotLocal(nextCli, nextUsr);
      setAviso(`Cliente ${clienteId} y sus usuarios eliminados.`);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorLogin("");

    const localMatchUser = usuarios.find(
      (u) =>
        u.usuario.toLowerCase() === loginUser.trim().toLowerCase() &&
        u.clave === loginPass
    );

    const res = await fetch("/api/saas-crm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accion: "login",
        usuario: loginUser,
        clave: loginPass,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      if (localMatchUser) {
        const localCli =
          clientes.find((c) => c.id === localMatchUser.clienteId) || null;
        setSesionActiva({
          usuario: localMatchUser,
          cliente: localCli ? normalizeExtendedCliente(localCli) : null,
        });
        setCodigoClienteCambio(localCli?.id || localMatchUser.clienteId || "");
        setVista("crm_cliente");
        return;
      }
      setErrorLogin(
        data.error || "Usuario no encontrado. Verifica tus credenciales."
      );
      return;
    }

    const cliFromState =
      clientes.find((c) => c.id === data.cliente?.id) || data.cliente || null;
    const normalizedCli = cliFromState
      ? normalizeExtendedCliente(cliFromState)
      : null;

    const foundUsr: ExtendedUsuario = {
      ...data.usuario,
      clave: localMatchUser?.clave || data.usuario?.clave || loginPass,
      direccionClinica:
        data.usuario?.direccionClinica || normalizedCli?.direccionClinica || "",
      logoUrl: data.usuario?.logoUrl || normalizedCli?.logoUrl || "",
      permisos:
        data.usuario?.permisos ||
        localMatchUser?.permisos ||
        getDefaultPermissionsByRole(data.usuario?.rol || "Médico"),
    };

    setSesionActiva({ usuario: foundUsr, cliente: normalizedCli });
    setCodigoClienteCambio(normalizedCli?.id || foundUsr.clienteId || "");
    setClaveActualCambio("");
    setNuevaClaveCambio("");
    setConfirmarClaveCambio("");
    setMensajeCambioClave("");
    setVista("crm_cliente");
  }

  async function handleCambiarClaveSesion(e: React.FormEvent) {
    e.preventDefault();
    setMensajeCambioClave("");
    if (!sesionActiva) return;

    const perms =
      sesionActiva.usuario.permisos ||
      getDefaultPermissionsByRole(sesionActiva.usuario.rol);
    if (!perms.canChangePassword) {
      setMensajeCambioClave(
        "Tu usuario no tiene permiso especial habilitado para cambiar clave."
      );
      return;
    }

    if (nuevaClaveCambio.trim().length < 4) {
      setMensajeCambioClave("La nueva clave debe tener al menos 4 caracteres.");
      return;
    }

    if (nuevaClaveCambio.trim() !== confirmarClaveCambio.trim()) {
      setMensajeCambioClave("La confirmación de clave no coincide.");
      return;
    }

    const updatedUser: ExtendedUsuario = {
      ...sesionActiva.usuario,
      clave: nuevaClaveCambio.trim(),
    };

    try {
      await fetch("/api/saas-crm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accion: "guardar_usuario",
          clienteId: updatedUser.clienteId,
          codigoCliente: codigoClienteCambio.trim() || updatedUser.clienteId,
          nombre: updatedUser.nombre,
          usuario: updatedUser.usuario,
          clave: updatedUser.clave,
          rol: updatedUser.rol,
          estado: updatedUser.estado || "Activo",
          permisos: updatedUser.permisos,
        }),
      });
    } catch {
      // Actualiza estado local incluso si el backend responde distinto
    }

    const nextUsers = usuarios.map((u) =>
      u.id === updatedUser.id ? updatedUser : u
    );
    setUsuarios(nextUsers);
    guardarSnapshotLocal(clientes, nextUsers);
    setSesionActiva((prev) =>
      prev ? { ...prev, usuario: updatedUser } : prev
    );
    setClaveActualCambio("");
    setNuevaClaveCambio("");
    setConfirmarClaveCambio("");
    setMensajeCambioClave(
      "Clave actualizada correctamente y guardada en tu sesión."
    );
  }

  // VISTA 3: CRM ABIERTO CON EL MÓDULO CONTRATADO POR EL CLIENTE
  if (vista === "crm_cliente" && sesionActiva) {
    const modCode: ModuloCodigo = normalizeModuloCodigo(
      sesionActiva.cliente?.moduloCodigo
    );
    const mod = MODULOS_SAAS[modCode];
    const seccionesList: string[] = Array.isArray(mod?.seccionesHabilitadas)
      ? mod.seccionesHabilitadas
      : [];
    const clinicName =
      sesionActiva.cliente?.nombreClinica ||
      sesionActiva.usuario.nombre ||
      "CLÍNICA ACTIVA";
    const clinicAddr =
      sesionActiva.cliente?.direccionClinica ||
      sesionActiva.cliente?.direccion ||
      sesionActiva.usuario.direccionClinica ||
      "Dirección de la clínica no registrada";
    const activeLogo =
      sesionActiva.cliente?.logoUrl || sesionActiva.usuario.logoUrl || "";
    const perms =
      sesionActiva.usuario.permisos ||
      getDefaultPermissionsByRole(sesionActiva.usuario.rol);

    return (
      <div className="mx-auto max-w-5xl space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-900 p-5 text-white">
          <div className="flex items-center gap-3.5">
            {activeLogo ? (
              <img
                src={activeLogo}
                alt={clinicName}
                className="h-14 w-14 rounded-xl border border-white/25 bg-white p-1 object-contain shrink-0"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-xs font-bold text-sky-200 shrink-0">
                LOGO
              </div>
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                {clinicName} · {mod.codigo}
              </p>
              <h1 className="text-xl font-bold">{mod.nombre}</h1>
              <p className="text-xs text-slate-200">
                Dirección: <strong>{clinicAddr}</strong>
              </p>
              <p className="mt-0.5 text-xs text-slate-300">
                Sesión iniciada como:{" "}
                <strong>{sesionActiva.usuario.nombre}</strong> (
                {sesionActiva.usuario.usuario}) · Rol: {sesionActiva.usuario.rol}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSesionActiva(null);
              setVista("propietario");
            }}
            className="rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            Volver al Panel Propietario
          </button>
        </div>

        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <h2 className="mb-3 text-sm font-bold text-slate-900">
              Módulos y herramientas habilitados para este cliente ({mod.precio})
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
              {seccionesList.map((sec) => (
                <div
                  key={sec}
                  className="rounded-lg border border-sky-200 bg-sky-50/50 p-4 text-sm font-semibold text-slate-800"
                >
                  {sec}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Permisos Especiales Activos de tu Usuario
            </h3>
            <div className="flex flex-wrap gap-2 text-xs">
              {PERMISSION_ITEMS.map((item) => {
                const active = Boolean(perms[item.key]);
                return (
                  <span
                    key={item.key}
                    className={`rounded-full border px-3 py-1 font-semibold ${
                      active
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-400"
                    }`}
                  >
                    {active ? "✓" : "✕"} {item.label}
                  </span>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleCambiarClaveSesion}
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Cambiar Clave del Cliente / Usuario
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <input
                type="text"
                placeholder="Código de cliente"
                value={codigoClienteCambio}
                onChange={(e) => setCodigoClienteCambio(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="password"
                placeholder="Clave actual"
                value={claveActualCambio}
                onChange={(e) => setClaveActualCambio(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="password"
                placeholder="Nueva clave"
                value={nuevaClaveCambio}
                onChange={(e) => setNuevaClaveCambio(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
              <input
                type="password"
                placeholder="Confirmar nueva clave"
                value={confirmarClaveCambio}
                onChange={(e) => setConfirmarClaveCambio(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              {mensajeCambioClave ? (
                <p className="text-xs font-semibold text-sky-700">
                  {mensajeCambioClave}
                </p>
              ) : (
                <span className="text-xs text-slate-500">
                  Actualiza tu clave de acceso para reemplazar la clave inicial.
                </span>
              )}
              <button
                type="submit"
                className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
              >
                Guardar Nueva Clave
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // VISTA 2: PANTALLA INICIAR SESIÓN CON BOTÓN DE OJO EN CLAVE
  if (vista === "login") {
    return (
      <div className="mx-auto max-w-md py-10">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-slate-950 p-6 text-white">
            <p className="text-xs font-bold uppercase tracking-wider text-sky-400">
              ACCESO AL CRM CLÍNICO
            </p>
            <h2 className="mt-1 text-2xl font-bold">Iniciar Sesión</h2>
            <p className="mt-1 text-xs text-slate-300">
              Ingresa tu usuario y clave asignados para cargar tu clínica y
              módulos habilitados.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 p-6">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Usuario
              </label>
              <input
                type="text"
                placeholder="Ej. vrojas.admin"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Clave
              </label>
              <div className="relative flex items-center">
                <input
                  type={verLoginPass ? "text" : "password"}
                  placeholder="Ingresa tu clave"
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 py-2.5 pl-3 pr-10 text-sm"
                  required
                />
                <div className="absolute right-1.5">
                  <OjoBoton
                    visible={verLoginPass}
                    onToggle={() => setVerLoginPass((v) => !v)}
                  />
                </div>
              </div>
            </div>

            {errorLogin && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {errorLogin}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-lg bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
            >
              Entrar al CRM
            </button>

            <button
              type="button"
              onClick={() => setVista("propietario")}
              className="w-full rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Volver al Panel Propietario
            </button>
          </form>
        </div>
      </div>
    );
  }

  // VISTA 1: PANEL PROPIETARIO SAAS (CLIENTES, LOGO, DIRECCIÓN, USUARIOS, PERMISOS Y CLAVES)
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-5 text-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-sky-600">
            PANEL PROPIETARIO SAAS · DASHBOARD GENERAL
          </p>
          <h1 className="text-xl font-bold text-slate-900">
            Clientes, Usuarios y Claves SaaS
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setVista("login")}
            className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
          >
            Probar Pantalla Iniciar Sesión
          </button>
        </div>
      </div>

      {/* Registrar Nuevo Cliente SaaS + Logo + Dirección + Usuario y Clave Inicial */}
      <form
        onSubmit={handleRegistrarCliente}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      >
        <h2 className="text-sm font-bold text-slate-900">
          Registrar Cliente SaaS
        </h2>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nombre del Cliente / Clínica
            </label>
            <input
              type="text"
              placeholder="Ej. Clínica Infantil El Viñedo"
              value={nombreClinica}
              onChange={(e) => setNombreClinica(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Dirección del Cliente / Consultorio
            </label>
            <input
              type="text"
              placeholder="Ej. Urb. El Viñedo, Calle Principal..."
              value={direccionClinica}
              onChange={(e) => setDireccionClinica(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Logo del Cliente / Clínica
            </label>
            <div className="flex items-center gap-2.5">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Logo cliente"
                  className="h-10 w-10 rounded-lg border border-slate-300 bg-white p-0.5 object-contain shrink-0"
                />
              ) : (
                <div className="flex h-10 w-14 items-center justify-center rounded-lg border border-dashed border-slate-300 text-[11px] font-medium text-slate-400 shrink-0">
                  Sin logo
                </div>
              )}
              <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Subir Logo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Responsable / Titular
            </label>
            <input
              type="text"
              placeholder="Ej. Dra. Ana López"
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Correo de Contacto
            </label>
            <input
              type="email"
              placeholder="contacto@clinica.com"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Usuario Inicial de Acceso
            </label>
            <input
              type="text"
              placeholder="Ej. clinica.vinedo"
              value={usuarioInicial}
              onChange={(e) => setUsuarioInicial(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Clave Inicial
            </label>
            <div className="relative flex items-center">
              <input
                type={verClaveInicial ? "text" : "password"}
                placeholder="Clave de acceso"
                value={claveInicial}
                onChange={(e) => setClaveInicial(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2 pl-3 pr-10 text-sm"
                required
              />
              <div className="absolute right-1.5">
                <OjoBoton
                  visible={verClaveInicial}
                  onToggle={() => setVerClaveInicial((v) => !v)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Módulo Asignado
            </label>
            <select
              value={moduloCodigo}
              onChange={(e) => {
                const cod = normalizeModuloCodigo(e.target.value);
                setModuloCodigo(cod);
                setLimiteUsuarios(MODULOS_SAAS[cod].limiteDefault);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="MOD-1">Módulo Esencial Clínico ($25/mes)</option>
              <option value="MOD-2">
                Módulo Pediátrico Integral ($45/mes)
              </option>
              <option value="MOD-3">
                Módulo Multi-Consultorio Pro ($75/mes · máx. 5 usuarios)
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Estado
            </label>
            <select
              value={estadoCuenta}
              onChange={(e) =>
                setEstadoCuenta(normalizeEstadoCuenta(e.target.value))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="Activo">Activo</option>
              <option value="Por vencer">Por vencer</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Vencimiento
            </label>
            <input
              type="text"
              value={proximoVencimiento}
              onChange={(e) => setProximoVencimiento(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Límite Usuar.
            </label>
            <input
              type="number"
              min={1}
              max={5}
              value={limiteUsuarios}
              onChange={(e) => setLimiteUsuarios(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            className="w-full rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
          >
            Crear Cuenta Cliente
          </button>
        </div>
      </form>

      {/* Directorio de Clientes SaaS */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-bold text-slate-900">
          Directorio de Clientes SaaS ({clientes.length}){" "}
          {cargando ? "· Cargando..." : ""}
        </h2>
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Cliente</th>
              <th className="px-3 py-2">Módulo</th>
              <th className="px-3 py-2">Usuarios</th>
              <th className="px-3 py-2">Estado</th>
              <th className="px-3 py-2 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {clientes.map((c) => {
              const mod = MODULOS_SAAS[normalizeModuloCodigo(c.moduloCodigo)];
              const usrsCliente = usuarios.filter((u) => u.clienteId === c.id);
              const addr = c.direccionClinica || c.direccion || "";
              return (
                <tr key={c.id}>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      {c.logoUrl ? (
                        <img
                          src={c.logoUrl}
                          alt={c.nombreClinica}
                          className="h-10 w-10 rounded-lg border border-slate-200 bg-white p-0.5 object-contain shrink-0"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-slate-300 text-[10px] font-semibold text-slate-400 shrink-0">
                          LOGO
                        </div>
                      )}
                      <div>
                        <div className="font-bold text-slate-900">
                          {c.nombreClinica}
                        </div>
                        <div className="text-xs text-slate-500">
                          {c.responsable} · vence {c.proximoVencimiento}
                        </div>
                        {addr && (
                          <div className="text-xs text-slate-500">{addr}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-semibold text-slate-900">
                      {mod.nombre}
                    </div>
                    <div className="text-xs text-slate-500">{mod.precio}</div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-bold text-slate-800">
                      {usrsCliente.length} / {c.limiteUsuarios}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      {c.estado}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => entrarAlModuloDeCliente(c)}
                        className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                      >
                        Entrar al módulo del cliente
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setClienteDestinoId(c.id);
                        }}
                        className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                      >
                        Módulos y Usuarios
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEliminarCliente(c.id)}
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Todos los Usuarios, Permisos Especiales y Claves por Cliente */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">
          Todos los Usuarios, Permisos Especiales y Claves por Cliente (
          {usuarios.length})
        </h2>

        <form onSubmit={handleGuardarUsuario} className="space-y-3">
          <div className="grid grid-cols-1 gap-2 md:grid-cols-6">
            <select
              value={clienteDestinoId}
              onChange={(e) => setClienteDestinoId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            >
              <option value="">Selecciona clínica...</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} · {c.nombreClinica}
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Nombre completo"
              value={nuevoNombreUsr}
              onChange={(e) => setNuevoNombreUsr(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />

            <input
              type="text"
              placeholder="Usuario login"
              value={nuevoLoginUsr}
              onChange={(e) => setNuevoLoginUsr(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />

            <div className="relative flex items-center">
              <input
                type={verNuevaClaveUsr ? "text" : "password"}
                placeholder="Clave"
                value={nuevaClaveUsr}
                onChange={(e) => setNuevaClaveUsr(e.target.value)}
                className="w-full rounded-lg border border-slate-300 py-2 pl-3 pr-9 text-sm"
                required
              />
              <div className="absolute right-1">
                <OjoBoton
                  visible={verNuevaClaveUsr}
                  onToggle={() => setVerNuevaClaveUsr((v) => !v)}
                />
              </div>
            </div>

            <select
              value={nuevoRolUsr}
              onChange={(e) => {
                const rol = e.target.value as UsuarioRegistro["rol"];
                setNuevoRolUsr(rol);
                setPermisosNuevoUsr(getDefaultPermissionsByRole(rol));
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="Administrador Clínica">
                Administrador Clínica
              </option>
              <option value="Médico">Médico</option>
              <option value="Recepción">Recepción</option>
            </select>

            <button
              type="submit"
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
            >
              + Guardar Usuario
            </button>
          </div>

          <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <span className="block text-xs font-semibold text-slate-700">
              Permisos Especiales:
            </span>
            <div className="flex flex-wrap gap-2">
              {PERMISSION_ITEMS.map((item) => {
                const checked = Boolean(permisosNuevoUsr[item.key]);
                return (
                  <label
                    key={item.key}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setPermisosNuevoUsr((prev) => ({
                          ...prev,
                          [item.key]: !prev[item.key],
                        }))
                      }
                    />
                    <span>{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2">Clínica / Cliente</th>
                <th className="px-3 py-2">Módulo Habilitado</th>
                <th className="px-3 py-2">Nombre</th>
                <th className="px-3 py-2">Usuario Login</th>
                <th className="px-3 py-2">Clave (con ojo)</th>
                <th className="px-3 py-2">Rol y Permisos</th>
                <th className="px-3 py-2 text-right">Probar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {usuarios.map((u) => {
                const cli = clientes.find((c) => c.id === u.clienteId);
                const mod = cli
                  ? MODULOS_SAAS[normalizeModuloCodigo(cli.moduloCodigo)]
                  : MODULOS_SAAS["MOD-2"];
                const visible = Boolean(clavesVisibles[u.usuario]);
                const perms =
                  u.permisos || getDefaultPermissionsByRole(u.rol);
                return (
                  <tr key={u.id}>
                    <td className="px-3 py-2 font-medium">
                      {cli ? `${cli.id} · ${cli.nombreClinica}` : u.clienteId}
                    </td>
                    <td className="px-3 py-2 text-xs font-semibold text-sky-700">
                      {mod.nombre}
                    </td>
                    <td className="px-3 py-2">{u.nombre}</td>
                    <td className="px-3 py-2 font-mono text-xs">{u.usuario}</td>
                    <td className="px-3 py-2 font-mono text-xs">
                      <div className="flex items-center gap-1.5">
                        <span>{visible ? u.clave : "••••"}</span>
                        <OjoBoton
                          visible={visible}
                          onToggle={() =>
                            setClavesVisibles((prev) => ({
                              ...prev,
                              [u.usuario]: !prev[u.usuario],
                            }))
                          }
                        />
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="mb-1 text-xs font-semibold text-slate-800">
                        {u.rol}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {PERMISSION_ITEMS.map((item) => {
                          const enabled = Boolean(perms[item.key]);
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() =>
                                void handleTogglePermisoUsuario(u, item.key)
                              }
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                enabled
                                  ? "border-sky-200 bg-sky-50 text-sky-700"
                                  : "border-slate-200 bg-slate-50 text-slate-400 line-through"
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {cli && (
                          <button
                            type="button"
                            onClick={() => entrarAlModuloDeCliente(cli, u)}
                            className="rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700"
                          >
                            Entrar al módulo
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setLoginUser(u.usuario);
                            setLoginPass(u.clave);
                            setVista("login");
                          }}
                          className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Login
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {aviso && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {aviso}
        </div>
      )}
    </div>
  );
}
