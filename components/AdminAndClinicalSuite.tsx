"use client";

import React, { useState } from "react";

export type TemaClave = "zafiro" | "esmeralda" | "indigo" | "oscuro";

export interface TemaVisual {
  id: TemaClave;
  nombre: string;
  accentHex: string;
  pageBgClass: string;
  cardClass: string;
  textPrimaryClass: string;
  textMutedClass: string;
  subtleBoxClass: string;
  isDark: boolean;
}

export const TEMAS_DISPONIBLES: Record<TemaClave, TemaVisual> = {
  zafiro: {
    id: "zafiro",
    nombre: "Zafiro Clínico",
    accentHex: "#0284c7",
    pageBgClass: "bg-slate-100 text-slate-900",
    cardClass: "bg-white border-slate-200 text-slate-900",
    textPrimaryClass: "text-slate-900",
    textMutedClass: "text-slate-500",
    subtleBoxClass: "bg-slate-50 border-slate-200",
    isDark: false,
  },
  esmeralda: {
    id: "esmeralda",
    nombre: "Esmeralda Médico",
    accentHex: "#059669",
    pageBgClass: "bg-emerald-50/50 text-slate-900",
    cardClass: "bg-white border-emerald-200/70 text-slate-900",
    textPrimaryClass: "text-slate-900",
    textMutedClass: "text-slate-600",
    subtleBoxClass: "bg-emerald-50/60 border-emerald-200/70",
    isDark: false,
  },
  indigo: {
    id: "indigo",
    nombre: "Índigo Corporativo",
    accentHex: "#4f46e5",
    pageBgClass: "bg-indigo-50/40 text-slate-900",
    cardClass: "bg-white border-indigo-200/70 text-slate-900",
    textPrimaryClass: "text-slate-900",
    textMutedClass: "text-slate-600",
    subtleBoxClass: "bg-indigo-50/50 border-indigo-200/70",
    isDark: false,
  },
  oscuro: {
    id: "oscuro",
    nombre: "Oscuro Ejecutivo",
    accentHex: "#38bdf8",
    pageBgClass: "bg-slate-950 text-slate-100",
    cardClass: "bg-slate-900 border-slate-800 text-slate-100",
    textPrimaryClass: "text-white",
    textMutedClass: "text-slate-400",
    subtleBoxClass: "bg-slate-800/70 border-slate-700",
    isDark: true,
  },
};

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
            border-bottom: 2px solid #0f172a;
            padding-bottom: 14px;
            margin-bottom: 16px;
            gap: 16px;
          }
          .clinic-title {
            font-size: 19px;
            font-weight: 800;
            color: #0f172a;
            margin: 0 0 4px 0;
          }
          .doc-badge {
            background: #0f172a;
            color: #ffffff;
            font-weight: 700;
            font-size: 12px;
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
            border-left: 4px solid #0284c7;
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
            color: #0f172a;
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
  tema = TEMAS_DISPONIBLES.zafiro,
}: {
  centroInicial?: string;
  medicoInicial?: string;
  pacienteInicial?: string;
  representanteInicial?: string;
  diagnosticoInicial?: string;
  defaultTipo?: TipoOrdenClinica;
  tema?: TemaVisual;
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

  const inputClass = tema.isDark
    ? "w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-white placeholder-slate-400"
    : "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400";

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
      className={`mt-5 border rounded-xl p-5 shadow-xs space-y-4 ${tema.cardClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-3">
        <div>
          <h3 className={`text-base font-bold ${tema.textPrimaryClass}`}>
            Generador de Órdenes y Documentos Médicos en PDF
          </h3>
          <p className={`text-xs ${tema.textMutedClass}`}>
            Récipe, informe, laboratorio, Rx o justificativo con formato profesional listo para PDF.
          </p>
        </div>

        <select
          value={tipoOrden}
          onChange={(e) => setTipoOrden(e.target.value as TipoOrdenClinica)}
          className={`rounded-md border px-3 py-2 text-xs font-semibold ${
            tema.isDark
              ? "border-slate-700 bg-slate-800 text-white"
              : "border-slate-300 bg-slate-50 text-slate-800"
          }`}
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
          <label className="block font-semibold mb-1">Centro / Consultorio</label>
          <input
            type="text"
            value={centroClinico}
            onChange={(e) => setCentroClinico(e.target.value)}
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Médico / Responsable</label>
          <input
            type="text"
            value={medicoTratante}
            onChange={(e) => setMedicoTratante(e.target.value)}
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">MPPS / Colegio / Identificación</label>
          <input
            type="text"
            value={mppsOrColegio}
            onChange={(e) => setMppsOrColegio(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <div>
          <label className="block font-semibold mb-1">Nombre del paciente</label>
          <input
            type="text"
            placeholder="Ej. Sofía Valentina Rojas"
            value={paciente}
            onChange={(e) => setPaciente(e.target.value)}
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Edad / Peso</label>
          <input
            type="text"
            placeholder="Ej. 3 años · 14.5 kg"
            value={edadOPeso}
            onChange={(e) => setEdadOPeso(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Representante</label>
          <input
            type="text"
            placeholder="Madre / Padre / Tutor"
            value={representante}
            onChange={(e) => setRepresentante(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">Fecha</label>
          <input
            type="text"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block font-semibold mb-1">Diagnóstico / Motivo clínico</label>
          <input
            type="text"
            placeholder="Ej. J06.9 Rinofaringitis aguda / Control pediátrico"
            value={diagnostico}
            onChange={(e) => setDiagnostico(e.target.value)}
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">C.I. del representante</label>
          <input
            type="text"
            placeholder="Ej. V-19.876.543"
            value={cedulaRepresentante}
            onChange={(e) => setCedulaRepresentante(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block font-semibold mb-1">
            Contenido principal ({tipoOrden}: fármacos, informe, lab, Rx o justificativo)
          </label>
          <textarea
            rows={4}
            placeholder="Escribe de forma explícita los medicamentos, exámenes solicitados, hallazgos del informe o justificativo..."
            value={detallePrincipal}
            onChange={(e) => setDetallePrincipal(e.target.value)}
            className={inputClass}
            required
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">
            Posología / Dosis / Indicaciones y control
          </label>
          <textarea
            rows={4}
            placeholder="Especifica dosis, frecuencia, duración en días y signos de alarma o próxima cita..."
            value={posologiaOIndicaciones}
            onChange={(e) => setPosologiaOIndicaciones(e.target.value)}
            className={inputClass}
            required
          />
        </div>
      </div>

      <div className="text-xs">
        <label className="block font-semibold mb-1">Observaciones adicionales (opcional)</label>
        <input
          type="text"
          placeholder="Ej. Ayuno de 8 horas para laboratorio, llevar estudio previo, reposo..."
          value={observacionesAdicionales}
          onChange={(e) => setObservacionesAdicionales(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          style={{ backgroundColor: tema.accentHex }}
          className="rounded-lg px-4 py-2 text-xs font-bold text-white hover:opacity-95 transition"
        >
          Generar PDF Profesional ({tipoOrden})
        </button>
      </div>
    </form>
  );
}

export interface PlanSaaS {
  id: "basico" | "pro" | "multiconsultorio";
  nombre: string;
  precioUsd: number;
  limiteUsuarios: number;
  descripcion: string;
  modulosHabilitados: string[];
}

export interface TenantCliente {
  id: string;
  nombreEntidad: string;
  tipoEntidad: "Consultorio" | "Pediatra" | "Clínica";
  responsable: string;
  correoAcceso: string;
  spreadsheetId: string;
  planId: "basico" | "pro" | "multiconsultorio";
  estadoCuenta: "Activo" | "Prueba" | "Suspendido";
  vencimiento: string;
  permiteSubUsuarios: boolean;
  ultimoAcceso: string;
  saludConexion: "Saludable" | "Revisar";
  ultimoError: string;
  resumenDemo: string;
}

export interface PagoSuscripcion {
  id: string;
  clienteNombre: string;
  fechaPago: string;
  montoUsd: number;
  metodo: string;
  estado: "Pagado" | "Pendiente";
}

const PLANES_INICIALES: PlanSaaS[] = [
  {
    id: "basico",
    nombre: "Básico",
    precioUsd: 19,
    limiteUsuarios: 2,
    descripcion: "Consultorio o pediatra individual con expediente, agenda y órdenes PDF.",
    modulosHabilitados: ["Pacientes", "Agenda", "Consultas", "Farmacia y Órdenes"],
  },
  {
    id: "pro",
    nombre: "Pro",
    precioUsd: 35,
    limiteUsuarios: 6,
    descripcion: "Control de vacunación, presupuestos y caja con conversión BCV.",
    modulosHabilitados: [
      "Pacientes",
      "Agenda",
      "Consultas",
      "Vacunación",
      "Farmacia y Órdenes",
      "Presupuestos y Caja",
    ],
  },
  {
    id: "multiconsultorio",
    nombre: "Multi-consultorio",
    precioUsd: 59,
    limiteUsuarios: 20,
    descripcion: "Clínicas y centros con inventario, médicos, CIE10 y configuración completa.",
    modulosHabilitados: [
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

const TENANTS_INICIALES: TenantCliente[] = [
  {
    id: "TNT-01",
    nombreEntidad: "Clínica Pediátrica Central",
    tipoEntidad: "Clínica",
    responsable: "Dirección Médica",
    correoAcceso: "admin@clinicapediatrica.com",
    spreadsheetId: "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0",
    planId: "multiconsultorio",
    estadoCuenta: "Activo",
    vencimiento: "12/01/2027",
    permiteSubUsuarios: true,
    ultimoAcceso: "12/12/2026 13:40",
    saludConexion: "Saludable",
    ultimoError: "Sin incidencias registradas",
    resumenDemo:
      "Operación multi-médico con inventario de vacunas, caja, CIE10 y generación de PDFs.",
  },
  {
    id: "TNT-02",
    nombreEntidad: "Consultorio Pediátrico Norte",
    tipoEntidad: "Consultorio",
    responsable: "Coordinación Consultorio",
    correoAcceso: "consultorio.norte@correo.com",
    spreadsheetId: "HOJA_DEMO_CONSULTORIO_NORTE",
    planId: "pro",
    estadoCuenta: "Prueba",
    vencimiento: "22/12/2026",
    permiteSubUsuarios: false,
    ultimoAcceso: "11/12/2026 17:15",
    saludConexion: "Saludable",
    ultimoError: "Sin incidencias registradas",
    resumenDemo:
      "Demostración enfocada en pacientes, agenda, vacunación, caja y emisión de récipes.",
  },
];

const PAGOS_INICIALES: PagoSuscripcion[] = [
  {
    id: "PAY-101",
    clienteNombre: "Clínica Pediátrica Central",
    fechaPago: "12/12/2026",
    montoUsd: 59,
    metodo: "Transferencia / Zelle",
    estado: "Pagado",
  },
  {
    id: "PAY-102",
    clienteNombre: "Consultorio Pediátrico Norte",
    fechaPago: "22/12/2026",
    montoUsd: 35,
    metodo: "Pago Móvil / Bs.",
    estado: "Pendiente",
  },
];

export function GestionClientesYModulosEditables({
  tema = TEMAS_DISPONIBLES.zafiro,
  onSelectTema,
}: {
  tema?: TemaVisual;
  onSelectTema?: (id: TemaClave) => void;
}) {
  const [seccionOwner, setSeccionOwner] = useState<
    "tenants" | "facturacion" | "seguridad" | "configuracion"
  >("tenants");

  const [planes, setPlanes] = useState<PlanSaaS[]>(PLANES_INICIALES);
  const [tenants, setTenants] = useState<TenantCliente[]>(TENANTS_INICIALES);
  const [pagos, setPagos] = useState<PagoSuscripcion[]>(PAGOS_INICIALES);
  const [busqueda, setBusqueda] = useState("");

  // Formulario nuevo tenant
  const [nombreEntidad, setNombreEntidad] = useState("");
  const [tipoEntidad, setTipoEntidad] = useState<"Consultorio" | "Pediatra" | "Clínica">(
    "Consultorio"
  );
  const [responsable, setResponsable] = useState("");
  const [correoAcceso, setCorreoAcceso] = useState("");
  const [spreadsheetId, setSpreadsheetId] = useState("");
  const [planId, setPlanId] = useState<"basico" | "pro" | "multiconsultorio">("pro");
  const [estadoCuenta, setEstadoCuenta] = useState<"Activo" | "Prueba" | "Suspendido">(
    "Activo"
  );
  const [resumenDemo, setResumenDemo] = useState("");

  // Configuración global del propietario
  const [tasaBcv, setTasaBcv] = useState<number>(48.5);
  const [fechaBcv, setFechaBcv] = useState<string>("12/12/2026");
  const [plantillaMaestraId, setPlantillaMaestraId] = useState<string>(
    "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0"
  );
  const [avisoMantenimiento, setAvisoMantenimiento] = useState<string>(
    "Operación normal del CRM. Sin mantenimientos programados."
  );
  const [marcaProveedor, setMarcaProveedor] = useState<string>(
    "Gustavo Brizuela · Plataforma CRM Clínico"
  );
  const [mensajeSoporte, setMensajeSoporte] = useState<string>("");

  // Demo de módulo del cliente
  const [tenantDemo, setTenantDemo] = useState<TenantCliente | null>(null);
  const [moduloDemoActivo, setModuloDemoActivo] = useState<string>("Vista General");

  const inputClass = tema.isDark
    ? "w-full rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white placeholder-slate-400"
    : "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400";

  const actualizarPrecioPlan = (
    id: "basico" | "pro" | "multiconsultorio",
    valor: string
  ) => {
    const num = parseFloat(valor);
    setPlanes((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, precioUsd: Number.isFinite(num) && num >= 0 ? num : 0 } : p
      )
    );
  };

  const handleAltaTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombreEntidad.trim()) return;

    const nuevo: TenantCliente = {
      id: `TNT-0${tenants.length + 1}`,
      nombreEntidad: nombreEntidad.trim(),
      tipoEntidad,
      responsable: responsable.trim() || "Responsable asignado",
      correoAcceso: correoAcceso.trim() || "acceso@cliente.com",
      spreadsheetId: spreadsheetId.trim() || plantillaMaestraId,
      planId,
      estadoCuenta,
      vencimiento: "12/01/2027",
      permiteSubUsuarios: planId === "multiconsultorio",
      ultimoAcceso: `${fechaBcv} · Creado`,
      saludConexion: "Saludable",
      ultimoError: "Sin incidencias registradas",
      resumenDemo:
        resumenDemo.trim() ||
        "Flujo clínico, control de registros y emisión de órdenes en PDF.",
    };

    setTenants((prev) => [nuevo, ...prev]);
    const planSel = planes.find((p) => p.id === planId) || planes[0];
    setPagos((prev) => [
      {
        id: `PAY-${100 + prev.length + 1}`,
        clienteNombre: nuevo.nombreEntidad,
        fechaPago: fechaBcv,
        montoUsd: planSel.precioUsd,
        metodo: "Por confirmar",
        estado: estadoCuenta === "Activo" ? "Pagado" : "Pendiente",
      },
      ...prev,
    ]);

    setNombreEntidad("");
    setResponsable("");
    setCorreoAcceso("");
    setSpreadsheetId("");
    setResumenDemo("");
  };

  const cambiarEstadoTenant = (
    id: string,
    nuevoEstado: "Activo" | "Prueba" | "Suspendido"
  ) => {
    setTenants((prev) =>
      prev.map((t) => (t.id === id ? { ...t, estadoCuenta: nuevoEstado } : t))
    );
  };

  const cambiarPlanTenant = (
    id: string,
    nuevoPlan: "basico" | "pro" | "multiconsultorio"
  ) => {
    setTenants((prev) =>
      prev.map((t) => (t.id === id ? { ...t, planId: nuevoPlan } : t))
    );
  };

  const toggleSubUsuarios = (id: string) => {
    setTenants((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, permiteSubUsuarios: !t.permiteSubUsuarios } : t
      )
    );
  };

  const extenderVencimiento30Dias = (id: string) => {
    setTenants((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              estadoCuenta: "Activo",
              vencimiento: "11/02/2027 (+30d)",
            }
          : t
      )
    );
    setMensajeSoporte("Vencimiento extendido (+30 días) y cuenta marcada como Activa.");
  };

  const tenantsFiltrados = tenants.filter((t) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return true;
    return (
      t.nombreEntidad.toLowerCase().includes(q) ||
      t.responsable.toLowerCase().includes(q) ||
      t.correoAcceso.toLowerCase().includes(q) ||
      t.spreadsheetId.toLowerCase().includes(q)
    );
  });

  // Métricas SaaS calculadas
  const activosCount = tenants.filter((t) => t.estadoCuenta === "Activo").length;
  const suspendidosCount = tenants.filter((t) => t.estadoCuenta === "Suspendido").length;
  const mrrUsd = tenants
    .filter((t) => t.estadoCuenta !== "Suspendido")
    .reduce((acc, t) => {
      const p = planes.find((pl) => pl.id === t.planId) || planes[0];
      return acc + p.precioUsd;
    }, 0);
  const pagosPendientesUsd = pagos
    .filter((pg) => pg.estado === "Pendiente")
    .reduce((acc, pg) => acc + pg.montoUsd, 0);
  const tasaRenovacion =
    tenants.length > 0
      ? Math.round(((tenants.length - suspendidosCount) / tenants.length) * 100)
      : 100;

  if (tenantDemo) {
    const planAsignado =
      planes.find((p) => p.id === tenantDemo.planId) || planes[0];

    return (
      <div className="space-y-5">
        <div className={`border rounded-xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4 ${tema.cardClass}`}>
          <div>
            <span
              style={{ color: tema.accentHex }}
              className="text-xs font-bold uppercase tracking-wider"
            >
              Demostración de Cuenta Cliente · {tenantDemo.id}
            </span>
            <h3 className={`text-lg font-bold mt-0.5 ${tema.textPrimaryClass}`}>
              {tenantDemo.nombreEntidad} ({tenantDemo.tipoEntidad})
            </h3>
            <p className={`text-xs mt-1 ${tema.textMutedClass}`}>
              Responsable: <strong>{tenantDemo.responsable}</strong> · Plan:{" "}
              <strong>{planAsignado.nombre}</strong> (${planAsignado.precioUsd}/mes · Bs.{" "}
              {(planAsignado.precioUsd * tasaBcv).toLocaleString("es-VE", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              · BCV {tasaBcv.toFixed(2)} al {fechaBcv}) · Límite usuarios:{" "}
              {planAsignado.limiteUsuarios}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setTenantDemo(null)}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
          >
            ← Volver al Panel del Propietario
          </button>
        </div>

        <div className={`border rounded-xl p-5 shadow-xs space-y-4 ${tema.cardClass}`}>
          <p className={`text-xs font-semibold ${tema.textMutedClass}`}>
            Módulos habilitados en este plan para explicar su funcionamiento al cliente:
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setModuloDemoActivo("Vista General")}
              style={
                moduloDemoActivo === "Vista General"
                  ? { backgroundColor: tema.accentHex }
                  : undefined
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                moduloDemoActivo === "Vista General"
                  ? "text-white"
                  : tema.isDark
                  ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              Vista General
            </button>

            {planAsignado.modulosHabilitados.map((mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => setModuloDemoActivo(mod)}
                style={
                  moduloDemoActivo === mod ? { backgroundColor: tema.accentHex } : undefined
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  moduloDemoActivo === mod
                    ? "text-white"
                    : tema.isDark
                    ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {mod}
              </button>
            ))}
          </div>

          <div className={`border rounded-lg p-4 text-xs space-y-1.5 ${tema.subtleBoxClass}`}>
            <p className={`font-bold text-sm ${tema.textPrimaryClass}`}>
              Módulo en demo: {moduloDemoActivo}
            </p>
            <p>
              <strong>Spreadsheet vinculada:</strong> {tenantDemo.spreadsheetId}
            </p>
            <p>
              <strong>Enfoque comercial:</strong> {tenantDemo.resumenDemo}
            </p>
          </div>
        </div>

        <CreadorOrdenPdfProfesional
          centroInicial={tenantDemo.nombreEntidad}
          medicoInicial={tenantDemo.responsable}
          defaultTipo="Récipe Médico"
          tema={tema}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Barra superior exclusiva de controles del Propietario SaaS */}
      <div className={`border rounded-xl p-4 shadow-xs ${tema.cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className={`text-xs font-bold uppercase tracking-wider ${tema.textMutedClass}`}>
              {marcaProveedor}
            </p>
            <h3 className={`text-base font-bold ${tema.textPrimaryClass}`}>
              Control del Propietario del CRM
            </h3>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "tenants", label: "1. Clientes y Suscripciones" },
                { id: "facturacion", label: "2. Facturación y Métricas SaaS" },
                { id: "seguridad", label: "3. Seguridad, Accesos y Soporte" },
                { id: "configuracion", label: "4. Configuración Global y Apariencia" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSeccionOwner(tab.id)}
                style={
                  seccionOwner === tab.id ? { backgroundColor: tema.accentHex } : undefined
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  seccionOwner === tab.id
                    ? "text-white"
                    : tema.isDark
                    ? "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {mensajeSoporte && (
          <div className="mt-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-xs font-medium">
            {mensajeSoporte}
          </div>
        )}
      </div>

      {/* 1. GESTIÓN DE CLIENTES Y SUSCRIPCIONES (TENANTS) + PRECIOS EDITABLES */}
      {seccionOwner === "tenants" && (
        <div className="space-y-5">
          {/* Precios editables por plan */}
          <div className={`border rounded-xl p-5 shadow-xs ${tema.cardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h4 className={`text-sm font-bold ${tema.textPrimaryClass}`}>
                  Planes, Límites y Precios Editables
                </h4>
                <p className={`text-xs ${tema.textMutedClass}`}>
                  Edita el precio en USD de cada plan y asigna límites de usuarios y módulos.
                </p>
              </div>
              <span className={`text-xs font-medium ${tema.textMutedClass}`}>
                BCV ({fechaBcv}): Bs. {tasaBcv.toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {planes.map((plan) => (
                <div
                  key={plan.id}
                  className={`border rounded-xl p-4 space-y-2.5 ${tema.subtleBoxClass}`}
                >
                  <div className="flex items-center justify-between">
                    <h5 className={`font-bold text-sm ${tema.textPrimaryClass}`}>
                      Plan {plan.nombre}
                    </h5>
                    <span className={`text-xs ${tema.textMutedClass}`}>
                      Hasta {plan.limiteUsuarios} usuarios
                    </span>
                  </div>
                  <p className={`text-xs ${tema.textMutedClass}`}>{plan.descripcion}</p>

                  <div className="flex items-center gap-2 pt-1">
                    <label className="text-xs font-semibold">USD/mes:</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={plan.precioUsd}
                      onChange={(e) => actualizarPrecioPlan(plan.id, e.target.value)}
                      className={`w-24 rounded-md border px-2.5 py-1 text-xs font-bold ${
                        tema.isDark
                          ? "border-slate-600 bg-slate-900 text-white"
                          : "border-slate-300 bg-white text-slate-900"
                      }`}
                    />
                    <span className={`text-xs font-semibold ${tema.textMutedClass}`}>
                      · Bs.{" "}
                      {(plan.precioUsd * tasaBcv).toLocaleString("es-VE", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>

                  <p className={`text-[11px] pt-1 ${tema.textMutedClass}`}>
                    <strong>Módulos:</strong> {plan.modulosHabilitados.join(" · ")}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Alta de cliente / tenant */}
          <form
            onSubmit={handleAltaTenant}
            className={`border rounded-xl p-5 shadow-xs space-y-3 ${tema.cardClass}`}
          >
            <h4 className={`text-sm font-bold ${tema.textPrimaryClass}`}>
              Alta de Cuenta / Clínica (Tenant)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <select
                value={tipoEntidad}
                onChange={(e) =>
                  setTipoEntidad(
                    e.target.value as "Consultorio" | "Pediatra" | "Clínica"
                  )
                }
                className={inputClass}
              >
                <option value="Consultorio">Consultorio</option>
                <option value="Pediatra">Pediatra</option>
                <option value="Clínica">Clínica</option>
              </select>

              <input
                type="text"
                placeholder="Nombre de clínica o consultorio"
                value={nombreEntidad}
                onChange={(e) => setNombreEntidad(e.target.value)}
                className={inputClass}
                required
              />

              <input
                type="text"
                placeholder="Responsable"
                value={responsable}
                onChange={(e) => setResponsable(e.target.value)}
                className={inputClass}
              />

              <input
                type="email"
                placeholder="Correo de acceso"
                value={correoAcceso}
                onChange={(e) => setCorreoAcceso(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                placeholder="Spreadsheet ID vinculado"
                value={spreadsheetId}
                onChange={(e) => setSpreadsheetId(e.target.value)}
                className={inputClass}
              />

              <select
                value={planId}
                onChange={(e) =>
                  setPlanId(
                    e.target.value as "basico" | "pro" | "multiconsultorio"
                  )
                }
                className={inputClass}
              >
                {planes.map((p) => (
                  <option key={p.id} value={p.id}>
                    Plan {p.nombre} (${p.precioUsd}/mes)
                  </option>
                ))}
              </select>

              <select
                value={estadoCuenta}
                onChange={(e) =>
                  setEstadoCuenta(
                    e.target.value as "Activo" | "Prueba" | "Suspendido"
                  )
                }
                className={inputClass}
              >
                <option value="Activo">Activo</option>
                <option value="Prueba">Período de prueba</option>
                <option value="Suspendido">Suspendido (falta de pago)</option>
              </select>

              <input
                type="text"
                placeholder="Nota para demostración al cliente"
                value={resumenDemo}
                onChange={(e) => setResumenDemo(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                style={{ backgroundColor: tema.accentHex }}
                className="rounded-lg px-4 py-2 text-xs font-bold text-white hover:opacity-95 transition"
              >
                Registrar Cliente
              </button>
            </div>
          </form>

          {/* Directorio y control de estado de tenants */}
          <div className={`border rounded-xl p-5 shadow-xs space-y-3 ${tema.cardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className={`text-sm font-bold ${tema.textPrimaryClass}`}>
                Directorio de Cuentas / Clínicas ({tenantsFiltrados.length})
              </h4>
              <input
                type="text"
                placeholder="Buscar por clínica, responsable, correo o Spreadsheet ID..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className={`w-full md:w-80 rounded-md border px-3 py-1.5 text-xs ${
                  tema.isDark
                    ? "border-slate-700 bg-slate-800 text-white"
                    : "border-slate-300 bg-white text-slate-900"
                }`}
              />
            </div>

            <div className="space-y-3">
              {tenantsFiltrados.map((t) => {
                const planActual =
                  planes.find((p) => p.id === t.planId) || planes[0];
                return (
                  <div
                    key={t.id}
                    className={`border rounded-xl p-4 text-xs flex flex-wrap items-center justify-between gap-4 ${tema.subtleBoxClass}`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`font-bold text-sm ${tema.textPrimaryClass}`}>
                          {t.nombreEntidad}
                        </span>
                        <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold bg-slate-200/80 text-slate-800">
                          {t.tipoEntidad} · {t.estadoCuenta}
                        </span>
                        <span className={`text-[11px] ${tema.textMutedClass}`}>
                          Vence: {t.vencimiento}
                        </span>
                      </div>
                      <p className={tema.textMutedClass}>
                        Responsable: <strong>{t.responsable}</strong> · Correo:{" "}
                        {t.correoAcceso} · Límite: {planActual.limiteUsuarios} usuarios
                      </p>
                      <p className={`font-mono text-[11px] ${tema.textMutedClass}`}>
                        Spreadsheet ID: {t.spreadsheetId}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={t.planId}
                        onChange={(e) =>
                          cambiarPlanTenant(
                            t.id,
                            e.target.value as "basico" | "pro" | "multiconsultorio"
                          )
                        }
                        className={`rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                          tema.isDark
                            ? "border-slate-700 bg-slate-900 text-white"
                            : "border-slate-300 bg-white text-slate-900"
                        }`}
                      >
                        {planes.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre} (${p.precioUsd})
                          </option>
                        ))}
                      </select>

                      <select
                        value={t.estadoCuenta}
                        onChange={(e) =>
                          cambiarEstadoTenant(
                            t.id,
                            e.target.value as "Activo" | "Prueba" | "Suspendido"
                          )
                        }
                        className={`rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                          tema.isDark
                            ? "border-slate-700 bg-slate-900 text-white"
                            : "border-slate-300 bg-white text-slate-900"
                        }`}
                      >
                        <option value="Activo">Activo</option>
                        <option value="Prueba">Prueba</option>
                        <option value="Suspendido">Suspendido</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setTenantDemo(t);
                          setModuloDemoActivo("Vista General");
                        }}
                        style={{ backgroundColor: tema.accentHex }}
                        className="rounded-lg px-3 py-1.5 text-xs font-bold text-white hover:opacity-95 transition"
                      >
                        Entrar al módulo del cliente
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 2. FACTURACIÓN Y MÉTRICAS SAAS */}
      {seccionOwner === "facturacion" && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className={`border rounded-xl p-4 shadow-xs ${tema.cardClass}`}>
              <p className={`text-xs font-semibold ${tema.textMutedClass}`}>MRR Estimado</p>
              <p className={`text-2xl font-extrabold mt-1 ${tema.textPrimaryClass}`}>
                ${mrrUsd.toFixed(2)}
              </p>
              <p className={`text-xs mt-1 ${tema.textMutedClass}`}>
                Bs.{" "}
                {(mrrUsd * tasaBcv).toLocaleString("es-VE", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>

            <div className={`border rounded-xl p-4 shadow-xs ${tema.cardClass}`}>
              <p className={`text-xs font-semibold ${tema.textMutedClass}`}>
                Activos vs. Suspendidos
              </p>
              <p className={`text-2xl font-extrabold mt-1 ${tema.textPrimaryClass}`}>
                {activosCount} / {suspendidosCount}
              </p>
              <p className={`text-xs mt-1 ${tema.textMutedClass}`}>
                Total cuentas: {tenants.length}
              </p>
            </div>

            <div className={`border rounded-xl p-4 shadow-xs ${tema.cardClass}`}>
              <p className={`text-xs font-semibold ${tema.textMutedClass}`}>
                Tasa de Renovación
              </p>
              <p className={`text-2xl font-extrabold mt-1 ${tema.textPrimaryClass}`}>
                {tasaRenovacion}%
              </p>
              <p className={`text-xs mt-1 ${tema.textMutedClass}`}>Retención de clientes</p>
            </div>

            <div className={`border rounded-xl p-4 shadow-xs ${tema.cardClass}`}>
              <p className={`text-xs font-semibold ${tema.textMutedClass}`}>
                Pagos Pendientes del Mes
              </p>
              <p className={`text-2xl font-extrabold mt-1 ${tema.textPrimaryClass}`}>
                ${pagosPendientesUsd.toFixed(2)}
              </p>
              <p className={`text-xs mt-1 ${tema.textMutedClass}`}>Por cobrar / renovar</p>
            </div>
          </div>

          <div className={`border rounded-xl p-5 shadow-xs space-y-3 ${tema.cardClass}`}>
            <h4 className={`text-sm font-bold ${tema.textPrimaryClass}`}>
              Historial de Pagos y Renovaciones
            </h4>
            <div className="space-y-2.5">
              {tenants.map((t) => {
                const p = planes.find((pl) => pl.id === t.planId) || planes[0];
                return (
                  <div
                    key={t.id}
                    className={`border rounded-lg p-3.5 text-xs flex flex-wrap items-center justify-between gap-3 ${tema.subtleBoxClass}`}
                  >
                    <div>
                      <p className={`font-bold ${tema.textPrimaryClass}`}>
                        {t.nombreEntidad} · Plan {p.nombre} (${p.precioUsd}/mes)
                      </p>
                      <p className={tema.textMutedClass}>
                        Estado: {t.estadoCuenta} · Próximo vencimiento: {t.vencimiento}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => extenderVencimiento30Dias(t.id)}
                      style={{ backgroundColor: tema.accentHex }}
                      className="rounded-lg px-3 py-1.5 text-xs font-bold text-white hover:opacity-95"
                    >
                      Extender +30 días
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3. SEGURIDAD, ACCESOS Y SOPORTE */}
      {seccionOwner === "seguridad" && (
        <div className={`border rounded-xl p-5 shadow-xs space-y-3 ${tema.cardClass}`}>
          <h4 className={`text-sm font-bold ${tema.textPrimaryClass}`}>
            Seguridad, Permisos de Sub-usuarios y Estado Técnico (Health Check)
          </h4>
          <p className={`text-xs ${tema.textMutedClass}`}>
            Supervisa accesos, permisos para crear sub-usuarios y estado de conexión sin abrir datos clínicos privados.
          </p>

          <div className="space-y-2.5 pt-1">
            {tenants.map((t) => (
              <div
                key={t.id}
                className={`border rounded-lg p-4 text-xs flex flex-wrap items-center justify-between gap-3 ${tema.subtleBoxClass}`}
              >
                <div className="space-y-1">
                  <p className={`font-bold ${tema.textPrimaryClass}`}>
                    {t.nombreEntidad} ({t.correoAcceso})
                  </p>
                  <p className={tema.textMutedClass}>
                    Último acceso: {t.ultimoAcceso} · Conexión hojas:{" "}
                    <strong>{t.saludConexion}</strong> · Log: {t.ultimoError}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleSubUsuarios(t.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      tema.isDark
                        ? "border-slate-700 bg-slate-900 text-slate-200"
                        : "border-slate-300 bg-white text-slate-800"
                    }`}
                  >
                    Sub-usuarios: {t.permiteSubUsuarios ? "Habilitados" : "Bloqueados"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setMensajeSoporte(
                        `Enlace de recuperación / restablecimiento enviado a ${t.correoAcceso}.`
                      )
                    }
                    style={{ backgroundColor: tema.accentHex }}
                    className="rounded-lg px-3 py-1.5 text-xs font-bold text-white hover:opacity-95"
                  >
                    Restablecer acceso
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. CONFIGURACIÓN GLOBAL Y APARIENCIA */}
      {seccionOwner === "configuracion" && (
        <div className={`border rounded-xl p-5 shadow-xs space-y-4 ${tema.cardClass}`}>
          <h4 className={`text-sm font-bold ${tema.textPrimaryClass}`}>
            Configuración Global, Plantilla Base y Apariencia
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">
                Spreadsheet ID de Plantilla Maestra
              </label>
              <input
                type="text"
                value={plantillaMaestraId}
                onChange={(e) => setPlantillaMaestraId(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Tasa BCV Referencial (Bs.)
              </label>
              <input
                type="number"
                step="0.01"
                value={tasaBcv}
                onChange={(e) => setTasaBcv(parseFloat(e.target.value) || 0)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Fecha Tasa BCV</label>
              <input
                type="text"
                value={fechaBcv}
                onChange={(e) => setFechaBcv(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">
                Nombre / Marca del Proveedor del CRM
              </label>
              <input
                type="text"
                value={marcaProveedor}
                onChange={(e) => setMarcaProveedor(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Aviso Global / Mantenimiento
              </label>
              <input
                type="text"
                value={avisoMantenimiento}
                onChange={(e) => setAvisoMantenimiento(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {onSelectTema && (
            <div className="pt-2">
              <p className="text-xs font-semibold mb-2">Tema visual de la plataforma:</p>
              <div className="flex flex-wrap gap-2">
                {Object.values(TEMAS_DISPONIBLES).map((itemTema) => (
                  <button
                    key={itemTema.id}
                    type="button"
                    onClick={() => onSelectTema(itemTema.id)}
                    style={{ backgroundColor: itemTema.accentHex }}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-bold text-white transition ${
                      tema.id === itemTema.id ? "ring-2 ring-offset-2 ring-slate-400" : "opacity-85 hover:opacity-100"
                    }`}
                  >
                    {itemTema.nombre}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
