"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import { CreadorOrdenPdfProfesional } from "@/components/ClinicEnhancements";
import { GestionClientesYModulosEditables } from "@/components/AdminAndClinicalSuite";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("Pacientes");
  const [headers, setHeaders] = useState<string[]>([]);
  const [records, setRecords] = useState<Record<string, string>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [pacienteSeleccionadoPdf, setPacienteSeleccionadoPdf] = useState<{
    paciente: string;
    representante: string;
    diagnostico: string;
  }>({
    paciente: "",
    representante: "",
    diagnostico: "",
  });

  useEffect(() => {
    if (activeTab === "Clientes y Módulos") {
      setLoading(false);
      setError("");
      return;
    }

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

  const mostrarGeneradorPdf =
    activeTab === "Pacientes" ||
    activeTab === "Consultas" ||
    activeTab === "Farmacia y Órdenes";

  const tipoPorDefecto =
    activeTab === "Consultas" ? "Informe Médico" : "Récipe Médico";

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <main className="p-4 md:p-6 max-w-7xl mx-auto">
        <header className="bg-white border border-slate-200 rounded-lg p-4 md:p-5 mb-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Abrir menú"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-lg font-bold"
            >
              ☰
            </button>

            <div>
              <h2 className="text-xl font-bold text-[#33475b]">{activeTab}</h2>
              <p className="text-sm text-slate-500">
                {activeTab === "Clientes y Módulos"
                  ? "Panel de propietario: precios editables, clientes y vista de demostración"
                  : `${records.length} registros sincronizados desde Google Sheets`}
              </p>
            </div>
          </div>
        </header>

        {activeTab === "Clientes y Módulos" ? (
          <GestionClientesYModulosEditables />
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
                      {mostrarGeneradorPdf && (
                        <th className="px-4 py-3 font-semibold">Orden / PDF</th>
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
                          "";
                        const representanteRow =
                          row["Representante"] ||
                          row["Madre / Padre / Representante"] ||
                          row["Responsable"] ||
                          "";
                        const diagnosticoRow =
                          row["Diagnóstico"] ||
                          row["Diagnostico"] ||
                          row["Motivo"] ||
                          "";

                        return (
                          <tr key={idx} className="hover:bg-slate-50">
                            {headers.slice(0, 8).map((header) => (
                              <td key={header} className="px-4 py-3 whitespace-nowrap">
                                {row[header] || "—"}
                              </td>
                            ))}
                            {mostrarGeneradorPdf && (
                              <td className="px-4 py-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPacienteSeleccionadoPdf({
                                      paciente: nombrePaciente,
                                      representante: representanteRow,
                                      diagnostico: diagnosticoRow,
                                    })
                                  }
                                  className="rounded-md bg-[#2d3e50] px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-95"
                                >
                                  Cargar en PDF
                                </button>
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

            {mostrarGeneradorPdf && (
              <CreadorOrdenPdfProfesional
                key={`${activeTab}-${pacienteSeleccionadoPdf.paciente}-${pacienteSeleccionadoPdf.diagnostico}`}
                pacienteInicial={pacienteSeleccionadoPdf.paciente}
                representanteInicial={pacienteSeleccionadoPdf.representante}
                diagnosticoInicial={pacienteSeleccionadoPdf.diagnostico}
                defaultTipo={tipoPorDefecto}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
