"use client";

import React, { useState } from "react";
import { CreadorOrdenPdfProfesional } from "./ClinicEnhancements";

export interface ModuloVenta {
  id: "esencial" | "clinico" | "policlinica";
  nombre: string;
  precioUsd: number;
  descripcion: string;
  modulosIncluidos: string[];
}

export interface ClienteComprador {
  id: string;
  contacto: string;
  tipoCliente: "Consultorio" | "Pediatra" | "Clínica";
  nombreEntidad: string;
  moduloId: "esencial" | "clinico" | "policlinica";
  explicacionVenta: string;
}

const CREADOR_CRM = "Gustavo Brizuela (Propietario y Creador del CRM)";
const TASA_BCV = 48.5;
const FECHA_BCV = "12/12/2026";

const MODULOS_INICIALES: ModuloVenta[] = [
  {
    id: "esencial",
    nombre: "Módulo Consultorio / Pediatra",
    precioUsd: 19,
    descripcion: "Para pediatra o consultorio que quiere digitalizar pacientes, agenda y consultas.",
    modulosIncluidos: [
      "Pacientes",
      "Agenda",
      "Consultas",
      "Farmacia y Órdenes",
    ],
  },
  {
    id: "clinico",
    nombre: "Módulo Clínico + Vacunación y Caja",
    precioUsd: 35,
    descripcion: "Para centros con esquema de vacunación, presupuestos y control de caja.",
    modulosIncluidos: [
      "Pacientes",
      "Agenda",
      "Consultas",
      "Vacunación",
      "Farmacia y Órdenes",
      "Presupuestos y Caja",
    ],
  },
  {
    id: "policlinica",
    nombre: "Módulo Clínica Completa",
    precioUsd: 59,
    descripcion: "Solución completa con inventario, médicos, CIE10 y configuración.",
    modulosIncluidos: [
      "Pacientes",
      "Agenda",
      "Consultas",
      "Vacunación",
      "Farmacia y Órdenes",
      "Presupuestos y Caja",
      "Inventario Vacunas e Insumos",
      "Médicos",
      "CIE10",
      "Configuracion",
    ],
  },
];

const CLIENTES_INICIALES: ClienteComprador[] = [
  {
    id: "CLI-1",
    contacto: "Dr. / Dra. Cliente Demo",
    tipoCliente: "Consultorio",
    nombreEntidad: "Consultorio Pediátrico Modelo",
    moduloId: "clinico",
    explicacionVenta:
      "Muestra cómo lleva pacientes, agenda, vacunas, caja y emisión de órdenes en PDF.",
  },
];

export function GestionClientesYModulosEditables() {
  const [modulos, setModulos] = useState<ModuloVenta[]>(MODULOS_INICIALES);
  const [clientes, setClientes] = useState<ClienteComprador[]>(CLIENTES_INICIALES);

  const [contacto, setContacto] = useState("");
  const [tipoCliente, setTipoCliente] = useState<"Consultorio" | "Pediatra" | "Clínica">(
    "Consultorio"
  );
  const [nombreEntidad, setNombreEntidad] = useState("");
  const [moduloId, setModuloId] = useState<"esencial" | "clinico" | "policlinica">(
    "clinico"
  );
  const [explicacionVenta, setExplicacionVenta] = useState("");

  const [clienteEnVista, setClienteEnVista] = useState<ClienteComprador | null>(null);
  const [moduloActualCliente, setModuloActualCliente] = useState<string>("Vista General");

  const cambiarPrecio = (
    id: "esencial" | "clinico" | "policlinica",
    valor: string
  ) => {
    const num = parseFloat(valor);
    setModulos((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, precioUsd: Number.isFinite(num) && num >= 0 ? num : 0 } : m
      )
    );
  };

  const handleCrearCliente = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombreEntidad.trim()) return;

    const nuevo: ClienteComprador = {
      id: `CLI-${clientes.length + 1}`,
      contacto: contacto.trim() || "Cliente por definir",
      tipoCliente,
      nombreEntidad: nombreEntidad.trim(),
      moduloId,
      explicacionVenta:
        explicacionVenta.trim() ||
        "Demostración en vivo del flujo clínico y administrativo del CRM.",
    };

    setClientes((prev) => [nuevo, ...prev]);
    setContacto("");
    setNombreEntidad("");
    setExplicacionVenta("");
  };

  if (clienteEnVista) {
    const moduloAsignado =
      modulos.find((m) => m.id === clienteEnVista.moduloId) || modulos[0];

    return (
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase text-[#ff7a59]">
              Módulo del Cliente · Modo Presentación de Venta
            </span>
            <h3 className="text-lg font-bold text-[#33475b] mt-0.5">
              {clienteEnVista.nombreEntidad} ({clienteEnVista.tipoCliente})
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Propietario del CRM: <strong>{CREADOR_CRM}</strong> · Plan:{" "}
              <strong>{moduloAsignado.nombre}</strong> (${moduloAsignado.precioUsd}/mes · Bs.{" "}
              {(moduloAsignado.precioUsd * TASA_BCV).toLocaleString("es-VE", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              a tasa BCV {TASA_BCV} del {FECHA_BCV})
            </p>
          </div>

          <button
            type="button"
            onClick={() => setClienteEnVista(null)}
            className="rounded-md bg-[#2d3e50] px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
          >
            ← Salir del módulo del cliente
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-600 mb-3">
            Selecciona un módulo incluido para explicarle al cliente cómo funciona:
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setModuloActualCliente("Vista General")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                moduloActualCliente === "Vista General"
                  ? "bg-[#ff7a59] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Vista General
            </button>

            {moduloAsignado.modulosIncluidos.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setModuloActualCliente(item)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                  moduloActualCliente === item
                    ? "bg-[#ff7a59] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-1.5">
            <p className="font-bold text-sm text-[#33475b]">
              Módulo en demostración: {moduloActualCliente}
            </p>
            <p>
              <strong>Cliente:</strong> {clienteEnVista.nombreEntidad} —{" "}
              {clienteEnVista.contacto}
            </p>
            <p>
              <strong>Guía para explicar al cliente:</strong> {clienteEnVista.explicacionVenta}
            </p>
          </div>
        </div>

        <CreadorOrdenPdfProfesional
          centroClinico={clienteEnVista.nombreEntidad}
          medicoTratante={clienteEnVista.contacto}
          paciente=""
          representante=""
          diagnostico=""
          defaultTipo="Récipe Médico"
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-bold text-[#33475b]">
              Módulos de Venta (Precios Editables)
            </h3>
            <p className="text-xs text-slate-500">
              {CREADOR_CRM} · Edita los precios en USD cuando quieras ofrecer el sistema.
            </p>
          </div>
          <span className="text-xs text-slate-500">
            BCV ({FECHA_BCV}): Bs. {TASA_BCV.toFixed(2)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {modulos.map((mod) => {
            const totalBs = mod.precioUsd * TASA_BCV;
            return (
              <div
                key={mod.id}
                className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 space-y-2.5"
              >
                <h4 className="font-bold text-sm text-[#33475b]">{mod.nombre}</h4>
                <p className="text-xs text-slate-600">{mod.descripcion}</p>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Precio USD/mes:
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={mod.precioUsd}
                    onChange={(e) => cambiarPrecio(mod.id, e.target.value)}
                    className="w-24 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-900"
                  />
                </div>

                <p className="text-xs font-semibold text-slate-600">
                  Equivalente: Bs.{" "}
                  {totalBs.toLocaleString("es-VE", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>

                <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1">
                  {mod.modulosIncluidos.map((inc) => (
                    <li key={inc}>{inc}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={handleCrearCliente}
        className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3"
      >
        <h3 className="text-base font-bold text-[#33475b]">
          Crear Cliente (Clínica / Consultorio / Pediatra)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
          <select
            value={tipoCliente}
            onChange={(e) =>
              setTipoCliente(e.target.value as "Consultorio" | "Pediatra" | "Clínica")
            }
            className="rounded-md border border-slate-300 px-3 py-2 bg-white"
          >
            <option value="Consultorio">Consultorio</option>
            <option value="Pediatra">Pediatra</option>
            <option value="Clínica">Clínica</option>
          </select>

          <input
            type="text"
            placeholder="Nombre de la clínica o consultorio"
            value={nombreEntidad}
            onChange={(e) => setNombreEntidad(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2"
            required
          />

          <input
            type="text"
            placeholder="Médico o contacto"
            value={contacto}
            onChange={(e) => setContacto(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2"
          />

          <select
            value={moduloId}
            onChange={(e) =>
              setModuloId(e.target.value as "esencial" | "clinico" | "policlinica")
            }
            className="rounded-md border border-slate-300 px-3 py-2 bg-white"
          >
            {modulos.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre} (${m.precioUsd}/mes)
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Qué destacar al ofrecerle el CRM"
            value={explicacionVenta}
            onChange={(e) => setExplicacionVenta(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-md bg-[#2d3e50] px-4 py-2 text-xs font-bold text-white hover:opacity-95"
          >
            Crear Cliente
          </button>
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3">
        <h3 className="text-base font-bold text-[#33475b]">
          Clientes Creados ({clientes.length})
        </h3>
        <div className="space-y-2.5">
          {clientes.map((cli) => {
            const mod = modulos.find((m) => m.id === cli.moduloId) || modulos[0];
            return (
              <div
                key={cli.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-sm text-[#33475b]">
                    {cli.nombreEntidad} · {cli.tipoCliente} ({cli.contacto})
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    Módulo: <strong>{mod.nombre}</strong> (${mod.precioUsd}/mes) ·{" "}
                    {cli.explicacionVenta}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setClienteEnVista(cli);
                    setModuloActualCliente("Vista General");
                  }}
                  className="rounded-md bg-[#ff7a59] px-3.5 py-2 text-xs font-bold text-white hover:opacity-95"
                >
                  Entrar al módulo del cliente
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
