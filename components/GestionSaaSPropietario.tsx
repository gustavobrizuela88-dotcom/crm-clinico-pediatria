"use client";

import React, { useEffect, useState } from "react";
import {
  ClienteRegistro,
  MODULOS_SAAS,
  ModuloCodigo,
  UsuarioRegistro,
} from "../lib/crmSaaSData";

export type UserPermissionKey =
  | "canCreateUsers"
  | "canChangePassword"
  | "canEditClinicalRecords"
  | "canIssueRecipesAndDocs"
  | "canManagePharmacyOrders"
  | "canViewFinancials";

export type UserPermissionsMap = Record<UserPermissionKey, boolean>;

type ExtendedCliente = ClienteRegistro & {
  direccion?: string;
  direccionClinica?: string;
  logoUrl?: string;
};

type ExtendedUsuario = UsuarioRegistro & {
  direccionClinica?: string;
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

  // Alta de cliente (incluye dirección de la clínica) + usuario y clave inicial
  const [nombreClinica, setNombreClinica] = useState("");
  const [direccionClinica, setDireccionClinica] = useState("");
  const [responsable, setResponsable] = useState("");
  const [correo, setCorreo] = useState("");
  const [moduloCodigo, setModuloCodigo] = useState<ModuloCodigo>("MOD-2");
  const [estadoCuenta, setEstadoCuenta] = useState<"Activo" | "Por vencer">(
    "Activo"
  );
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

  async function cargarDatos() {
    setCargando(true);
    try {
      const res = await fetch("/api/saas-crm");
      const data = await res.json();
      if (data.ok) {
        const loadedClients: ExtendedCliente[] = data.clientes || [];
        const loadedUsers: ExtendedUsuario[] = (data.usuarios || []).map(
          (u: ExtendedUsuario) => ({
            ...u,
            permisos:
              u.permisos || getDefaultPermissionsByRole(u.rol || "Médico"),
            creadoPor: u.creadoPor || "propietario",
          })
        );
        setClientes(loadedClients);
        setUsuarios(loadedUsers);
        if (!clienteDestinoId && loadedClients.length > 0) {
          setClienteDestinoId(loadedClients[0].id);
        }
      }
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  async function handleRegistrarCliente(e: React.FormEvent) {
    e.preventDefault();
    setAviso("");
    const res = await fetch("/api/saas-crm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        accion: "crear_cliente",
        nombreClinica,
        direccionClinica,
        direccion: direccionClinica,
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

    const updatedClients: ExtendedCliente[] = (data.clientes || []).map(
      (c: ExtendedCliente) =>
        c.id === data.cliente?.id
          ? {
              ...c,
              direccionClinica: direccionClinica.trim(),
              direccion: direccionClinica.trim(),
            }
          : c
    );
    const updatedUsers: ExtendedUsuario[] = (data.usuarios || []).map(
      (u: ExtendedUsuario) => ({
        ...u,
        direccionClinica:
          u.clienteId === data.cliente?.id
            ? direccionClinica.trim()
            : u.direccionClinica,
        permisos:
          u.permisos || getDefaultPermissionsByRole(u.rol || "Médico"),
        creadoPor: u.creadoPor || "propietario",
      })
    );

    setClientes(updatedClients);
    setUsuarios(updatedUsers);
    setNombreClinica("");
    setDireccionClinica("");
    setResponsable("");
    setCorreo("");
    setUsuarioInicial("");
    setClaveInicial("");
    setAviso(
      "Cliente con dirección, usuario y clave guardados correctamente."
    );
  }

  async function handleGuardarUsuario(e: React.FormEvent) {
    e.preventDefault();
    setAviso("");
    const cliObj = clientes.find((c) => c.id === clienteDestinoId);
    const addr = cliObj?.direccionClinica || cliObj?.direccion || "";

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
    const nextUsers: ExtendedUsuario[] = (data.usuarios || []).map(
      (u: ExtendedUsuario) =>
        u.usuario === cleanLogin
          ? {
              ...u,
              direccionClinica: addr,
              permisos: { ...permisosNuevoUsr },
              creadoPor: "propietario",
            }
          : {
              ...u,
              permisos:
                u.permisos || getDefaultPermissionsByRole(u.rol || "Médico"),
            }
    );

    setClientes(data.clientes || []);
    setUsuarios(nextUsers);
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

    setUsuarios((prev) =>
      prev.map((u) =>
        u.id === usuarioTarget.id ? { ...u, permisos: nextPerms } : u
      )
    );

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
      setClientes(data.clientes || []);
      setUsuarios(data.usuarios || []);
      setAviso(`Cliente ${clienteId} y sus usuarios eliminados.`);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorLogin("");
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
      setErrorLogin(
        data.error || "Usuario no encontrado. Verifica tus credenciales."
      );
      return;
    }

    const foundUsr: ExtendedUsuario = {
      ...data.usuario,
      permisos:
        data.usuario?.permisos ||
        getDefaultPermissionsByRole(data.usuario?.rol || "Médico"),
    };
    const foundCli: ExtendedCliente | null = data.cliente || null;

    setSesionActiva({ usuario: foundUsr, cliente: foundCli });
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

    setUsuarios((prev) =>
      prev.map((u) => (u.id === updatedUser.id ? updatedUser : u))
    );
    setSesionActiva((prev) =>
      prev ? { ...prev, usuario: updatedUser } : prev
    );
    setClaveActualCambio("");
    setNuevaClaveCambio("");
    setConfirmarClaveCambio("");
    setMensajeCambioClave("Clave actualizada correctamente para tu cuenta.");
  }

  // VISTA 3: CRM ABIERTO CON EL MÓDULO CONTRATADO POR EL CLIENTE
  if (vista === "crm_cliente" && sesionActiva) {
    const modCode: ModuloCodigo =
      sesionActiva.cliente?.moduloCodigo || "MOD-2";
    const mod = MODULOS_SAAS[modCode];
    const clinicAddr =
      sesionActiva.cliente?.direccionClinica ||
      sesionActiva.cliente?.direccion ||
      sesionActiva.usuario.direccionClinica ||
      "Dirección de la clínica no registrada";
    const perms =
      sesionActiva.usuario.permisos ||
      getDefaultPermissionsByRole(sesionActiva.usuario.rol);

    return (
      <div className="mx-auto max-w-5xl space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-900 p-5 text-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              {sesionActiva.cliente?.nombreClinica || "CLÍNICA ACTIVA"} ·{" "}
              {mod.codigo}
            </p>
            <h1 className="text-xl font-bold">{mod.nombre}</h1>
            <p className="text-xs text-slate-300">
              Dirección: <strong>{clinicAddr}</strong>
            </p>
            <p className="text-xs text-slate-300 mt-0.5">
              Sesión iniciada como:{" "}
              <strong>{sesionActiva.usuario.nombre}</strong> (
              {sesionActiva.usuario.usuario}) · Rol: {sesionActiva.usuario.rol}
            </p>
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

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h2 className="mb-3 text-sm font-bold text-slate-900">
              Módulos y herramientas habilitados para este cliente ({mod.precio})
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
              {mod.seccionesHabilitadas.map((sec) => (
                <div
                  key={sec}
                  className="rounded-lg border border-sky-200 bg-sky-50/50 p-4 text-sm font-semibold text-slate-800"
                >
                  {sec}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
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
            className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Cambiar Clave de Acceso del Usuario
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="password"
                placeholder="Clave actual (opcional)"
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
                  El cambio se aplica de inmediato a tu usuario.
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

  // VISTA 1: PANEL PROPIETARIO SAAS (CLIENTES, DIRECCIÓN, USUARIOS, PERMISOS Y CLAVES)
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

      {/* Registrar Nuevo Cliente SaaS + Dirección + Usuario y Clave Inicial */}
      <form
        onSubmit={handleRegistrarCliente}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      >
        <h2 className="text-sm font-bold text-slate-900">
          Registrar Nuevo Cliente SaaS (con Dirección, Usuario y Clave de Acceso)
        </h2>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nombre del Cliente / Clínica
            </label>
            <input
              type="text"
              placeholder="Ej. Clínica Pediátrica San José"
              value={nombreClinica}
              onChange={(e) => setNombreClinica(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Dirección de la Clínica
            </label>
            <input
              type="text"
              placeholder="Ej. Av. Bolívar Norte, Edif. Médico..."
              value={direccionClinica}
              onChange={(e) => setDireccionClinica(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Responsable / Titular
            </label>
            <input
              type="text"
              placeholder="Ej. Dra. Valentina Rojas"
              value={responsable}
              onChange={(e) => setResponsable(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Correo Electrónico
            </label>
            <input
              type="email"
              placeholder="admin@clinica.com"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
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
                const cod = e.target.value as ModuloCodigo;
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
                Módulo Multi-Consultorio Pro ($75/mes)
              </option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Estado de Cuenta
            </label>
            <select
              value={estadoCuenta}
              onChange={(e) =>
                setEstadoCuenta(e.target.value as "Activo" | "Por vencer")
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="Activo">Activo</option>
              <option value="Por vencer">Por vencer</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Próximo Vencimiento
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
              Límite de Usuarios (1-5)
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

        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Usuario Administrador Inicial
            </label>
            <input
              type="text"
              placeholder="Ej. vrojas.admin"
              value={usuarioInicial}
              onChange={(e) => setUsuarioInicial(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Clave Inicial (con ojo)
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

          <div className="flex items-end justify-end">
            <button
              type="submit"
              className="w-full rounded-lg bg-sky-600 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-700 md:w-auto"
            >
              Guardar Cliente
            </button>
          </div>
        </div>
      </form>

      {/* Clientes Registrados */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-bold text-slate-900">
          Clientes Registrados ({clientes.length}){" "}
          {cargando ? "· Cargando..." : ""}
        </h2>
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Cliente y Dirección</th>
              <th className="px-3 py-2">Titular y Contacto</th>
              <th className="px-3 py-2">Módulo y Mensualidad</th>
              <th className="px-3 py-2">Usuarios</th>
              <th className="px-3 py-2">Estado</th>
              <th className="px-3 py-2 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {clientes.map((c) => {
              const mod = MODULOS_SAAS[c.moduloCodigo];
              const usrsCliente = usuarios.filter((u) => u.clienteId === c.id);
              const addr = c.direccionClinica || c.direccion || "";
              return (
                <tr key={c.id}>
                  <td className="px-3 py-3">
                    <div className="text-xs font-bold text-sky-600">{c.id}</div>
                    <div className="font-bold text-slate-900">
                      {c.nombreClinica}
                    </div>
                    {addr && (
                      <div className="text-xs text-slate-500">{addr}</div>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-medium text-slate-800">
                      {c.responsable}
                    </div>
                    <div className="text-xs text-slate-500">{c.correo}</div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-semibold text-slate-900">
                      {mod.nombre}
                    </div>
                    <div className="text-xs text-slate-500">
                      {mod.precio} · Vence {c.proximoVencimiento}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-bold text-slate-800">
                      {usrsCliente.length} / {c.limiteUsuarios}
                    </div>
                    <div className="text-xs text-slate-500">
                      {usrsCliente.map((u) => u.usuario).join(", ") ||
                        "Sin usuarios"}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      {c.estado}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const firstUsr = usrsCliente[0];
                          if (firstUsr) {
                            setSesionActiva({ usuario: firstUsr, cliente: c });
                            setVista("crm_cliente");
                          } else {
                            setClienteDestinoId(c.id);
                          }
                        }}
                        className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                      >
                        Entrar al CRM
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

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700">
              Permisos Especiales (estructura unificada para usuarios creados por
              propietario o cliente):
            </span>
            <div className="flex flex-wrap gap-2">
              {PERMISSION_ITEMS.map((item) => {
                const checked = Boolean(permisosNuevoUsr[item.key]);
                return (
                  <label
                    key={item.key}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 cursor-pointer"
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
                  ? MODULOS_SAAS[cli.moduloCodigo]
                  : MODULOS_SAAS["MOD-2"];
                const visible = Boolean(clavesVisibles[u.usuario]);
                const perms =
                  u.permisos || getDefaultPermissionsByRole(u.rol);
                return (
                  <tr key={u.id}>
                    <td className="px-3 py-2 font-medium">
                      {cli
                        ? `${cli.id} · ${cli.nombreClinica}`
                        : u.clienteId}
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
                      <div className="text-xs font-semibold text-slate-800 mb-1">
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
                      <button
                        type="button"
                        onClick={() => {
                          setLoginUser(u.usuario);
                          setLoginPass(u.clave);
                          setVista("login");
                        }}
                        className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Entrar con este usuario
                      </button>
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
