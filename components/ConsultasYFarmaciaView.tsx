"use client";

import React, { useMemo, useState } from "react";
import {
  ClinicalDocumentsModal,
  FarmaciaOrdenesSection,
  type ConsultationOption,
  type FarmaciaOrdenItem,
  type PatientSummaryOption,
} from "./ClinicalDocumentsModal";

export interface ConsultasYFarmaciaViewProps {
  clinicName?: string;
  subtitle?: string;
  initialConsultations?: ConsultationOption[];
  patients?: PatientSummaryOption[];
  doctors?: string[];
  defaultDoctor?: string;
  initialOrders?: FarmaciaOrdenItem[];
  onNewConsultationClick?: () => void;
  onRefreshConsultations?: () => Promise<void> | void;
  onOrderCreated?: (order: FarmaciaOrdenItem) => Promise<void> | void;
}

const DEFAULT_CONSULTATIONS: ConsultationOption[] = [
  {
    id: "CON-001",
    patientId: "PAC-001",
    patientName: "Mateo Pérez",
    date: "12/06/2026",
    cie10: "Z00.1",
    diagnosis: "Examen de salud de rutina del niño (Puericultura / Niño Sano)",
    plan: "Mantener alimentación variada rica en hierro. Vitamina D3 400 UI/día. Estimulación del lenguaje y gateo. mantener manos limpias",
    nextControl: "04/01/2024",
    status: "Eutrófico (P50 OMS)",
  },
  {
    id: "CON-002",
    patientId: "PAC-002",
    patientName: "Sofía Rodríguez",
    date: "12/12/2026",
    cie10: "J00",
    diagnosis: "Rinofaringitis aguda (Resfriado común)",
    plan: "Lavados nasales con solución fisiológica c/6h. Paracetamol 120mg/5ml: 10ml c/6h por fiebre. ¡Alérgico a Penicilina!",
    nextControl: "12/03/2024",
    status: "Eutrófico",
  },
  {
    id: "CON-003",
    patientId: "PAC-003",
    patientName: "Lucas Gómez",
    date: "14/12/2026",
    cie10: "Z00.1",
    diagnosis: "Examen de salud de rutina del niño (Puericultura / Niño Sano)",
    plan: "LME a libre demanda. Técnica de porteo y expulsión de gases. Baños de sol matutino indirecto (10 min).",
    nextControl: "10/04/2024",
    status: "Eutrófico, ganancia ponderal 38g/día",
  },
];

const DEFAULT_PATIENTS: PatientSummaryOption[] = [
  {
    id: "PAC-001",
    name: "Mateo Pérez",
    age: "1 año 4 meses",
    representative: "María Pérez",
    allergies: "Ninguna conocida",
    weightKg: "10.8",
  },
  {
    id: "PAC-002",
    name: "Sofía Rodríguez",
    age: "4 años",
    representative: "Carlos Rodríguez",
    allergies: "Penicilina",
    weightKg: "16.5",
  },
  {
    id: "PAC-003",
    name: "Lucas Gómez",
    age: "3 meses",
    representative: "Ana Gómez",
    allergies: "Ninguna conocida",
    weightKg: "6.2",
  },
];

export function ConsultasYFarmaciaView({
  clinicName = "CLÍNICA PEDIÁTRICA SAN JOSÉ",
  subtitle = "Evoluciones, antropometría y CIE-10",
  initialConsultations = DEFAULT_CONSULTATIONS,
  patients = DEFAULT_PATIENTS,
  doctors = ["Dr. Gustavo Brizuela", "Dra. Pediatra Tratante"],
  defaultDoctor,
  initialOrders = [],
  onNewConsultationClick,
  onRefreshConsultations,
  onOrderCreated,
}: ConsultasYFarmaciaViewProps) {
  const [consultations, setConsultations] =
    useState<ConsultationOption[]>(initialConsultations);
  const [searchConsultations, setSearchConsultations] = useState("");
  const [selectedConsultationDetail, setSelectedConsultationDetail] =
    useState<ConsultationOption | null>(null);
  const [editingConsultation, setEditingConsultation] =
    useState<ConsultationOption | null>(null);

  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docPatientId, setDocPatientId] = useState<string | undefined>(
    undefined
  );
  const [docConsultationId, setDocConsultationId] = useState<
    string | undefined
  >(undefined);

  const [ordenesFarmacia, setOrdenesFarmacia] =
    useState<FarmaciaOrdenItem[]>(initialOrders);
  const [busquedaFarmacia, setBusquedaFarmacia] = useState("");

  const filteredConsultations = useMemo(() => {
    const q = searchConsultations.trim().toLowerCase();
    if (!q) return consultations;
    return consultations.filter(
      (c) =>
        (c.id || "").toLowerCase().includes(q) ||
        (c.patientName || "").toLowerCase().includes(q) ||
        (c.cie10 || "").toLowerCase().includes(q) ||
        (c.diagnosis || "").toLowerCase().includes(q) ||
        (c.plan || "").toLowerCase().includes(q) ||
        (c.status || "").toLowerCase().includes(q) ||
        (c.date || "").toLowerCase().includes(q)
    );
  }, [consultations, searchConsultations]);

  const handleOpenOrderFromConsultation = (c: ConsultationOption) => {
    setDocPatientId(c.patientId);
    setDocConsultationId(c.id);
    setDocModalOpen(true);
  };

  const handleDeleteConsultation = (id: string) => {
    setConsultations((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSaveEditedConsultation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingConsultation) return;
    setConsultations((prev) =>
      prev.map((item) =>
        item.id === editingConsultation.id ? editingConsultation : item
      )
    );
    setEditingConsultation(null);
  };

  const handleAddOrderToFarmacia = async (order: FarmaciaOrdenItem) => {
    setOrdenesFarmacia((prev) => [order, ...prev]);
    if (onOrderCreated) {
      await onOrderCreated(order);
    }
  };

  const handleDeleteOrderFromFarmacia = async (id: string) => {
    setOrdenesFarmacia((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
              {clinicName}
            </span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              Módulo Pediátrico Integral
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">Consultas</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {subtitle} · {consultations.length} registro(s)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void onRefreshConsultations?.()}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => {
              if (onNewConsultationClick) {
                onNewConsultationClick();
                return;
              }
              const nextId = `CON-${String(consultations.length + 1).padStart(
                3,
                "0"
              )}`;
              setConsultations((prev) => [
                {
                  id: nextId,
                  patientId: patients[0]?.id || "PAC-001",
                  patientName: patients[0]?.name || "Paciente Nuevo",
                  date: new Date().toLocaleDateString("es-VE"),
                  cie10: "Z00.1",
                  diagnosis:
                    "Examen de salud de rutina del niño (Puericultura / Niño Sano)",
                  plan: "Control pediátrico y medidas generales.",
                  nextControl: "",
                  status: "Eutrófico",
                },
                ...prev,
              ]);
            }}
            className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700"
          >
            + Nuevo Registro
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-800">
            Registros en Consultas ({filteredConsultations.length})
          </h2>
          <input
            type="text"
            value={searchConsultations}
            onChange={(e) => setSearchConsultations(e.target.value)}
            placeholder="Buscar en Consultas..."
            className="w-full sm:w-64 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-800 focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-3">CIE-10</th>
                <th className="py-3 px-3">PLAN TERAPÉUTICO E INDICACIONES</th>
                <th className="py-3 px-3">PRÓXIMO CONTROL</th>
                <th className="py-3 px-3">ESTADO</th>
                <th className="py-3 px-3">FECHA CONSULTA</th>
                <th className="py-3 px-3 text-right">ACCIONES</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredConsultations.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-slate-500 font-medium"
                  >
                    No hay consultas registradas.
                  </td>
                </tr>
              ) : (
                filteredConsultations.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 align-top">
                    <td className="py-3.5 px-3 font-medium text-slate-800 max-w-[220px]">
                      <div>{c.diagnosis || c.cie10 || "—"}</div>
                      <div className="text-[11px] text-slate-400">
                        {c.cie10 ? `${c.cie10} · ` : ""}
                        {c.patientName || c.id}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 whitespace-pre-line leading-relaxed max-w-md">
                      {c.plan || "—"}
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                      {c.nextControl || "—"}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                        {c.status || "Registrado"}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                      {c.date || "—"}
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedConsultationDetail(c)}
                          className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                        >
                          Detalle
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingConsultation({ ...c })}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenOrderFromConsultation(c)}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          + Orden
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteConsultation(c.id)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <FarmaciaOrdenesSection
        items={ordenesFarmacia}
        busqueda={busquedaFarmacia}
        onBusquedaChange={setBusquedaFarmacia}
        onDeleteItem={handleDeleteOrderFromFarmacia}
        onOpenConsultation={(consultationId, patientId) => {
          setDocConsultationId(consultationId);
          setDocPatientId(patientId);
          setDocModalOpen(true);
        }}
        clinicHeader={{
          clinicName,
          specialty: "Pediatría Médica y Puericultura",
          mpps: "MPPS: 98.412 · CM: 14.205",
          addressPhone: "Valencia, Edo. Carabobo · Tel: (0412) 000-0000",
        }}
      />

      <ClinicalDocumentsModal
        open={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        patients={patients}
        consultations={consultations}
        doctors={doctors}
        defaultDoctor={defaultDoctor}
        clinicHeader={{
          clinicName,
          specialty: "Pediatría Médica y Puericultura",
          mpps: "MPPS: 98.412 · CM: 14.205",
          addressPhone: "Valencia, Edo. Carabobo · Tel: (0412) 000-0000",
        }}
        initialPatientId={docPatientId}
        initialConsultationId={docConsultationId}
        onGenerateOrder={handleAddOrderToFarmacia}
      />

      {selectedConsultationDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl border border-slate-200 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Detalle de Consulta · {selectedConsultationDetail.id}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedConsultationDetail(null)}
                className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>
            <div className="space-y-1.5 text-slate-700">
              <p>
                <strong>Paciente:</strong>{" "}
                {selectedConsultationDetail.patientName || "—"}
              </p>
              <p>
                <strong>Diagnóstico:</strong>{" "}
                {selectedConsultationDetail.diagnosis ||
                  selectedConsultationDetail.cie10 ||
                  "—"}
              </p>
              <p>
                <strong>Plan:</strong> {selectedConsultationDetail.plan || "—"}
              </p>
              <p>
                <strong>Próximo control:</strong>{" "}
                {selectedConsultationDetail.nextControl || "—"}
              </p>
              <p>
                <strong>Fecha:</strong> {selectedConsultationDetail.date || "—"}
              </p>
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = selectedConsultationDetail;
                  setSelectedConsultationDetail(null);
                  handleOpenOrderFromConsultation(target);
                }}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700"
              >
                + Crear Orden
              </button>
              <button
                type="button"
                onClick={() => setSelectedConsultationDetail(null)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {editingConsultation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleSaveEditedConsultation}
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl border border-slate-200 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Editar Consulta · {editingConsultation.id}
              </h3>
              <button
                type="button"
                onClick={() => setEditingConsultation(null)}
                className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>
            <div>
              <label className="block font-semibold mb-1">Diagnóstico</label>
              <input
                type="text"
                value={editingConsultation.diagnosis || ""}
                onChange={(e) =>
                  setEditingConsultation({
                    ...editingConsultation,
                    diagnosis: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                Plan Terapéutico e Indicaciones
              </label>
              <textarea
                rows={4}
                value={editingConsultation.plan || ""}
                onChange={(e) =>
                  setEditingConsultation({
                    ...editingConsultation,
                    plan: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingConsultation(null)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-sky-600 px-3.5 py-1.5 font-bold text-white hover:bg-sky-700"
              >
                Guardar Cambios
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default ConsultasYFarmaciaView;
