import { NextRequest, NextResponse } from "next/server";
import {
  DEFAULT_SPREADSHEET_ID,
  detectHeaderRow,
  ensureSheetTabWithHeaders,
  getSheetsClient,
  getSpreadsheetTabMeta,
  normalizeHeaderKey,
  quoteSheetName,
  resolveFieldForHeader,
} from "@/lib/sheets";

const OPTIONAL_SAAS_SHEETS = new Set([
  "clientes_saas",
  "modulos_saas",
  "finanzas_propietario",
]);

const DEFAULT_SAAS_HEADERS: Record<string, string[]> = {
  clientes_saas: [
    "ID Cliente",
    "Nombre Clínica / Médico",
    "Email Acceso",
    "Clave Acceso",
    "Spreadsheet ID",
    "Módulo",
    "Plan",
    "Precio",
    "Estado",
    "Fecha Vencimiento",
    "Permiso Crear Usuarios",
    "Límite Usuarios",
    "Usuarios JSON",
    "Notas",
  ],
  modulos_saas: [
    "ID Módulo",
    "Nombre",
    "Precio USD",
    "Máx Usuarios",
    "Resumen",
    "Permisos y Alcance",
    "Pestañas Incluidas",
    "Estado",
  ],
  finanzas_propietario: [
    "ID Movimiento",
    "Fecha",
    "Tipo",
    "Categoría",
    "Cliente / Proveedor",
    "Concepto",
    "Monto USD",
    "Tasa BCV",
    "Monto Bs.",
    "Método de Pago",
    "Referencia",
    "Estado",
    "Notas",
  ],
};

function findRecordRowIndex(
  rows: unknown[][],
  headers: string[],
  headerRowIndex: number,
  recordId: string
): number {
  const targetId = String(recordId || "").trim();
  if (!targetId) return -1;

  const idColIdx = headers.findIndex((h) => {
    const lower = h.trim().toLowerCase();
    return (
      lower === "id" ||
      lower.startsWith("id ") ||
      lower === "código" ||
      lower === "codigo" ||
      lower.startsWith("código ") ||
      lower.startsWith("codigo ") ||
      ["folio", "nro", "número"].includes(lower)
    );
  });

  for (let idx = headerRowIndex + 1; idx < rows.length; idx++) {
    const row = rows[idx] || [];
    const colA = String(row[0] ?? "").trim();
    const colMatched = idColIdx >= 0 ? String(row[idColIdx] ?? "").trim() : "";
    if (colA === targetId || (colMatched && colMatched === targetId)) {
      return idx;
    }
  }
  return -1;
}

function extractConfigMap(rows: unknown[][]): Record<string, string> {
  const configMap: Record<string, string> = {};
  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 2) continue;
    const k = String(row[0] ?? "").trim();
    const v = String(row[1] ?? "").trim();
    if (k && v && !k.includes("—") && !k.startsWith("CONFIGURACIÓN")) {
      configMap[k] = v;
    }
  }
  return configMap;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sheetName = searchParams.get("sheet") || "Consultas";
    const spreadsheetId =
      searchParams.get("spreadsheetId") || DEFAULT_SPREADSHEET_ID;

    const sheets = getSheetsClient();
    if (!sheets) {
      return NextResponse.json({ headers: [], records: [], localOnly: true });
    }

    const tabMeta = await getSpreadsheetTabMeta(sheets, spreadsheetId, sheetName);
    if (!tabMeta) {
      if (OPTIONAL_SAAS_SHEETS.has(normalizeHeaderKey(sheetName))) {
        return NextResponse.json({
          headers: [],
          records: [],
          sheetMissing: true,
        });
      }
      return NextResponse.json(
        { error: `La pestaña "${sheetName}" no existe en la hoja de cálculo.` },
        { status: 404 }
      );
    }

    const quotedSheet = quoteSheetName(tabMeta.title);
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${quotedSheet}!A1:AZ1000`,
    });

    const rows = res.data.values || [];
    if (rows.length === 0) {
      return NextResponse.json({ headers: [], records: [], headerRowIndex: 0 });
    }

    if (normalizeHeaderKey(tabMeta.title) === "configuracion") {
      const configMap = extractConfigMap(rows);
      return NextResponse.json({
        headers: ["Parámetro", "Valor"],
        records: Object.entries(configMap).map(([k, v]) => ({
          Parámetro: k,
          Valor: v,
        })),
        configMap,
        headerRowIndex: 0,
      });
    }

    const { headerRowIndex, headers } = detectHeaderRow(rows, tabMeta.title);
    const cleanHeaders = headers.filter((h) => h.trim() !== "");

    const records = rows
      .slice(headerRowIndex + 1)
      .filter(
        (r) =>
          Array.isArray(r) && r.some((cell) => String(cell ?? "").trim() !== "")
      )
      .map((r) => {
        const obj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          if (h) obj[h] = String(r[idx] ?? "");
        });
        return obj;
      });

    return NextResponse.json({
      headers: cleanHeaders,
      records,
      headerRowIndex,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Error leyendo Google Sheets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const requestedSheet = String(body.sheet || "Consultas").trim();
    const spreadsheetId =
      String(body.spreadsheetId || "").trim() || DEFAULT_SPREADSHEET_ID;
    const record: Record<string, unknown> = body.record || {};
    const autoCreate = Boolean(body.autoCreate);

    const sheets = getSheetsClient();
    if (!sheets) {
      return NextResponse.json({ ok: true, localOnly: true });
    }

    const normSheet = normalizeHeaderKey(requestedSheet);
    let resolvedTitle: string;

    if (autoCreate || OPTIONAL_SAAS_SHEETS.has(normSheet)) {
      const fallbackHeaders =
        DEFAULT_SAAS_HEADERS[normSheet] || Object.keys(record);
      resolvedTitle = await ensureSheetTabWithHeaders(
        sheets,
        spreadsheetId,
        requestedSheet,
        fallbackHeaders
      );
    } else {
      const tabMeta = await getSpreadsheetTabMeta(
        sheets,
        spreadsheetId,
        requestedSheet
      );
      resolvedTitle = tabMeta ? tabMeta.title : requestedSheet;
    }

    const quotedSheet = quoteSheetName(resolvedTitle);
    const meta = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${quotedSheet}!A1:AZ50`,
    });

    const rows = meta.data.values || [];
    const { headerRowIndex, headers } = detectHeaderRow(rows, resolvedTitle);

    if (headers.filter(Boolean).length === 0) {
      return NextResponse.json(
        {
          error: `La hoja "${resolvedTitle}" no tiene encabezados detectables.`,
        },
        { status: 400 }
      );
    }

    const values = headers.map((h) => {
      if (!h) return "";
      const val = resolveFieldForHeader(record, h);
      return val === undefined || val === null ? "" : val;
    });

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${quotedSheet}!A${headerRowIndex + 1}:AZ`,
      valueInputOption: "USER_ENTERED",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: [values] },
    });

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Error guardando en Google Sheets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const requestedSheet = String(body.sheet || "Consultas").trim();
    const spreadsheetId =
      String(body.spreadsheetId || "").trim() || DEFAULT_SPREADSHEET_ID;
    const recordId = String(body.id || "").trim();
    const record: Record<string, unknown> = body.record || {};
    const configUpdates: Record<string, string> | undefined =
      body.configUpdates;

    const sheets = getSheetsClient();
    if (!sheets) {
      return NextResponse.json({ ok: true, localOnly: true });
    }

    const tabMeta = await getSpreadsheetTabMeta(
      sheets,
      spreadsheetId,
      requestedSheet
    );
    const resolvedTitle = tabMeta ? tabMeta.title : requestedSheet;
    const quotedSheet = quoteSheetName(resolvedTitle);

    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${quotedSheet}!A1:AZ1000`,
    });

    const rows = res.data.values || [];

    // Special key-value update for Configuracion
    if (
      normalizeHeaderKey(resolvedTitle) === "configuracion" &&
      configUpdates &&
      typeof configUpdates === "object"
    ) {
      for (const [paramKey, paramVal] of Object.entries(configUpdates)) {
        const targetNorm = normalizeHeaderKey(paramKey);
        const rowIdx = rows.findIndex(
          (r) =>
            Array.isArray(r) &&
            normalizeHeaderKey(String(r[0] ?? "")) === targetNorm
        );
        if (rowIdx >= 0) {
          await sheets.spreadsheets.values.update({
            spreadsheetId,
            range: `${quotedSheet}!B${rowIdx + 1}`,
            valueInputOption: "USER_ENTERED",
            requestBody: { values: [[String(paramVal)]] },
          });
        }
      }
      return NextResponse.json({ ok: true });
    }

    if (rows.length === 0) {
      return NextResponse.json({ ok: true });
    }

    const { headerRowIndex, headers } = detectHeaderRow(rows, resolvedTitle);
    const targetRowIdx = findRecordRowIndex(
      rows,
      headers,
      headerRowIndex,
      recordId
    );

    if (targetRowIdx > headerRowIndex) {
      const nextRow = headers.map((h, i) => {
        if (!h) return String(rows[targetRowIdx][i] ?? "");
        const resolved = resolveFieldForHeader(record, h);
        if (resolved !== undefined) {
          return resolved;
        }
        return String(rows[targetRowIdx][i] ?? "");
      });

      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${quotedSheet}!A${targetRowIdx + 1}:AZ${targetRowIdx + 1}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [nextRow] },
      });
    } else if (
      OPTIONAL_SAAS_SHEETS.has(normalizeHeaderKey(resolvedTitle)) &&
      Object.keys(record).length > 0
    ) {
      // Upsert for SaaS sheets if record didn't exist yet
      const values = headers.map((h) => {
        if (!h) return "";
        const val = resolveFieldForHeader(record, h);
        return val === undefined || val === null ? "" : val;
      });
      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: `${quotedSheet}!A${headerRowIndex + 1}:AZ`,
        valueInputOption: "USER_ENTERED",
        insertDataOption: "INSERT_ROWS",
        requestBody: { values: [values] },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Error actualizando en Google Sheets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const requestedSheet = String(body.sheet || "Consultas").trim();
    const spreadsheetId =
      String(body.spreadsheetId || "").trim() || DEFAULT_SPREADSHEET_ID;
    const recordId = String(body.id || "").trim();

    const sheets = getSheetsClient();
    if (!sheets) {
      return NextResponse.json({ ok: true, localOnly: true });
    }

    const tabMeta = await getSpreadsheetTabMeta(
      sheets,
      spreadsheetId,
      requestedSheet
    );
    if (!tabMeta) {
      return NextResponse.json({ ok: true });
    }

    const quotedSheet = quoteSheetName(tabMeta.title);
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${quotedSheet}!A1:AZ1000`,
    });

    const rows = res.data.values || [];
    if (rows.length < 2) {
      return NextResponse.json({ ok: true });
    }

    const { headerRowIndex, headers } = detectHeaderRow(rows, tabMeta.title);
    const targetRowIdx = findRecordRowIndex(
      rows,
      headers,
      headerRowIndex,
      recordId
    );

    if (targetRowIdx > headerRowIndex) {
      try {
        await sheets.spreadsheets.batchUpdate({
          spreadsheetId,
          requestBody: {
            requests: [
              {
                deleteDimension: {
                  range: {
                    sheetId: tabMeta.sheetId,
                    dimension: "ROWS",
                    startIndex: targetRowIdx,
                    endIndex: targetRowIdx + 1,
                  },
                },
              },
            ],
          },
        });
      } catch {
        // Fallback if sheet is protected from structural deletion
        const emptyRow = new Array(
          Math.max(headers.length, rows[headerRowIndex]?.length || 1)
        ).fill("");
        await sheets.spreadsheets.values.update({
          spreadsheetId,
          range: `${quotedSheet}!A${targetRowIdx + 1}:AZ${targetRowIdx + 1}`,
          valueInputOption: "USER_ENTERED",
          requestBody: { values: [emptyRow] },
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Error eliminando en Google Sheets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
