"use client";

import React, { useEffect, useState } from "react";
import {
  ClienteRegistro,
  MODULOS_SAAS,
  ModuloCodigo,
  UsuarioRegistro,
} from "../lib/crmSaaSData";

function OjoBoton({ visible, onToggle }: { visible: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={visible ? "Ocultar clave" : "Ver clave"}
      title={visible ? "Ocultar clave" : "Ver clave"}
      className="inline-flex items-center justify-center rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
    >
      {visible ? (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a21.85 21.85 0 0 1-2.16 3.19" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      ) : (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  );
}

export default function GestionSaaSPropietario() {
  const [vista, setVista] = useState<"propietario" | "login" | "crm_cliente">("propietario");
  const [clientes, setClientes] = useState<ClienteRegistro[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioRegistro[]>([]);
  const [clavesVisibles, setClavesVisibles] = useState<Record<string, boolean>>({});
  const [aviso, setAviso] = useState("");
  const [cargando, setCargando] = useState(false);

  // Alta de cliente + usuario y clave inicial
  const [nombreClinica, setNombreClinica] = useState("");
  const [responsable, setResponsable] = useState("");
  const [correo, setCorreo] = useState("");
  const [moduloCodigo, setModuloCodigo] = useState<ModuloCodigo>("MOD-2");
  const [estadoCuenta, setEstadoCuenta] = useState<"Activo" | "Por vencer">("Activo");
  const [proximoVencimiento, setProximoVencimiento] = useState("15/01/2027");
  const [limiteUsuarios, setLimiteUsuarios] = useState(3);
  const [usuarioInicial, setUsuarioInicial] = useState("");
  const [claveInicial, setClaveInicial] = useState("");
  const [verClaveInicial, setVerClaveInicial] = useState(false);

  // Crear o actualizar usuario/clave de cualquier cliente
  const [clienteDestinoId, setClienteDestinoId] = useState("");
  const [nuevoNombreUsr, setNuevoNombreUsr] = useState("");
  const [nuevoLoginUsr, setNuevoLoginUsr] = useState("");
  const [nuevaClaveUsr, setNuevaClaveUsr] = useState("");
  const [verNuevaClaveUsr, setVerNuevaClaveUsr] = useState(false);
  const [nuevoRolUsr, setNuevoRolUsr] = useState<UsuarioRegistro["rol"]>("Médico");

  // Login de cliente con ojo
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [verLoginPass, setVerLoginPass] = useState(false);
  const [errorLogin, setErrorLogin] = useState("");
  const [sesionActiva, setSesionActiva] = useState<{
    usuario: UsuarioRegistro;
    cliente: ClienteRegistro | null;
  } | null>(null);

  async function cargarDatos() {
    setCargando(true);
    try {
      const res = await fetch("/api/saas-crm");
      const data = await res.json();
      if (data.ok) {
        setClientes(data.clientes || []);
        setUsuarios(data.usuarios || []);
        if (!clienteDestinoId && data.clientes?.length > 0) {
          setClienteDestinoId(data.clientes[0].id);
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
        responsable,
        correo,
        moduloCodigo,
        estado: estadoCuenta,
        proximoVencimiento,
        limiteUsuarios,
        usuarioInicial,
        claveInicial,
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      setAviso(data.error || "No se pudo guardar el cliente.");
      return;
    }
    setClientes(data.clientes || []);
    setUsuarios(data.usuarios || []);
    setNombreClinica("");
    setResponsable("");
    setCorreo("");
    setUsuarioInicial("");
    setClaveInicial("");
    setAviso("Cliente, usuario y clave guardados correctamente.");
  }

  async function handleGuardarUsuario(e: React.FormEvent) {
    e.preventDefault();
    setAviso("");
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
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      setAviso(data.error || "No se pudo guardar el usuario.");
      return;
    }
    setClientes(data.clientes || []);
    setUsuarios(data.usuarios || []);
    setClavesVisibles((prev) => ({
      ...prev,
      [nuevoLoginUsr.trim().toLowerCase().replace(/^@+/, "")]: true,
    }));
    setNuevoNombreUsr("");
    setNuevoLoginUsr("");
    setNuevaClaveUsr("");
    setAviso("Usuario y clave guardados.");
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
      setErrorLogin(data.error || "Usuario no encontrado. Verifica tus credenciales.");
      return;
    }
    setSesionActiva({ usuario: data.usuario, cliente: data.cliente });
    setVista("crm_cliente");
  }

  // VISTA 3: CRM ABIERTO CON EL MÓDULO CONTRATADO POR EL CLIENTE
  if (vista === "crm_cliente" && sesionActiva) {
    const modCode: ModuloCodigo = sesionActiva.cliente?.moduloCodigo || "MOD-2";
    const mod = MODULOS_SAAS[modCode];

    return (
      <div className="mx-auto max-w-5xl space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-900 p-5 text-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
              {sesionActiva.cliente?.nombreClinica || "CLÍNICA ACTIVA"} · {mod.codigo}
            </p>
            <h1 className="text-xl font-bold">{mod.nombre}</h1>
            <p className="text-xs text-slate-300">
              Sesión iniciada como: <strong>{sesionActiva.usuario.nombre}</strong> ({sesionActiva.usuario.usuario}) · Rol: {sesionActiva.usuario.rol}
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

        <div className="rounded-xl border border-slate-200 bg-white p-5">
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
              Ingresa tu usuario y clave asignados para cargar tu clínica y módulos habilitados.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 p-6">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Usuario</label>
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
              <label className="mb-1 block text-xs font-semibold text-slate-700">Clave</label>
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
                  <OjoBoton visible={verLoginPass} onToggle={() => setVerLoginPass((v) => !v)} />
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

  // VISTA 1: PANEL PROPIETARIO SAAS (CLIENTES, USUARIOS Y CLAVES CON OJO)
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-5 text-slate-800">
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-sky-600">
            PANEL PROPIETARIO SAAS · DASHBOARD GENERAL
          </p>
          <h1 className="text-xl font-bold text-slate-900">Clientes, Usuarios y Claves SaaS</h1>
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

      {/* Registrar Nuevo Cliente SaaS + Usuario y Clave Inicial */}
      <form
        onSubmit={handleRegistrarCliente}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      >
        <h2 className="text-sm font-bold text-slate-900">
          Registrar Nuevo Cliente SaaS (con Usuario y Clave de Acceso)
        </h2>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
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
            <label className="mb-1 block text-xs font-semibold text-slate-700">Módulo Asignado</label>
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
              <option value="MOD-2">Módulo Pediátrico Integral ($45/mes)</option>
              <option value="MOD-3">Módulo Multi-Consultorio Pro ($75/mes)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Estado de Cuenta</label>
            <select
              value={estadoCuenta}
              onChange={(e) => setEstadoCuenta(e.target.value as "Activo" | "Por vencer")}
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

        {/* Usuario y clave inicial con ojo */}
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
          Clientes Registrados ({clientes.length}) {cargando ? "· Cargando..." : ""}
        </h2>
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Cliente</th>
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
              return (
                <tr key={c.id}>
                  <td className="px-3 py-3">
                    <div className="text-xs font-bold text-sky-600">{c.id}</div>
                    <div className="font-bold text-slate-900">{c.nombreClinica}</div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-medium text-slate-800">{c.responsable}</div>
                    <div className="text-xs text-slate-500">{c.correo}</div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-semibold text-slate-900">{mod.nombre}</div>
                    <div className="text-xs text-slate-500">
                      {mod.precio} · Vence {c.proximoVencimiento}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-bold text-slate-800">
                      {usrsCliente.length} / {c.limiteUsuarios}
                    </div>
                    <div className="text-xs text-slate-500">
                      {usrsCliente.map((u) => u.usuario).join(", ") || "Sin usuarios"}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      {c.estado}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleEliminarCliente(c.id)}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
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

      {/* Todos los Usuarios y Claves por Cliente + Crear/Actualizar Usuario */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">
          Todos los Usuarios y Claves por Cliente ({usuarios.length})
        </h2>

        <form onSubmit={handleGuardarUsuario} className="grid grid-cols-1 gap-2 md:grid-cols-6">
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
            onChange={(e) => setNuevoRolUsr(e.target.value as UsuarioRegistro["rol"])}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="Administrador Clínica">Administrador Clínica</option>
            <option value="Médico">Médico</option>
            <option value="Recepción">Recepción</option>
          </select>

          <button
            type="submit"
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            + Guardar Usuario y Clave
          </button>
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
                <th className="px-3 py-2">Rol</th>
                <th className="px-3 py-2 text-right">Probar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {usuarios.map((u) => {
                const cli = clientes.find((c) => c.id === u.clienteId);
                const mod = cli ? MODULOS_SAAS[cli.moduloCodigo] : MODULOS_SAAS["MOD-2"];
                const visible = Boolean(clavesVisibles[u.usuario]);
                return (
                  <tr key={u.id}>
                    <td className="px-3 py-2 font-medium">
                      {cli ? `${cli.id} · ${cli.nombreClinica}` : u.clienteId}
                    </td>
                    <td className="px-3 py-2 text-xs font-semibold text-sky-700">{mod.nombre}</td>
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
                    <td className="px-3 py-2">{u.rol}</td>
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
