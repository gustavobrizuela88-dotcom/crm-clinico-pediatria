import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";

const DEFAULT_SPREADSHEET_ID = "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0";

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

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sheetName = searchParams.get("sheet") || "Consultas";
    const spreadsheetId =
      searchParams.get("spreadsheetId") || DEFAULT_SPREADSHEET_ID;

    const sheets = getSheetsClient();
    if (!sheets) {
      return NextResponse.json({ headers: [], records: [] });
    }

    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A1:Z200`,
    });

    const rows = res.data.values || [];
    if (rows.length === 0) {
      return NextResponse.json({ headers: [], records: [] });
    }

    const headers = rows[0].map((h) => String(h || "").trim());
    const records = rows.slice(1).map((r) => {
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
    const record: Record<string, string> = body.record || {};

    const sheets = getSheetsClient();
    if (!sheets) {
      return NextResponse.json({ ok: true, localOnly: true });
    }

    const meta = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A1:Z1`,
    });
    const headers = (meta.data.values?.[0] || []).map((h) =>
      String(h || "").trim()
    );
    const values = headers.map((h) => record[h] ?? "");

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${sheetName}!A:Z`,
      valueInputOption: "USER_ENTERED",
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
    const record: Record<string, string> = body.record || {};

    const sheets = getSheetsClient();
    if (!sheets) {
      return NextResponse.json({ ok: true, localOnly: true });
    }

    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A1:Z200`,
    });
    const rows = res.data.values || [];
    if (rows.length < 2) {
      return NextResponse.json({ ok: true });
    }

    const headers = rows[0].map((h) => String(h || "").trim());
    const targetRowIdx = rows.findIndex(
      (r, idx) => idx > 0 && String(r[0] || "").trim() === recordId
    );

    if (targetRowIdx > 0) {
      const nextRow = headers.map((h, i) =>
        record[h] !== undefined ? record[h] : String(rows[targetRowIdx][i] ?? "")
      );
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${sheetName}!A${targetRowIdx + 1}:Z${targetRowIdx + 1}`,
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

    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A1:Z200`,
    });
    const rows = res.data.values || [];
    if (rows.length < 2) {
      return NextResponse.json({ ok: true });
    }

    const targetRowIdx = rows.findIndex(
      (r, idx) => idx > 0 && String(r[0] || "").trim() === recordId
    );

    if (targetRowIdx > 0) {
      const emptyRow = new Array(rows[0].length).fill("");
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${sheetName}!A${targetRowIdx + 1}:Z${targetRowIdx + 1}`,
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
