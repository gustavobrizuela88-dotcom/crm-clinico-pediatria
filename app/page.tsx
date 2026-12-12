"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState("Pacientes");
  const [headers, setHeaders] = useState<string[]>([]);
  const [records, setRecords] = useState<Record<string, string>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  return (
    <div className="flex min-h-screen">
      <Sidebar activeTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1 p-6 overflow-x-auto">
        <header className="bg-white border border-slate-200 rounded-lg p-5 mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#33475b]">{activeTab}</h2>
            <p className="text-sm text-slate-500">
              {records.length} registros sincronizados desde Google Sheets
            </p>
          </div>
        </header>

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
                  records.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      {headers.slice(0, 8).map((header) => (
                        <td key={header} className="px-4 py-3 whitespace-nowrap">
                          {row[header] || "—"}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
