"use client";

import React, { useMemo, useState } from "react";
import {
  badgeStyle,
  escapeHtml,
  formatBcvRate,
  formatBs,
} from "@/lib/crm-data";
import {
  BillingRecord,
  InventoryItemRecord,
  PatientSummaryOption,
  ServiceCostItem,
  ThemePreset,
  ViewMode,
} from "@/lib/types";
import { ViewModeToggle } from "./KanbanBoard";

interface BillingViewProps {
  activeClientName: string;
  planName: string;
  bcvRate: number;
  theme: ThemePreset;
  billingRecords: BillingRecord[];
  serviceCosts: ServiceCostItem[];
  patientOptions: PatientSummaryOption[];
  searchTerm: string;
  setSearchTerm: (s: string) => void;
  onUpdateServiceCostPrice: (id: string, nextPrice: string) => void;
  onOpenNewBilling: () => void;
  onOpenEditBilling: (item: BillingRecord) => void;
  onQuickChangeBillingStatus: (
    item: BillingRecord,
    nextStatus: BillingRecord["status"]
  ) => void;
  onRefreshFromSheets: () => void;
  sidebarOpen: boolean;
  renderHamburgerButton: (inside?: boolean) => React.ReactNode;
  actionFeedback: string;
  setActionFeedback: (msg: string) => void;
  inputBaseClass: string;
}

export function BillingView({
  activeClientName,
  planName,
  bcvRate,
  theme,
  billingRecords,
  serviceCosts,
  patientOptions,
  searchTerm,
  setSearchTerm,
  onUpdateServiceCostPrice,
  onOpenNewBilling,
  onOpenEditBilling,
  onQuickChangeBillingStatus,
  onRefreshFromSheets,
  sidebarOpen,
  renderHamburgerButton,
  actionFeedback,
  setActionFeedback,
  inputBaseClass,
}: BillingViewProps) {
  const [billingFilter, setBillingFilter] = useState<
    "Todos" | "Pagado" | "Presupuesto" | "Pendiente"
  >("Todos");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [activeBillingId, setActiveBillingId] = useState<string>(
    billingRecords[0]?.id || ""
  );
  const [receiptBilling, setReceiptBilling] = useState<BillingRecord | null>(
    null
  );

  const filteredBilling = useMemo(() => {
    return billingRecords.filter((item) => {
      const matchesTab =
        billingFilter === "Todos" ? true : item.status === billingFilter;
      const q = searchTerm.trim().toLowerCase();
      if (!q) return matchesTab;
      return (
        matchesTab &&
        (item.patientName.toLowerCase().includes(q) ||
          item.patientId.toLowerCase().includes(q) ||
          item.concept.toLowerCase().includes(q) ||
          item.representative.toLowerCase().includes(q) ||
          (item.phone || "").toLowerCase().includes(q) ||
          item.reference.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q))
      );
    });
  }, [billingRecords, billingFilter, searchTerm]);

  const metrics = useMemo(() => {
    const paidItems = billingRecords.filter((b) => b.status === "Pagado");
    const pendingItems = billingRecords.filter((b) => b.status !== "Pagado");
    const paidUsd = paidItems.reduce((acc, b) => acc + b.amountUsd, 0);
    const pendingUsd = pendingItems.reduce((acc, b) => acc + b.amountUsd, 0);

    const consultUsd = billingRecords
      .filter(
        (b) =>
          b.category === "Consulta" ||
          b.concept.toLowerCase().includes("consulta") ||
          b.concept.toLowerCase().includes("control")
      )
      .reduce((acc, b) => acc + b.amountUsd, 0);

    const otherServicesUsd = billingRecords
      .filter(
        (b) =>
          !(
            b.category === "Consulta" ||
            b.concept.toLowerCase().includes("consulta") ||
            b.concept.toLowerCase().includes("control")
          )
      )
      .reduce((acc, b) => acc + b.amountUsd, 0);

    const byMethod = {
      pagoMovil: paidItems
        .filter((b) => b.method === "Pago Móvil")
        .reduce((acc, b) => acc + b.amountUsd, 0),
      zelle: paidItems
        .filter((b) => b.method === "Zelle")
        .reduce((acc, b) => acc + b.amountUsd, 0),
      efectivo: paidItems
        .filter((b) => b.method === "Efectivo USD")
        .reduce((acc, b) => acc + b.amountUsd, 0),
    };

    return {
      paidCount: paidItems.length,
      pendingCount: pendingItems.length,
      paidUsd,
      pendingUsd,
      consultUsd,
      otherServicesUsd,
      byMethod,
    };
  }, [billingRecords]);

  const activeBillingItem = useMemo(
    () =>
      billingRecords.find((b) => b.id === activeBillingId) ||
      billingRecords[billingRecords.length - 1] ||
      null,
    [billingRecords, activeBillingId]
  );

  const handlePrintReceipt = (rec: BillingRecord) => {
    const win = window.open("", "_blank", "width=720,height=780");
    if (!win) {
      window.print();
      return;
    }
    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Recibo ${escapeHtml(rec.id ?? "")} - ${escapeHtml(rec.patientName ?? "")}</title>
  <style>
    body { font-family: "Segoe UI", Arial, sans-serif; padding: 28px; color: #0f172a; }
    .card { max-width: 580px; margin: 0 auto; border: 1.5px solid #cbd5e1; border-radius: 12px; overflow: hidden; }
    .head { background: #0f172a; color: #fff; padding: 18px 22px; }
    .head h1 { margin: 0; font-size: 17px; }
    .head p { margin: 4px 0 0; font-size: 12px; color: #7dd3fc; }
    .body { padding: 20px 22px; font-size: 13px; }
    .row { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px solid #e2e8f0; }
    .total { font-size: 16px; font-weight: 800; color: #047857; border-bottom: 0; padding-top: 14px; }
    .foot { background: #f8fafc; padding: 12px 22px; font-size: 11px; color: #475569; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="head">
      <h1>${escapeHtml(activeClientName ?? "")}</h1>
      <p>Comprobante de Pago / Presupuesto · ${escapeHtml(rec.id ?? "")}</p>
    </div>
    <div class="body">
      <div class="row"><span>Fecha:</span><strong>${escapeHtml(rec.date ?? "")}</strong></div>
      <div class="row"><span>Paciente:</span><strong>${escapeHtml(rec.patientName ?? "")} (${escapeHtml(rec.patientId ?? "")})</strong></div>
      <div class="row"><span>Representante:</span><span>${escapeHtml(rec.representative ?? "")}</span></div>
      <div class="row"><span>Concepto:</span><span>${escapeHtml(rec.concept ?? "")}</span></div>
      <div class="row"><span>Método / Referencia:</span><span>${escapeHtml(rec.method ?? "")} · ${escapeHtml(rec.reference ?? "")}</span></div>
      <div class="row"><span>Estado:</span><strong>${escapeHtml(rec.status ?? "")}</strong></div>
      <div class="row"><span>Tasa BCV aplicada:</span><span>Bs. ${formatBcvRate(bcvRate)} / $</span></div>
      <div class="row total"><span>TOTAL:</span><span>$${rec.amountUsd.toFixed(2)} (Bs. ${formatBs(rec.amountUsd, bcvRate)})</span></div>
    </div>
    <div class="foot">Emitido desde CRM Clínico Pediátrico · Documento administrativo</div>
  </div>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`;
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  return (
    <>
      <header
        style={{ backgroundColor: theme.surfaceBg }}
        className={`border ${theme.borderClass} rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {!sidebarOpen && renderHamburgerButton(false)}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                style={{ color: theme.accentHex }}
                className="text-xs font-extrabold uppercase tracking-wide"
              >
                {activeClientName}
              </span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-md border ${theme.borderClass} ${theme.textMuted}`}
              >
                {planName}
              </span>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                Tasa BCV: Bs. {formatBcvRate(bcvRate)} / $
              </span>
            </div>
            <h1 className="text-lg md:text-xl font-bold mt-0.5">
              Presupuestos y Caja
            </h1>
            <p className={`text-xs ${theme.textMuted}`}>
              Cobros, presupuestos y seguimiento · {billingRecords.length} registro(s)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefreshFromSheets}
            className={`rounded-xl border ${theme.borderClass} px-3.5 py-2 text-xs font-semibold hover:bg-slate-50/70`}
          >
            Sincronizar Sheets
          </button>
          <button
            type="button"
            onClick={onOpenNewBilling}
            style={{ backgroundColor: theme.accentHex }}
            className="rounded-xl px-4 py-2 text-xs font-bold text-white hover:opacity-95"
          >
            + Registrar Cobro
          </button>
        </div>
      </header>

      {actionFeedback && (
        <div
          style={{ backgroundColor: theme.surfaceBg }}
          className={`border ${theme.borderClass} rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3`}
        >
          <span>{actionFeedback}</span>
          <button
            type="button"
            onClick={() => setActionFeedback("")}
            className={theme.textMuted}
          >
            Cerrar
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          style={{ backgroundColor: theme.surfaceBg }}
          className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
        >
          <p className={`text-xs font-semibold ${theme.textMuted}`}>Cobrado</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">
            ${metrics.paidUsd.toFixed(2)}
          </p>
          <p className={`text-xs mt-1 ${theme.textMuted}`}>
            Bs. {formatBs(metrics.paidUsd, bcvRate)} en {metrics.paidCount} cobros
          </p>
        </div>

        <div
          style={{ backgroundColor: theme.surfaceBg }}
          className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
        >
          <p className={`text-xs font-semibold ${theme.textMuted}`}>
            Por cobrar / Presupuestos
          </p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">
            ${metrics.pendingUsd.toFixed(2)}
          </p>
          <p className={`text-xs mt-1 ${theme.textMuted}`}>
            Bs. {formatBs(metrics.pendingUsd, bcvRate)} en {metrics.pendingCount}{" "}
            presupuesto(s)
          </p>
        </div>

        <div
          style={{ backgroundColor: theme.surfaceBg }}
          className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
        >
          <p className={`text-xs font-semibold ${theme.textMuted}`}>
            Métodos de pago
          </p>
          <div className="mt-1.5 space-y-1 text-xs">
            <div className="flex justify-between">
              <span>Pago Móvil:</span>
              <strong>${metrics.byMethod.pagoMovil.toFixed(2)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Zelle:</span>
              <strong>${metrics.byMethod.zelle.toFixed(2)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Efectivo USD:</span>
              <strong>${metrics.byMethod.efectivo.toFixed(2)}</strong>
            </div>
          </div>
        </div>
      </section>

      <section
        style={{ backgroundColor: theme.surfaceBg }}
        className={`border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-3`}
      >
        <div>
          <h2 className="text-sm font-bold">
            Tarifario de Servicios y Consultas (Editable)
          </h2>
          <p className={`text-xs ${theme.textMuted}`}>
            Consultas: ${metrics.consultUsd.toFixed(2)} (Bs.{" "}
            {formatBs(metrics.consultUsd, bcvRate)}) · Otros servicios: $
            {metrics.otherServicesUsd.toFixed(2)} (Bs.{" "}
            {formatBs(metrics.otherServicesUsd, bcvRate)})
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/80">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-3.5">Rubro / Servicio</th>
                <th className="py-3 px-3.5">Tipo</th>
                <th className="py-3 px-3.5">Detalle</th>
                <th className="py-3 px-3.5">Costo (USD / Bs. BCV)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {serviceCosts.map((sc) => (
                <tr key={sc.id} className="hover:bg-sky-50/40 transition-colors">
                  <td className="py-3 px-3.5 font-semibold">{sc.serviceName}</td>
                  <td className="py-3 px-3.5">
                    <span className="px-2.5 py-0.5 rounded-full border text-[11px] font-semibold bg-sky-50 text-sky-700 border-sky-200">
                      {sc.category}
                    </span>
                  </td>
                  <td className={`py-3 px-3.5 ${theme.textMuted}`}>{sc.notes}</td>
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span>$</span>
                      <input
                        type="number"
                        step="0.01"
                        value={sc.priceUsd}
                        onChange={(e) =>
                          onUpdateServiceCostPrice(sc.id, e.target.value)
                        }
                        className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-900"
                      />
                      <span className={theme.textMuted}>
                        · Bs. {formatBs(sc.priceUsd ?? 0, bcvRate)}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <section
          style={{ backgroundColor: theme.surfaceBg }}
          className={`xl:col-span-8 border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-4`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { key: "Todos", label: `Todos (${billingRecords.length})` },
                  {
                    key: "Pagado",
                    label: `Pagados (${metrics.paidCount})`,
                  },
                  {
                    key: "Presupuesto",
                    label: `Presupuestos (${metrics.pendingCount})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setBillingFilter(tab.key)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    billingFilter === tab.key
                      ? "bg-sky-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ViewModeToggle
                value={viewMode}
                onChange={setViewMode}
                theme={theme}
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar paciente, concepto o ref..."
                className={`${inputBaseClass} sm:w-56`}
              />
            </div>
          </div>

          {viewMode === "table" ? (
            <div className="overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3 px-3.5">Paciente y fecha</th>
                    <th className="py-3 px-3.5">Representante y tel.</th>
                    <th className="py-3 px-3.5">Concepto</th>
                    <th className="py-3 px-3.5">Monto</th>
                    <th className="py-3 px-3.5">Método y ref.</th>
                    <th className="py-3 px-3.5">Estado</th>
                    <th className="py-3 px-3.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBilling.map((row) => {
                    const isSelected = activeBillingItem?.id === row.id;
                    const matchedPat = patientOptions.find(
                      (p) => p.id === row.patientId
                    );
                    const displayPhone = row.phone || matchedPat?.phone || "—";
                    return (
                      <tr
                        key={row.id}
                        onClick={() => setActiveBillingId(row.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? "bg-sky-50/70" : "hover:bg-slate-50/80"
                        }`}
                      >
                        <td className="py-3.5 px-3.5">
                          <div className="font-bold">{row.patientName}</div>
                          <div className={`text-[11px] ${theme.textMuted}`}>
                            {row.id} · {row.date}
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5">
                          <div className="font-medium">{row.representative}</div>
                          <div className={`text-[11px] ${theme.textMuted}`}>
                            Tel: {displayPhone}
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5">
                          <div className="font-medium">{row.concept}</div>
                          <div className={`text-[11px] ${theme.textMuted}`}>
                            {row.category}
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5 whitespace-nowrap">
                          <div className="font-bold">
                            ${row.amountUsd.toFixed(2)}
                          </div>
                          <div className={`text-[11px] ${theme.textMuted}`}>
                            Bs. {formatBs(row.amountUsd, bcvRate)}
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5">
                          <div className="font-medium">{row.method}</div>
                          <div className={`text-[11px] ${theme.textMuted}`}>
                            {row.reference}
                          </div>
                        </td>
                        <td className="py-3.5 px-3.5 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold ${badgeStyle(
                              row.status
                            )}`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td
                          className="py-3.5 px-3.5 whitespace-nowrap text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenEditBilling(row)}
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => setReceiptBilling(row)}
                              className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-700"
                            >
                              Recibo
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div
              className={
                viewMode === "kanban_h"
                  ? "flex gap-4 overflow-x-auto pb-2"
                  : "space-y-4"
              }
            >
              {(["Presupuesto", "Pendiente", "Pagado"] as const).map((lane) => {
                const laneRows = filteredBilling.filter(
                  (r) => r.status === lane
                );
                return (
                  <div
                    key={lane}
                    className={`${
                      viewMode === "kanban_h" ? "w-80 shrink-0" : "w-full"
                    } rounded-2xl border ${theme.borderClass} p-3.5 space-y-2.5 ${
                      theme.isDark ? "bg-slate-900/60" : "bg-slate-50/90"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${badgeStyle(
                          lane
                        )}`}
                      >
                        {lane}
                      </span>
                      <span className="text-xs font-bold text-slate-500">
                        {laneRows.length}
                      </span>
                    </div>
                    <div
                      className={
                        viewMode === "kanban_v"
                          ? "grid grid-cols-1 md:grid-cols-2 gap-3"
                          : "space-y-2.5"
                      }
                    >
                      {laneRows.map((row) => (
                        <div
                          key={row.id}
                          onClick={() => setActiveBillingId(row.id)}
                          style={{ backgroundColor: theme.surfaceBg }}
                          className={`rounded-xl border ${theme.borderClass} p-3 shadow-sm space-y-2 text-xs cursor-pointer`}
                        >
                          <div className="flex justify-between gap-2">
                            <div>
                              <span className="text-[10px] font-bold text-sky-600">
                                {row.id} · {row.date}
                              </span>
                              <h4 className="font-bold">{row.patientName}</h4>
                            </div>
                            <span className="font-extrabold text-emerald-700">
                              ${row.amountUsd.toFixed(2)}
                            </span>
                          </div>
                          <p className={theme.textMuted}>{row.concept}</p>
                          <div className="flex items-center justify-between gap-1 pt-2 border-t border-slate-200/70">
                            <select
                              value={row.status}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                onQuickChangeBillingStatus(
                                  row,
                                  e.target.value as BillingRecord["status"]
                                )
                              }
                              className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800"
                            >
                              <option value="Presupuesto">→ Presupuesto</option>
                              <option value="Pendiente">→ Pendiente</option>
                              <option value="Pagado">→ Pagado</option>
                            </select>
                            <div
                              className="flex gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => onOpenEditBilling(row)}
                                className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => setReceiptBilling(row)}
                                className="rounded bg-sky-600 px-2 py-0.5 text-[10px] font-semibold text-white"
                              >
                                Recibo
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {activeBillingItem && (
          <aside
            style={{ backgroundColor: theme.surfaceBg }}
            className={`xl:col-span-4 border ${theme.borderClass} rounded-2xl p-4 shadow-sm space-y-3`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                Seguimiento y Caja · {activeBillingItem.id}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full border text-[10px] font-semibold ${badgeStyle(
                  activeBillingItem.status
                )}`}
              >
                {activeBillingItem.status}
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1 text-xs">
              <p className="font-bold text-slate-900">
                {activeBillingItem.patientName}
              </p>
              <p className="text-slate-600">
                Representante: {activeBillingItem.representative}
              </p>
              <p className="text-slate-600">
                Teléfono:{" "}
                {activeBillingItem.phone ||
                  patientOptions.find(
                    (p) => p.id === activeBillingItem.patientId
                  )?.phone ||
                  "—"}
              </p>
              <p className="text-slate-600">
                Concepto: {activeBillingItem.concept}
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
              <p className="font-bold">Detalle de seguimiento:</p>
              <p className="mt-0.5">{activeBillingItem.followUpNote}</p>
            </div>

            <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-sky-950 flex items-center justify-between">
              <span>Tasa BCV aplicada:</span>
              <strong>Bs. {formatBcvRate(bcvRate)} / $</strong>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const msg = encodeURIComponent(
                    `Hola ${
                      activeBillingItem.representative
                    }, saludos de ${activeClientName}. Le compartimos el detalle de ${
                      activeBillingItem.concept
                    } para ${
                      activeBillingItem.patientName
                    }: $${activeBillingItem.amountUsd.toFixed(
                      2
                    )} (Bs. ${formatBs(
                      activeBillingItem.amountUsd,
                      bcvRate
                    )} a tasa BCV Bs. ${formatBcvRate(bcvRate)}).`
                  );
                  window.open(
                    `https://wa.me/?text=${msg}`,
                    "_blank",
                    "noopener,noreferrer"
                  );
                }}
                className="w-full rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
              >
                Enviar por WhatsApp
              </button>
            </div>
          </aside>
        )}
      </div>

      {receiptBilling && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sky-300 font-bold">
                  {activeClientName}
                </p>
                <h2 className="text-base font-bold">
                  Comprobante · {receiptBilling.id}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReceiptBilling(null)}
                className="text-slate-300 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Paciente:</span>
                <strong>{receiptBilling.patientName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Representante:</span>
                <span>{receiptBilling.representative}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Concepto:</span>
                <span>{receiptBilling.concept}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Método / Ref.:</span>
                <span>
                  {receiptBilling.method} · {receiptBilling.reference}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                <span className="font-bold">Total:</span>
                <strong className="text-emerald-700">
                  ${receiptBilling.amountUsd.toFixed(2)} (Bs.{" "}
                  {formatBs(receiptBilling.amountUsd, bcvRate)})
                </strong>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => handlePrintReceipt(receiptBilling)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
              >
                Imprimir / PDF
              </button>
              <button
                type="button"
                onClick={() => setReceiptBilling(null)}
                className="rounded-xl bg-sky-600 px-4 py-1.5 font-bold text-white hover:bg-sky-700"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

interface InventoryViewProps {
  activeClientName: string;
  planName: string;
  theme: ThemePreset;
  inventoryItems: InventoryItemRecord[];
  patientOptions: PatientSummaryOption[];
  searchTerm: string;
  setSearchTerm: (s: string) => void;
  onAdjustStock: (id: string, deltaIn: number, deltaOut: number) => void;
  onCommitInlineCost: (id: string, nextCost: number) => void;
  onOpenNewInventory: () => void;
  onOpenEditInventory: (item: InventoryItemRecord) => void;
  onRefreshFromSheets: () => void;
  sidebarOpen: boolean;
  renderHamburgerButton: (inside?: boolean) => React.ReactNode;
  actionFeedback: string;
  setActionFeedback: (msg: string) => void;
  inputBaseClass: string;
}

export function InventoryView({
  activeClientName,
  planName,
  theme,
  inventoryItems,
  patientOptions,
  searchTerm,
  setSearchTerm,
  onAdjustStock,
  onCommitInlineCost,
  onOpenNewInventory,
  onOpenEditInventory,
  onRefreshFromSheets,
  sidebarOpen,
  renderHamburgerButton,
  actionFeedback,
  setActionFeedback,
  inputBaseClass,
}: InventoryViewProps) {
  const [inventoryFilter, setInventoryFilter] = useState<
    "Todos" | "Stock Crítico" | "Biológicos / Vacunas" | "Descartables"
  >("Todos");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [editingCostId, setEditingCostId] = useState<string | null>(null);
  const [editingCostValue, setEditingCostValue] = useState<string>("");

  const computedInventory = useMemo(() => {
    return inventoryItems.map((item, idx) => {
      const currentStock = Math.max(
        0,
        item.initialStock + item.inQty - item.outQty
      );
      const isCritical = currentStock <= item.minStock;
      const associatedPatient =
        patientOptions[idx % Math.max(1, patientOptions.length)];
      return {
        ...item,
        currentStock,
        isCritical,
        statusLabel: isCritical ? "Stock Crítico" : "Disponible",
        associatedPatientName: associatedPatient?.name || "—",
        associatedRepresentative: associatedPatient?.representative || "—",
        associatedPhone: associatedPatient?.phone || "—",
      };
    });
  }, [inventoryItems, patientOptions]);

  const filteredInventory = useMemo(() => {
    return computedInventory.filter((item) => {
      const matchesFilter =
        inventoryFilter === "Todos"
          ? true
          : inventoryFilter === "Stock Crítico"
          ? item.isCritical
          : item.category === inventoryFilter;

      const q = searchTerm.trim().toLowerCase();
      if (!q) return matchesFilter;
      return (
        matchesFilter &&
        (item.name.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.lot.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.associatedPatientName.toLowerCase().includes(q))
      );
    });
  }, [computedInventory, inventoryFilter, searchTerm]);

  const metrics = useMemo(() => {
    const criticalCount = computedInventory.filter((i) => i.isCritical).length;
    const costValue = computedInventory.reduce(
      (sum, i) => sum + i.currentStock * i.costUsd,
      0
    );
    const saleValue = computedInventory.reduce(
      (sum, i) => sum + i.currentStock * i.salePriceUsd,
      0
    );
    return {
      totalItems: computedInventory.length,
      criticalCount,
      costValue,
      saleValue,
    };
  }, [computedInventory]);

  const handleCommitCost = (id: string) => {
    const parsed = parseFloat(editingCostValue);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      onCommitInlineCost(id, Number(parsed.toFixed(2)));
    }
    setEditingCostId(null);
  };

  return (
    <>
      <header
        style={{ backgroundColor: theme.surfaceBg }}
        className={`border ${theme.borderClass} rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {!sidebarOpen && renderHamburgerButton(false)}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                style={{ color: theme.accentHex }}
                className="text-xs font-extrabold uppercase tracking-wide"
              >
                {activeClientName}
              </span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-md border ${theme.borderClass} ${theme.textMuted}`}
              >
                {planName}
              </span>
            </div>
            <h1 className="text-lg md:text-xl font-bold mt-0.5">
              Inventario Vacunas e Insumos
            </h1>
            <p className={`text-xs ${theme.textMuted}`}>
              Existencias, lotes e insumos · {metrics.totalItems} registro(s)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefreshFromSheets}
            className={`rounded-xl border ${theme.borderClass} px-3 py-2 text-xs font-semibold hover:bg-slate-50/70`}
          >
            Sincronizar Sheets
          </button>
          <button
            type="button"
            onClick={onOpenNewInventory}
            style={{ backgroundColor: theme.accentHex }}
            className="rounded-xl px-4 py-2 text-xs font-bold text-white hover:opacity-95"
          >
            + Nuevo Ítem
          </button>
        </div>
      </header>

      {actionFeedback && (
        <div
          style={{ backgroundColor: theme.surfaceBg }}
          className={`border ${theme.borderClass} rounded-2xl px-4 py-3 text-xs font-semibold flex items-center justify-between gap-3`}
        >
          <span>{actionFeedback}</span>
          <button
            type="button"
            onClick={() => setActionFeedback("")}
            className={theme.textMuted}
          >
            Cerrar
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          style={{ backgroundColor: theme.surfaceBg }}
          className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
        >
          <p className={`text-xs font-semibold ${theme.textMuted}`}>
            Ítems Activos
          </p>
          <p className="text-2xl font-extrabold mt-1">
            {metrics.totalItems} Ítems
          </p>
        </div>

        <div className="border border-amber-300 bg-amber-50/60 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-semibold text-amber-800">
            Alerta de Reposición
          </p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">
            {metrics.criticalCount} Stock crítico
          </p>
        </div>

        <div
          style={{ backgroundColor: theme.surfaceBg }}
          className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
        >
          <p className={`text-xs font-semibold ${theme.textMuted}`}>
            Valor Inventario (Costo)
          </p>
          <p className="text-2xl font-extrabold mt-1">
            ${metrics.costValue.toFixed(2)}
          </p>
        </div>

        <div
          style={{ backgroundColor: theme.surfaceBg }}
          className={`border ${theme.borderClass} rounded-2xl p-4 shadow-sm`}
        >
          <p className={`text-xs font-semibold ${theme.textMuted}`}>
            Valor Inventario (Venta)
          </p>
          <p className="text-2xl font-extrabold text-sky-700 mt-1">
            ${metrics.saleValue.toFixed(2)}
          </p>
        </div>
      </section>

      <section
        style={{ backgroundColor: theme.surfaceBg }}
        className={`border ${theme.borderClass} rounded-2xl p-5 shadow-sm space-y-4`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "Todos", label: `Todos (${computedInventory.length})` },
                {
                  key: "Stock Crítico",
                  label: `Stock Crítico (${metrics.criticalCount})`,
                },
                {
                  key: "Biológicos / Vacunas",
                  label: "Biológicos / Vacunas",
                },
                { key: "Descartables", label: "Descartables" },
              ] as const
            ).map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => setInventoryFilter(chip.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  inventoryFilter === chip.key
                    ? "bg-sky-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ViewModeToggle
              value={viewMode}
              onChange={setViewMode}
              theme={theme}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar vacuna, insumo o lote..."
              className={`${inputBaseClass} sm:w-64`}
            />
          </div>
        </div>

        {viewMode === "table" ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200/80">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50/90 border-b border-slate-200/80 text-slate-500 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-3.5">Ítem / Lote</th>
                  <th className="py-3 px-3.5">Categoría / Vence</th>
                  <th className="py-3 px-3.5">Stock Actual</th>
                  <th className="py-3 px-3.5">Estado</th>
                  <th className="py-3 px-3.5">Costo (Editable)</th>
                  <th className="py-3 px-3.5">Venta</th>
                  <th className="py-3 px-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInventory.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-sky-50/40 transition-colors"
                  >
                    <td className="py-3.5 px-3.5">
                      <div className="font-bold">
                        {item.id} · {item.name}
                      </div>
                      <div className={`text-[11px] ${theme.textMuted}`}>
                        Lote {item.lot}
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5">
                      <div>{item.category}</div>
                      <div className={`text-[11px] ${theme.textMuted}`}>
                        Vence {item.expiryDate}
                      </div>
                    </td>
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <span className="font-extrabold text-sm">
                        {item.currentStock}
                      </span>{" "}
                      <span className={`text-[11px] ${theme.textMuted}`}>
                        uds (Mín. {item.minStock})
                      </span>
                    </td>
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold ${badgeStyle(
                          item.statusLabel
                        )}`}
                      >
                        {item.statusLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-3.5 whitespace-nowrap">
                      {editingCostId === item.id ? (
                        <input
                          type="number"
                          step="0.01"
                          autoFocus
                          value={editingCostValue}
                          onChange={(e) => setEditingCostValue(e.target.value)}
                          onBlur={() => handleCommitCost(item.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleCommitCost(item.id);
                          }}
                          className="w-24 rounded-lg border border-sky-500 bg-white px-2 py-1 text-xs font-bold text-slate-900"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCostId(item.id);
                            setEditingCostValue(String(item.costUsd));
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 px-2.5 py-1 text-xs font-bold text-slate-900"
                        >
                          ${item.costUsd.toFixed(2)} ✎
                        </button>
                      )}
                    </td>
                    <td className="py-3.5 px-3.5 font-bold">
                      ${item.salePriceUsd.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-3.5 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onAdjustStock(item.id, 1, 0)}
                          className="rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold px-2.5 py-1 text-[11px]"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustStock(item.id, 0, 1)}
                          className="rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold px-2.5 py-1 text-[11px]"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEditInventory(item)}
                          className="rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold px-2.5 py-1 text-[11px]"
                        >
                          Editar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            className={
              viewMode === "kanban_h"
                ? "flex gap-4 overflow-x-auto pb-2"
                : "space-y-4"
            }
          >
            {(["Stock Crítico", "Disponible"] as const).map((lane) => {
              const laneItems = filteredInventory.filter(
                (i) => i.statusLabel === lane
              );
              return (
                <div
                  key={lane}
                  className={`${
                    viewMode === "kanban_h" ? "w-96 shrink-0" : "w-full"
                  } rounded-2xl border ${theme.borderClass} p-3.5 space-y-2.5 ${
                    theme.isDark ? "bg-slate-900/60" : "bg-slate-50/90"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${badgeStyle(
                        lane
                      )}`}
                    >
                      {lane}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      {laneItems.length}
                    </span>
                  </div>
                  <div
                    className={
                      viewMode === "kanban_v"
                        ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"
                        : "space-y-2.5"
                    }
                  >
                    {laneItems.map((item) => (
                      <div
                        key={item.id}
                        style={{ backgroundColor: theme.surfaceBg }}
                        className={`rounded-xl border ${theme.borderClass} p-3.5 shadow-sm space-y-2 text-xs`}
                      >
                        <div className="flex justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold text-sky-600">
                              {item.id} · Lote {item.lot}
                            </span>
                            <h4 className="font-bold">{item.name}</h4>
                          </div>
                          <span className="font-extrabold text-sm">
                            {item.currentStock} uds
                          </span>
                        </div>
                        <p className={theme.textMuted}>
                          {item.category} · Vence {item.expiryDate} · Venta: $
                          {item.salePriceUsd.toFixed(2)}
                        </p>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => onAdjustStock(item.id, 1, 0)}
                              className="rounded bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 text-[11px]"
                            >
                              +1
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustStock(item.id, 0, 1)}
                              className="rounded bg-rose-100 text-rose-800 font-bold px-2 py-0.5 text-[11px]"
                            >
                              -1
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenEditInventory(item)}
                            className="rounded border border-slate-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700"
                          >
                            Editar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
