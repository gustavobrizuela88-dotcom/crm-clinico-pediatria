"use client";

import React, { useEffect, useState } from "react";

export interface UsuarioCRM {
  id: string;
  clinicaId: string;
  nombre: string;
  usuario: string;
  clave: string;
  rol: string;
  estado: "Activo" | "Inactivo";
}

interface Props {
  clinicaNombre?: string;
  clinicaId?: string;
  spreadsheetId?: string;
}

function EyeIcon({ open }: { open: boolean }) {
  return open ? (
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
  );
}

export default function PanelUsuariosConOjo({
  clinicaNombre = "CLINICA PEDIATRICA SAN DIEGO",
  clinicaId = "CLI-001",
  spreadsheetId = "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0",
}: Props) {
  const [usuarios, setUsuarios] = useState<UsuarioCRM[]>([]);
  const [filasVisibles, setFilasVisibles] = useState<Record<string, boolean>>({});

  // Crear usuario
  const [nombre, setNombre] = useState("");
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [verClaveCrear, setVerClaveCrear] = useState(false);
  const [rol, setRol] = useState("Médico");

  // Actualizar clave
  const [usuarioSeleccionado, setUsuarioSeleccionado] = useState("");
  const [nuevaClave, setNuevaClave] = useState("");
  const [verNuevaClave, setVerNuevaClave] = useState(false);

  // Prueba rápida de acceso
  const [usuarioPrueba, setUsuarioPrueba] = useState("@clinicaped.admin");
  const [clavePrueba, setClavePrueba] = useState("");
  const [verClavePrueba, setVerClavePrueba] = useState(false);
  const [estadoPrueba, setEstadoPrueba] = useState("");
  const [mensaje, setMensaje] = useState("");

  async function cargarUsuarios() {
    const res = await fetch(`/api/usuarios?spreadsheetId=${encodeURIComponent(spreadsheetId)}`);
    const data = await res.json();
    if (data.ok) {
      const lista: UsuarioCRM[] = data.usuarios || [];
      setUsuarios(lista);
      if (!usuarioSeleccionado && lista.length > 0) {
        setUsuarioSeleccionado(lista[0].usuario);
      }
      if (lista.length > 0 && !usuarioPrueba) {
        setUsuarioPrueba(lista[0].usuario);
      }
    }
  }

  useEffect(() => {
    cargarUsuarios();
  }, [spreadsheetId]);

  function toggleFila(key: string) {
    setFilasVisibles((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleCrearUsuario(e: React.FormEvent) {
    e.preventDefault();
    setMensaje("");

    const res = await fetch("/api/usuarios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        spreadsheetId,
        clinicaId,
        nombre,
        usuario,
        clave,
        rol,
        estado: "Activo",
      }),
    });

    const data = await res.json();
    if (!data.ok) {
      setMensaje(data.error || "No se pudo guardar el usuario.");
      return;
    }

    setUsuarios(data.usuarios || []);
    setUsuarioSeleccionado(data.usuario.usuario);
    setUsuarioPrueba(data.usuario.usuario);
    setClavePrueba(data.usuario.clave);
    setNombre("");
    setUsuario("");
    setClave("");
    setMensaje(`Guardado: ${data.usuario.usuario} con clave "${data.usuario.clave}".`);
  }

  async function handleActualizarClave(e: React.FormEvent) {
    e.preventDefault();
    setMensaje("");

    const target = usuarios.find((u) => u.usuario === usuarioSeleccionado);
    if (!target) return;

    const res = await fetch("/api/usuarios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        spreadsheetId,
        clinicaId: target.clinicaId,
        nombre: target.nombre,
        usuario: target.usuario,
        clave: nuevaClave,
        rol: target.rol,
        estado: target.estado,
      }),
    });

    const data = await res.json();
    if (!data.ok) {
      setMensaje(data.error || "No se pudo actualizar la clave.");
      return;
    }

    setUsuarios(data.usuarios || []);
    setFilasVisibles((prev) => ({ ...prev, [data.usuario.usuario]: true }));
    setUsuarioPrueba(data.usuario.usuario);
    setClavePrueba(data.usuario.clave);
    setNuevaClave("");
    setMensaje(`Clave actualizada para ${data.usuario.usuario}: "${data.usuario.clave}".`);
  }

  async function handleProbarLogin(e: React.FormEvent) {
    e.preventDefault();
    setEstadoPrueba("Verificando...");

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        spreadsheetId,
        usuario: usuarioPrueba,
        clave: clavePrueba,
      }),
    });

    const data = await res.json();
    if (res.ok && data.ok) {
      setEstadoPrueba(`Acceso válido para ${data.user.usuario} (${data.user.rol}).`);
    } else {
      setEstadoPrueba(data.error || "Credenciales inválidas.");
    }
  }

  return (
    <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 text-slate-800">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          USUARIOS REGISTRADOS EN {clinicaNombre} ({usuarios.length})
        </h3>
      </div>

      {/* Tabla de usuarios con ojo por fila */}
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Nombre</th>
              <th className="px-3 py-2">Usuario</th>
              <th className="px-3 py-2">Clave</th>
              <th className="px-3 py-2">Rol</th>
              <th className="px-3 py-2">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {usuarios.map((u) => {
              const visible = Boolean(filasVisibles[u.usuario]);
              return (
                <tr key={u.usuario}>
                  <td className="px-3 py-2 font-medium">{u.nombre}</td>
                  <td className="px-3 py-2">{u.usuario}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2 font-mono">
                      <span>{visible ? u.clave || "(sin clave)" : "••••"}</span>
                      <button
                        type="button"
                        onClick={() => toggleFila(u.usuario)}
                        aria-label={visible ? "Ocultar clave" : "Ver clave"}
                        title={visible ? "Ocultar clave" : "Ver clave"}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      >
                        <EyeIcon open={visible} />
                      </button>
                    </div>
                  </td>
                  <td className="px-3 py-2">{u.rol}</td>
                  <td className="px-3 py-2">{u.estado}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Crear usuario con botón de ojo */}
      <form onSubmit={handleCrearUsuario} className="grid grid-cols-1 gap-2 md:grid-cols-5">
        <input
          type="text"
          placeholder="Nombre completo"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="rounded border px-3 py-2 text-sm"
          required
        />
        <input
          type="text"
          placeholder="@usuario o correo"
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          className="rounded border px-3 py-2 text-sm"
          required
        />
        <div className="relative flex items-center">
          <input
            type={verClaveCrear ? "text" : "password"}
            placeholder="Clave de acceso"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            className="w-full rounded border py-2 pl-3 pr-9 text-sm"
            required
          />
          <button
            type="button"
            onClick={() => setVerClaveCrear((v) => !v)}
            aria-label="Ver o esconder clave"
            className="absolute right-2 text-slate-500 hover:text-slate-800"
          >
            <EyeIcon open={verClaveCrear} />
          </button>
        </div>
        <select
          value={rol}
          onChange={(e) => setRol(e.target.value)}
          className="rounded border px-3 py-2 text-sm"
        >
          <option value="Administrador Cliente">Administrador Cliente</option>
          <option value="Médico">Médico</option>
          <option value="Asistente">Asistente</option>
        </select>
        <button
          type="submit"
          className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
        >
          + Crear Usuario
        </button>
      </form>

      {/* Actualizar clave con botón de ojo */}
      <form onSubmit={handleActualizarClave} className="flex flex-wrap items-center gap-2 border-t pt-3">
        <select
          value={usuarioSeleccionado}
          onChange={(e) => setUsuarioSeleccionado(e.target.value)}
          className="rounded border px-3 py-2 text-sm"
        >
          {usuarios.map((u) => (
            <option key={u.usuario} value={u.usuario}>
              {u.nombre} ({u.usuario})
            </option>
          ))}
        </select>
        <div className="relative flex items-center">
          <input
            type={verNuevaClave ? "text" : "password"}
            placeholder="Nueva clave de acceso"
            value={nuevaClave}
            onChange={(e) => setNuevaClave(e.target.value)}
            className="rounded border py-2 pl-3 pr-9 text-sm"
            required
          />
          <button
            type="button"
            onClick={() => setVerNuevaClave((v) => !v)}
            aria-label="Ver o esconder nueva clave"
            className="absolute right-2 text-slate-500 hover:text-slate-800"
          >
            <EyeIcon open={verNuevaClave} />
          </button>
        </div>
        <button
          type="submit"
          className="rounded border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800"
        >
          Actualizar Clave
        </button>
      </form>

      {/* Probar acceso directamente desde el panel */}
      <form onSubmit={handleProbarLogin} className="flex flex-wrap items-center gap-2 border-t pt-3">
        <input
          type="text"
          placeholder="Usuario a probar"
          value={usuarioPrueba}
          onChange={(e) => setUsuarioPrueba(e.target.value)}
          className="rounded border px-3 py-2 text-sm"
          required
        />
        <div className="relative flex items-center">
          <input
            type={verClavePrueba ? "text" : "password"}
            placeholder="Clave a probar"
            value={clavePrueba}
            onChange={(e) => setClavePrueba(e.target.value)}
            className="rounded border py-2 pl-3 pr-9 text-sm"
            required
          />
          <button
            type="button"
            onClick={() => setVerClavePrueba((v) => !v)}
            aria-label="Ver o esconder clave de prueba"
            className="absolute right-2 text-slate-500 hover:text-slate-800"
          >
            <EyeIcon open={verClavePrueba} />
          </button>
        </div>
        <button
          type="submit"
          className="rounded bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Probar Login
        </button>
      </form>

      {estadoPrueba && <p className="text-xs font-semibold text-blue-700">{estadoPrueba}</p>}
      {mensaje && <p className="text-xs font-medium text-emerald-700">{mensaje}</p>}
    </div>
  );
}
