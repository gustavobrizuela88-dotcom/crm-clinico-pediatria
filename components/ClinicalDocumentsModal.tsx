"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CleanRecordsTable, type TableColumn } from "./CleanRecordsTable";

const STORAGE_CLIENTS_KEY = "crm_saas_owner_clients_v1";
const STORAGE_SAAS_KEY = "crm_saas_propietario_persist_v1";
const STORAGE_ACTIVE_SESSION_KEY = "crm_active_client_session";

export type ClinicalDocumentType =
  | "Récipe Médico"
  | "Orden de Laboratorio"
  | "Estudios / Eco / Rx"
  | "Constancia Niño Sano"
  | "Justificativo / Reposo"
  | "Informe Médico";

export interface PatientSummaryOption {
  id: string;
  name: string;
  age: string;
  representative: string;
  allergies: string;
  weightKg?: string;
  heightCm?: string;
}

export interface ConsultationOption {
  id: string;
  patientId?: string;
  patientName?: string;
  date?: string;
  cie10?: string;
  diagnosis?: string;
  plan?: string;
  nextControl?: string;
  status?: string;
}

export interface SavedClinicalDocument {
  id: string;
  docType: ClinicalDocumentType;
  patientId: string;
  patientName: string;
  consultationId: string;
  doctorName: string;
  cie10Code: string;
  diagnosisText: string;
  allergies: string;
  weightKg: string;
  heightCm?: string;
  nextAppointment?: string;
  contentText: string;
  createdAt: string;
  pdfUrl?: string;
}

export interface FarmaciaOrdenItem {
  id: string;
  patientId?: string;
  patientName: string;
  consultationId: string;
  consultationLabel?: string;
  docType?: ClinicalDocumentType | string;
  indicacionResumen: string;
  posologiaIndicaciones: string;
  pdfUrl?: string;
  createdAt?: string;
  doctorName?: string;
  cie10Code?: string;
  diagnosisText?: string;
  allergies?: string;
  weightKg?: string;
  heightCm?: string;
  nextAppointment?: string;
}

export interface ClinicHeaderConfig {
  clinicName: string;
  specialty: string;
  mpps: string;
  addressPhone: string;
  logoUrl?: string;
}

export interface FarmaciaOrdenesSectionProps {
  items: FarmaciaOrdenItem[];
  busqueda: string;
  onBusquedaChange: (valor: string) => void;
  onDeleteItem?: (id: string) => Promise<void> | void;
  onOpenConsultation?: (consultationId: string, patientId?: string) => void;
  onViewPdf?: (item: FarmaciaOrdenItem) => void;
  clinicHeader?: ClinicHeaderConfig;
}

function escapeHtmlSafe(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resolvePersistedClinicHeader(
  baseHeader: ClinicHeaderConfig
): ClinicHeaderConfig {
  let resolvedName = String(baseHeader?.clinicName || "").trim();
  let resolvedAddress = String(baseHeader?.addressPhone || "").trim();
  let resolvedLogo = String(baseHeader?.logoUrl || "").trim();

  if (typeof window === "undefined") {
    return {
      clinicName: resolvedName || "Clínica Pediátrica San José",
      specialty: baseHeader?.specialty || "Pediatría Médica y Puericultura",
      mpps: baseHeader?.mpps || "MPPS: 98.412 · CM: 14.205",
      addressPhone: resolvedAddress || "Valencia, Edo. Carabobo",
      logoUrl: resolvedLogo,
    };
  }

  try {
    const activeRaw = window.localStorage.getItem(STORAGE_ACTIVE_SESSION_KEY);
    if (activeRaw) {
      const activeSession = JSON.parse(activeRaw);
      if (activeSession?.logoUrl && !resolvedLogo) {
        resolvedLogo = String(activeSession.logoUrl).trim();
      }
      if (activeSession?.clinicName && !resolvedName) {
        resolvedName = String(activeSession.clinicName).trim();
      }
      if (activeSession?.clinicAddress && !resolvedAddress) {
        resolvedAddress = String(activeSession.clinicAddress).trim();
      }
    }
  } catch {
    // Ignora errores de lectura
  }

  if (!resolvedLogo) {
    try {
      const overridesRaw = window.localStorage.getItem(STORAGE_CLIENTS_KEY);
      if (overridesRaw) {
        const overrides = JSON.parse(overridesRaw);
        const firstWithLogo = Object.values(overrides || {}).find(
          (entry: unknown) =>
            Boolean((entry as { logoUrl?: string })?.logoUrl)
        ) as { logoUrl?: string; clinicAddress?: string } | undefined;
        if (firstWithLogo?.logoUrl) {
          resolvedLogo = String(firstWithLogo.logoUrl).trim();
        }
        if (firstWithLogo?.clinicAddress && !resolvedAddress) {
          resolvedAddress = String(firstWithLogo.clinicAddress).trim();
        }
      }
    } catch {
      // Ignora errores de lectura
    }
  }

  if (!resolvedLogo) {
    try {
      const saasRaw = window.localStorage.getItem(STORAGE_SAAS_KEY);
      if (saasRaw) {
        const saas = JSON.parse(saasRaw);
        const firstCli = (saas?.clientes || []).find(
          (c: { logoUrl?: string }) => Boolean(c?.logoUrl)
        );
        if (firstCli?.logoUrl) {
          resolvedLogo = String(firstCli.logoUrl).trim();
        }
        if (
          (firstCli?.direccionClinica || firstCli?.direccion) &&
          !resolvedAddress
        ) {
          resolvedAddress = String(
            firstCli.direccionClinica || firstCli.direccion
          ).trim();
        }
        if (firstCli?.nombreClinica && !resolvedName) {
          resolvedName = String(firstCli.nombreClinica).trim();
        }
      }
    } catch {
      // Ignora errores de lectura
    }
  }

  return {
    clinicName: resolvedName || "Clínica Pediátrica San José",
    specialty: baseHeader?.specialty || "Pediatría Médica y Puericultura",
    mpps: baseHeader?.mpps || "MPPS: 98.412 · CM: 14.205",
    addressPhone: resolvedAddress || "Valencia, Edo. Carabobo",
    logoUrl: resolvedLogo,
  };
}

function buildClinicalDocumentHtml(params: {
  title: string;
  code: string;
  dateStr: string;
  isHalf: boolean;
  clinicHeader: ClinicHeaderConfig;
  patientName: string;
  patientAge: string;
  representative: string;
  weightKg: string;
  heightCm: string;
  cie10Code: string;
  diagnosisDetail: string;
  allergiesText: string;
  contentText: string;
  nextAppointment: string;
  doctorName: string;
}): string {
  const {
    title,
    code,
    dateStr,
    isHalf,
    clinicHeader,
    patientName,
    patientAge,
    representative,
    weightKg,
    heightCm,
    cie10Code,
    diagnosisDetail,
    allergiesText,
    contentText,
    nextAppointment,
    doctorName,
  } = params;

  const pageCssSize = isHalf ? "5.5in 8.5in" : "letter";
  const isRecipe = title.toLowerCase().includes("récipe");
  const logoSrc = String(clinicHeader?.logoUrl || "").trim();

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlSafe(title)} - ${escapeHtmlSafe(code)}</title>
  <style>
    @page { size: ${pageCssSize}; margin: 10mm 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI", Arial, Helvetica, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      font-size: ${isHalf ? "11px" : "12.5px"};
      line-height: 1.45;
      background: #ffffff;
    }
    .sheet {
      position: relative;
      border: 1px solid #d6d3d1;
      border-radius: 10px;
      padding: ${isHalf ? "12px 14px" : "16px 18px"};
      overflow: hidden;
      background-color: #fafaf9;
      background-image:
        radial-gradient(circle at top right, rgba(217, 119, 6, 0.06), transparent 48%),
        radial-gradient(circle at bottom left, rgba(15, 118, 110, 0.05), transparent 52%);
    }
    .watermark-layer {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      z-index: 0;
      opacity: 0.08;
      padding-top: 36px;
    }
    .watermark-img {
      width: ${isHalf ? "205px" : "285px"};
      height: ${isHalf ? "205px" : "285px"};
      object-fit: contain;
      filter: grayscale(35%) contrast(105%);
    }
    .watermark-fallback {
      font-family: Georgia, "Times New Roman", serif;
      font-style: italic;
      font-weight: 700;
      font-size: ${isHalf ? "72px" : "96px"};
      color: #b45309;
      user-select: none;
    }
    .sheet-content {
      position: relative;
      z-index: 1;
    }
    .header {
      background: linear-gradient(135deg, #1c1917 0%, #292524 62%, #0f766e 100%);
      color: #fafaf9;
      padding: ${isHalf ? "10px 12px" : "14px 16px"};
      border-radius: 8px;
      border-bottom: 3px solid #d97706;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }
    .header-logo {
      width: ${isHalf ? "48px" : "62px"};
      height: ${isHalf ? "48px" : "62px"};
      border-radius: 8px;
      background: #ffffff;
      border: 1.5px solid #f59e0b;
      object-fit: contain;
      padding: 4px;
      flex-shrink: 0;
    }
    .header-logo-placeholder {
      width: ${isHalf ? "48px" : "62px"};
      height: ${isHalf ? "48px" : "62px"};
      border-radius: 8px;
      background: rgba(250, 250, 249, 0.12);
      border: 1.5px solid #f59e0b;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 11px;
      color: #fde68a;
      flex-shrink: 0;
    }
    .header-doctor {
      margin: 2px 0 0;
      font-size: ${isHalf ? "11.5px" : "13px"};
      font-weight: 700;
      color: #fde68a;
    }
    .header h1 {
      margin: 0;
      font-size: ${isHalf ? "14px" : "17px"};
      font-weight: 800;
      letter-spacing: 0.01em;
      color: #ffffff;
    }
    .header p {
      margin: 2px 0 0;
      font-size: ${isHalf ? "10px" : "11px"};
      color: #e7e5e4;
    }
    .header-right {
      text-align: right;
      font-size: ${isHalf ? "10px" : "11px"};
      color: #fafaf9;
      background: rgba(12, 10, 9, 0.28);
      border: 1px solid rgba(250, 250, 249, 0.16);
      border-radius: 6px;
      padding: 6px 9px;
      white-space: nowrap;
    }
    .doc-banner {
      margin: 10px 0 8px;
      padding: 6px 11px;
      background: #f5f5f4;
      border: 1px solid #d6d3d1;
      border-left: 4px solid #b45309;
      border-radius: 0 7px 7px 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-weight: 800;
      font-size: ${isHalf ? "11.5px" : "13px"};
      color: #1c1917;
      text-transform: uppercase;
      letter-spacing: 0.02em;
    }
    .doc-code-badge {
      font-family: "Courier New", Courier, monospace;
      font-size: ${isHalf ? "10px" : "11px"};
      font-weight: 700;
      color: #0f766e;
      background: #f0fdfa;
      border: 1px solid #99f6e4;
      border-radius: 5px;
      padding: 1px 7px;
    }
    .patient-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 5px 12px;
      background: #ffffff;
      border: 1px solid #d6d3d1;
      border-radius: 8px;
      padding: 8px 12px;
      margin-bottom: 7px;
      font-size: ${isHalf ? "10.5px" : "11.5px"};
      color: #1c1917;
    }
    .patient-grid .full-row {
      grid-column: 1 / -1;
      border-top: 1px dashed #e7e5e4;
      padding-top: 5px;
      margin-top: 1px;
    }
    .allergy-box {
      background: #fff1f2;
      border: 1px solid #fda4af;
      border-left: 4px solid #be123c;
      color: #881337;
      font-weight: 700;
      border-radius: 7px;
      padding: 5px 10px;
      margin-bottom: 9px;
      font-size: ${isHalf ? "10.5px" : "11.5px"};
    }
    .prescription-box {
      min-height: ${isHalf ? "175px" : "265px"};
      border: 1px solid #d6d3d1;
      border-radius: 8px;
      padding: 12px 14px;
      margin-bottom: 10px;
      background: rgba(255, 255, 255, 0.9);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
    }
    .rp-mark {
      font-family: Georgia, "Times New Roman", serif;
      font-style: italic;
      font-weight: 700;
      font-size: 20px;
      color: #b45309;
      margin-bottom: 8px;
      line-height: 1.1;
    }
    .prescription-body {
      white-space: pre-line;
      font-size: ${isHalf ? "11px" : "12.5px"};
      color: #1c1917;
      background-image: repeating-linear-gradient(
        to bottom,
        transparent 0px,
        transparent 21px,
        rgba(120, 113, 108, 0.22) 22px
      );
      line-height: 22px;
      min-height: ${isHalf ? "132px" : "210px"};
    }
    .next-visit {
      background: #f0fdfa;
      border: 1px dashed #0f766e;
      border-radius: 7px;
      padding: 6px 10px;
      margin-bottom: 16px;
      font-size: ${isHalf ? "10.5px" : "11.5px"};
      color: #134e4a;
    }
    .footer {
      border-top: 1.5px solid #d6d3d1;
      padding-top: 10px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      font-size: 10.5px;
      color: #44403c;
    }
    .sign-box {
      width: 220px;
      border-top: 1.5px solid #1c1917;
      text-align: center;
      padding-top: 4px;
      color: #1c1917;
      font-weight: 700;
    }
    .sign-sub {
      font-weight: 400;
      font-size: 9.5px;
      color: #57534e;
    }
    .bottom-note {
      margin-top: 10px;
      text-align: center;
      font-size: 9.5px;
      color: #78716c;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="watermark-layer" aria-hidden="true">
      ${
        logoSrc
          ? `<img src="${escapeHtmlSafe(logoSrc)}" alt="" class="watermark-img" />`
          : `<div class="watermark-fallback">Rp.</div>`
      }
    </div>
    <div class="sheet-content">
      <div class="header">
        <div class="header-left">
          ${
            logoSrc
              ? `<img src="${escapeHtmlSafe(logoSrc)}" alt="${escapeHtmlSafe(
                  clinicHeader.clinicName
                )}" class="header-logo" />`
              : `<div class="header-logo-placeholder">LOGO</div>`
          }
          <div>
            <h1>${escapeHtmlSafe(clinicHeader.clinicName)}</h1>
            <div class="header-doctor">${escapeHtmlSafe(
              doctorName || "Médico Tratante"
            )}</div>
            <p>${escapeHtmlSafe(clinicHeader.specialty)} · ${escapeHtmlSafe(
              clinicHeader.mpps
            )}</p>
            <p>${escapeHtmlSafe(clinicHeader.addressPhone)}</p>
          </div>
        </div>
        <div class="header-right">
          <div><strong>Fecha:</strong> ${escapeHtmlSafe(dateStr)}</div>
          <div><strong>Código:</strong> ${escapeHtmlSafe(code)}</div>
        </div>
      </div>

      <div class="doc-banner">
        <span>${escapeHtmlSafe(title)}</span>
        <span class="doc-code-badge">${escapeHtmlSafe(cie10Code || code)}</span>
      </div>

      <div class="patient-grid">
        <div><strong>Paciente:</strong> ${escapeHtmlSafe(patientName || "—")}</div>
        <div><strong>Edad:</strong> ${escapeHtmlSafe(patientAge || "—")}</div>
        <div><strong>Representante:</strong> ${escapeHtmlSafe(
          representative || "—"
        )}</div>
        <div><strong>Peso / Talla:</strong> ${escapeHtmlSafe(
          weightKg ? `${weightKg} kg` : "—"
        )} · ${escapeHtmlSafe(heightCm ? `${heightCm} cm` : "—")}</div>
        <div class="full-row"><strong>Diagnóstico:</strong> ${escapeHtmlSafe(
          cie10Code ? `${cie10Code} — ${diagnosisDetail}` : diagnosisDetail || "—"
        )}</div>
      </div>

      <div class="allergy-box">
        ALERGÍAS: ${escapeHtmlSafe(
          (allergiesText || "No refiere alergias").toUpperCase()
        )}
      </div>

      <div class="prescription-box">
        ${isRecipe ? `<div class="rp-mark">Rp.</div>` : ""}
        <div class="prescription-body">${escapeHtmlSafe(
          contentText || "Sin indicaciones registradas."
        )}</div>
      </div>

      <div class="next-visit">
        <strong>Próxima Cita / Control:</strong> ${escapeHtmlSafe(
          nextAppointment || "____ / ____ / ________"
        )}
      </div>

      <div class="footer">
        <div>
          <div><strong>Emitido por:</strong> ${escapeHtmlSafe(
            doctorName || "Médico Tratante"
          )}</div>
          <div><strong>Registro:</strong> ${escapeHtmlSafe(clinicHeader.mpps)}</div>
        </div>
        <div class="sign-box">
          ${escapeHtmlSafe(doctorName || "Médico Tratante")}<br/>
          <span class="sign-sub">${escapeHtmlSafe(
            clinicHeader.specialty || "Firma y Sello del Médico"
          )}</span>
        </div>
      </div>

      <div class="bottom-note">
        Documento clínico emitido electrónicamente · ${escapeHtmlSafe(
          clinicHeader.clinicName
        )} · ${escapeHtmlSafe(clinicHeader.addressPhone)}
      </div>
    </div>
  </div>
  <script>
    window.onload = function () { window.print(); };
  </script>
</body>
</html>`;
}

function openOrderPdfWindow(
  item: FarmaciaOrdenItem,
  clinicHeader: ClinicHeaderConfig = {
    clinicName: "Clínica Pediátrica San José",
    specialty: "Pediatría Médica y Puericultura",
    mpps: "MPPS: 98.412 · CM: 14.205",
    addressPhone: "Valencia, Edo. Carabobo · Tel: (0412) 000-0000",
  }
) {
  if (item.pdfUrl && item.pdfUrl.trim()) {
    window.open(item.pdfUrl, "_blank", "noopener,noreferrer");
    return;
  }

  const printWin = window.open("", "_blank", "width=850,height=950");
  if (!printWin) return;

  const effectiveHeader = resolvePersistedClinicHeader(clinicHeader);
  const docTitle = item.docType || "Récipe Médico";
  const html = buildClinicalDocumentHtml({
    title: docTitle,
    code: item.id,
    dateStr: item.createdAt || new Date().toLocaleDateString("es-VE"),
    isHalf: false,
    clinicHeader: effectiveHeader,
    patientName: item.patientName || "—",
    patientAge: "—",
    representative: "—",
    weightKg: item.weightKg || "",
    heightCm: item.heightCm || "",
    cie10Code: item.cie10Code || "",
    diagnosisDetail: item.diagnosisText || item.indicacionResumen || "",
    allergiesText: item.allergies || "No refiere alergias",
    contentText: item.posologiaIndicaciones || "",
    nextAppointment:
      item.nextAppointment || "Según evolución clínica o control pediátrico.",
    doctorName: item.doctorName || "Médico Tratante",
  });

  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();
}

export function FarmaciaOrdenesSection({
  items,
  busqueda,
  onBusquedaChange,
  onDeleteItem,
  onOpenConsultation,
  onViewPdf,
  clinicHeader,
}: FarmaciaOrdenesSectionProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtrados = items.filter((item) => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return true;
    return (
      (item.patientName || "").toLowerCase().includes(texto) ||
      (item.consultationId || "").toLowerCase().includes(texto) ||
      (item.consultationLabel || "").toLowerCase().includes(texto) ||
      (item.id || "").toLowerCase().includes(texto) ||
      (item.indicacionResumen || "").toLowerCase().includes(texto) ||
      (item.posologiaIndicaciones || "").toLowerCase().includes(texto)
    );
  });

  const handleEliminar = async (id: string) => {
    if (!onDeleteItem) return;
    try {
      setDeletingId(id);
      await onDeleteItem(id);
    } finally {
      setDeletingId(null);
    }
  };

  const handleAbrirPdf = (row: FarmaciaOrdenItem) => {
    if (onViewPdf) {
      onViewPdf(row);
      return;
    }
    openOrderPdfWindow(row, clinicHeader);
  };

  const columnas: TableColumn<FarmaciaOrdenItem>[] = [
    {
      key: "pacienteConsulta",
      header: "Paciente / Consulta",
      headerClassName: "w-56",
      cellClassName: "w-56",
      render: (row) => (
        <div className="space-y-1">
          <div className="font-semibold text-slate-900">
            {row.patientName || "Paciente"}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {onOpenConsultation && row.consultationId ? (
              <button
                type="button"
                onClick={() =>
                  onOpenConsultation(row.consultationId, row.patientId)
                }
                className="inline-flex items-center rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-medium text-sky-700 hover:bg-sky-100"
              >
                Consulta: {row.consultationLabel || row.consultationId}
              </button>
            ) : (
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600">
                Consulta: {row.consultationLabel || row.consultationId || "—"}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "indicacionResumen",
      header: "Orden / Ítem",
      headerClassName: "w-48 sm:w-56",
      cellClassName: "w-48 sm:w-56 font-medium text-slate-800",
      render: (row) => (
        <div className="space-y-0.5">
          <div>{row.indicacionResumen}</div>
          <div className="text-[11px] text-slate-500">
            {row.docType ? `${row.docType} · ` : ""}
            {row.id}
          </div>
        </div>
      ),
    },
    {
      key: "posologiaIndicaciones",
      header: "POSOLOGÍA / INDICACIONES",
      headerClassName: "min-w-0",
      cellClassName: "min-w-0 text-slate-700",
      render: (row) => (
        <div className="whitespace-normal break-words leading-relaxed">
          {row.posologiaIndicaciones}
        </div>
      ),
    },
    {
      key: "pdfOrden",
      header: "PDF / Orden",
      headerClassName: "w-32",
      cellClassName: "w-32 whitespace-nowrap",
      render: (row) => (
        <button
          type="button"
          onClick={() => handleAbrirPdf(row)}
          className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 transition hover:bg-sky-100"
        >
          <span>{row.pdfUrl ? "Ver PDF" : "PDF / Imprimir"}</span>
        </button>
      ),
    },
    ...(onDeleteItem
      ? [
          {
            key: "acciones",
            header: "Acciones",
            headerClassName: "w-28 text-right",
            cellClassName: "w-28 text-right whitespace-nowrap",
            render: (row: FarmaciaOrdenItem) => (
              <button
                type="button"
                disabled={deletingId === row.id}
                onClick={() => void handleEliminar(row.id)}
                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
              >
                {deletingId === row.id ? "Eliminando..." : "Eliminar"}
              </button>
            ),
          } satisfies TableColumn<FarmaciaOrdenItem>,
        ]
      : []),
  ];

  return (
    <CleanRecordsTable
      title={`Registros en Farmacia y Órdenes (${filtrados.length})`}
      searchPlaceholder="Buscar por paciente, consulta, código u orden..."
      searchValue={busqueda}
      onSearchChange={onBusquedaChange}
      columns={columnas}
      data={filtrados}
      getRowKey={(row) => row.id}
      emptyMessage="No hay registros en Farmacia y Órdenes."
    />
  );
}

interface PediatricDrugPreset {
  id: string;
  label: string;
  presentation: string;
  mgPerKgPerDay: number;
  dosesPerDay: number;
  mgPer5Ml: number;
  defaultSchedule: string;
}

const DOCUMENT_TYPES: ClinicalDocumentType[] = [
  "Récipe Médico",
  "Orden de Laboratorio",
  "Estudios / Eco / Rx",
  "Constancia Niño Sano",
  "Justificativo / Reposo",
  "Informe Médico",
];

const PEDIATRIC_DRUGS: PediatricDrugPreset[] = [
  {
    id: "acetaminofen",
    label: "Acetaminofén (Paracetamol)",
    presentation: "Jarabe 120 mg / 5 mL",
    mgPerKgPerDay: 45,
    dosesPerDay: 3,
    mgPer5Ml: 120,
    defaultSchedule: "Cada 8 horas por 3 días si hay fiebre o dolor.",
  },
  {
    id: "ibuprofeno",
    label: "Ibuprofeno Pediátrico",
    presentation: "Suspensión 100 mg / 5 mL",
    mgPerKgPerDay: 30,
    dosesPerDay: 3,
    mgPer5Ml: 100,
    defaultSchedule: "Cada 8 horas después de las comidas por 3 días.",
  },
  {
    id: "amoxicilina",
    label: "Amoxicilina",
    presentation: "Suspensión 250 mg / 5 mL",
    mgPerKgPerDay: 50,
    dosesPerDay: 3,
    mgPer5Ml: 250,
    defaultSchedule: "Cada 8 horas por 7 días completos.",
  },
  {
    id: "cetirizina",
    label: "Cetirizina",
    presentation: "Jarabe 5 mg / 5 mL",
    mgPerKgPerDay: 0.25,
    dosesPerDay: 1,
    mgPer5Ml: 5,
    defaultSchedule: "Una toma diaria por 5 días.",
  },
];

const LAB_ITEMS = [
  "Hematología completa",
  "PCR cuantitativa",
  "Examen de orina simple",
  "Urocultivo y antibiograma",
  "Coproanálisis y sangre oculta",
  "Perfil tiroideo (TSH, T4 libre)",
  "Glicemia y urea / creatinina",
  "Hierro sérico y ferritina",
];

const IMAGING_ITEMS = [
  "Eco renal y vías urinarias",
  "Eco abdominal pediátrico",
  "Eco transfontanelar",
  "Rx de tórax PA y lateral",
  "Rx de cavum faríngeo",
  "Rx de columna / extremidades",
];

const CIE10_OPTIONS = [
  { code: "J00", label: "Rinofaringitis aguda (resfriado común)" },
  { code: "J02.9", label: "Faringitis aguda, no especificada" },
  { code: "J20.9", label: "Bronquitis aguda, no especificada" },
  { code: "K59.1", label: "Diarrea de origen funcional / infecciosa leve" },
  { code: "R50.9", label: "Fiebre, no especificada" },
  { code: "Z00.1", label: "Examen de salud de rutina del niño (Niño Sano)" },
];

function formatClinicalSentence(raw: string): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  return cleaned
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => {
      const s = sentence.trim();
      if (!s) return "";
      return s.charAt(0).toUpperCase() + s.slice(1);
    })
    .filter(Boolean)
    .join(" ");
}

export interface ClinicalDocumentsModalProps {
  open: boolean;
  onClose: () => void;
  patients: PatientSummaryOption[];
  consultations: ConsultationOption[];
  doctors: string[];
  defaultDoctor?: string;
  clinicHeader?: ClinicHeaderConfig;
  existingDocuments?: SavedClinicalDocument[];
  onSaveDocument?: (doc: SavedClinicalDocument) => Promise<void> | void;
  onGenerateOrder?: (order: FarmaciaOrdenItem) => Promise<void> | void;
  initialPatientId?: string;
  initialConsultationId?: string;
}

export function ClinicalDocumentsModal({
  open,
  onClose,
  patients,
  consultations,
  doctors,
  defaultDoctor,
  clinicHeader = {
    clinicName: "Clínica Pediátrica San José",
    specialty: "Pediatría Médica y Puericultura",
    mpps: "MPPS: 98.412 · CM: 14.205",
    addressPhone: "Valencia, Edo. Carabobo · Tel: (0412) 000-0000",
  },
  existingDocuments = [],
  onSaveDocument,
  onGenerateOrder,
  initialPatientId,
  initialConsultationId,
}: ClinicalDocumentsModalProps) {
  const effectiveHeader = useMemo(
    () => resolvePersistedClinicHeader(clinicHeader),
    [clinicHeader, open]
  );

  const [docType, setDocType] = useState<ClinicalDocumentType>("Récipe Médico");
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [selectedConsultationId, setSelectedConsultationId] =
    useState<string>("__NEW_CONSULTATION__");
  const [docMode, setDocMode] = useState<string>("__NEW_DOC__");
  const [doctorName, setDoctorName] = useState<string>("");

  const [cie10Code, setCie10Code] = useState<string>("J00");
  const [diagnosisDetail, setDiagnosisDetail] = useState<string>(
    "Rinofaringitis aguda (resfriado común)"
  );
  const [weightKg, setWeightKg] = useState<string>("12");
  const [heightCm, setHeightCm] = useState<string>("85");
  const [nextAppointment, setNextAppointment] = useState<string>(
    "Control en 7 días o antes si presenta signos de alarma."
  );
  const [allergiesText, setAllergiesText] = useState<string>(
    "No refiere alergias medicamentosas conocidas"
  );

  const [drugId, setDrugId] = useState<string>(PEDIATRIC_DRUGS[0].id);
  const [scheduleText, setScheduleText] = useState<string>(
    PEDIATRIC_DRUGS[0].defaultSchedule
  );
  const [prescriptionItems, setPrescriptionItems] = useState<string[]>([]);

  const [selectedChecks, setSelectedChecks] = useState<string[]>([
    "Hematología completa",
  ]);
  const [extraStudyText, setExtraStudyText] = useState<string>("");

  const [certificationText, setCertificationText] = useState<string>(
    "Se certifica que el paciente se encuentra en condiciones generales satisfactorias, con desarrollo psicomotor y pondoestatural acorde a su edad, apto para actividades escolares y recreativas habituales."
  );
  const [restDays, setRestDays] = useState<string>("3");
  const [careInstructions, setCareInstructions] = useState<string>(
    "Mantener hidratación oral abundante, control térmico y reposo relativo en el hogar."
  );
  const [medicalReportSummary, setMedicalReportSummary] = useState<string>(
    "Paciente pediátrico evaluado en consulta ambulatoria con evolución clínica favorable, signos vitales estables y adherencia al plan indicado."
  );
  const [therapeuticPlan, setTherapeuticPlan] = useState<string>(
    "Continuar medidas generales, vigilancia de signos de alarma y control pediátrico según evolución."
  );
  const [pdfPageFormat, setPdfPageFormat] = useState<"letter" | "half">(
    "letter"
  );
  const [saving, setSaving] = useState<boolean>(false);
  const [generatingOrder, setGeneratingOrder] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");

  useEffect(() => {
    if (!open) return;

    const firstPatient =
      patients.find((p) => p.id === initialPatientId) || patients[0] || null;
    if (firstPatient) {
      setSelectedPatientId(firstPatient.id);
      if (firstPatient.weightKg) setWeightKg(firstPatient.weightKg);
      if (firstPatient.heightCm) setHeightCm(firstPatient.heightCm);
      if (firstPatient.allergies) setAllergiesText(firstPatient.allergies);
    } else {
      setSelectedPatientId("");
    }

    if (initialConsultationId) {
      setSelectedConsultationId(initialConsultationId);
    } else if (consultations[0]) {
      setSelectedConsultationId(consultations[0].id);
    } else {
      setSelectedConsultationId("__NEW_CONSULTATION__");
    }

    const initialDoc = defaultDoctor || doctors[0] || "Dr. Médico Tratante";
    setDoctorName(initialDoc);
    setDocMode("__NEW_DOC__");
    setStatusMessage("");
  }, [
    open,
    patients,
    consultations,
    doctors,
    defaultDoctor,
    initialPatientId,
    initialConsultationId,
  ]);

  const currentPatient: PatientSummaryOption | null = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || null,
    [patients, selectedPatientId]
  );

  const currentConsultation: ConsultationOption | null = useMemo(() => {
    if (
      !selectedConsultationId ||
      selectedConsultationId === "__NEW_CONSULTATION__"
    ) {
      return null;
    }
    return consultations.find((c) => c.id === selectedConsultationId) || null;
  }, [consultations, selectedConsultationId]);

  useEffect(() => {
    if (!currentPatient) return;
    setAllergiesText(
      currentPatient.allergies && currentPatient.allergies.trim()
        ? currentPatient.allergies.trim()
        : "Sin alergias registradas"
    );
    if (currentPatient.weightKg && currentPatient.weightKg.trim()) {
      setWeightKg(currentPatient.weightKg.trim());
    }
    if (currentPatient.heightCm && currentPatient.heightCm.trim()) {
      setHeightCm(currentPatient.heightCm.trim());
    }
  }, [currentPatient]);

  useEffect(() => {
    if (!currentConsultation) return;
    if (currentConsultation.cie10) setCie10Code(currentConsultation.cie10);
    if (currentConsultation.diagnosis) {
      setDiagnosisDetail(currentConsultation.diagnosis);
    }
    if (currentConsultation.nextControl) {
      setNextAppointment(currentConsultation.nextControl);
    }
    if (
      currentConsultation.patientId &&
      patients.some((p) => p.id === currentConsultation.patientId)
    ) {
      setSelectedPatientId(currentConsultation.patientId);
    }
  }, [currentConsultation, patients]);

  useEffect(() => {
    if (docMode === "__NEW_DOC__") return;
    const existing: SavedClinicalDocument | null =
      existingDocuments.find((d) => d.id === docMode) || null;
    if (!existing) return;

    setDocType(existing.docType);
    setSelectedPatientId(existing.patientId);
    setSelectedConsultationId(
      existing.consultationId || "__NEW_CONSULTATION__"
    );
    if (existing.doctorName) setDoctorName(existing.doctorName);
    if (existing.cie10Code) setCie10Code(existing.cie10Code);
    if (existing.diagnosisText) setDiagnosisDetail(existing.diagnosisText);
    if (existing.allergies) setAllergiesText(existing.allergies);
    if (existing.weightKg) setWeightKg(existing.weightKg);
    if (existing.heightCm) setHeightCm(existing.heightCm);
    if (existing.nextAppointment) setNextAppointment(existing.nextAppointment);

    if (existing.docType === "Récipe Médico") {
      setPrescriptionItems(
        existing.contentText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
      );
    } else if (existing.docType === "Constancia Niño Sano") {
      setCertificationText(existing.contentText);
    } else if (existing.docType === "Justificativo / Reposo") {
      setCareInstructions(existing.contentText);
    } else if (existing.docType === "Informe Médico") {
      setMedicalReportSummary(existing.contentText);
    } else {
      setExtraStudyText(existing.contentText);
    }
  }, [docMode, existingDocuments]);

  const activeDrug: PediatricDrugPreset = useMemo(
    () =>
      PEDIATRIC_DRUGS.find((d) => d.id === drugId) || PEDIATRIC_DRUGS[0],
    [drugId]
  );

  const calculatedDoseSummary = useMemo(() => {
    const kg = Math.max(0, parseFloat(weightKg) || 0);
    if (kg <= 0) {
      return {
        totalMgDay: 0,
        mgPerDose: 0,
        mlPerDose: 0,
        text: "Ingresa el peso en kg para calcular la dosis pediátrica.",
      };
    }

    const totalMgDay = kg * activeDrug.mgPerKgPerDay;
    const mgPerDose = totalMgDay / Math.max(1, activeDrug.dosesPerDay);
    const mlPerDose = (mgPerDose / Math.max(1, activeDrug.mgPer5Ml)) * 5;

    return {
      totalMgDay: Number(totalMgDay.toFixed(1)),
      mgPerDose: Number(mgPerDose.toFixed(1)),
      mlPerDose: Number(mlPerDose.toFixed(1)),
      text: `${activeDrug.label} (${activeDrug.presentation}): ${mgPerDose.toFixed(
        1
      )} mg (${mlPerDose.toFixed(1)} mL) cada ${Math.round(
        24 / Math.max(1, activeDrug.dosesPerDay)
      )} h para ${kg} kg (${activeDrug.mgPerKgPerDay} mg/kg/día).`,
    };
  }, [weightKg, activeDrug]);

  const handleAddCalculatedDose = () => {
    const formattedSchedule = formatClinicalSentence(scheduleText);
    const line = `${calculatedDoseSummary.text}${
      formattedSchedule ? ` — Pauta: ${formattedSchedule}` : ""
    }`;
    setPrescriptionItems((prev) => [...prev, line]);
  };

  const toggleChecklistItem = (item: string) => {
    setSelectedChecks((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const composedContentText = useMemo(() => {
    if (docType === "Récipe Médico") {
      const items =
        prescriptionItems.length > 0
          ? prescriptionItems
          : [calculatedDoseSummary.text];
      return items.map((i) => formatClinicalSentence(i)).join("\n");
    }

    if (docType === "Orden de Laboratorio" || docType === "Estudios / Eco / Rx") {
      const parts: string[] = [];
      if (selectedChecks.length > 0) {
        parts.push(`Solicitudes seleccionadas: ${selectedChecks.join(", ")}.`);
      }
      if (extraStudyText.trim()) {
        parts.push(
          `Estudio o indicación adicional: ${formatClinicalSentence(
            extraStudyText
          )}`
        );
      }
      return parts.join("\n");
    }

    if (docType === "Constancia Niño Sano") {
      return formatClinicalSentence(certificationText);
    }

    if (docType === "Justificativo / Reposo") {
      const daysClean = Math.max(1, parseInt(restDays, 10) || 1);
      const cares = formatClinicalSentence(careInstructions);
      return `Se indica reposo médico por ${daysClean} día(s). ${cares}`.trim();
    }

    const summary = formatClinicalSentence(medicalReportSummary);
    const plan = formatClinicalSentence(therapeuticPlan);
    return [summary, plan ? `Plan terapéutico: ${plan}` : ""]
      .filter(Boolean)
      .join("\n");
  }, [
    docType,
    prescriptionItems,
    calculatedDoseSummary.text,
    selectedChecks,
    extraStudyText,
    certificationText,
    restDays,
    careInstructions,
    medicalReportSummary,
    therapeuticPlan,
  ]);

  const docCode = useMemo(() => {
    if (docMode !== "__NEW_DOC__") return docMode;
    const prefix = docType
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase();
    return `${prefix}-${Date.now().toString().slice(-6)}`;
  }, [docMode, docType]);

  const buildDocumentPayload = (): SavedClinicalDocument | null => {
    const resolvedPatientId: string =
      currentPatient?.id || currentConsultation?.patientId || "PAC-CONSULTA";
    const resolvedPatientName: string =
      currentPatient?.name ||
      currentConsultation?.patientName ||
      "Paciente en consulta";

    return {
      id: docCode,
      docType,
      patientId: resolvedPatientId,
      patientName: resolvedPatientName,
      consultationId: currentConsultation
        ? currentConsultation.id
        : "NUEVA_CONSULTA",
      doctorName: doctorName.trim() || "Médico Tratante",
      cie10Code,
      diagnosisText: formatClinicalSentence(diagnosisDetail),
      allergies: formatClinicalSentence(allergiesText),
      weightKg: String(weightKg || ""),
      heightCm: String(heightCm || ""),
      nextAppointment: formatClinicalSentence(nextAppointment),
      contentText: composedContentText,
      createdAt: new Date().toLocaleString("es-VE"),
    };
  };

  const handleGenerateOrderFromConsultation = async () => {
    const payload = buildDocumentPayload();
    if (!payload) return;

    setGeneratingOrder(true);
    setStatusMessage("");

    const orderPayload: FarmaciaOrdenItem = {
      id: `ORD-${payload.id}`,
      patientId: payload.patientId,
      patientName: payload.patientName,
      consultationId: payload.consultationId,
      consultationLabel: currentConsultation
        ? `${currentConsultation.id}${
            currentConsultation.date ? ` · ${currentConsultation.date}` : ""
          }`
        : payload.consultationId,
      docType: payload.docType,
      indicacionResumen: `${payload.cie10Code} — ${
        payload.diagnosisText || payload.docType
      }`,
      posologiaIndicaciones:
        payload.contentText || "Sin indicaciones registradas.",
      createdAt: payload.createdAt,
      doctorName: payload.doctorName,
      cie10Code: payload.cie10Code,
      diagnosisText: payload.diagnosisText,
      allergies: payload.allergies,
      weightKg: payload.weightKg,
      heightCm: payload.heightCm,
      nextAppointment: payload.nextAppointment,
    };

    try {
      if (onGenerateOrder) {
        await onGenerateOrder(orderPayload);
      }
      if (onSaveDocument) {
        await onSaveDocument(payload);
      }
      setStatusMessage(
        `Orden (${orderPayload.id}) generada y enviada a Farmacia y Órdenes.`
      );
    } catch {
      setStatusMessage(
        "No se pudo generar o enviar la orden a Farmacia y Órdenes."
      );
    } finally {
      setGeneratingOrder(false);
    }
  };

  const handleSaveDocument = async () => {
    const payload = buildDocumentPayload();
    if (!payload) return;

    setSaving(true);
    setStatusMessage("");

    try {
      if (onSaveDocument) {
        await onSaveDocument(payload);
      }
      setStatusMessage(
        `Documento "${docType}" (${payload.id}) guardado correctamente.`
      );
    } catch {
      setStatusMessage("No se pudo guardar el documento.");
    } finally {
      setSaving(false);
    }
  };

  const handlePrintPdf = () => {
    const printWin = window.open("", "_blank", "width=850,height=950");
    if (!printWin) {
      setStatusMessage(
        "Permite las ventanas emergentes en tu navegador para generar el PDF."
      );
      return;
    }

    const isHalf = pdfPageFormat === "half";
    const patientDisplayName =
      currentPatient?.name ||
      currentConsultation?.patientName ||
      "Paciente en consulta";

    const html = buildClinicalDocumentHtml({
      title: docType,
      code: docCode,
      dateStr: new Date().toLocaleDateString("es-VE"),
      isHalf,
      clinicHeader: effectiveHeader,
      patientName: patientDisplayName,
      patientAge: currentPatient?.age || "—",
      representative: currentPatient?.representative || "—",
      weightKg: String(weightKg || ""),
      heightCm: String(heightCm || ""),
      cie10Code,
      diagnosisDetail: formatClinicalSentence(diagnosisDetail),
      allergiesText: formatClinicalSentence(allergiesText),
      contentText: composedContentText || "Sin indicaciones registradas.",
      nextAppointment: formatClinicalSentence(nextAppointment),
      doctorName: doctorName || "Médico Tratante",
    });

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 md:p-6 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {effectiveHeader.logoUrl ? (
              <img
                src={effectiveHeader.logoUrl}
                alt={effectiveHeader.clinicName}
                className="h-10 w-10 rounded-lg object-contain border border-white/20 bg-white p-0.5 shrink-0"
              />
            ) : (
              <div className="h-10 w-10 rounded-lg border border-white/20 bg-white/10 flex items-center justify-center text-[10px] font-bold text-sky-200 shrink-0">
                LOGO
              </div>
            )}
            <div>
              <p className="text-[11px] uppercase tracking-wider text-sky-300 font-semibold">
                {effectiveHeader.clinicName} · {effectiveHeader.addressPhone}
              </p>
              <h2 className="text-base md:text-lg font-bold">
                Documentos Clínicos — {docType}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">
                Tipo de Documento
              </label>
              <select
                value={docType}
                onChange={(e) =>
                  setDocType(e.target.value as ClinicalDocumentType)
                }
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
              >
                {DOCUMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">Paciente</label>
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
              >
                {patients.length === 0 ? (
                  <option value="">Paciente de consulta</option>
                ) : (
                  patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.age || "Edad s/r"})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Consulta Vinculada (ID)
              </label>
              <select
                value={selectedConsultationId}
                onChange={(e) => setSelectedConsultationId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
              >
                <option value="__NEW_CONSULTATION__">
                  + Nueva consulta vinculada
                </option>
                {consultations.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} {c.date ? `· ${c.date}` : ""}{" "}
                    {c.cie10 ? `(${c.cie10})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Documento a Crear o Editar
              </label>
              <select
                value={docMode}
                onChange={(e) => setDocMode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
              >
                <option value="__NEW_DOC__">+ Nuevo documento</option>
                {existingDocuments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.id} — {d.docType} ({d.patientName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Médico Tratante
              </label>
              <select
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
              >
                {doctors.length > 0 ? (
                  doctors.map((doc) => (
                    <option key={doc} value={doc}>
                      {doc}
                    </option>
                  ))
                ) : (
                  <option value={doctorName || "Médico Tratante"}>
                    {doctorName || "Médico Tratante"}
                  </option>
                )}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                Formato de Impresión / PDF
              </label>
              <select
                value={pdfPageFormat}
                onChange={(e) =>
                  setPdfPageFormat(e.target.value as "letter" | "half")
                }
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
              >
                <option value="letter">Tamaño Carta (Formal)</option>
                <option value="half">Media Carta (Récipe / Constancia)</option>
              </select>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-slate-500 block">Paciente</span>
                <strong className="text-sm text-slate-900">
                  {currentPatient?.name ||
                    currentConsultation?.patientName ||
                    "Paciente seleccionado"}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Edad</span>
                <strong className="text-sm text-slate-900">
                  {currentPatient?.age || "No registrada"}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block">Representante</span>
                <strong className="text-sm text-slate-900">
                  {currentPatient?.representative || "No registrado"}
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
              <div>
                <label className="text-slate-600 font-semibold block mb-1">
                  Peso (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-slate-600 font-semibold block mb-1">
                  Talla (cm)
                </label>
                <input
                  type="text"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="Ej. 85"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-slate-600 font-semibold block mb-1">
                  Próxima Consulta
                </label>
                <input
                  type="text"
                  value={nextAppointment}
                  onChange={(e) => setNextAppointment(e.target.value)}
                  placeholder="Ej. Control en 7 días"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-rose-900 font-bold">
                <span>⚠️ ALERTA DE ALERGIAS:</span>
                <span>{allergiesText}</span>
              </div>
              <input
                type="text"
                value={allergiesText}
                onChange={(e) => setAllergiesText(e.target.value)}
                placeholder="Actualizar alergias..."
                className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs text-rose-950 w-full sm:w-64"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">
                Código CIE-10 Vinculado
              </label>
              <select
                value={cie10Code}
                onChange={(e) => {
                  const nextCode = e.target.value;
                  setCie10Code(nextCode);
                  const preset = CIE10_OPTIONS.find((x) => x.code === nextCode);
                  if (preset) setDiagnosisDetail(preset.label);
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-medium"
              >
                {CIE10_OPTIONS.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.code} — {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold mb-1">
                Descripción Diagnóstica CIE-10
              </label>
              <input
                type="text"
                value={diagnosisDetail}
                onChange={(e) => setDiagnosisDetail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              />
            </div>
          </div>

          {docType === "Récipe Médico" && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 space-y-3 text-xs">
              <h3 className="text-sm font-bold text-slate-900">
                Calculadora Pediátrica (mg/kg) y Prescripción (Rp.)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">
                    Fármaco / Presentación
                  </label>
                  <select
                    value={drugId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setDrugId(nextId);
                      const found = PEDIATRIC_DRUGS.find(
                        (d) => d.id === nextId
                      );
                      if (found) setScheduleText(found.defaultSchedule);
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    {PEDIATRIC_DRUGS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label} ({d.presentation})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">
                    Peso del Paciente (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.5"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">
                    Esquema / Pauta Estándar
                  </label>
                  <input
                    type="text"
                    value={scheduleText}
                    onChange={(e) => setScheduleText(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white border border-sky-200 p-3">
                <div>
                  <p className="font-bold text-sky-950">
                    Dosis calculada: {calculatedDoseSummary.mgPerDose} mg (
                    {calculatedDoseSummary.mlPerDose} mL) por toma
                  </p>
                  <p className="text-slate-600">
                    Total diario estimado: {calculatedDoseSummary.totalMgDay}{" "}
                    mg/día ({activeDrug.mgPerKgPerDay} mg/kg/día)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddCalculatedDose}
                  className="rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700"
                >
                  + Agregar Dosis al Récipe
                </button>
              </div>

              {prescriptionItems.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-semibold">
                    Indicaciones agregadas al récipe:
                  </p>
                  {prescriptionItems.map((line, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-3 py-2"
                    >
                      <span>{line}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setPrescriptionItems((prev) =>
                            prev.filter((_, idx) => idx !== i)
                          )
                        }
                        className="text-rose-600 font-semibold"
                      >
                        Quitar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {(docType === "Orden de Laboratorio" ||
            docType === "Estudios / Eco / Rx") && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
              <h3 className="text-sm font-bold">
                {docType === "Orden de Laboratorio"
                  ? "Exámenes de Laboratorio Frecuentes"
                  : "Estudios / Eco / Rx Frecuentes"}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(docType === "Orden de Laboratorio"
                  ? LAB_ITEMS
                  : IMAGING_ITEMS
                ).map((item) => (
                  <label
                    key={item}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedChecks.includes(item)}
                      onChange={() => toggleChecklistItem(item)}
                    />
                    <span className="font-medium">{item}</span>
                  </label>
                ))}
              </div>

              <div>
                <label className="block font-semibold mb-1">
                  Estudio o Indicación Adicional
                </label>
                <input
                  type="text"
                  value={extraStudyText}
                  onChange={(e) => setExtraStudyText(e.target.value)}
                  placeholder="Especificar estudio adicional o preparación requerida..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                />
              </div>
            </div>
          )}

          {docType === "Constancia Niño Sano" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs">
              <label className="block text-sm font-bold">
                Certificación y Aptitud (Constancia Niño Sano)
              </label>
              <textarea
                rows={4}
                value={certificationText}
                onChange={(e) => setCertificationText(e.target.value)}
                onBlur={(e) =>
                  setCertificationText(formatClinicalSentence(e.target.value))
                }
                className="w-full rounded-lg border border-slate-300 bg-white p-3 leading-relaxed"
              />
            </div>
          )}

          {docType === "Justificativo / Reposo" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold mb-1">
                    Días de Reposo
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={restDays}
                    onChange={(e) => setRestDays(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-semibold mb-1">
                    Cuidados / Observaciones del Reposo
                  </label>
                  <textarea
                    rows={3}
                    value={careInstructions}
                    onChange={(e) => setCareInstructions(e.target.value)}
                    onBlur={(e) =>
                      setCareInstructions(formatClinicalSentence(e.target.value))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white p-3 leading-relaxed"
                  />
                </div>
              </div>
            </div>
          )}

          {docType === "Informe Médico" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">
                  Resumen Clínico y Evolución
                </label>
                <textarea
                  rows={3}
                  value={medicalReportSummary}
                  onChange={(e) => setMedicalReportSummary(e.target.value)}
                  onBlur={(e) =>
                    setMedicalReportSummary(
                      formatClinicalSentence(e.target.value)
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 leading-relaxed"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Plan Terapéutico y Conducta
                </label>
                <textarea
                  rows={3}
                  value={therapeuticPlan}
                  onChange={(e) => setTherapeuticPlan(e.target.value)}
                  onBlur={(e) =>
                    setTherapeuticPlan(formatClinicalSentence(e.target.value))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 leading-relaxed"
                />
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2.5">
                {effectiveHeader.logoUrl ? (
                  <img
                    src={effectiveHeader.logoUrl}
                    alt={effectiveHeader.clinicName}
                    className="h-9 w-9 rounded object-contain border border-slate-200 bg-white p-0.5"
                  />
                ) : (
                  <span className="rounded bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">
                    SIN LOGO
                  </span>
                )}
                <div>
                  <span className="font-bold text-slate-800 block">
                    Vista Previa Estructurada · Código {docCode}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {effectiveHeader.clinicName} ·{" "}
                    {effectiveHeader.addressPhone}
                  </span>
                </div>
              </div>
              <span className="text-slate-500">
                Médico: {doctorName || "Médico Tratante"}
              </span>
            </div>
            <p className="whitespace-pre-line text-slate-700 leading-relaxed pt-1">
              {composedContentText}
            </p>
            <p className="text-[11px] text-slate-500 pt-1">
              Peso: {weightKg || "—"} kg · Talla: {heightCm || "—"} cm ·
              Próxima consulta: {nextAppointment || "—"}
            </p>
          </div>

          {statusMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
              {statusMessage}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cerrar
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="rounded-xl border border-slate-900 bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-100"
            >
              Exportar PDF / Imprimir
            </button>
            <button
              type="button"
              disabled={generatingOrder}
              onClick={() => void handleGenerateOrderFromConsultation()}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {generatingOrder ? "Generando orden..." : "Generar Orden"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveDocument()}
              className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              {saving ? "Guardando..." : "Guardar Documento"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ClinicalDocumentsModal;
