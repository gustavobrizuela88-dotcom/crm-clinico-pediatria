import { google } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/spreadsheets"];

export function getSheetsClient() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawKey = process.env.GOOGLE_PRIVATE_KEY;

  if (!email || !rawKey) {
    throw new Error("Faltan variables de entorno de Google Sheets.");
  }

  const privateKey = rawKey.replace(/\\n/g, "\n");

  const auth = new google.auth.JWT({
    email,
    key: privateKey,
    scopes: SCOPES,
  });

  return google.sheets({ version: "v4", auth });
}

export async function readSheetAsObjects(
  spreadsheetId: string,
  sheetName: string,
  expectedHeaderKeyword?: string
) {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${sheetName}'!A1:AZ500`,
  });

  const rows = res.data.values || [];
  if (rows.length === 0) return { headers: [], records: [] };

  let headerRowIndex = 0;

  if (expectedHeaderKeyword) {
    const foundIndex = rows.findIndex((row) =>
      row.some((cell) =>
        String(cell).toLowerCase().includes(expectedHeaderKeyword.toLowerCase())
      )
    );
    if (foundIndex !== -1) headerRowIndex = foundIndex;
  } else {
    const firstMultiColRow = rows.findIndex(
      (row) => row.filter((cell) => String(cell).trim() !== "").length >= 3
    );
    if (firstMultiColRow !== -1) headerRowIndex = firstMultiColRow;
  }

  const headers = rows[headerRowIndex].map((h) => String(h).trim());
  const dataRows = rows.slice(headerRowIndex + 1);

  const records = dataRows
    .filter((row) => row.some((cell) => String(cell).trim() !== ""))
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

  return { headers, records };
}
