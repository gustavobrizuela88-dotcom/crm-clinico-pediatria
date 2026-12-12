import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

interface SheetMutationBody {
  sheet?: string;
  spreadsheetId?: string;
  idField?: string;
  id?: string;
  record?: Record<string, string | number | boolean | null | undefined>;
}

const DEFAULT_SPREADSHEET_ID =
  process.env.GOOGLE_SHEETS_SPREADSHEET_ID ||
  process.env.SPREADSHEET_ID ||
  "";

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function getGoogleAccessToken(): Promise<string> {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawPrivateKey = process.env.GOOGLE_PRIVATE_KEY;

  if (!clientEmail || !rawPrivateKey) {
    throw new Error(
      "Faltan GOOGLE_SERVICE_ACCOUNT_EMAIL o GOOGLE_PRIVATE_KEY en el entorno."
    );
  }

  const privateKey = rawPrivateKey.replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);

  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  );

  const unsignedToken = `${header}.${claimSet}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsignedToken);
  const signature = base64UrlEncode(signer.sign(privateKey));
  const jwt = `${unsignedToken}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(
      tokenData.error_description || "No se pudo obtener token de Google Sheets."
    );
  }

  return tokenData.access_token as string;
}

function columnIndexToLetter(index: number): string {
  let dividend = index + 1;
  let columnName = "";
  while (dividend > 0) {
    const modulo = (dividend - 1) % 26;
    columnName = String.fromCharCode(65 + modulo) + columnName;
    dividend = Math.floor((dividend - modulo) / 26);
  }
  return columnName;
}

function resolveSheetId(request: NextRequest, bodySheetId?: string): string {
  const fromQuery = request.nextUrl.searchParams.get("spreadsheetId") || "";
  return (bodySheetId || fromQuery || DEFAULT_SPREADSHEET_ID).trim();
}

function resolveSheetName(request: NextRequest, bodySheet?: string): string {
  const fromQuery = request.nextUrl.searchParams.get("sheet") || "";
  return (bodySheet || fromQuery || "Agenda").trim();
}

function buildUniqueId(sheetName: string): string {
  const prefix =
    sheetName
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9]/g, "")
      .slice(0, 3)
      .toUpperCase() || "REG";
  const stamp = Date.now().toString().slice(-6);
  const rand = Math.floor(10 + Math.random() * 89);
  return `${prefix}-${stamp}-${rand}`;
}

async function readSheetRows(
  token: string,
  spreadsheetId: string,
  sheetName: string
): Promise<{ headers: string[]; rows: string[][] }> {
  const range = encodeURIComponent(`${sheetName}!A1:ZZ`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${range}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(
      data?.error?.message || `Error al leer la hoja "${sheetName}".`
    );
  }

  const values: string[][] = Array.isArray(data.values) ? data.values : [];
  const headers = (values[0] || []).map((h) => String(h || "").trim());
  const rows = values.slice(1);
  return { headers, rows };
}

export async function GET(request: NextRequest) {
  try {
    const sheet = resolveSheetName(request);
    const spreadsheetId = resolveSheetId(request);

    if (!spreadsheetId) {
      return NextResponse.json(
        { error: "No se configuró GOOGLE_SHEETS_SPREADSHEET_ID." },
        { status: 400 }
      );
    }

    const token = await getGoogleAccessToken();
    const { headers, rows } = await readSheetRows(token, spreadsheetId, sheet);

    const records = rows.map((row) => {
      const item: Record<string, string> = {};
      headers.forEach((header, idx) => {
        if (header) {
          item[header] = String(row[idx] ?? "");
        }
      });
      return item;
    });

    return NextResponse.json({ sheet, headers, records });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Error inesperado en GET /api/sheets.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: SheetMutationBody = await request.json();
    const sheet = resolveSheetName(request, body.sheet);
    const spreadsheetId = resolveSheetId(request, body.spreadsheetId);
    const incoming = body.record || {};

    if (!spreadsheetId) {
      return NextResponse.json(
        { error: "Falta el Spreadsheet ID de destino." },
        { status: 400 }
      );
    }

    const token = await getGoogleAccessToken();
    const { headers } = await readSheetRows(token, spreadsheetId, sheet);

    if (headers.length === 0) {
      return NextResponse.json(
        { error: `La hoja "${sheet}" no tiene fila de encabezados.` },
        { status: 400 }
      );
    }

    const idHeader =
      headers.find((h) => h.toLowerCase() === "id") ||
      headers.find((h) => h.toLowerCase().includes("id")) ||
      "ID";

    const normalizedRecord: Record<string, string> = {};
    Object.entries(incoming).forEach(([key, val]) => {
      normalizedRecord[key.trim().toLowerCase()] =
        val === null || val === undefined ? "" : String(val);
    });

    const existingId =
      normalizedRecord[idHeader.toLowerCase()] || normalizedRecord["id"] || "";
    const finalId = existingId.trim() || buildUniqueId(sheet);

    const rowToAppend = headers.map((header) => {
      const lowerH = header.toLowerCase();
      if (lowerH === idHeader.toLowerCase() || lowerH === "id") {
        return finalId;
      }
      return normalizedRecord[lowerH] ?? "";
    });

    const endColLetter = columnIndexToLetter(headers.length - 1);
    const appendRange = encodeURIComponent(`${sheet}!A:${endColLetter}`);
    const appendUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${appendRange}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

    const appendRes = await fetch(appendUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ values: [rowToAppend] }),
    });

    const appendData = await appendRes.json();
    if (!appendRes.ok) {
      throw new Error(
        appendData?.error?.message ||
          `No se pudo agregar el registro en "${sheet}".`
      );
    }

    const createdRecord: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) createdRecord[h] = rowToAppend[idx] ?? "";
    });
    createdRecord[idHeader] = finalId;

    return NextResponse.json({
      ok: true,
      id: finalId,
      record: createdRecord,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Error inesperado en POST /api/sheets.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body: SheetMutationBody = await request.json();
    const sheet = resolveSheetName(request, body.sheet);
    const spreadsheetId = resolveSheetId(request, body.spreadsheetId);
    const incoming = body.record || {};

    if (!spreadsheetId) {
      return NextResponse.json(
        { error: "Falta el Spreadsheet ID de destino." },
        { status: 400 }
      );
    }

    const token = await getGoogleAccessToken();
    const { headers, rows } = await readSheetRows(token, spreadsheetId, sheet);

    if (headers.length === 0) {
      return NextResponse.json(
        { error: `La hoja "${sheet}" no tiene fila de encabezados.` },
        { status: 400 }
      );
    }

    const idHeader =
      body.idField ||
      headers.find((h) => h.toLowerCase() === "id") ||
      headers.find((h) => h.toLowerCase().includes("id")) ||
      "ID";

    const idColIndex = headers.findIndex(
      (h) => h.toLowerCase() === idHeader.toLowerCase()
    );

    const targetId = String(
      body.id ||
        incoming[idHeader] ||
        incoming["ID"] ||
        incoming["id"] ||
        ""
    ).trim();

    if (!targetId || idColIndex === -1) {
      return NextResponse.json(
        { error: "No se encontró el ID del registro a actualizar." },
        { status: 400 }
      );
    }

    const rowOffset = rows.findIndex(
      (r) => String(r[idColIndex] ?? "").trim() === targetId
    );

    if (rowOffset === -1) {
      return NextResponse.json(
        { error: `No existe ningún registro con ${idHeader} = "${targetId}".` },
        { status: 404 }
      );
    }

    const sheetRowNumber = rowOffset + 2; // Fila 1 = encabezados
    const existingRow = rows[rowOffset] || [];

    const normalizedUpdates: Record<string, string> = {};
    Object.entries(incoming).forEach(([key, val]) => {
      normalizedUpdates[key.trim().toLowerCase()] =
        val === null || val === undefined ? "" : String(val);
    });

    const updatedRow = headers.map((header, colIdx) => {
      const lowerH = header.toLowerCase();
      if (colIdx === idColIndex) {
        return existingRow[colIdx] || targetId;
      }
      if (lowerH in normalizedUpdates) {
        return normalizedUpdates[lowerH];
      }
      return String(existingRow[colIdx] ?? "");
    });

    const endColLetter = columnIndexToLetter(headers.length - 1);
    const updateRange = encodeURIComponent(
      `${sheet}!A${sheetRowNumber}:${endColLetter}${sheetRowNumber}`
    );
    const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${updateRange}?valueInputOption=USER_ENTERED`;

    const updateRes = await fetch(updateUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ values: [updatedRow] }),
    });

    const updateData = await updateRes.json();
    if (!updateRes.ok) {
      throw new Error(
        updateData?.error?.message ||
          `No se pudo actualizar la fila en "${sheet}".`
      );
    }

    const updatedRecord: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) updatedRecord[h] = updatedRow[idx] ?? "";
    });

    return NextResponse.json({
      ok: true,
      id: targetId,
      record: updatedRecord,
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Error inesperado en PATCH /api/sheets.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
