'use client';

import React, { useState } from 'react';
import {
  PROPIETARIO_DATA,
  StatusPill,
  WhatsAppReminderButton,
  MedicalPdfPrintButton,
} from './ClinicEnhancements';

export interface ClienteComercial {
  id: string;
  centro: string;
  responsable: string;
  rifOrCi: string;
  telefono: string;
  modulo: 'Esencial ($19/mes)' | 'Clínico + Vacunas ($35/mes)' | 'Policlínica ($59/mes)';
  estado: 'Activo' | 'Pendiente' | 'Suspendido';
}

export interface RegistroConsultaPaciente {
  id: string;
  paciente: string;
  representante: string;
  telefono: string;
  fecha: string;
  motivo: string;
  diagnostico: string;
  recipe: string;
  informe: string;
}

export const MODULOS_VENTA_CRM = [
  {
    id: 'esencial',
    nombre: 'Módulo 1 · Consultorio Esencial',
    precioUsd: 19,
    idealPara: 'Pediatra o consultorio que inicia y necesita orden clínico rápido.',
    incluye: [
      'Pacientes y expediente con consultas realizadas',
      'Agenda diaria y estados de cita',
      'Récipes e informes en PDF visibles en Farmacia',
    ],
  },
  {
    id: 'clinico',
    nombre: 'Módulo 2 · Clínica + Vacunación y Caja',
    precioUsd: 35,
    idealPara: 'Consultorios con alto flujo, control PAI/SVPP y cobro en USD/Bs.',
    incluye: [
      'Todo el Módulo Esencial',
      'Esquema y estados de vacunación',
      'Presupuestos, Caja con tasa BCV y WhatsApp',
    ],
  },
  {
    id: 'policlinica',
    nombre: 'Módulo 3 · Centro / Multiespacio',
    precioUsd: 59,
    idealPara: 'Clínicas pediátricas con varios médicos, inventario y control total.',
    incluye: [
      'Todo el Módulo Clínico',
      'Inventario de vacunas e insumos',
      'Múltiples médicos, CIE-10 y control multi-cliente',
    ],
  },
];

const CLIENTES_INICIALES: ClienteComercial[] = [
  {
    id: 'CLI-001',
    centro: 'Centro Pediátrico Integral San José',
    responsable: 'Dra. Valentina Mendoza Briceño',
    rifOrCi: 'V-18.452.910',
    telefono: '584140000000',
    modulo: 'Policlínica ($59/mes)',
    estado: 'Activo',
  },
];

const CONSULTAS_DEMO: RegistroConsultaPaciente[] = [
  {
    id: 'CONS-101',
    paciente: 'Mateo Alejandro Pérez',
    representante: 'María Pérez',
    telefono: '584120000000',
    fecha: '12/12/2026',
    motivo: 'Control pediátrico y cuadro febril leve',
    diagnostico: 'J06.9 · Infección aguda de las vías respiratorias superiores',
    recipe: 'Acetaminofén gotas pediátricas según peso cada 6 horas por 3 días; hidratación oral.',
    informe: 'Paciente pediátrico vigil, hidratado, campos pulmonares claros. Control en 72 horas.',
  },
];

export function AdminClientesYModulosPanel() {
  const [clientes, setClientes] = useState<ClienteComercial[]>(CLIENTES_INICIALES);
  const [centro, setCentro] = useState('');
  const [responsable, setResponsable] = useState('');
  const [rifOrCi, setRifOrCi] = useState('');
  const [telefono, setTelefono] = useState('');
  const [modulo, setModulo] =
    useState<ClienteComercial['modulo']>('Clínico + Vacunas ($35/mes)');

  const handleCrearCliente = (e: React.FormEvent) => {
    e.preventDefault();
    if (!centro.trim() || !responsable.trim()) return;

    const nuevo: ClienteComercial = {
      id: `CLI-${String(clientes.length + 1).padStart(3, '0')}`,
      centro: centro.trim(),
      responsable: responsable.trim(),
      rifOrCi: rifOrCi.trim() || 'Por asignar',
      telefono: telefono.trim(),
      modulo,
      estado: 'Activo',
    };

    setClientes((prev) => [nuevo, ...prev]);
    setCentro('');
    setResponsable('');
    setRifOrCi('');
    setTelefono('');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">
              Panel de Administración y Propietario
            </p>
            <h3 className="text-base font-bold text-slate-900">
              {PROPIETARIO_DATA.nombre} · {PROPIETARIO_DATA.centroClinico}
            </h3>
          </div>
          <span className="text-xs font-medium text-slate-600">
            Tasa referencia BCV ({PROPIETARIO_DATA.fechaBcv}): Bs.{' '}
            {PROPIETARIO_DATA.tasaBcv.toFixed(2)}
          </span>
        </div>
      </div>

      {/* 3 Módulos comerciales de venta */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {MODULOS_VENTA_CRM.map((mod) => {
          const montoBs = mod.precioUsd * PROPIETARIO_DATA.tasaBcv;
          return (
            <div
              key={mod.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <div>
                <p className="text-sm font-bold text-slate-900">{mod.nombre}</p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-sky-700">
                    ${mod.precioUsd}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    / mes · Bs.{' '}
                    {montoBs.toLocaleString('es-VE', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-600">{mod.idealPara}</p>
                <ul className="mt-3 list-disc pl-4 text-xs text-slate-700 space-y-1">
                  {mod.incluye.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      {/* Formulario para crear cliente / consultorio / clínica */}
      <form
        onSubmit={handleCrearCliente}
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
      >
        <h4 className="text-sm font-bold text-slate-900">
          Registrar nuevo cliente (Consultorio / Clínica / Pediatra)
        </h4>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <input
            type="text"
            placeholder="Nombre del consultorio o clínica"
            value={centro}
            onChange={(e) => setCentro(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
          <input
            type="text"
            placeholder="Médico o propietario"
            value={responsable}
            onChange={(e) => setResponsable(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
          <input
            type="text"
            placeholder="Cédula o RIF (ej. V-...)"
            value={rifOrCi}
            onChange={(e) => setRifOrCi(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
          <input
            type="text"
            placeholder="WhatsApp (ej. 58414...)"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
          />
          <select
            value={modulo}
            onChange={(e) => setModulo(e.target.value as ClienteComercial['modulo'])}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
          >
            <option value="Esencial ($19/mes)">Esencial ($19/mes)</option>
            <option value="Clínico + Vacunas ($35/mes)">Clínico + Vacunas ($35/mes)</option>
            <option value="Policlínica ($59/mes)">Policlínica ($59/mes)</option>
          </select>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 transition"
          >
            Crear Cliente en CRM
          </button>
        </div>
      </form>

      {/* Listado de clientes activos */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <h4 className="text-sm font-bold text-slate-900 mb-3">
          Clientes / Clínicas Gestionadas ({clientes.length})
        </h4>
        <div className="space-y-2">
          {clientes.map((cli) => (
            <div
              key={cli.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 text-xs"
            >
              <div>
                <p className="font-bold text-slate-900">
                  {cli.centro}{' '}
                  <span className="font-normal text-slate-500">({cli.id})</span>
                </p>
                <p className="text-slate-600">
                  {cli.responsable} · {cli.rifOrCi} · Plan: <strong>{cli.modulo}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusPill status={cli.estado} />
                <WhatsAppReminderButton
                  phone={cli.telefono}
                  patientName={cli.centro}
                  detail={`Plan activo: ${cli.modulo}`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PacienteConsultaCompletaPanel({
  registros = CONSULTAS_DEMO,
}: {
  registros?: RegistroConsultaPaciente[];
}) {
  const [pacienteSeleccionado, setPacienteSeleccionado] = useState<string>(
    registros[0]?.paciente || ''
  );

  const consultasDelPaciente = registros.filter(
    (r) => !pacienteSeleccionado || r.paciente === pacienteSeleccionado
  );

  return (
    <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-slate-900">
            Historial Completo por Paciente en Consulta
          </h4>
          <p className="text-xs text-slate-500">
            Visualiza toda la consulta realizada y genera récipe o informe para imprimir en PDF.
          </p>
        </div>

        <select
          value={pacienteSeleccionado}
          onChange={(e) => setPacienteSeleccionado(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
        >
          {registros.map((item) => (
            <option key={item.id} value={item.paciente}>
              {item.paciente} ({item.fecha})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        {consultasDelPaciente.map((cons) => (
          <div
            key={cons.id}
            className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <div>
                <span className="font-bold text-slate-900 text-sm">
                  {cons.paciente}
                </span>{' '}
                <span className="text-slate-500">
                  · Representante: {cons.representante} · Fecha: {cons.fecha}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <MedicalPdfPrintButton
                  title={`Récipe Médico - ${cons.paciente}`}
                  summary={`Paciente: ${cons.paciente}\nRepresentante: ${cons.representante}\nFecha: ${cons.fecha}\nDiagnóstico: ${cons.diagnostico}\n\nRécipe:\n${cons.recipe}`}
                />
                <MedicalPdfPrintButton
                  title={`Informe Médico - ${cons.paciente}`}
                  summary={`Paciente: ${cons.paciente}\nRepresentante: ${cons.representante}\nFecha: ${cons.fecha}\nMotivo: ${cons.motivo}\nDiagnóstico: ${cons.diagnostico}\n\nInforme:\n${cons.informe}`}
                />
              </div>
            </div>

            <p>
              <strong>Motivo de consulta:</strong> {cons.motivo}
            </p>
            <p>
              <strong>Diagnóstico:</strong> {cons.diagnostico}
            </p>
            <p>
              <strong>Récipe indicado:</strong> {cons.recipe}
            </p>
            <p>
              <strong>Informe médico:</strong> {cons.informe}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FarmaciaRecipesPdfPanel({
  registros = CONSULTAS_DEMO,
}: {
  registros?: RegistroConsultaPaciente[];
}) {
  return (
    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900">
            Área de Farmacia · Récipes e Informes Listos para Imprimir en PDF
          </h4>
          <p className="text-xs text-slate-600">
            Todos los récipes e informes generados aparecen aquí para impresión o descarga en PDF.
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        {registros.map((rec) => (
          <div
            key={rec.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 text-xs"
          >
            <div className="space-y-0.5">
              <p className="font-bold text-slate-900">
                {rec.paciente}{' '}
                <span className="font-normal text-slate-500">
                  · {rec.fecha} · {rec.diagnostico}
                </span>
              </p>
              <p className="text-slate-700">
                <strong>Récipe:</strong> {rec.recipe}
              </p>
              <p className="text-slate-600">
                <strong>Informe:</strong> {rec.informe}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <MedicalPdfPrintButton
                title={`Récipe de Farmacia - ${rec.paciente}`}
                summary={`Centro: ${PROPIETARIO_DATA.centroClinico}\nPaciente: ${rec.paciente}\nFecha: ${rec.fecha}\nDiagnóstico: ${rec.diagnostico}\n\nRécipe:\n${rec.recipe}\n\nInforme:\n${rec.informe}`}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
