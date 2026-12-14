"use client";

import React, { useState } from "react";

const LOGIN_URL = "https://crm-clinico-pediatria-iota.vercel.app/";

export default function OwnerCreateClientForm() {
  const [form, setForm] = useState({
    nombreClinica: "",
    emailAcceso: "",
    claveAcceso: "",
    spreadsheetId: "",
    modulo: "Módulo 3 - Clínica Multi-Médico",
    plan: "Activo",
    precio: "$45 / mes",
    estado: "Activo",
    fechaVencimiento: "",
    permisoCrearUsuarios: "Sí",
    notas: "",
  });

  const [loading, setLoading] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{
    idCliente: string;
    emailAcceso: string;
    claveAcceso: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessInfo(null);

    try {
      const res = await fetch("/api/owner/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "No se pudo crear el acceso del cliente.");
        return;
      }

      setSuccessInfo({
        idCliente: data.client.idCliente,
        emailAcceso: data.client.emailAcceso,
        claveAcceso: form.claveAcceso,
      });

      setForm((prev) => ({
        ...prev,
        nombreClinica: "",
        emailAcceso: "",
        claveAcceso: "",
        spreadsheetId: "",
        notas: "",
      }));
    } catch {
      setErrorMsg("Error de conexión al guardar las credenciales.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
      <div>
        <h3 className="text-base font-semibold text-slate-900">
          Crear usuario y contraseña para cliente
        </h3>
        <p className="text-xs text-slate-500">
          Registra las credenciales de acceso en Clientes_SaaS para el enlace{" "}
          <span className="font-medium text-slate-700">{LOGIN_URL}</span>.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nombre Clínica / Médico
            </label>
            <input
              type="text"
              name="nombreClinica"
              value={form.nombreClinica}
              onChange={handleChange}
              required
              placeholder="Ej. Clínica Infantil Valencia"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Correo de acceso (usuario)
            </label>
            <input
              type="email"
              name="emailAcceso"
              value={form.emailAcceso}
              onChange={handleChange}
              required
              placeholder="doctor@clinica.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Contraseña asignada
            </label>
            <input
              type="text"
              name="claveAcceso"
              value={form.claveAcceso}
              onChange={handleChange}
              required
              placeholder="Asigna una contraseña inicial"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Spreadsheet ID del cliente
            </label>
            <input
              type="text"
              name="spreadsheetId"
              value={form.spreadsheetId}
              onChange={handleChange}
              placeholder="ID de la hoja del cliente (opcional)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Módulo
            </label>
            <input
              type="text"
              name="modulo"
              value={form.modulo}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Estado
            </label>
            <select
              name="estado"
              value={form.estado}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="Activo">Activo</option>
              <option value="Suspendido">Suspendido</option>
              <option value="Vencido">Vencido</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Fecha de vencimiento
            </label>
            <input
              type="date"
              name="fechaVencimiento"
              value={form.fechaVencimiento}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Permiso crear usuarios
            </label>
            <select
              name="permisoCrearUsuarios"
              value={form.permisoCrearUsuarios}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="Sí">Sí</option>
              <option value="No">No</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Notas
          </label>
          <textarea
            name="notas"
            value={form.notas}
            onChange={handleChange}
            rows={2}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? "Creando acceso..." : "Guardar usuario y contraseña"}
        </button>
      </form>

      {errorMsg && (
        <p className="text-sm font-medium text-red-600">{errorMsg}</p>
      )}

      {successInfo && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 space-y-1">
          <p className="font-semibold">
            Acceso creado ({successInfo.idCliente}) — Listo para enviar al cliente:
          </p>
          <p>Enlace: {LOGIN_URL}</p>
          <p>Usuario / Correo: {successInfo.emailAcceso}</p>
          <p>Contraseña: {successInfo.claveAcceso}</p>
        </div>
      )}
    </div>
  );
}
