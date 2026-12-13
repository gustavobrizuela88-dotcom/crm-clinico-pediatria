import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";

const DEFAULT_SPREADSHEET_ID = "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0";

function getSheetsClient() {
  const clientEmail =
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL ||
    process.env.GOOGLE_CLIENT_EMAIL ||
    "";
  const privateKey = (
    process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ||
    process.env.GOOGLE_PRIVATE_KEY ||
    ""
  ).replace(/\\n/g, "\n");

  if (!clientEmail || !privateKey) {
    throw new Error(
      "Faltan credenciales de Google Service Account (GOOGLE_CLIENT_EMAIL / GOOGLE_PRIVATE_KEY) en el entorno."
    );
  }

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  return google.sheets({ version: "v4", auth });
}

function resolveSpreadsheetId(paramId?: string | null): string {
  return (
    (paramId && paramId.trim()) ||
    process.env.GOOGLE_SHEETS_SPREADSHEET_ID ||
    process.env.GOOGLE_MASTER_SHEET_ID ||
    DEFAULT_SPREADSHEET_ID
  ).trim();
}

function findHeaderRowIndex(rows: string[][]): number {
  for (let i = 0; i < Math.min(rows.length, 8); i++) {
    const row = rows[i] || [];
    const nonEmptyCount = row.filter((c) => String(c || "").trim() !== "").length;
    const firstCell = String(row[0] || "").trim().toLowerCase();
    if (
      nonEmptyCount >= 2 &&
      (firstCell.startsWith("id") ||
        firstCell.startsWith("código") ||
        firstCell.startsWith("codigo") ||
        firstCell === "fecha" ||
        firstCell === "paciente" ||
        firstCell === "nombre")
    ) {
      return i;
    }
  }
  for (let i = 0; i < Math.min(rows.length, 8); i++) {
    const nonEmptyCount = (rows[i] || []).filter(
      (c) => String(c || "").trim() !== ""
    ).length;
    if (nonEmptyCount >= 2) return i;
  }
  return 0;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sheet = searchParams.get("sheet") || "Agenda";
    const spreadsheetId = resolveSpreadsheetId(
      searchParams.get("spreadsheetId")
    );

    const sheets = getSheetsClient();
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `'${sheet}'!A1:AZ1000`,
    });

    const rows = (response.data.values as string[][] | undefined) || [];
    if (rows.length === 0) {
      return NextResponse.json({
        headers: [],
        records: [],
        headerRowIndex: 0,
      });
    }

    const headerRowIdx = findHeaderRowIndex(rows);
    const rawHeaderRow = rows[headerRowIdx] || [];

    const validColumns: { index: number; name: string }[] = [];
    rawHeaderRow.forEach((cell, idx) => {
      const cleanName = String(cell || "").trim();
      if (cleanName) {
        validColumns.push({ index: idx, name: cleanName });
      }
    });

    const headers = validColumns.map((c) => c.name);
    const records: Record<string, string>[] = [];

    for (let r = headerRowIdx + 1; r < rows.length; r++) {
      const row = rows[r] || [];
      const hasData = validColumns.some(
        (col) => String(row[col.index] ?? "").trim() !== ""
      );
      if (!hasData) continue;

      const recordObj: Record<string, string> = {};
      validColumns.forEach((col) => {
        recordObj[col.name] = String(row[col.index] ?? "").trim();
      });
      records.push(recordObj);
    }

    return NextResponse.json({
      headers,
      records,
      headerRowIndex: headerRowIdx + 1,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Error al leer los datos de Google Sheets.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sheet: string = body.sheet || "Agenda";
    const spreadsheetId = resolveSpreadsheetId(body.spreadsheetId);
    const record: Record<string, string> = body.record || {};

    const sheets = getSheetsClient();
    const current = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `'${sheet}'!A1:AZ1000`,
    });

    const rows = (current.data.values as string[][] | undefined) || [];
    const headerRowIdx = findHeaderRowIndex(rows);
    const headerRow = rows[headerRowIdx] || [];
    const maxCols = Math.max(headerRow.length, Object.keys(record).length);

    const idHeaderName = String(headerRow[0] || "ID").trim();
    const generatedId =
      record[idHeaderName] ||
      record["ID"] ||
      `REG-${Date.now().toString().slice(-5)}`;

    const newRow: string[] = Array.from({ length: maxCols }, (_, idx) => {
      const colName = String(headerRow[idx] || "").trim();
      if (idx === 0) {
        return String(record[colName] || generatedId).trim() || generatedId;
      }
      return colName ? String(record[colName] ?? "") : "";
    });

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `'${sheet}'!A${headerRowIdx + 2}`,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [newRow],
      },
    });

    return NextResponse.json({ ok: true, id: generatedId });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Error al insertar el registro en Google Sheets.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const sheet: string = body.sheet || "Agenda";
    const spreadsheetId = resolveSpreadsheetId(body.spreadsheetId);
    const targetId = String(body.id || "").trim();
    const record: Record<string, string> = body.record || {};

    if (!targetId) {
      return NextResponse.json(
        { error: "Falta el ID del registro a actualizar." },
        { status: 400 }
      );
    }

    const sheets = getSheetsClient();
    const current = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `'${sheet}'!A1:AZ1000`,
    });

    const rows = (current.data.values as string[][] | undefined) || [];
    const headerRowIdx = findHeaderRowIndex(rows);
    const headerRow = rows[headerRowIdx] || [];

    let foundRowIndex = -1;
    for (let r = headerRowIdx + 1; r < rows.length; r++) {
      const rowId = String(rows[r]?.[0] || "").trim();
      if (rowId === targetId) {
        foundRowIndex = r;
        break;
      }
    }

    if (foundRowIndex === -1) {
      return NextResponse.json(
        { error: `No se encontró el registro con ID "${targetId}".` },
        { status: 404 }
      );
    }

    const existingRow = rows[foundRowIndex] || [];
    const totalCols = Math.max(headerRow.length, existingRow.length);
    const updatedRow = Array.from({ length: totalCols }, (_, idx) => {
      const key = String(headerRow[idx] || "").trim();
      if (idx === 0) return targetId;
      if (key && key in record) {
        return String(record[key] ?? "");
      }
      return String(existingRow[idx] ?? "");
    });

    const sheetRowNumber = foundRowIndex + 1;
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${sheet}'!A${sheetRowNumber}`,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [updatedRow],
      },
    });

    return NextResponse.json({ ok: true, id: targetId });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Error al actualizar el registro en Google Sheets.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const sheet = searchParams.get("sheet") || "Agenda";
    const targetId = String(searchParams.get("id") || "").trim();
    const spreadsheetId = resolveSpreadsheetId(
      searchParams.get("spreadsheetId")
    );

    if (!targetId) {
      return NextResponse.json(
        { error: "Falta el ID del registro a eliminar." },
        { status: 400 }
      );
    }

    const sheets = getSheetsClient();
    const current = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `'${sheet}'!A1:AZ1000`,
    });

    const rows = (current.data.values as string[][] | undefined) || [];
    const headerRowIdx = findHeaderRowIndex(rows);

    let foundRowIndex = -1;
    for (let r = headerRowIdx + 1; r < rows.length; r++) {
      const rowId = String(rows[r]?.[0] || "").trim();
      if (rowId === targetId) {
        foundRowIndex = r;
        break;
      }
    }

    if (foundRowIndex === -1) {
      return NextResponse.json(
        { error: `No se encontró el registro con ID "${targetId}".` },
        { status: 404 }
      );
    }

    const sheetRowNumber = foundRowIndex + 1;
    await sheets.spreadsheets.values.clear({
      spreadsheetId,
      range: `'${sheet}'!A${sheetRowNumber}:AZ${sheetRowNumber}`,
    });

    return NextResponse.json({ ok: true, id: targetId });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Error al eliminar el registro en Google Sheets.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
