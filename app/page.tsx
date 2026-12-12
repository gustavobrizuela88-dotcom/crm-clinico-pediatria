"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import {
  OwnerHeaderBadge,
  ConfiguracionCatalogCards,
  BcvQuickConverter,
  WhatsAppReminderButton,
  MedicalPdfPrintButton,
  StatusPill,
} from "@/components/ClinicEnhancements";
import {
  AdminClientesYModulosPanel,
  PacienteConsultaCompletaPanel,
  FarmaciaRecipesPdfPanel,
  RegistroConsultaPaciente,
} from "@/components/AdminAndClinicalSuite";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("Pacientes");
  const [headers, setHeaders] = useState<string[]>([]);
  const [records, setRecords] = useState<Record<string, string>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError("");
    fetch(`/api/sheets?sheet=${encodeURIComponent(activeTab)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
          setHeaders([]);
          setRecords([]);
        } else {
          setHeaders(data.headers || []);
          setRecords(data.records || []);
        }
      })
      .catch(() => setError("No se pudo conectar con el servidor."))
      .finally(() => setLoading(false));
  }, [activeTab]);

  const isAdminView = activeTab === "Admin y Planes";

  const registrosMapeados: RegistroConsultaPaciente[] | undefined =
    records.length > 0
      ? records.map((row, index) => ({
          id: row["ID"] || row["Id"] || `REG-${index + 1}`,
          paciente:
            row["Paciente"] ||
            row["Nombre del Paciente"] ||
            row["Nombre"] ||
            `Paciente ${index + 1}`,
          representante:
            row["Representante"] ||
            row["Madre / Padre / Representante"] ||
            row["Responsable"] ||
            "—",
          telefono: row["Teléfono"] || row["Telefono"] || row["WhatsApp"] || "",
          fecha: row["Fecha"] || "12/12/2026",
          motivo: row["Motivo"] || row["Motivo de consulta"] || "Consulta pediátrica",
          diagnostico: row["Diagnóstico"] || row["Diagnostico"] || row["CIE10"] || "—",
          recipe:
            row["Récipe"] ||
            row["Recipe"] ||
            row["Indicaciones"] ||
            row["Tratamiento"] ||
            "Indicaciones según evaluación pediátrica.",
          informe:
            row["Informe"] ||
            row["Informe Médico"] ||
            row["Observaciones"] ||
            "Seguimiento clínico registrado en el sistema.",
        }))
      : undefined;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <main className="flex-1 p-4 md:p-6 overflow-x-auto">
        <header className="bg-white border border-slate-200 rounded-lg p-4 md:p-5 mb-6 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined" && window.innerWidth < 768) {
                  setMobileMenuOpen((prev) => !prev);
                } else {
                  setSidebarCollapsed((prev) => !prev);
                }
              }}
              aria-label="Alternar menú lateral"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition text-lg font-bold"
            >
              ☰
            </button>

            <div>
              <h2 className="text-xl font-bold text-[#33475b]">{activeTab}</h2>
              <p className="text-sm text-slate-500">
                {records.length} registros sincronizados desde Google Sheets
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("Admin y Planes")}
              className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-800 hover:bg-sky-100 transition"
            >
              Admin y Planes ($19 / $35 / $59)
            </button>
            <OwnerHeaderBadge
              syncStatus={error ? "Revisar conexión" : "Conectado a Google Sheets"}
            />
          </div>
        </header>

        {isAdminView ? (
          <AdminClientesYModulosPanel />
        ) : (
          <>
            {loading && (
              <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-slate-500">
                Cargando datos de {activeTab}...
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4">
                {error}
              </div>
            )}

            {!loading && !error && (
              <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto shadow-sm">
                <table className="min-w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <tr>
                      {headers.slice(0, 8).map((header) => (
                        <th key={header} className="px-4 py-3 font-semibold">
                          {header}
                        </th>
                      ))}
                      {(activeTab === "Agenda" ||
                        activeTab === "Pacientes" ||
                        activeTab === "Consultas" ||
                        activeTab === "Farmacia y Órdenes") && (
                        <th className="px-4 py-3 font-semibold">Acciones</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {records.length === 0 ? (
                      <tr>
                        <td
                          colSpan={Math.max(headers.slice(0, 8).length, 1)}
                          className="px-4 py-6 text-center text-slate-400"
                        >
                          No hay registros en esta pestaña todavía.
                        </td>
                      </tr>
                    ) : (
                      records.map((row, idx) => {
                        const nombrePaciente =
                          row["Paciente"] ||
                          row["Nombre del Paciente"] ||
                          row["Nombre"] ||
                          "Paciente";
                        const telefonoRow =
                          row["Teléfono"] || row["Telefono"] || row["WhatsApp"] || "";
                        const estadoRow =
                          row["Estado"] || row["Estatus"] || row["Estado de Cita"] || "";

                        return (
                          <tr key={idx} className="hover:bg-slate-50">
                            {headers.slice(0, 8).map((header) => {
                              const valor = row[header] || "—";
                              const esEstado =
                                header.toLowerCase().includes("estado") ||
                                header.toLowerCase().includes("estatus");

                              return (
                                <td key={header} className="px-4 py-3 whitespace-nowrap">
                                  {esEstado && row[header] ? (
                                    <StatusPill status={row[header]} />
                                  ) : (
                                    valor
                                  )}
                                </td>
                              );
                            })}

                            {(activeTab === "Agenda" ||
                              activeTab === "Pacientes" ||
                              activeTab === "Consultas" ||
                              activeTab === "Farmacia y Órdenes") && (
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  {(activeTab === "Agenda" ||
                                    activeTab === "Pacientes") && (
                                    <WhatsAppReminderButton
                                      phone={telefonoRow}
                                      patientName={nombrePaciente}
                                      detail={
                                        estadoRow ? `Estado: ${estadoRow}` : activeTab
                                      }
                                    />
                                  )}
                                  {(activeTab === "Consultas" ||
                                    activeTab === "Farmacia y Órdenes") && (
                                    <MedicalPdfPrintButton
                                      title={`${activeTab} - ${nombrePaciente}`}
                                      summary={Object.entries(row)
                                        .map(([k, v]) => `${k}: ${v}`)
                                        .join("\n")}
                                    />
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === "Consultas" && (
              <PacienteConsultaCompletaPanel registros={registrosMapeados} />
            )}

            {activeTab === "Farmacia y Órdenes" && (
              <FarmaciaRecipesPdfPanel registros={registrosMapeados} />
            )}

            {activeTab === "Presupuestos y Caja" && (
              <div className="mt-4">
                <BcvQuickConverter defaultUsd={25} />
              </div>
            )}

            {activeTab === "Configuracion" && <ConfiguracionCatalogCards />}
          </>
        )}
      </main>
    </div>
  );
}
