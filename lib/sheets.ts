import { google, sheets_v4 } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];

export const DEFAULT_SPREADSHEET_ID =
  process.env.GOOGLE_MASTER_SHEET_ID ||
  "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0";

export function getSheetsClient(): sheets_v4.Sheets | null {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_PRIVATE_KEY;

  if (!email || !rawKey) {
    return null;
  }

  const privateKey = rawKey.replace(/\\n/g, "\n");

  const auth = new google.auth.JWT({
    email,
    key: privateKey,
    scopes: SCOPES,
  });

  return google.sheets({ version: "v4", auth });
}

export function quoteSheetName(sheetName: string): string {
  const clean = String(sheetName || "Consultas").trim() || "Consultas";
  return `'${clean.replace(/'/g, "''")}'`;
}

export function normalizeHeaderKey(str: string): string {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const SHEET_HEADER_FILLS: Record<string, Record<number, string>> = {
  "presupuestos y caja": {
    1: "Fecha",
    6: "Monto USD ($)",
    7: "Tasa BCV",
    8: "Monto Bs.",
  },
};

const HEADER_KEYWORDS = [
  "id paciente",
  "id consulta",
  "id cita",
  "id vacuna",
  "id orden",
  "id cobro",
  "id médico",
  "id medico",
  "id cliente",
  "id módulo",
  "id modulo",
  "id movimiento",
  "código cie-10",
  "codigo cie-10",
  "código",
  "codigo",
  "email acceso",
  "nombres y apellidos",
  "nombre paciente",
];

function isBannerLikeRow(row: unknown[]): boolean {
  const nonEmpty = row
    .map((c) => String(c ?? "").trim())
    .filter((c) => c !== "");
  if (nonEmpty.length === 0) return true;
  if (nonEmpty.length === 1) return true;
  const first = nonEmpty[0].toLowerCase();
  if (
    first.includes("—") ||
    first.startsWith("control de ") ||
    first.startsWith("emisión de ") ||
    first.startsWith("emision de ") ||
    first.startsWith("registro maestro") ||
    first.startsWith("programación de ") ||
    first.startsWith("programacion de ") ||
    first.startsWith("códigos diagnósticos") ||
    first.startsWith("codigos diagnosticos")
  ) {
    return true;
  }
  return false;
}

export function detectHeaderRow(
  rows: unknown[][],
  sheetName: string,
  expectedHeaderKeyword?: string
): { headerRowIndex: number; headers: string[] } {
  if (!rows || rows.length === 0) {
    return { headerRowIndex: 0, headers: [] };
  }

  let headerRowIndex = -1;

  if (expectedHeaderKeyword) {
    const target = expectedHeaderKeyword.toLowerCase();
    headerRowIndex = rows.findIndex((row) =>
      row.some((cell) => String(cell ?? "").toLowerCase().includes(target))
    );
  }

  if (headerRowIndex === -1) {
    headerRowIndex = rows.findIndex((row) => {
      if (!Array.isArray(row) || isBannerLikeRow(row)) return false;
      return row.some((cell) => {
        const lower = String(cell ?? "").trim().toLowerCase();
        return HEADER_KEYWORDS.some((kw) => lower === kw || lower.startsWith(kw));
      });
    });
  }

  if (headerRowIndex === -1) {
    headerRowIndex = rows.findIndex(
      (row) =>
        Array.isArray(row) &&
        !isBannerLikeRow(row) &&
        row.filter((cell) => String(cell ?? "").trim() !== "").length >= 3
    );
  }

  if (headerRowIndex === -1) {
    headerRowIndex = 0;
  }

  const rawHeaders = (rows[headerRowIndex] || []).map((h) =>
    String(h ?? "").trim()
  );

  // Trim trailing empty columns unless data rows extend beyond
  const maxDataCols = rows
    .slice(headerRowIndex + 1)
    .reduce((max, r) => Math.max(max, Array.isArray(r) ? r.length : 0), 0);
  const totalCols = Math.max(rawHeaders.length, maxDataCols);

  const sheetFill =
    SHEET_HEADER_FILLS[sheetName.trim().toLowerCase()] || undefined;

  const headers: string[] = [];
  for (let i = 0; i < totalCols; i++) {
    let h = rawHeaders[i] || "";
    if (!h && sheetFill && sheetFill[i]) {
      h = sheetFill[i];
    }
    // Avoid treating trailing config label "Tasa BCV Oficial:" as a table column if empty below
    if (h.toLowerCase().startsWith("tasa bcv oficial")) {
      h = "";
    }
    headers.push(h);
  }

  // Trim trailing empty header names
  while (headers.length > 0 && headers[headers.length - 1] === "") {
    headers.pop();
  }

  return { headerRowIndex, headers };
}

export function resolveFieldForHeader(
  record: Record<string, unknown>,
  header: string
): string | undefined {
  if (record[header] !== undefined && record[header] !== null) {
    return String(record[header]);
  }

  const targetNorm = normalizeHeaderKey(header);
  if (!targetNorm) return undefined;

  const entries = Object.entries(record);
  const exactNorm = entries.find(
    ([k, v]) =>
      v !== undefined &&
      v !== null &&
      normalizeHeaderKey(k) === targetNorm
  );
  if (exactNorm) return String(exactNorm[1]);

  // Semantic aliases between UI headers and Google Sheet headers
  const aliasGroups: string[][] = [
    ["paciente", "nombrepaciente", "nombresyapellidosninoa", "nombresyapellidos"],
    ["fecha", "fechaconsulta", "fechacita", "fechaemision"],
    ["hora", "horainicio"],
    ["telefono", "telefonowhatsapp", "whatsapp584", "whatsapp"],
    ["motivo", "motivotipocita", "motivoyanamnesis"],
    ["medico", "medicotratante", "medicoasignado", "medicoemisor", "nombrecompletoyitulo", "nombrecompletotitulo"],
    ["estado", "estadocita", "estadodepago", "estadoinmunizacion", "estadostock"],
    ["montousd", "montousd$"],
    ["metododepago", "metodopago"],
    ["referenciacomprobante", "referencia"],
    ["seguimientoprobabilidad", "seguimiento", "notadeseguimiento"],
    ["codigo", "codigocie10", "id"],
    ["descripcion", "descripcionclinica"],
    ["clientenombre", "nombreclinicamedico", "clinica"],
    ["email", "emailacceso", "correo", "correoelectronico"],
    ["clave", "claveacceso", "password"],
    ["modulo", "plan", "planname"],
    ["precio", "preciomensualusd", "monthlypriceusd"],
    ["fechavencimiento", "duedate", "vencimiento"],
  ];

  const matchingGroup = aliasGroups.find((grp) => grp.includes(targetNorm));
  if (matchingGroup) {
    for (const alias of matchingGroup) {
      const hit = entries.find(
        ([k, v]) =>
          v !== undefined &&
          v !== null &&
          normalizeHeaderKey(k) === alias
      );
      if (hit) return String(hit[1]);
    }
  }

  return undefined;
}

export async function readSheetAsObjects(
  spreadsheetId: string,
  sheetName: string,
  expectedHeaderKeyword?: string
) {
  const sheets = getSheetsClient();
  if (!sheets) {
    throw new Error("Faltan variables de entorno de Google Sheets.");
  }

  const quoted = quoteSheetName(sheetName);
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${quoted}!A1:AZ1000`,
  });

  const rows = res.data.values || [];
  if (rows.length === 0) {
    return { headers: [], records: [], headerRowIndex: 0 };
  }

  const { headerRowIndex, headers } = detectHeaderRow(
    rows,
    sheetName,
    expectedHeaderKeyword
  );

  const dataRows = rows.slice(headerRowIndex + 1);
  const records = dataRows
    .filter(
      (row) =>
        Array.isArray(row) &&
        row.some((cell) => String(cell ?? "").trim() !== "")
    )
    .map((row, idx) => {
      const item: Record<string, string> = {
        _rowNumber: String(headerRowIndex + 2 + idx),
      };
      headers.forEach((header, colIdx) => {
        if (header) {
          item[header] = row[colIdx] !== undefined ? String(row[colIdx]) : "";
        }
      });
      return item;
    });

  return { headers: headers.filter(Boolean), records, headerRowIndex };
}

export async function getSpreadsheetTabMeta(
  sheets: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string
): Promise<{ sheetId: number; title: string } | null> {
  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: "sheets.properties(sheetId,title)",
  });
  const targetNorm = normalizeHeaderKey(sheetName);
  const found = (meta.data.sheets || []).find((s) => {
    const title = s.properties?.title || "";
    return (
      title.trim().toLowerCase() === sheetName.trim().toLowerCase() ||
      normalizeHeaderKey(title) === targetNorm
    );
  });
  if (!found || found.properties?.sheetId === undefined || found.properties?.sheetId === null) {
    return null;
  }
  return {
    sheetId: found.properties.sheetId,
    title: found.properties.title || sheetName,
  };
}

export async function ensureSheetTabWithHeaders(
  sheets: sheets_v4.Sheets,
  spreadsheetId: string,
  sheetName: string,
  defaultHeaders: string[]
): Promise<string> {
  const existing = await getSpreadsheetTabMeta(sheets, spreadsheetId, sheetName);
  if (existing) {
    return existing.title;
  }

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: {
      requests: [
        {
          addSheet: {
            properties: {
              title: sheetName,
            },
          },
        },
      ],
    },
  });

  if (defaultHeaders.length > 0) {
    const quoted = quoteSheetName(sheetName);
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${quoted}!A1`,
      valueInputOption: "USER_ENTERED",
      requestBody: { values: [defaultHeaders] },
    });
  }

  return sheetName;
}
