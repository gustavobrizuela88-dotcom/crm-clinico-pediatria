"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  escapeHtml,
  formatClinicalSentence,
  INITIAL_PATIENTS,
  isValidPatientName,
  MODAL_CIE10_OPTIONS,
  MODAL_DOCUMENT_TYPES,
  MODAL_IMAGING_ITEMS,
  MODAL_LAB_ITEMS,
  MODAL_PEDIATRIC_DRUGS,
} from "@/lib/crm-data";
import {
  ClinicalDocumentType,
  ConsultationOption,
  DoctorProfile,
  PatientSummaryOption,
  SavedClinicalDocument,
} from "@/lib/types";

function buildContentForDocumentType(
  targetType: ClinicalDocumentType,
  patient: PatientSummaryOption | null,
  consultation: ConsultationOption | null,
  weight: string,
  prescriptionLines: string[],
  freePrescriptionText: string,
  selectedChecks: string[],
  extraStudyText: string,
  indicationsPrepText: string,
  certificationText: string,
  aptitudeText: string,
  observationsText: string
): string {
  if (targetType === "Récipe Médico") {
    if (freePrescriptionText.trim()) return freePrescriptionText.trim();
    if (prescriptionLines.length > 0) return prescriptionLines.join("\n");
    if (consultation?.plan) return consultation.plan;
    return `Indicación médica para ${
      patient?.name || "paciente"
    } (${weight || patient?.weightKg || "—"} kg).`;
  }

  if (
    targetType === "Orden de Laboratorio" ||
    targetType === "Estudios / Eco / Rx"
  ) {
    const chunks: string[] = [];
    if (selectedChecks.length > 0) {
      const relevant =
        targetType === "Orden de Laboratorio"
          ? selectedChecks.filter((c) => MODAL_LAB_ITEMS.includes(c))
          : selectedChecks.filter((c) => MODAL_IMAGING_ITEMS.includes(c));
      const listToUse = relevant.length > 0 ? relevant : selectedChecks;
      chunks.push(listToUse.map((item) => `• ${item}`).join("\n"));
    } else if (targetType === "Orden de Laboratorio") {
      chunks.push(
        "• Hematología Completa + Plaquetas\n• Proteína C Reactiva (PCR) Cuantitativa\n• Examen General de Orina (Uroanálisis)"
      );
    } else {
      chunks.push(
        "• Radiografía de Tórax (PA y Lateral Pediátrica)\n• Evaluación imagenológica pediátrica según criterio clínico"
      );
    }

    if (extraStudyText.trim()) {
      chunks.push(
        `Estudio adicional: ${formatClinicalSentence(extraStudyText)}`
      );
    }
    if (indicationsPrepText.trim()) {
      chunks.push(
        `Indicaciones / Preparación: ${formatClinicalSentence(
          indicationsPrepText
        )}`
      );
    }
    return chunks.join("\n\n");
  }

  const headerLine =
    targetType === "Justificativo / Reposo"
      ? `Se hace constar que el(la) paciente ${
          patient?.name || "—"
        } fue evaluado(a) en consulta pediátrica, ameritando reposo y cuidados domiciliarios según indicación médica.`
      : targetType === "Constancia Niño Sano"
      ? `Se certifica que el(la) paciente ${
          patient?.name || "—"
        } acudió a control pediátrico de Puericultura / Niño Sano, encontrándose en adecuadas condiciones clínicas.`
      : "";

  const parts = [
    headerLine,
    certificationText.trim()
      ? formatClinicalSentence(certificationText)
      : "",
    aptitudeText.trim()
      ? `Indicaciones / Conducta: ${formatClinicalSentence(aptitudeText)}`
      : "",
    observationsText.trim()
      ? `Observaciones / Reposo / Signos de alarma: ${formatClinicalSentence(
          observationsText
        )}`
      : "",
  ].filter(Boolean);

  return parts.join("\n\n");
}

export interface ClinicalDocumentsModalProps {
  open: boolean;
  onClose: () => void;
  patients: PatientSummaryOption[];
  consultations: ConsultationOption[];
  doctors: string[];
  doctorProfiles?: DoctorProfile[];
  defaultDoctor?: string;
  clinicHeader?: {
    clinicName: string;
    specialty: string;
    mpps: string;
    addressPhone: string;
  };
  onSaveDocument?: (doc: SavedClinicalDocument) => Promise<void> | void;
  initialDocType?: ClinicalDocumentType;
  initialPatientId?: string;
  initialConsultationId?: string;
  initialDiagnosisText?: string;
  initialWeightKg?: string;
  initialContentText?: string;
}

export function ClinicalDocumentsModal({
  open,
  onClose,
  patients,
  consultations,
  doctors,
  doctorProfiles = [],
  defaultDoctor,
  clinicHeader = {
    clinicName: "CLÍNICA PEDIÁTRICA SAN JOSÉ",
    specialty: "Pediatría Médica y Puericultura",
    mpps: "MPPS: 104521 · CMDLT: 8452",
    addressPhone: "Caracas / Valencia · Atención Pediátrica Integral",
  },
  onSaveDocument,
  initialDocType = "Récipe Médico",
  initialPatientId,
  initialConsultationId,
  initialDiagnosisText,
  initialWeightKg,
  initialContentText,
}: ClinicalDocumentsModalProps) {
  const [docType, setDocType] = useState<ClinicalDocumentType>(initialDocType);
  const [selectedBatchTypes, setSelectedBatchTypes] = useState<
    ClinicalDocumentType[]
  >([initialDocType]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [selectedConsultationId, setSelectedConsultationId] =
    useState<string>("__NO_CONSULTATION__");
  const [doctorName, setDoctorName] = useState<string>("");

  const [diagnosisField, setDiagnosisField] = useState<string>("");
  const [weightKg, setWeightKg] = useState<string>("");
  const [allergiesText, setAllergiesText] = useState<string>("");

  const [drugId, setDrugId] = useState<string>(MODAL_PEDIATRIC_DRUGS[0].id);
  const [schedulePreset, setSchedulePreset] = useState<string>(
    "Dosis Estándar"
  );
  const [prescriptionLines, setPrescriptionLines] = useState<string[]>([]);
  const [freePrescriptionText, setFreePrescriptionText] = useState<string>("");

  const [selectedChecks, setSelectedChecks] = useState<string[]>([]);
  const [extraStudyText, setExtraStudyText] = useState<string>("");
  const [indicationsPrepText, setIndicationsPrepText] = useState<string>("");

  const [certificationText, setCertificationText] = useState<string>("");
  const [aptitudeText, setAptitudeText] = useState<string>("");
  const [observationsText, setObservationsText] = useState<string>("");

  const [pdfPageFormat, setPdfPageFormat] = useState<"letter" | "half">(
    "letter"
  );
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");

  const initializedForOpenRef = useRef<boolean>(false);

  const selectablePatients = useMemo(
    () =>
      patients.length > 0
        ? patients.filter((p) => isValidPatientName(p.name))
        : INITIAL_PATIENTS,
    [patients]
  );

  const syncPatientAndConsultation = useCallback(
    (
      patientId: string,
      consultationIdOverride?: string,
      activeTypeOverride?: ClinicalDocumentType,
      forceOverwriteText = false
    ) => {
      const patient =
        selectablePatients.find((p) => p.id === patientId) || null;
      const cons =
        (consultationIdOverride &&
          consultationIdOverride !== "__NO_CONSULTATION__" &&
          consultations.find((c) => c.id === consultationIdOverride)) ||
        (patient
          ? consultations.find(
              (c) =>
                (c.patientId &&
                  c.patientId.toLowerCase() === patient.id.toLowerCase()) ||
                (c.patientName &&
                  patient.name &&
                  c.patientName.toLowerCase() === patient.name.toLowerCase())
            )
          : null) ||
        null;

      setAllergiesText(
        patient?.allergies && patient.allergies.trim()
          ? patient.allergies.trim()
          : "Sin alergias registradas"
      );

      const currentKind = activeTypeOverride || docType;

      if (cons) {
        setSelectedConsultationId(cons.id);
        const diagCombined = [cons.cie10, cons.diagnosis]
          .filter(Boolean)
          .join(" - ");
        setDiagnosisField(
          diagCombined ||
            patient?.lastDiagnosis ||
            initialDiagnosisText ||
            `${MODAL_CIE10_OPTIONS[0].code} - ${MODAL_CIE10_OPTIONS[0].label}`
        );
        setWeightKg(
          cons.weightKg || patient?.weightKg || initialWeightKg || ""
        );
        if (cons.doctor) setDoctorName(cons.doctor);

        const summaryHallazgos = [
          cons.anamnesis ? `Motivo / Anamnesis: ${cons.anamnesis}` : "",
          cons.physicalExam ? `Examen Físico: ${cons.physicalExam}` : "",
          cons.vitals ? `Signos Vitales: ${cons.vitals}` : "",
          patient
            ? `Antropometría: Peso ${
                cons.weightKg || patient.weightKg || "—"
              } kg · Talla ${cons.heightCm || patient.heightCm || "—"} cm · PC ${
                cons.headCircCm || patient.headCircCm || "—"
              } cm`
            : "",
        ]
          .filter(Boolean)
          .join("\n");

        const conducta =
          cons.plan ||
          (currentKind === "Constancia Niño Sano"
            ? "Paciente en control de puericultura y niño sano, apto para actividades escolares y recreativas acorde a su edad."
            : "Continuar controles pediátricos programados y medidas generales indicadas.");

        const reposoAlarmas = [
          cons.nextControl ? `Próximo control: ${cons.nextControl}.` : "",
          "Signos de alarma: fiebre persistente o de difícil control, dificultad respiratoria, letargia, rechazo al alimento o vómitos persistentes; acudir a emergencia pediátrica de inmediato.",
        ]
          .filter(Boolean)
          .join(" ");

        if (forceOverwriteText || !certificationText.trim()) {
          setCertificationText(summaryHallazgos);
        }
        if (forceOverwriteText || !aptitudeText.trim()) {
          setAptitudeText(conducta);
        }
        if (forceOverwriteText || !observationsText.trim()) {
          setObservationsText(reposoAlarmas);
        }
        if (cons.plan && (forceOverwriteText || !freePrescriptionText.trim())) {
          setFreePrescriptionText(cons.plan);
        }
      } else if (patient) {
        setSelectedConsultationId("__NO_CONSULTATION__");
        setDiagnosisField(
          patient.lastDiagnosis ||
            initialDiagnosisText ||
            `${MODAL_CIE10_OPTIONS[0].code} - ${MODAL_CIE10_OPTIONS[0].label}`
        );
        setWeightKg(patient.weightKg || initialWeightKg || "");

        const summaryPatient = [
          `Paciente: ${patient.name} (${patient.id}) · Cédula: ${
            patient.cedula || "—"
          } · Edad: ${patient.age || "—"} (${patient.ageGroup || "—"}) · Sexo: ${
            patient.sex || "—"
          }.`,
          `Representante: ${patient.representative || "—"} (${
            patient.representativeIdDoc || "—"
          }) · WhatsApp: ${patient.phone || "—"}.`,
          `Antropometría actual: Peso ${patient.weightKg || "—"} kg · Talla ${
            patient.heightCm || "—"
          } cm · Perímetro Cefálico ${patient.headCircCm || "—"} cm · Al nacer: ${
            patient.birthAnthropometry || "—"
          } (${patient.gestationalAge || "—"}).`,
        ].join("\n");

        if (forceOverwriteText || !certificationText.trim()) {
          setCertificationText(summaryPatient);
        }
        if (forceOverwriteText || !aptitudeText.trim()) {
          setAptitudeText(
            currentKind === "Constancia Niño Sano"
              ? "Paciente en control de puericultura y niño sano, apto para actividades escolares y recreativas acorde a su edad."
              : "Seguir indicaciones médicas generales y mantener controles pediátricos periódicos."
          );
        }
        if (forceOverwriteText || !observationsText.trim()) {
          setObservationsText(
            currentKind === "Justificativo / Reposo"
              ? "Reposo relativo y cuidados en el hogar según indicación médica. Acudir a consulta si presenta signos de alarma."
              : "Observar evolución clínica y acudir a consulta ante cualquier signo de alarma o duda del representante."
          );
        }
      }
    },
    [
      selectablePatients,
      consultations,
      docType,
      initialDiagnosisText,
      initialWeightKg,
      certificationText,
      aptitudeText,
      observationsText,
      freePrescriptionText,
    ]
  );

  useEffect(() => {
    if (!open) {
      initializedForOpenRef.current = false;
      return;
    }
    if (initializedForOpenRef.current) return;
    initializedForOpenRef.current = true;

    const startType = initialDocType || "Récipe Médico";
    setDocType(startType);
    setSelectedBatchTypes([startType]);
    setStatusMessage("");
    setPrescriptionLines([]);
    setFreePrescriptionText(initialContentText || "");
    setSelectedChecks([]);
    setExtraStudyText("");
    setIndicationsPrepText("");
    setCertificationText("");
    setAptitudeText("");
    setObservationsText("");

    const initialDoc =
      defaultDoctor ||
      doctors[0] ||
      "Dr. Gustavo Brizuela (Pediatra Puericultor)";
    setDoctorName(initialDoc);

    const matchedByCons =
      initialConsultationId &&
      consultations.find((c) => c.id === initialConsultationId);

    const matchedInitial =
      selectablePatients.find((p) => p.id === initialPatientId) ||
      (matchedByCons?.patientId
        ? selectablePatients.find((p) => p.id === matchedByCons.patientId)
        : undefined) ||
      (matchedByCons?.patientName
        ? selectablePatients.find(
            (p) =>
              p.name.toLowerCase() ===
              (matchedByCons.patientName || "").toLowerCase()
          )
        : undefined) ||
      selectablePatients[0];

    const targetPatientId = matchedInitial?.id || "";
    setSelectedPatientId(targetPatientId);
    if (targetPatientId) {
      syncPatientAndConsultation(
        targetPatientId,
        initialConsultationId,
        startType,
        true
      );
    }
  }, [
    open,
    initialDocType,
    initialPatientId,
    initialConsultationId,
    initialContentText,
    defaultDoctor,
    doctors,
    consultations,
    selectablePatients,
    syncPatientAndConsultation,
  ]);

  const currentPatient = useMemo(
    () => selectablePatients.find((p) => p.id === selectedPatientId) || null,
    [selectablePatients, selectedPatientId]
  );

  const currentConsultation = useMemo(
    () =>
      selectedConsultationId !== "__NO_CONSULTATION__"
        ? consultations.find((c) => c.id === selectedConsultationId) || null
        : null,
    [consultations, selectedConsultationId]
  );

  const activeDoctorProfile = useMemo(() => {
    const clean = doctorName.toLowerCase();
    return (
      doctorProfiles.find(
        (d) =>
          d.name.toLowerCase() === clean ||
          clean.includes(d.name.toLowerCase()) ||
          d.name.toLowerCase().includes(clean)
      ) || null
    );
  }, [doctorName, doctorProfiles]);

  const activeDrug = useMemo(
    () =>
      MODAL_PEDIATRIC_DRUGS.find((d) => d.id === drugId) ||
      MODAL_PEDIATRIC_DRUGS[0],
    [drugId]
  );

  const calculatedDose = useMemo(() => {
    const kg = Math.max(0, parseFloat(String(weightKg).replace(",", ".")) || 0);
    if (kg <= 0) return null;

    const factor = schedulePreset === "Dosis Reforzada" ? 1.2 : 1;
    const totalMgDay = kg * activeDrug.mgPerKgPerDay * factor;
    const mgPerDose = totalMgDay / Math.max(1, activeDrug.dosesPerDay);
    const mlPerDose = (mgPerDose / Math.max(1, activeDrug.mgPer5Ml)) * 5;
    const hours = Math.round(24 / Math.max(1, activeDrug.dosesPerDay));

    return {
      kg,
      mgPerDose: Number(mgPerDose.toFixed(1)),
      mlPerDose: Number(mlPerDose.toFixed(1)),
      hours,
      line: `${activeDrug.label}: administrar ${mlPerDose.toFixed(
        1
      )} mL (${mgPerDose.toFixed(1)} mg) vía oral cada ${hours} horas para ${kg} kg (${schedulePreset}).`,
    };
  }, [weightKg, activeDrug, schedulePreset]);

  const handleAddDoseToPrescription = () => {
    if (!calculatedDose) return;
    setPrescriptionLines((prev) => [...prev, calculatedDose.line]);
    setFreePrescriptionText((prev) =>
      prev ? `${prev}\n${calculatedDose.line}` : calculatedDose.line
    );
  };

  const toggleChecklistItem = (item: string) => {
    setSelectedChecks((prev) => {
      const next = prev.includes(item)
        ? prev.filter((x) => x !== item)
        : [...prev, item];
      if (!indicationsPrepText.trim() && next.length > 0) {
        setIndicationsPrepText(
          "Presentarse con ayuno o indicaciones previas según el estudio solicitado y traer resultados anteriores."
        );
      }
      return next;
    });
  };

  const handleSelectOrderType = (typeItem: ClinicalDocumentType) => {
    setDocType(typeItem);
    if (!selectedBatchTypes.includes(typeItem)) {
      setSelectedBatchTypes([typeItem]);
    }
    setStatusMessage("");
  };

  const handleToggleBatchOrderType = (typeItem: ClinicalDocumentType) => {
    setSelectedBatchTypes((prev) => {
      if (prev.includes(typeItem)) {
        if (prev.length === 1) {
          setDocType(typeItem);
          return prev;
        }
        const remaining = prev.filter((t) => t !== typeItem);
        if (docType === typeItem) {
          setDocType(remaining[0]);
        }
        return remaining;
      }
      setDocType(typeItem);
      return [...prev, typeItem];
    });
  };

  const composedContentText = useMemo(
    () =>
      buildContentForDocumentType(
        docType,
        currentPatient,
        currentConsultation,
        weightKg,
        prescriptionLines,
        freePrescriptionText,
        selectedChecks,
        extraStudyText,
        indicationsPrepText,
        certificationText,
        aptitudeText,
        observationsText
      ),
    [
      docType,
      currentPatient,
      currentConsultation,
      weightKg,
      prescriptionLines,
      freePrescriptionText,
      selectedChecks,
      extraStudyText,
      indicationsPrepText,
      certificationText,
      aptitudeText,
      observationsText,
    ]
  );

  const buildDocCode = (typeItem: ClinicalDocumentType, offset = 0) => {
    const prefix = typeItem
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase();
    return `${prefix}-${(Date.now() + offset).toString().slice(-6)}`;
  };

  const handleSaveDocument = async () => {
    if (!currentPatient) {
      setStatusMessage("Selecciona un paciente en la lista desplegable.");
      return;
    }

    const typesToCreate =
      selectedBatchTypes.length > 0 ? selectedBatchTypes : [docType];

    setSaving(true);
    setStatusMessage("");

    const diagParts = diagnosisField.split(" - ");
    const parsedCie = diagParts.length > 1 ? diagParts[0].trim() : "Z00.1";
    const parsedDiagText =
      diagParts.length > 1
        ? diagParts.slice(1).join(" - ").trim()
        : diagnosisField.trim() || "Evaluación clínica pediátrica";

    try {
      for (let i = 0; i < typesToCreate.length; i++) {
        const tItem = typesToCreate[i];
        const specificContent =
          tItem === docType
            ? composedContentText
            : buildContentForDocumentType(
                tItem,
                currentPatient,
                currentConsultation,
                weightKg,
                prescriptionLines,
                freePrescriptionText,
                selectedChecks,
                extraStudyText,
                indicationsPrepText,
                certificationText,
                aptitudeText,
                observationsText
              );

        const payload: SavedClinicalDocument = {
          id: buildDocCode(tItem, i),
          docType: tItem,
          patientId: currentPatient.id,
          patientName: currentPatient.name,
          patientCedula: currentPatient.cedula,
          patientAge: currentPatient.age,
          representative: currentPatient.representative,
          consultationId:
            selectedConsultationId === "__NO_CONSULTATION__"
              ? ""
              : selectedConsultationId,
          doctorName: doctorName.trim() || "Médico Tratante",
          cie10Code: parsedCie,
          diagnosisText: parsedDiagText,
          allergies: allergiesText.trim() || "Sin alergias registradas",
          weightKg: String(weightKg || ""),
          contentText: specificContent,
          createdAt: new Date().toLocaleDateString("es-VE"),
        };

        if (onSaveDocument) {
          await onSaveDocument(payload);
        }
      }

      setStatusMessage(
        typesToCreate.length > 1
          ? `Se guardaron ${typesToCreate.length} órdenes (${typesToCreate.join(
              ", "
            )}) para ${currentPatient.name} en Farmacia y Órdenes.`
          : `Orden "${typesToCreate[0]}" guardada para ${currentPatient.name} en Farmacia y Órdenes.`
      );
    } catch {
      setStatusMessage("No se pudo guardar el documento.");
    } finally {
      setSaving(false);
    }
  };

  const handlePrintPdf = () => {
    const printWin = window.open("", "_blank", "width=880,height=960");
    if (!printWin) {
      setStatusMessage(
        "Permite las ventanas emergentes en tu navegador para generar el PDF."
      );
      return;
    }

    const typesToPrint =
      selectedBatchTypes.length > 0 ? selectedBatchTypes : [docType];
    const isHalf = pdfPageFormat === "half";
    const pageCssSize = isHalf ? "5.5in 8.5in" : "letter";
    const resolvedCredentials = activeDoctorProfile
      ? `${activeDoctorProfile.mpps} · ${activeDoctorProfile.college}`
      : clinicHeader.mpps;
    const resolvedSpecialty =
      activeDoctorProfile?.specialty || clinicHeader.specialty;

    const pagesHtml = typesToPrint
      .map((tItem, idx) => {
        const docCode = buildDocCode(tItem, idx);
        const content =
          tItem === docType
            ? composedContentText
            : buildContentForDocumentType(
                tItem,
                currentPatient,
                currentConsultation,
                weightKg,
                prescriptionLines,
                freePrescriptionText,
                selectedChecks,
                extraStudyText,
                indicationsPrepText,
                certificationText,
                aptitudeText,
                observationsText
              );
        const breakStyle =
          idx < typesToPrint.length - 1 ? "page-break-after: always;" : "";

        return `
  <section class="doc-page" style="${breakStyle}">
    <div class="header">
      <div>
        <h1>${escapeHtml(clinicHeader.clinicName)}</h1>
        <p>${escapeHtml(resolvedSpecialty)} · ${escapeHtml(resolvedCredentials)}</p>
        <p>${escapeHtml(
          activeDoctorProfile?.office || clinicHeader.addressPhone
        )}</p>
      </div>
      <div class="code-pill">${escapeHtml(docCode)}</div>
    </div>

    <div class="doc-title">${escapeHtml(tItem.toUpperCase())}</div>

    <div class="patient-box">
      <div><strong>Paciente:</strong> ${escapeHtml(
        currentPatient?.name || "Paciente seleccionado"
      )} &nbsp;|&nbsp; <strong>ID:</strong> ${escapeHtml(
          currentPatient?.id || "—"
        )} &nbsp;|&nbsp; <strong>Edad:</strong> ${escapeHtml(
          currentPatient?.age || "—"
        )} &nbsp;|&nbsp; <strong>Peso:</strong> ${escapeHtml(
          weightKg || "—"
        )} kg</div>
      <div><strong>Representante:</strong> ${escapeHtml(
        currentPatient?.representative || "—"
      )} (${escapeHtml(
          currentPatient?.representativeIdDoc || "—"
        )}) · <strong>Teléfono:</strong> ${escapeHtml(
          currentPatient?.phone || "—"
        )}</div>
      <div><strong>Diagnóstico (CIE-10):</strong> ${escapeHtml(
        diagnosisField || "—"
      )}${
          selectedConsultationId !== "__NO_CONSULTATION__"
            ? ` &nbsp;|&nbsp; <strong>Consulta:</strong> ${escapeHtml(
                selectedConsultationId
              )}`
            : ""
        }</div>
    </div>

    <div class="allergy-box">
      ALERTA DE ALERGIAS: ${escapeHtml(
        (allergiesText || "Sin alergias registradas").toUpperCase()
      )}
    </div>

    <div class="content-box">${escapeHtml(
      content || "Sin indicaciones registradas."
    )}</div>

    <div class="footer">
      <div>
        <div><strong>Código Documento:</strong> ${escapeHtml(docCode)}</div>
        <div><strong>Fecha de Emisión:</strong> ${escapeHtml(
          new Date().toLocaleDateString("es-VE")
        )}</div>
      </div>
      <div class="sign">
        ${escapeHtml(doctorName || "Médico Tratante")}<br/>
        <span style="font-weight:normal;font-size:10px;">${escapeHtml(
          resolvedCredentials
        )} · Firma y Sello</span>
      </div>
    </div>
  </section>`;
      })
      .join("\n");

    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(typesToPrint.join(" + "))} - ${escapeHtml(
      currentPatient?.name || "Paciente"
    )}</title>
  <style>
    @page { size: ${pageCssSize}; margin: 11mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI", Arial, Helvetica, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      font-size: ${isHalf ? "11px" : "13px"};
      line-height: 1.5;
    }
    .doc-page {
      padding: 4px 0;
    }
    .header {
      background: #0f172a;
      color: #ffffff;
      padding: ${isHalf ? "12px 14px" : "16px 20px"};
      border-radius: 10px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }
    .header h1 { margin: 0; font-size: ${isHalf ? "15px" : "18px"}; letter-spacing: 0.3px; }
    .header p { margin: 3px 0 0; font-size: ${
      isHalf ? "10px" : "11px"
    }; color: #cbd5e1; }
    .code-pill {
      background: rgba(255,255,255,0.14);
      border: 1px solid rgba(255,255,255,0.28);
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 11px;
      font-weight: bold;
      white-space: nowrap;
    }
    .doc-title {
      margin: 14px 0 10px;
      font-size: ${isHalf ? "13px" : "15px"};
      font-weight: 800;
      letter-spacing: 0.5px;
      color: #0369a1;
      border-bottom: 2px solid #0284c7;
      padding-bottom: 4px;
    }
    .patient-box {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 10px;
      font-size: ${isHalf ? "10.5px" : "12px"};
    }
    .patient-box div + div { margin-top: 3px; }
    .allergy-box {
      background: #fef2f2;
      border: 1px solid #fca5a5;
      color: #991b1b;
      font-weight: bold;
      border-radius: 8px;
      padding: 7px 12px;
      margin-bottom: 12px;
      font-size: ${isHalf ? "10px" : "11.5px"};
    }
    .content-box {
      min-height: ${isHalf ? "175px" : "270px"};
      white-space: pre-line;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 14px;
      background: #ffffff;
    }
    .footer {
      margin-top: 26px;
      border-top: 1px solid #94a3b8;
      padding-top: 10px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 11px;
    }
    .sign {
      width: 250px;
      border-top: 1px solid #0f172a;
      text-align: center;
      padding-top: 5px;
      font-weight: bold;
    }
  </style>
</head>
<body>
  ${pagesHtml}
  <script>
    window.onload = function () {
      window.print();
    };
  </script>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

  const handleSendWhatsAppOrder = () => {
    const cleanPhone = String(currentPatient?.phone || "").replace(/\D/g, "");
    const targetPhone =
      cleanPhone.length >= 10
        ? cleanPhone.startsWith("58")
          ? cleanPhone
          : `58${cleanPhone.replace(/^0/, "")}`
        : "";
    const summaryLines = [
      `*${clinicHeader.clinicName}* — ${docType}`,
      `Paciente: ${currentPatient?.name || "—"} (${
        currentPatient?.id || "—"
      }) · Edad: ${currentPatient?.age || "—"} · Peso: ${weightKg || "—"} kg`,
      `Representante: ${currentPatient?.representative || "—"}`,
      `Diagnóstico: ${diagnosisField || "—"}`,
      `Alergias: ${allergiesText || "Sin alergias registradas"}`,
      `Detalle:\n${composedContentText || "Sin detalles adicionales."}`,
      `Médico: ${doctorName || "Médico Tratante"}`,
    ].join("\n");

    const url = targetPhone
      ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(summaryLines)}`
      : `https://wa.me/?text=${encodeURIComponent(summaryLines)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  };

  if (!open) return null;

  const docIcon =
    docType === "Récipe Médico"
      ? "💊"
      : docType === "Orden de Laboratorio"
      ? "🧪"
      : docType === "Estudios / Eco / Rx"
      ? "🩻"
      : docType === "Justificativo / Reposo"
      ? "📋"
      : docType === "Informe Médico"
      ? "🩺"
      : "👶";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 md:p-6 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden my-auto">
        <div className="px-6 pt-5 pb-3 flex items-center justify-between gap-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <span className="text-xl leading-none">{docIcon}</span>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{docType}</h2>
              {selectedConsultationId !== "__NO_CONSULTATION__" && (
                <p className="text-[11px] font-semibold text-sky-700">
                  Vinculada a consulta {selectedConsultationId}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={docType}
              onChange={(e) =>
                handleSelectOrderType(e.target.value as ClinicalDocumentType)
              }
              aria-label="Tipo de orden o documento"
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
            >
              {MODAL_DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Cerrar"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4 max-h-[76vh] overflow-y-auto text-xs">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-bold text-slate-800">
                Órdenes PDF a emitir ({selectedBatchTypes.length} seleccionada
                {selectedBatchTypes.length === 1 ? "" : "s"}):
              </span>
              <span className="text-[11px] text-slate-500">
                Clic en el nombre para editar · (+) para combinar varias en un solo PDF
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MODAL_DOCUMENT_TYPES.map((tItem) => {
                const isActiveView = docType === tItem;
                const isInBatch = selectedBatchTypes.includes(tItem);
                return (
                  <div
                    key={tItem}
                    className={`inline-flex items-center rounded-lg border overflow-hidden text-[11px] font-semibold transition ${
                      isActiveView
                        ? "bg-sky-600 text-white border-sky-600 shadow-sm"
                        : isInBatch
                        ? "bg-sky-50 text-sky-900 border-sky-300"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectOrderType(tItem)}
                      className="px-2.5 py-1 text-left"
                    >
                      {isActiveView ? "✓ " : ""}
                      {tItem}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleBatchOrderType(tItem)}
                      title={
                        isInBatch
                          ? `Quitar ${tItem} del lote`
                          : `Incluir también ${tItem} al imprimir/guardar`
                      }
                      className={`px-1.5 py-1 border-l ${
                        isActiveView
                          ? "border-sky-500 hover:bg-sky-700"
                          : "border-slate-200 hover:bg-slate-200/70"
                      }`}
                    >
                      {isInBatch ? "×" : "+"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {!currentPatient ? (
            <div className="rounded-lg bg-sky-50 border border-sky-200 px-4 py-3 text-sky-700 font-medium">
              Seleccione un paciente para cargar su ficha clínica...
            </div>
          ) : (
            <div className="rounded-lg bg-sky-50 border border-sky-200 px-4 py-3 text-sky-950 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-slate-950">
                    {currentPatient.name}
                  </p>
                  <p className="text-[11px] text-sky-900 mt-0.5">
                    <strong>ID:</strong> {currentPatient.id} ·{" "}
                    <strong>Nacimiento:</strong>{" "}
                    {currentPatient.birthDate || "—"} · <strong>Edad:</strong>{" "}
                    {currentPatient.age || "—"} ({currentPatient.ageGroup || "—"})
                    · <strong>Sexo:</strong> {currentPatient.sex || "—"} ·{" "}
                    <strong>Sangre:</strong>{" "}
                    {currentPatient.bloodGroup || "—"}
                  </p>
                </div>
                <span className="rounded-md bg-rose-100 border border-rose-200 px-2.5 py-1 text-[11px] font-bold text-rose-800">
                  Alergias: {allergiesText || "Sin alergias registradas"}
                </span>
              </div>

              <div className="text-[11px] text-sky-900 border-t border-sky-200/80 pt-1.5 space-y-1">
                <div>
                  <strong>Representante:</strong>{" "}
                  {currentPatient.representative || "—"} (
                  {currentPatient.representativeIdDoc || "—"}) ·{" "}
                  <strong>WhatsApp:</strong> {currentPatient.phone || "—"}
                </div>
                <div>
                  <strong>Antropometría:</strong> Peso{" "}
                  {weightKg || currentPatient.weightKg || "—"} kg · Talla{" "}
                  {currentConsultation?.heightCm || currentPatient.heightCm || "—"}{" "}
                  cm · PC{" "}
                  {currentConsultation?.headCircCm ||
                    currentPatient.headCircCm ||
                    "—"}{" "}
                  cm
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Paciente
              </label>
              <select
                value={selectedPatientId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedPatientId(nextId);
                  syncPatientAndConsultation(nextId, undefined, docType, true);
                }}
                className="w-full rounded-lg border-2 border-sky-500 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none"
              >
                <option value="">-- Seleccionar paciente --</option>
                {selectablePatients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Consulta vinculada
              </label>
              <select
                value={selectedConsultationId}
                onChange={(e) => {
                  const nextConsId = e.target.value;
                  setSelectedConsultationId(nextConsId);
                  syncPatientAndConsultation(
                    selectedPatientId,
                    nextConsId,
                    docType,
                    true
                  );
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 outline-none"
              >
                <option value="__NO_CONSULTATION__">
                  -- Sin consulta vinculada --
                </option>
                {consultations.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} · {c.patientName || "Paciente"}{" "}
                    {c.cie10 ? `[${c.cie10}]` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Médico Tratante
              </label>
              <select
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 outline-none"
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
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Diagnóstico (CIE-10 / Descripción)
            </label>
            <input
              type="text"
              list="cie10-autofill-options"
              value={diagnosisField}
              onChange={(e) => setDiagnosisField(e.target.value)}
              placeholder="Ej. Z00.1 - Control de salud de rutina del niño (Puericultura)"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none"
            />
            <datalist id="cie10-autofill-options">
              {MODAL_CIE10_OPTIONS.map((opt) => (
                <option key={opt.code} value={`${opt.code} - ${opt.label}`} />
              ))}
            </datalist>
          </div>

          {docType === "Récipe Médico" && (
            <>
              <div className="rounded-xl border border-slate-200 border-l-4 border-l-sky-600 bg-slate-50/70 p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-5">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Fármaco y Presentación Pediátrica
                    </label>
                    <select
                      value={drugId}
                      onChange={(e) => setDrugId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                    >
                      {MODAL_PEDIATRIC_DRUGS.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Esquema / Pauta Estándar
                    </label>
                    <select
                      value={schedulePreset}
                      onChange={(e) => setSchedulePreset(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                    >
                      <option value="Dosis Estándar">Dosis Estándar</option>
                      <option value="Dosis Reforzada">Dosis Reforzada</option>
                    </select>
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block font-semibold text-slate-700 mb-1">
                      Peso (kg)
                    </label>
                    <input
                      type="text"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      placeholder="kg"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 placeholder-slate-400"
                    />
                  </div>
                </div>

                <div className="rounded-lg bg-emerald-50/90 border border-emerald-200 px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-emerald-800 font-medium">
                    {calculatedDose
                      ? `Dosis calculada: ${calculatedDose.mlPerDose} mL (${calculatedDose.mgPerDose} mg) cada ${calculatedDose.hours} h para ${calculatedDose.kg} kg.`
                      : "Ingrese peso (kg) para calcular dosis pediátrica."}
                  </span>

                  <button
                    type="button"
                    disabled={!calculatedDose}
                    onClick={handleAddDoseToPrescription}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      calculatedDose
                        ? "bg-sky-600 text-white hover:bg-sky-700"
                        : "bg-slate-400 text-white cursor-not-allowed"
                    }`}
                  >
                    + Agregar
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Medicamentos / Tratamiento / Posología
                </label>
                <textarea
                  rows={4}
                  value={freePrescriptionText}
                  onChange={(e) => setFreePrescriptionText(e.target.value)}
                  placeholder="Los medicamentos agregados aparecerán aquí o puede escribir libremente..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>
            </>
          )}

          {(docType === "Orden de Laboratorio" ||
            docType === "Estudios / Eco / Rx") && (
            <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {docType === "Orden de Laboratorio"
                    ? "Seleccionar Exámenes de Laboratorio"
                    : "Seleccionar Estudios de Rx / Ecografía / Imagenología"}
                </label>
                <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-300 bg-white divide-y divide-slate-100">
                  {(docType === "Orden de Laboratorio"
                    ? MODAL_LAB_ITEMS
                    : MODAL_IMAGING_ITEMS
                  ).map((item) => (
                    <label
                      key={item}
                      className="flex items-center gap-2.5 px-3.5 py-2 cursor-pointer hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={selectedChecks.includes(item)}
                        onChange={() => toggleChecklistItem(item)}
                        className="h-3.5 w-3.5 rounded border-slate-300"
                      />
                      <span className="text-slate-800">{item}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Otro examen o estudio adicional (opcional)
                </label>
                <input
                  type="text"
                  value={extraStudyText}
                  onChange={(e) => setExtraStudyText(e.target.value)}
                  placeholder="Ej. Rx de muñeca para edad ósea / Perfil férrico..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Indicaciones / Preparación
                </label>
                <textarea
                  rows={2}
                  value={indicationsPrepText}
                  onChange={(e) => setIndicationsPrepText(e.target.value)}
                  placeholder="Indicación clara de preparación o ayuno..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>
            </>
          )}

          {(docType === "Constancia Niño Sano" ||
            docType === "Justificativo / Reposo" ||
            docType === "Informe Médico") && (
            <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {docType === "Constancia Niño Sano"
                    ? "Certificación de Control de Niño Sano / Puericultura"
                    : docType === "Justificativo / Reposo"
                    ? "Motivo de Justificativo / Reposo Médico"
                    : "Resumen Clínico y Hallazgos"}
                </label>
                <textarea
                  rows={3}
                  value={certificationText}
                  onChange={(e) => setCertificationText(e.target.value)}
                  placeholder="Resumen clínico y hallazgos del paciente..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {docType === "Constancia Niño Sano"
                    ? "Aptitud Escolar / Guardería y Recomendaciones"
                    : "Indicaciones / Conducta"}
                </label>
                <textarea
                  rows={2}
                  value={aptitudeText}
                  onChange={(e) => setAptitudeText(e.target.value)}
                  placeholder="Conducta médica y recomendaciones..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Observaciones / Días de Reposo / Signos de alarma
                </label>
                <textarea
                  rows={2}
                  value={observationsText}
                  onChange={(e) => setObservationsText(e.target.value)}
                  placeholder="Días de reposo, signos de alarma o recomendaciones adicionales..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder-slate-400 outline-none"
                />
              </div>
            </>
          )}

          {statusMessage && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900">
              {statusMessage}
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={pdfPageFormat}
              onChange={(e) =>
                setPdfPageFormat(e.target.value as "letter" | "half")
              }
              aria-label="Tamaño de página PDF"
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700"
            >
              <option value="letter">PDF Carta</option>
              <option value="half">PDF Media Carta</option>
            </select>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-100"
            >
              {selectedBatchTypes.length > 1
                ? `Imprimir / PDF (${selectedBatchTypes.length})`
                : "Imprimir / PDF"}
            </button>

            <button
              type="button"
              onClick={handleSendWhatsAppOrder}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
            >
              Enviar WhatsApp
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cerrar
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveDocument()}
              className="rounded-lg bg-sky-600 px-4 py-1.5 font-bold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              {saving
                ? "Guardando..."
                : selectedBatchTypes.length > 1
                ? `Guardar ${selectedBatchTypes.length} Órdenes`
                : "Guardar Orden"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
