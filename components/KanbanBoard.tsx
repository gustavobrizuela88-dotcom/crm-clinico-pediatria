"use client";

import React, { useMemo, useState } from "react";
import {
  badgeStyle,
  getRecordId,
  pickField,
} from "@/lib/crm-data";
import { ClinicalDocumentType, ThemePreset, ViewMode } from "@/lib/types";

interface ViewModeToggleProps {
  value: ViewMode;
  onChange: (mode: ViewMode) => void;
  theme: ThemePreset;
}

export function ViewModeToggle({ value, onChange, theme }: ViewModeToggleProps) {
  const options: { id: ViewMode; label: string; title: string }[] = [
    { id: "table", label: "Tabla", title: "Vista de tabla profesional" },
    { id: "kanban_h", label: "Kanban ↔", title: "Tablero Kanban horizontal" },
    { id: "kanban_v", label: "Kanban ↕", title: "Tablero Kanban vertical" },
  ];

  return (
    <div
      className={`inline-flex items-center rounded-xl border ${theme.borderClass} p-0.5 ${
        theme.isDark ? "bg-slate-800" : "bg-slate-100"
      }`}
    >
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            title={opt.title}
            onClick={() => onChange(opt.id)}
            style={active ? { backgroundColor: theme.accentHex } : undefined}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition whitespace-nowrap ${
              active
                ? "text-white shadow-sm"
                : theme.isDark
                ? "text-slate-300 hover:text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

interface KanbanConfig {
  groupFieldCandidates: string[];
  defaultLanes: string[];
  allowStatusMove: boolean;
}

function getKanbanConfigForTab(tabName: string): KanbanConfig {
  switch (tabName) {
    case "Agenda":
      return {
        groupFieldCandidates: ["Estado Cita", "Estado"],
        defaultLanes: [
          "Programada",
          "Confirmada",
          "En Espera",
          "Atendida",
          "Cancelada",
        ],
        allowStatusMove: true,
      };
    case "Pacientes":
      return {
        groupFieldCandidates: ["Estado", "Grupo Etario"],
        defaultLanes: ["Activo", "En seguimiento", "Alta / Inactivo"],
        allowStatusMove: true,
      };
    case "Consultas":
      return {
        groupFieldCandidates: ["Estado", "Tipo de Consulta"],
        defaultLanes: [
          "En Espera",
          "Control Niño Sano / Puericultura",
          "Consulta Patológica / Urgencia",
          "Atendida",
        ],
        allowStatusMove: true,
      };
    case "Vacunación":
      return {
        groupFieldCandidates: ["Estado Inmunización", "Estado"],
        defaultLanes: [
          "Programada",
          "Aplicada",
          "Esquema al día",
          "Pendiente refuerzo",
          "Vencida / Atrasada",
        ],
        allowStatusMove: true,
      };
    case "Farmacia y Órdenes":
      return {
        groupFieldCandidates: ["Tipo de Documento", "Estado"],
        defaultLanes: [
          "Récipe Médico",
          "Orden de Laboratorio",
          "Estudios / Eco / Rx",
          "Justificativo / Reposo",
          "Informe Médico",
          "Constancia Niño Sano",
        ],
        allowStatusMove: false,
      };
    case "Médicos":
      return {
        groupFieldCandidates: ["Especialidad / Subespecialidad", "Estado"],
        defaultLanes: ["Pediatría General y Puericultura", "Habilitado"],
        allowStatusMove: false,
      };
    case "CIE10":
      return {
        groupFieldCandidates: ["Categoría", "Estado"],
        defaultLanes: ["Puericultura y Salud Preventiva", "Respiratorio"],
        allowStatusMove: false,
      };
    default:
      return {
        groupFieldCandidates: ["Estado"],
        defaultLanes: ["Activo", "Pendiente", "Completado"],
        allowStatusMove: true,
      };
  }
}

function matchLaneName(
  rawVal: string,
  defaultLanes: string[],
  tabName: string
): string {
  const clean = (rawVal || "").trim();
  if (!clean || clean === "—") {
    return defaultLanes[0] || "Sin clasificar";
  }

  const lower = clean.toLowerCase();
  const exact = defaultLanes.find((l) => l.toLowerCase() === lower);
  if (exact) return exact;

  if (tabName === "Farmacia y Órdenes") {
    if (lower.includes("laboratorio")) return "Orden de Laboratorio";
    if (lower.includes("eco") || lower.includes("rx") || lower.includes("estudio"))
      return "Estudios / Eco / Rx";
    if (lower.includes("justificativo") || lower.includes("reposo"))
      return "Justificativo / Reposo";
    if (lower.includes("informe")) return "Informe Médico";
    if (lower.includes("niño sano") || lower.includes("constancia"))
      return "Constancia Niño Sano";
    if (lower.includes("récipe") || lower.includes("recipe"))
      return "Récipe Médico";
  }

  if (tabName === "Consultas") {
    if (lower.includes("puericultura") || lower.includes("niño sano"))
      return "Control Niño Sano / Puericultura";
    if (lower.includes("patológ") || lower.includes("urgencia"))
      return "Consulta Patológica / Urgencia";
    if (lower.includes("atendida")) return "Atendida";
    if (lower.includes("espera") || lower.includes("pendiente"))
      return "En Espera";
  }

  if (tabName === "Vacunación") {
    if (lower.includes("vencid") || lower.includes("atrasad"))
      return "Vencida / Atrasada";
    if (lower.includes("pendiente")) return "Pendiente refuerzo";
    if (lower.includes("programad")) return "Programada";
    if (lower.includes("al día") || lower.includes("al dia"))
      return "Esquema al día";
    if (lower.includes("aplicad")) return "Aplicada";
  }

  return clean;
}

interface ClinicalKanbanBoardProps {
  tabName: string;
  records: Record<string, string>[];
  orientation: "horizontal" | "vertical";
  theme: ThemePreset;
  canEdit: boolean;
  canDelete: boolean;
  onViewDetail: (row: Record<string, string>, idx: number) => void;
  onEditRow: (row: Record<string, string>, idx: number) => void;
  onDeleteRow: (row: Record<string, string>, idx: number) => void;
  onQuickStatusChange?: (
    row: Record<string, string>,
    idx: number,
    targetField: string,
    newValue: string
  ) => void;
  onOpenOrderForConsultation?: (
    row: Record<string, string>,
    docType?: ClinicalDocumentType
  ) => void;
}

export function ClinicalKanbanBoard({
  tabName,
  records,
  orientation,
  theme,
  canEdit,
  canDelete,
  onViewDetail,
  onEditRow,
  onDeleteRow,
  onQuickStatusChange,
  onOpenOrderForConsultation,
}: ClinicalKanbanBoardProps) {
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverLane, setDragOverLane] = useState<string | null>(null);

  const config = useMemo(() => getKanbanConfigForTab(tabName), [tabName]);
  const primaryField = config.groupFieldCandidates[0] || "Estado";

  const { lanes, grouped } = useMemo(() => {
    const map: Record<string, { row: Record<string, string>; idx: number }[]> = {};
    const orderedLanes = [...config.defaultLanes];

    orderedLanes.forEach((l) => {
      map[l] = [];
    });

    records.forEach((row, idx) => {
      const rawStatus = pickField(row, config.groupFieldCandidates);
      const lane = matchLaneName(rawStatus, config.defaultLanes, tabName);
      if (!map[lane]) {
        map[lane] = [];
        orderedLanes.push(lane);
      }
      map[lane].push({ row, idx });
    });

    return { lanes: orderedLanes, grouped: map };
  }, [records, config, tabName]);

  const handleDropOnLane = (lane: string) => {
    if (
      draggedIdx === null ||
      !config.allowStatusMove ||
      !onQuickStatusChange
    ) {
      setDraggedIdx(null);
      setDragOverLane(null);
      return;
    }
    const targetRow = records[draggedIdx];
    if (targetRow) {
      onQuickStatusChange(targetRow, draggedIdx, primaryField, lane);
    }
    setDraggedIdx(null);
    setDragOverLane(null);
  };

  const renderCard = (row: Record<string, string>, idx: number) => {
    const rowId = getRecordId(row, idx);
    const title =
      pickField(row, [
        "Nombres y Apellidos (Niño/a)",
        "Nombre Paciente",
        "Paciente",
        "Nombre Completo y Título",
        "Médico",
        "Descripción Clínica",
        "Descripción",
      ]) || rowId;
    const subDate = pickField(row, [
      "Fecha Consulta",
      "Fecha Cita",
      "Fecha Emisión",
      "Fecha Aplicación",
      "Fecha de Nacimiento",
      "Fecha",
      "Código CIE-10",
    ]);
    const subTime = pickField(row, ["Hora Inicio", "Hora", "Edad en Consulta", "Edad Exacta Dinámica"]);
    const rep = pickField(row, [
      "Nombre del Representante",
      "Representante",
      "Especialidad / Subespecialidad",
      "Categoría",
    ]);
    const phone = pickField(row, [
      "WhatsApp (584...)",
      "Teléfono WhatsApp",
      "Teléfono",
    ]);
    const clinicalSummary = pickField(row, [
      "Diagnóstico CIE-10",
      "Diagnóstico",
      "Vacuna (PAI / SVPP)",
      "Motivo / Tipo Cita",
      "Motivo y Anamnesis",
      "Medicamentos / Solicitudes",
      "Consultorio / Sede",
      "Último Diagnóstico",
    ]);
    const weight = pickField(row, ["Peso (kg)", "Peso Actual (kg)"]);
    const allergies = pickField(row, ["ALERTA ALERGIAS / RIESGO", "Alergias"]);
    const doctor = pickField(row, [
      "Médico Tratante",
      "Médico Asignado",
      "Médico Emisor",
    ]);
    const statusVal = pickField(row, config.groupFieldCandidates) || "Activo";

    const hasAllergyRisk =
      allergies &&
      allergies !== "—" &&
      !allergies.toLowerCase().includes("sin alergias");

    return (
      <article
        key={`${rowId}-${idx}`}
        draggable={config.allowStatusMove && canEdit}
        onDragStart={() => setDraggedIdx(idx)}
        onDragEnd={() => {
          setDraggedIdx(null);
          setDragOverLane(null);
        }}
        onClick={() => onViewDetail(row, idx)}
        style={{ backgroundColor: theme.surfaceBg }}
        className={`group rounded-xl border ${theme.borderClass} p-3.5 shadow-sm hover:shadow-md transition cursor-pointer space-y-2.5 ${
          draggedIdx === idx ? "opacity-50 ring-2 ring-sky-500" : ""
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                style={{ color: theme.accentHex }}
                className="text-[11px] font-extrabold tracking-wide"
              >
                {rowId}
              </span>
              {subDate && (
                <span className={`text-[11px] ${theme.textMuted}`}>
                  · {subDate}
                </span>
              )}
              {subTime && (
                <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                  {subTime}
                </span>
              )}
            </div>
            <h4 className="text-xs font-bold mt-1 leading-snug break-words">
              {title}
            </h4>
          </div>

          <span
            className={`shrink-0 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badgeStyle(
              statusVal
            )}`}
          >
            {statusVal}
          </span>
        </div>

        {(rep || phone) && (
          <div className={`text-[11px] ${theme.textMuted} space-y-0.5`}>
            {rep && (
              <p className="truncate">
                <span className="font-semibold">Resp./Info:</span> {rep}
              </p>
            )}
            {phone && (
              <p className="truncate">
                <span className="font-semibold">Tel/WA:</span> {phone}
              </p>
            )}
          </div>
        )}

        {clinicalSummary && (
          <div
            className={`rounded-lg border ${theme.borderClass} px-2.5 py-1.5 text-[11px] ${
              theme.isDark ? "bg-slate-800/70" : "bg-slate-50"
            }`}
          >
            <p className="line-clamp-2 font-medium">{clinicalSummary}</p>
            {(weight || doctor) && (
              <p className={`text-[10px] mt-1 ${theme.textMuted} truncate`}>
                {weight ? `Peso: ${weight} kg` : ""}
                {weight && doctor ? " · " : ""}
                {doctor ? doctor : ""}
              </p>
            )}
          </div>
        )}

        {hasAllergyRisk && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-[10px] font-bold text-rose-800 line-clamp-1">
            ⚠️ {allergies}
          </div>
        )}

        {tabName === "Consultas" && onOpenOrderForConsultation && (
          <div
            className="pt-1 border-t border-slate-200/70 space-y-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() => onOpenOrderForConsultation(row, "Récipe Médico")}
                style={{ backgroundColor: theme.accentHex }}
                className="w-full rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white hover:opacity-95 transition flex items-center justify-center gap-1"
              >
                <span>📄</span>
                <span>Crear Órdenes PDF</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { label: "Récipe", type: "Récipe Médico" },
                  { label: "Lab", type: "Orden de Laboratorio" },
                  { label: "Rx/Eco", type: "Estudios / Eco / Rx" },
                  { label: "Informe", type: "Informe Médico" },
                  { label: "Justif.", type: "Justificativo / Reposo" },
                ] as const
              ).map((shortcut) => (
                <button
                  key={shortcut.label}
                  type="button"
                  onClick={() => onOpenOrderForConsultation(row, shortcut.type)}
                  className="rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-800 hover:bg-sky-100"
                >
                  {shortcut.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div
          className="pt-1.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {config.allowStatusMove && canEdit && onQuickStatusChange ? (
            <select
              value={matchLaneName(statusVal, config.defaultLanes, tabName)}
              onChange={(e) =>
                onQuickStatusChange(row, idx, primaryField, e.target.value)
              }
              aria-label="Mover columna Kanban"
              className={`rounded-md border ${theme.borderClass} px-1.5 py-1 text-[10px] font-semibold outline-none ${
                theme.isDark
                  ? "bg-slate-800 text-slate-100"
                  : "bg-slate-50 text-slate-700"
              }`}
            >
              {lanes.map((laneOpt) => (
                <option key={laneOpt} value={laneOpt}>
                  → {laneOpt}
                </option>
              ))}
            </select>
          ) : (
            <span className={`text-[10px] ${theme.textMuted}`}>
              Clic para ficha
            </span>
          )}

          <div className="flex items-center gap-1">
            {canEdit && (
              <button
                type="button"
                onClick={() => onEditRow(row, idx)}
                className="rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                Editar
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => onDeleteRow(row, idx)}
                className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-100"
              >
                Eliminar
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  if (orientation === "vertical") {
    return (
      <div className="space-y-4">
        {lanes.map((lane) => {
          const items = grouped[lane] || [];
          const isOver = dragOverLane === lane;
          return (
            <section
              key={lane}
              onDragOver={(e) => {
                if (config.allowStatusMove) {
                  e.preventDefault();
                  setDragOverLane(lane);
                }
              }}
              onDragLeave={() => setDragOverLane(null)}
              onDrop={() => handleDropOnLane(lane)}
              className={`rounded-2xl border p-4 transition ${
                isOver
                  ? "border-sky-500 ring-2 ring-sky-500/20"
                  : theme.borderClass
              } ${theme.isDark ? "bg-slate-900/60" : "bg-slate-50/80"}`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${badgeStyle(
                      lane
                    )}`}
                  >
                    {lane}
                  </span>
                  <span className={`text-xs font-bold ${theme.textMuted}`}>
                    {items.length} registro{items.length === 1 ? "" : "s"}
                  </span>
                </div>
                {config.allowStatusMove && (
                  <span className={`text-[10px] ${theme.textMuted}`}>
                    Arrastra tarjetas aquí o cambia estado
                  </span>
                )}
              </div>

              {items.length === 0 ? (
                <div
                  className={`rounded-xl border border-dashed ${theme.borderClass} py-4 text-center text-xs ${theme.textMuted}`}
                >
                  Sin tarjetas en «{lane}»
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {items.map(({ row, idx }) => renderCard(row, idx))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-3">
      <div className="flex gap-4 min-w-max items-start">
        {lanes.map((lane) => {
          const items = grouped[lane] || [];
          const isOver = dragOverLane === lane;
          return (
            <section
              key={lane}
              onDragOver={(e) => {
                if (config.allowStatusMove) {
                  e.preventDefault();
                  setDragOverLane(lane);
                }
              }}
              onDragLeave={() => setDragOverLane(null)}
              onDrop={() => handleDropOnLane(lane)}
              className={`w-80 shrink-0 rounded-2xl border p-3.5 space-y-3 transition ${
                isOver
                  ? "border-sky-500 ring-2 ring-sky-500/20"
                  : theme.borderClass
              } ${theme.isDark ? "bg-slate-900/70" : "bg-slate-50/90"}`}
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold truncate ${badgeStyle(
                    lane
                  )}`}
                >
                  {lane}
                </span>
                <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[11px] font-extrabold text-slate-700">
                  {items.length}
                </span>
              </div>

              <div className="space-y-2.5 max-h-[65vh] overflow-y-auto pr-0.5">
                {items.length === 0 ? (
                  <div
                    className={`rounded-xl border border-dashed ${theme.borderClass} py-6 text-center text-[11px] ${theme.textMuted}`}
                  >
                    Sin tarjetas aquí
                  </div>
                ) : (
                  items.map(({ row, idx }) => renderCard(row, idx))
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
