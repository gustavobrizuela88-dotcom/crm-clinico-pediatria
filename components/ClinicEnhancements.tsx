'use client';

import React, { useState } from 'react';

export const PROPIETARIO_DATA = {
  nombre: 'Dra. Valentina Mendoza Briceño',
  rol: 'Propietario · Pediatría y Puericultura',
  cedula: 'V-18.452.910',
  centroClinico: 'Centro Pediátrico Integral San José',
  tasaBcv: 48.5,
  fechaBcv: '12/12/2026',
};

export const CATALOGOS_CLINICOS = {
  tiposConsulta: [
    'Control de Niño Sano y Puericultura',
    'Consulta Pediátrica General',
    'Evaluación de Vacunación / PAI / SVPP',
    'Urgencia / Control Respiratorio o Febril',
  ],
  vacunasPaiSvpp: [
    'BCG y Hepatitis B (RN)',
    'Hexavalente / Pentavalente (DPT, Hib, HB, VPI)',
    'Rotavirus y Neumococo conjugada',
    'SRP (Sarampión, Rubéola, Parotiditis), Varicela y Fiebre Amarilla',
    'Refuerzos DPT, VPO/VPI e Influenza pediátrica',
  ],
  esquemasDosis: [
    'Dosis única al nacimiento',
    'Esquema básico 2, 4 y 6 meses',
    'Refuerzos a los 12–18 meses y 4–5 años',
    'Puesta al día según edad pediátrica',
  ],
  estadosVacunacion: ['Aplicada', 'Pendiente', 'Programada', 'Vencida'],
  estadosCita: ['Confirmada', 'En espera', 'Atendida', 'Cancelada'],
};

export function OwnerHeaderBadge({
  syncStatus = 'Conectado a Google Sheets',
}: {
  syncStatus?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-left shadow-xs hover:bg-slate-50 transition"
        aria-expanded={open}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-600 text-xs font-bold text-white">
          VM
        </div>
        <div className="leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-900">
              {PROPIETARIO_DATA.nombre}
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200">
              Propietario
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            {PROPIETARIO_DATA.rol} · {PROPIETARIO_DATA.centroClinico}
          </p>
        </div>
        <span className="ml-1 text-xs text-slate-400">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-lg text-xs text-slate-700">
          <div className="border-b border-slate-100 pb-2.5 mb-2.5">
            <p className="font-bold text-slate-900 text-sm">{PROPIETARIO_DATA.nombre}</p>
            <p className="text-slate-600">{PROPIETARIO_DATA.rol}</p>
            <p className="text-slate-500 mt-0.5">Cédula: {PROPIETARIO_DATA.cedula}</p>
            <p className="text-slate-600 font-medium mt-0.5">
              {PROPIETARIO_DATA.centroClinico}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-lg bg-sky-50 px-3 py-2">
              <span className="font-medium text-sky-900">
                Tasa BCV ({PROPIETARIO_DATA.fechaBcv})
              </span>
              <span className="font-bold text-sky-700">
                Bs. {PROPIETARIO_DATA.tasaBcv.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
              <span className="text-slate-600">Google Sheets</span>
              <span className="font-semibold text-emerald-700">{syncStatus}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const normalized = (status || '').toLowerCase();
  let classes = 'bg-slate-100 text-slate-700 border-slate-200';

  if (
    normalized.includes('aplicad') ||
    normalized.includes('confirmad') ||
    normalized.includes('atendid') ||
    normalized.includes('pagad') ||
    normalized.includes('activo')
  ) {
    classes = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (
    normalized.includes('pendiente') ||
    normalized.includes('espera') ||
    normalized.includes('programad')
  ) {
    classes = 'bg-amber-50 text-amber-800 border-amber-200';
  } else if (
    normalized.includes('vencid') ||
    normalized.includes('cancelad') ||
    normalized.includes('anudad') ||
    normalized.includes('anulado')
  ) {
    classes = 'bg-rose-50 text-rose-700 border-rose-200';
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}
    >
      {status || 'Sin estado'}
    </span>
  );
}

export function BcvQuickConverter({ defaultUsd = 20 }: { defaultUsd?: number }) {
  const [usdAmount, setUsdAmount] = useState<string>(String(defaultUsd));
  const numericUsd = parseFloat(usdAmount);
  const bsAmount = Number.isFinite(numericUsd)
    ? numericUsd * PROPIETARIO_DATA.tasaBcv
    : 0;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
      <span className="font-medium text-slate-700">Conversión BCV:</span>
      <label className="flex items-center gap-1 text-slate-600">
        USD
        <input
          type="number"
          step="0.01"
          min="0"
          value={usdAmount}
          onChange={(e) => setUsdAmount(e.target.value)}
          className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
        />
      </label>
      <span className="text-slate-400">×</span>
      <span className="font-semibold text-slate-700">
        Bs. {PROPIETARIO_DATA.tasaBcv.toFixed(2)}
      </span>
      <span className="text-slate-400">=</span>
      <span className="font-bold text-emerald-700">
        Bs. {bsAmount.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </span>
      <span className="text-[11px] text-slate-400">({PROPIETARIO_DATA.fechaBcv})</span>
    </div>
  );
}

export function WhatsAppReminderButton({
  phone,
  patientName,
  detail,
}: {
  phone?: string;
  patientName?: string;
  detail?: string;
}) {
  const cleanPhone = (phone || '').replace(/\D/g, '');
  const text = encodeURIComponent(
    `Hola, le saludamos desde ${PROPIETARIO_DATA.centroClinico} (${PROPIETARIO_DATA.nombre}). ` +
      `Recordatorio para ${patientName || 'su representado'}${detail ? `: ${detail}` : ''}.`
  );
  const href = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${text}`
    : `https://wa.me/?text=${text}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 transition"
    >
      <span>WhatsApp</span>
    </a>
  );
}

export function MedicalPdfPrintButton({
  title = 'Récipe / Orden Médica Pediátrica',
  summary = '',
}: {
  title?: string;
  summary?: string;
}) {
  const handlePrintPdf = () => {
    const printWindow = window.open('', '_blank', 'width=800,height=650');
    if (!printWindow) {
      window.print();
      return;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #0f172a; }
            h1 { font-size: 20px; margin-bottom: 4px; color: #0369a1; }
            .meta { font-size: 12px; color: #475569; margin-bottom: 20px; border-bottom: 1px solid #cbd5e1; padding-bottom: 12px; }
            .box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; min-height: 180px; margin-bottom: 28px; white-space: pre-wrap; }
            .footer { margin-top: 40px; font-size: 12px; color: #334155; }
          </style>
        </head>
        <body>
          <h1>${PROPIETARIO_DATA.centroClinico}</h1>
          <div class="meta">
            <strong>${title}</strong><br/>
            ${PROPIETARIO_DATA.nombre} · C.I.: ${PROPIETARIO_DATA.cedula}<br/>
            ${PROPIETARIO_DATA.rol} · Fecha: ${PROPIETARIO_DATA.fechaBcv} · Tasa BCV: Bs. ${PROPIETARIO_DATA.tasaBcv.toFixed(2)}
          </div>
          <div class="box">${summary || 'Indicaciones médicas / récipe / orden clínica:\n\n'}</div>
          <div class="footer">Firma y sello: ___________________________________</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <button
      type="button"
      onClick={handlePrintPdf}
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
    >
      <span>Récipe / Orden PDF</span>
    </button>
  );
}

export function ConfiguracionCatalogCards() {
  return (
    <div className="mt-6 space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">
            Parámetros del Centro
          </p>
          <p className="mt-1.5 text-sm font-bold text-slate-900">
            {PROPIETARIO_DATA.centroClinico}
          </p>
          <p className="mt-1 text-xs text-slate-600">{PROPIETARIO_DATA.nombre}</p>
          <p className="text-xs text-slate-500">Cédula: {PROPIETARIO_DATA.cedula}</p>
          <p className="mt-1 text-xs text-slate-500">{PROPIETARIO_DATA.rol}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Tasa Oficial BCV
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900">
            Bs. {PROPIETARIO_DATA.tasaBcv.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Referencia vigente: {PROPIETARIO_DATA.fechaBcv}
          </p>
          <div className="mt-3">
            <BcvQuickConverter defaultUsd={25} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
            Estados Clínicos y Agenda
          </p>
          <div className="mt-2 space-y-2">
            <div>
              <p className="text-[11px] font-medium text-slate-500 mb-1">
                Estados de vacunación
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CATALOGOS_CLINICOS.estadosVacunacion.map((st) => (
                  <StatusPill key={st} status={st} />
                ))}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500 mb-1">
                Estados de cita
              </p>
              <div className="flex flex-wrap gap-1.5">
                {CATALOGOS_CLINICOS.estadosCita.map((st) => (
                  <StatusPill key={st} status={st} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <h4 className="text-sm font-semibold text-slate-900">Tipos de consulta</h4>
          <ul className="mt-2 list-disc pl-4 text-xs text-slate-600 space-y-1">
            {CATALOGOS_CLINICOS.tiposConsulta.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <h4 className="text-sm font-semibold text-slate-900">Vacunas PAI / SVPP</h4>
          <ul className="mt-2 list-disc pl-4 text-xs text-slate-600 space-y-1">
            {CATALOGOS_CLINICOS.vacunasPaiSvpp.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <h4 className="text-sm font-semibold text-slate-900">Esquemas de dosis</h4>
          <ul className="mt-2 list-disc pl-4 text-xs text-slate-600 space-y-1">
            {CATALOGOS_CLINICOS.esquemasDosis.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
