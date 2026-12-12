"use client";

import React, { useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";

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
}

export interface ConsultationOption {
  id: string;
  patientId?: string;
  patientName?: string;
  date?: string;
  cie10?: string;
  diagnosis?: string;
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
  contentText: string;
  createdAt: string;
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

const LAB_CHECKLIST_ITEMS = [
  "Hematología completa",
  "PCR cuantitativa",
  "Examen de orina simple",
  "Urocultivo y antibiograma",
  "Coproanálisis y sangre oculta",
  "Perfil tiroideo (TSH, T4 libre)",
  "Glicemia y urea / creatinina",
  "Hierro sérico y ferritina",
];

const IMAGING_CHECKLIST_ITEMS = [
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

function formatProperSentence(raw: string): string {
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

interface ClinicalDocumentsModalProps {
  open: boolean;
  onClose: () => void;
  patients: PatientSummaryOption[];
  consultations: ConsultationOption[];
  doctors: string[];
  defaultDoctor?: string;
  clinicHeader?: {
    clinicName: string;
    specialty: string;
    mpps: string;
    addressPhone: string;
  };
  existingDocuments?: SavedClinicalDocument[];
  onSaveDocument?: (doc: SavedClinicalDocument) => Promise<void> | void;
  initialPatientId?: string;
  initialConsultationId?: string;
}

export default function ClinicalDocumentsModal({
  open,
  onClose,
  patients,
  consultations,
  doctors,
  defaultDoctor,
  clinicHeader = {
    clinicName: "Unidad de Pediatría y Puericultura",
    specialty: "Pediatría Médica y Puericultura",
    mpps: "MPPS: 98.412 · CM: 14.205",
    addressPhone: "Valencia, Edo. Carabobo · Tel: (0412) 000-0000",
  },
  existingDocuments = [],
  onSaveDocument,
  initialPatientId,
  initialConsultationId,
}: ClinicalDocumentsModalProps) {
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
  const [allergiesText, setAllergiesText] = useState<string>(
    "No refiere alergias medicamentosas conocidas"
  );

  // Campos de Récipe Médico
  const [drugId, setDrugId] = useState<string>(PEDIATRIC_DRUGS[0].id);
  const [scheduleText, setScheduleText] = useState<string>(
    PEDIATRIC_DRUGS[0].defaultSchedule
  );
  const [prescriptionItems, setPrescriptionItems] = useState<string[]>([]);

  // Campos de Laboratorio / Estudios
  const [selectedChecks, setSelectedChecks] = useState<string[]>([
    "Hematología completa",
  ]);
  const [extraStudyText, setExtraStudyText] = useState<string>("");

  // Campos de Constancia Niño Sano, Justificativo / Reposo e Informe Médico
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
  const [statusMessage, setStatusMessage] = useState<string>("");

  useEffect(() => {
    if (!open) return;

    const firstPatient =
      patients.find((p) => p.id === initialPatientId) || patients[0];
    if (firstPatient) {
      setSelectedPatientId(firstPatient.id);
      if (firstPatient.weightKg) setWeightKg(firstPatient.weightKg);
      if (firstPatient.allergies) setAllergiesText(firstPatient.allergies);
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

  const currentPatient = useMemo(
    () => patients.find((p) => p.id === selectedPatientId) || null,
    [patients, selectedPatientId]
  );

  // Sincroniza alergias y peso al cambiar paciente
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
  }, [currentPatient]);

  // Carga diagnóstico CIE-10 cuando se selecciona una consulta vinculada
  useEffect(() => {
    if (selectedConsultationId === "__NEW_CONSULTATION__") return;
    const found = consultations.find((c) => c.id === selectedConsultationId);
    if (found) {
      if (found.cie10) setCie10Code(found.cie10);
      if (found.diagnosis) setDiagnosisDetail(found.diagnosis);
    }
  }, [selectedConsultationId, consultations]);

  // Si se elige un documento existente para editar, carga sus datos
  useEffect(() => {
    if (docMode === "__NEW_DOC__") return;
    const existing = existingDocuments.find((d) => d.id === docMode);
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

    if (existing.docType === "Récipe Médico") {
      const splitLines = existing.contentText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      setPrescriptionItems(splitLines);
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

  const activeDrug = useMemo(
    () => PEDIATRIC_DRUGS.find((d) => d.id === drugId) || PEDIATRIC_DRUGS[0],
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
    const formattedSchedule = formatProperSentence(scheduleText);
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
      return items.map((i) => formatProperSentence(i)).join("\n");
    }

    if (docType === "Orden de Laboratorio" || docType === "Estudios / Eco / Rx") {
      const parts: string[] = [];
      if (selectedChecks.length > 0) {
        parts.push(`Solicitudes seleccionadas: ${selectedChecks.join(", ")}.`);
      }
      if (extraStudyText.trim()) {
        parts.push(
          `Estudio o indicación adicional: ${formatProperSentence(extraStudyText)}`
        );
      }
      return parts.join("\n");
    }

    if (docType === "Constancia Niño Sano") {
      return formatProperSentence(certificationText);
    }

    if (docType === "Justificativo / Reposo") {
      const daysClean = Math.max(1, parseInt(restDays, 10) || 1);
      const cares = formatProperSentence(careInstructions);
      return `Se indica reposo médico por ${daysClean} día(s). ${cares}`.trim();
    }

    const summary = formatProperSentence(medicalReportSummary);
    const plan = formatProperSentence(therapeuticPlan);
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

  const handleSaveDocument = async () => {
    if (!currentPatient) {
      setStatusMessage("Selecciona un paciente antes de guardar.");
      return;
    }

    setSaving(true);
    setStatusMessage("");

    const payload: SavedClinicalDocument = {
      id: docCode,
      docType,
      patientId: currentPatient.id,
      patientName: currentPatient.name,
      consultationId:
        selectedConsultationId === "__NEW_CONSULTATION__"
          ? "NUEVA_CONSULTA"
          : selectedConsultationId,
      doctorName: doctorName.trim() || "Médico Tratante",
      cie10Code,
      diagnosisText: formatProperSentence(diagnosisDetail),
      allergies: formatProperSentence(allergiesText),
      weightKg: String(weightKg || ""),
      contentText: composedContentText,
      createdAt: new Date().toLocaleString("es-VE"),
    };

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

  const handleExportPdf = () => {
    const isHalf = pdfPageFormat === "half";
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: isHalf ? [140, 216] : "letter",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 12;
    const contentWidth = pageWidth - margin * 2;
    let y = 14;

    // Membrete clínico formal
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, isHalf ? 24 : 28, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(isHalf ? 11 : 13);
    doc.text(clinicHeader.clinicName, margin, 9);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(isHalf ? 7.5 : 8.5);
    doc.text(
      `${clinicHeader.specialty} · ${clinicHeader.mpps}`,
      margin,
      15
    );
    doc.text(clinicHeader.addressPhone, margin, isHalf ? 20 : 21);

    y = isHalf ? 30 : 35;

    // Título del documento
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(isHalf ? 11 : 13);
    doc.text(docType.toUpperCase(), margin, y);
    y += 6;

    // Datos del paciente y diagnóstico CIE-10
    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(margin, y, contentWidth, isHalf ? 24 : 26, 2, 2, "FD");

    doc.setFontSize(isHalf ? 8 : 9);
    doc.setFont("helvetica", "bold");
    doc.text(
      `Paciente: ${currentPatient?.name || "No especificado"}   |   Edad: ${
        currentPatient?.age || "—"
      }   |   Peso: ${weightKg || "—"} kg`,
      margin + 3,
      y + 6
    );
    doc.setFont("helvetica", "normal");
    doc.text(
      `Representante: ${currentPatient?.representative || "—"}`,
      margin + 3,
      y + 12
    );
    doc.setFont("helvetica", "bold");
    doc.text(
      `Diagnóstico CIE-10: ${cie10Code} — ${formatProperSentence(
        diagnosisDetail
      )}`,
      margin + 3,
      y + 18
    );

    y += isHalf ? 28 : 31;

    // Recuadro destacado de alergias
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(252, 165, 165);
    doc.roundedRect(margin, y, contentWidth, 9, 2, 2, "FD");
    doc.setTextColor(153, 27, 27);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(isHalf ? 7.5 : 8.5);
    doc.text(
      `ALERGÍAS: ${formatProperSentence(allergiesText).toUpperCase()}`,
      margin + 3,
      y + 5.8
    );

    y += 14;

    // Contenido estructurado del documento
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(isHalf ? 8.5 : 9.5);
    doc.text("INDICACIONES / CONTENIDO CLÍNICO", margin, y);
    y += 5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(isHalf ? 8 : 9);
    const wrappedLines = doc.splitTextToSize(
      composedContentText || "Sin contenido registrado.",
      contentWidth
    );
    doc.text(wrappedLines, margin, y);

    // Pie con fecha, código de documento y espacio de firma y sello del médico
    const footerTop = pageHeight - (isHalf ? 30 : 36);
    doc.setDrawColor(148, 163, 184);
    doc.line(margin, footerTop, pageWidth - margin, footerTop);

    doc.setFontSize(isHalf ? 7 : 8);
    doc.setTextColor(71, 85, 105);
    doc.text(`Código: ${docCode}`, margin, footerTop + 5);
    doc.text(
      `Fecha: ${new Date().toLocaleDateString("es-VE")}`,
      margin,
      footerTop + 10
    );

    const signX = pageWidth - margin - 62;
    doc.line(signX, footerTop + 14, pageWidth - margin, footerTop + 14);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text(doctorName || "Médico Tratante", signX, footerTop + 19);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(isHalf ? 6.5 : 7.5);
    doc.text("Firma y Sello del Médico", signX, footerTop + 24);

    const safeFileName = `${docType
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}-${docCode}.pdf`;
    doc.save(safeFileName);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 md:p-6 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden my-auto">
        {/* Encabezado del modal */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-sky-300 font-semibold">
              Expediente y Emisión Formal
            </p>
            <h2 className="text-base md:text-lg font-bold">
              Documentos Clínicos — {docType}
            </h2>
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
          {/* Selectores principales: Tipo, Paciente, Consulta vinculada, Documento nuevo/existente y Médico */}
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
                Formato de Exportación PDF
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

          {/* Resumen superior del paciente + alerta destacada de alergias */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-slate-500 block">Paciente</span>
                <strong className="text-sm text-slate-900">
                  {currentPatient?.name || "Paciente seleccionado"}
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

          {/* Diagnóstico CIE-10 vinculado */}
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

          {/* Contenido específico según el tipo de documento */}
          {docType === "Récipe Médico" && (
            <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 space-y-3 text-xs">
              <h3 className="text-sm font-bold text-slate-900">
                Calculadora Pediátrica (mg/kg) y Prescripción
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
                  ? LAB_CHECKLIST_ITEMS
                  : IMAGING_CHECKLIST_ITEMS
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
                  setCertificationText(formatProperSentence(e.target.value))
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
                      setCareInstructions(formatProperSentence(e.target.value))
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
                    setMedicalReportSummary(formatProperSentence(e.target.value))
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
                    setTherapeuticPlan(formatProperSentence(e.target.value))
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* Vista previa estructurada del documento */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">
                Vista Previa Estructurada · Código {docCode}
              </span>
              <span className="text-slate-500">
                Médico: {doctorName || "Médico Tratante"}
              </span>
            </div>
            <p className="whitespace-pre-line text-slate-700 leading-relaxed pt-1">
              {composedContentText}
            </p>
          </div>

          {statusMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
              {statusMessage}
            </div>
          )}
        </div>

        {/* Barra inferior de acciones */}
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
              onClick={handleExportPdf}
              className="rounded-xl border border-slate-900 bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-slate-100"
            >
              Exportar PDF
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
