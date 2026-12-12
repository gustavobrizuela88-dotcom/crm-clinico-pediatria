"use client";

import React, { useState } from "react";

export type TipoOrdenClinica =
  | "Récipe Médico"
  | "Informe Médico"
  | "Orden de Laboratorio"
  | "Orden de Rx / Imagenología"
  | "Justificativo Médico";

export interface DatosOrdenPdf {
  tipoOrden: TipoOrdenClinica;
  centroClinico: string;
  medicoTratante: string;
  mppsOrColegio: string;
  paciente: string;
  edadOPeso: string;
  representante: string;
  cedulaRepresentante: string;
  fecha: string;
  diagnostico: string;
  detallePrincipal: string;
  posologiaOIndicaciones: string;
  observacionesAdicionales: string;
}

export function generarPdfOrdenProfesional(datos: DatosOrdenPdf) {
  const win = window.open("", "_blank", "width=850,height=720");
  if (!win) {
    window.print();
    return;
  }

  const etiquetaCuerpo =
    datos.tipoOrden === "Récipe Médico"
      ? "MEDICAMENTOS / INDICACIONES TERAPÉUTICAS"
      : datos.tipoOrden === "Informe Médico"
      ? "RESUMEN CLÍNICO E INFORME MÉDICO"
      : datos.tipoOrden === "Orden de Laboratorio"
      ? "EXÁMENES DE LABORATORIO SOLICITADOS"
      : datos.tipoOrden === "Orden de Rx / Imagenología"
      ? "ESTUDIOS DE IMAGENOLOGÍA / RX SOLICITADOS"
      : "JUSTIFICATIVO MÉDICO Y REPOSO / CONDICIÓN";

  const etiquetaDetalle =
    datos.tipoOrden === "Récipe Médico"
      ? "POSOLOGÍA, DOSIS, FRECUENCIA Y DURACIÓN"
      : "INDICACIONES, CONTROLES Y RECOMENDACIONES";

  win.document.write(`
    <!DOCTYPE html>
    <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>${datos.tipoOrden} - ${datos.paciente}</title>
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: "Segoe UI", Arial, sans-serif;
            margin: 0;
            padding: 28px;
            color: #0f172a;
            background: #ffffff;
          }
          .sheet {
            max-width: 780px;
            margin: 0 auto;
            border: 1.5px solid #cbd5e1;
            border-radius: 10px;
            padding: 24px 28px;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #2d3e50;
            padding-bottom: 14px;
            margin-bottom: 16px;
            gap: 16px;
          }
          .clinic-title {
            font-size: 19px;
            font-weight: 800;
            color: #2d3e50;
            margin: 0 0 4px 0;
          }
          .doc-badge {
            background: #ff7a59;
            color: #ffffff;
            font-weight: 700;
            font-size: 13px;
            padding: 6px 12px;
            border-radius: 6px;
            text-transform: uppercase;
            white-space: nowrap;
          }
          .meta-small {
            font-size: 12px;
            color: #475569;
            line-height: 1.45;
          }
          .patient-box {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px 18px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 12px 14px;
            font-size: 12.5px;
            margin-bottom: 16px;
          }
          .dx-box {
            border-left: 4px solid #2d3e50;
            background: #f1f5f9;
            padding: 10px 14px;
            font-size: 13px;
            margin-bottom: 16px;
          }
          .section {
            margin-bottom: 16px;
          }
          .section-title {
            font-size: 11.5px;
            font-weight: 700;
            letter-spacing: 0.04em;
            color: #2d3e50;
            margin-bottom: 6px;
            text-transform: uppercase;
          }
          .section-content {
            border: 1px solid #cbd5e1;
            border-radius: 8px;
            padding: 12px 14px;
            min-height: 95px;
            font-size: 13px;
            line-height: 1.55;
            white-space: pre-wrap;
          }
          .footer {
            margin-top: 32px;
            padding-top: 16px;
            border-top: 1px dashed #cbd5e1;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            font-size: 12px;
            color: #334155;
          }
          .sign-line {
            width: 260px;
            border-top: 1px solid #0f172a;
            padding-top: 6px;
            text-align: center;
          }
          @media print {
            body { padding: 0; }
            .sheet { border: none; padding: 12px; }
          }
        </style>
      </head>
      <body>
        <div class="sheet">
          <div class="header">
            <div>
              <h1 class="clinic-title">${datos.centroClinico || "Centro Clínico Pediátrico"}</h1>
              <div class="meta-small">
                <strong>Médico:</strong> ${datos.medicoTratante || "Pediatra tratante"}<br/>
                <strong>Registro / Identificación:</strong> ${datos.mppsOrColegio || "—"}<br/>
                <strong>Fecha de emisión:</strong> ${datos.fecha || "12/12/2026"}
              </div>
            </div>
            <div class="doc-badge">${datos.tipoOrden}</div>
          </div>

          <div class="patient-box">
            <div><strong>Paciente:</strong> ${datos.paciente || "—"}</div>
            <div><strong>Edad / Peso:</strong> ${datos.edadOPeso || "—"}</div>
            <div><strong>Representante:</strong> ${datos.representante || "—"}</div>
            <div><strong>C.I. Representante:</strong> ${datos.cedulaRepresentante || "—"}</div>
          </div>

          <div class="dx-box">
            <strong>Diagnóstico / Impresión Diagnóstica:</strong> ${datos.diagnostico || "—"}
          </div>

          <div class="section">
            <div class="section-title">${etiquetaCuerpo}</div>
            <div class="section-content">${datos.detallePrincipal || "—"}</div>
          </div>

          <div class="section">
            <div class="section-title">${etiquetaDetalle}</div>
            <div class="section-content">${datos.posologiaOIndicaciones || "—"}</div>
          </div>

          ${
            datos.observacionesAdicionales
              ? `<div class="section">
                  <div class="section-title">OBSERVACIONES ADICIONALES</div>
                  <div class="section-content" style="min-height: 55px;">${datos.observacionesAdicionales}</div>
                </div>`
              : ""
          }

          <div class="footer">
            <div class="meta-small">
              Documento generado en CRM Clínico Pediatría &amp; Puericultura.<br/>
              Use "Guardar como PDF" o "Imprimir" en el diálogo del navegador.
            </div>
            <div class="sign-line">
              ${datos.medicoTratante || "Firma y Sello Médico"}
            </div>
          </div>
        </div>
        <script>
          window.onload = function () {
            window.print();
          };
        </script>
      </body>
    </html>
  `);
  win.document.close();
}

export function CreadorOrdenPdfProfesional({
  centroInicial = "Centro Pediátrico Integral",
  medicoInicial = "Gustavo Brizuela",
  pacienteInicial = "",
  representanteInicial = "",
  diagnosticoInicial = "",
  defaultTipo = "Récipe Médico",
}: {
  centroInicial?: string;
  medicoInicial?: string;
  pacienteInicial?: string;
  representanteInicial?: string;
  diagnosticoInicial?: string;
  defaultTipo?: TipoOrdenClinica;
}) {
  const [tipoOrden, setTipoOrden] = useState<TipoOrdenClinica>(defaultTipo);
  const [centroClinico, setCentroClinico] = useState(centroInicial);
  const [medicoTratante, setMedicoTratante] = useState(medicoInicial);
  const [mppsOrColegio, setMppsOrColegio] = useState("");
  const [paciente, setPaciente] = useState(pacienteInicial);
  const [edadOPeso, setEdadOPeso] = useState("");
  const [representante, setRepresentante] = useState(representanteInicial);
  const [cedulaRepresentante, setCedulaRepresentante] = useState("");
  const [fecha, setFecha] = useState("12/12/2026");
  const [diagnostico, setDiagnostico] = useState(diagnosticoInicial);
  const [detallePrincipal, setDetallePrincipal] = useState("");
  const [posologiaOIndicaciones, setPosologiaOIndicaciones] = useState("");
  const [observacionesAdicionales, setObservacionesAdicionales] = useState("");

  const handleGenerar = (e: React.FormEvent) => {
    e.preventDefault();
    generarPdfOrdenProfesional({
      tipoOrden,
      centroClinico,
      medicoTratante,
      mppsOrColegio,
      paciente,
      edadOPeso,
      representante,
      cedulaRepresentante,
      fecha,
      diagnostico,
      detallePrincipal,
      posologiaOIndicaciones,
      observacionesAdicionales,
    });
  };

  return (
    <form
      onSubmit={handleGenerar}
      className="mt-4 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base font-bold text-[#33475b]">
            Generador de Órdenes y Documentos Médicos en PDF
          </h3>
          <p className="text-xs text-slate-500">
            Completa los campos de forma explícita y genera un PDF profesional listo para imprimir o guardar.
          </p>
        </div>

        <select
          value={tipoOrden}
          onChange={(e) => setTipoOrden(e.target.value as TipoOrdenClinica)}
          className="rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
        >
          <option value="Récipe Médico">Récipe Médico</option>
          <option value="Informe Médico">Informe Médico</option>
          <option value="Orden de Laboratorio">Orden de Laboratorio</option>
          <option value="Orden de Rx / Imagenología">Orden de Rx / Imagenología</option>
          <option value="Justificativo Médico">Justificativo Médico</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Centro / Consultorio
          </label>
          <input
            type="text"
            value={centroClinico}
            onChange={(e) => setCentroClinico(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
            required
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Médico / Responsable
          </label>
          <input
            type="text"
            value={medicoTratante}
            onChange={(e) => setMedicoTratante(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
            required
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            MPPS / Colegio / Identificación
          </label>
          <input
            type="text"
            value={mppsOrColegio}
            onChange={(e) => setMppsOrColegio(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Nombre del paciente
          </label>
          <input
            type="text"
            placeholder="Ej. Sofía Valentina Rojas"
            value={paciente}
            onChange={(e) => setPaciente(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
            required
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Edad / Peso
          </label>
          <input
            type="text"
            placeholder="Ej. 3 años · 14.5 kg"
            value={edadOPeso}
            onChange={(e) => setEdadOPeso(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Representante
          </label>
          <input
            type="text"
            placeholder="Madre / Padre / Tutor"
            value={representante}
            onChange={(e) => setRepresentante(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Fecha
          </label>
          <input
            type="text"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Diagnóstico / Motivo clínico
          </label>
          <input
            type="text"
            placeholder="Ej. J06.9 Rinofaringitis aguda / Control pediátrico"
            value={diagnostico}
            onChange={(e) => setDiagnostico(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
            required
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            C.I. del representante
          </label>
          <input
            type="text"
            placeholder="Ej. V-19.876.543"
            value={cedulaRepresentante}
            onChange={(e) => setCedulaRepresentante(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Contenido principal ({tipoOrden}: fármacos, informe, lab, Rx o justificativo)
          </label>
          <textarea
            rows={4}
            placeholder="Escribe aquí de forma explícita los medicamentos, exámenes solicitados, hallazgos del informe o justificativo..."
            value={detallePrincipal}
            onChange={(e) => setDetallePrincipal(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
            required
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Posología / Dosis / Indicaciones y control
          </label>
          <textarea
            rows={4}
            placeholder="Especifica dosis por kg o presentación, frecuencia, duración en días y signos de alarma o próxima cita..."
            value={posologiaOIndicaciones}
            onChange={(e) => setPosologiaOIndicaciones(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2"
            required
          />
        </div>
      </div>

      <div className="text-xs">
        <label className="block font-semibold text-slate-700 mb-1">
          Observaciones adicionales (opcional)
        </label>
        <input
          type="text"
          placeholder="Ej. Ayuno de 8 horas para laboratorio, llevar placa previa, reposo escolar..."
          value={observacionesAdicionales}
          onChange={(e) => setObservacionesAdicionales(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-3 py-2"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="rounded-md bg-[#ff7a59] px-4 py-2 text-xs font-bold text-white hover:opacity-95 transition"
        >
          Generar PDF Profesional ({tipoOrden})
        </button>
      </div>
    </form>
  );
}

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
    contacto: "Cliente Demo",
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
          centroInicial={clienteEnVista.nombreEntidad}
          medicoInicial={clienteEnVista.contacto}
          pacienteInicial=""
          representanteInicial=""
          diagnosticoInicial=""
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
