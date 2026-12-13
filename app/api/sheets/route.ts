import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";

const DEFAULT_SPREADSHEET_ID =
  "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0";

function getSheetsClient() {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!clientEmail || !privateKey) {
    return null;
  }

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  return google.sheets({ version: "v4", auth });
}

function quoteSheetName(sheetName: string): string {
  const clean = String(sheetName || "Consultas").trim() || "Consultas";
  return `'${clean.replace(/'/g, "''")}'`;
}

function findRecordRowIndex(
  rows: unknown[][],
  headers: string[],
  recordId: string
): number {
  const targetId = String(recordId || "").trim();
  if (!targetId) return -1;

  const idColIdx = headers.findIndex((h) =>
    ["id", "codigo", "código", "folio", "nro", "número"].includes(
      h.toLowerCase()
    )
  );

  for (let idx = 1; idx < rows.length; idx++) {
    const row = rows[idx] || [];
    const colA = String(row[0] ?? "").trim();
    const colMatched = idColIdx >= 0 ? String(row[idColIdx] ?? "").trim() : "";
    if (colA === targetId || (colMatched && colMatched === targetId)) {
      return idx;
    }
  }
  return -1;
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

    const quotedSheet = quoteSheetName(sheetName);
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${quotedSheet}!A1:ZZ1000`,
    });

    const rows = res.data.values || [];
    if (rows.length === 0) {
      return NextResponse.json({ headers: [], records: [] });
    }

    const headers = rows[0].map((h) => String(h || "").trim());
    const records = rows
      .slice(1)
      .filter((r) =>
        Array.isArray(r) && r.some((cell) => String(cell ?? "").trim() !== "")
      )
      .map((r) => {
        const obj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          if (h) obj[h] = String(r[idx] ?? "");
        });
        return obj;
      });

    return NextResponse.json({ headers, records });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Error leyendo Google Sheets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sheetName = String(body.sheet || "Consultas");
    const spreadsheetId =
      String(body.spreadsheetId || "") || DEFAULT_SPREADSHEET_ID;
    const record: Record<string, unknown> = body.record || {};

    const sheets = getSheetsClient();
    if (!sheets) {
      return NextResponse.json({ ok: true, localOnly: true });
    }

    const quotedSheet = quoteSheetName(sheetName);
    const meta = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${quotedSheet}!A1:ZZ1`,
    });

    const headers = (meta.data.values?.[0] || []).map((h) =>
      String(h || "").trim()
    );
    if (headers.length === 0) {
      return NextResponse.json(
        { error: `La hoja "${sheetName}" no tiene encabezados en la fila 1.` },
        { status: 400 }
      );
    }

    const values = headers.map((h) => {
      const val = record[h];
      return val === undefined || val === null ? "" : String(val);
    });

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${quotedSheet}!A:ZZ`,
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
    const sheetName = String(body.sheet || "Consultas");
    const spreadsheetId =
      String(body.spreadsheetId || "") || DEFAULT_SPREADSHEET_ID;
    const recordId = String(body.id || "");
    const record: Record<string, unknown> = body.record || {};

    const sheets = getSheetsClient();
    if (!sheets) {
      return NextResponse.json({ ok: true, localOnly: true });
    }

    const quotedSheet = quoteSheetName(sheetName);
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${quotedSheet}!A1:ZZ1000`,
    });

    const rows = res.data.values || [];
    if (rows.length < 2) {
      return NextResponse.json({ ok: true });
    }

    const headers = rows[0].map((h) => String(h || "").trim());
    const targetRowIdx = findRecordRowIndex(rows, headers, recordId);

    if (targetRowIdx > 0) {
      const nextRow = headers.map((h, i) => {
        if (record[h] !== undefined && record[h] !== null) {
          return String(record[h]);
        }
        return String(rows[targetRowIdx][i] ?? "");
      });

      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${quotedSheet}!A${targetRowIdx + 1}:ZZ${targetRowIdx + 1}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [nextRow] },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Error actualizando en Google Sheets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json();
    const sheetName = String(body.sheet || "Consultas");
    const spreadsheetId =
      String(body.spreadsheetId || "") || DEFAULT_SPREADSHEET_ID;
    const recordId = String(body.id || "");

    const sheets = getSheetsClient();
    if (!sheets) {
      return NextResponse.json({ ok: true, localOnly: true });
    }

    const quotedSheet = quoteSheetName(sheetName);
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${quotedSheet}!A1:ZZ1000`,
    });

    const rows = res.data.values || [];
    if (rows.length < 2) {
      return NextResponse.json({ ok: true });
    }

    const headers = rows[0].map((h) => String(h || "").trim());
    const targetRowIdx = findRecordRowIndex(rows, headers, recordId);

    if (targetRowIdx > 0) {
      const emptyRow = new Array(Math.max(headers.length, rows[0].length)).fill(
        ""
      );
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${quotedSheet}!A${targetRowIdx + 1}:ZZ${targetRowIdx + 1}`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [emptyRow] },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Error eliminando en Google Sheets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
