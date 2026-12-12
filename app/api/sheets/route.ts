import { NextRequest, NextResponse } from "next/server";
import { readSheetAsObjects } from "@/lib/sheets";

const ALLOWED_SHEETS = new Set([
  "Pacientes",
  "Médicos",
  "Consultas",
  "Vacunación",
  "Farmacia y Órdenes",
  "Agenda",
  "Presupuestos y Caja",
  "Inventario Vacunas e Insumos",
  "CIE10",
  "Configuracion",
]);

export async function GET(request: NextRequest) {
  const sheet = request.nextUrl.searchParams.get("sheet") || "Pacientes";

  if (!ALLOWED_SHEETS.has(sheet)) {
    return NextResponse.json({ error: "Pestaña no permitida" }, { status: 400 });
  }

  try {
    const spreadsheetId = process.env.GOOGLE_MASTER_SHEET_ID!;
    const data = await readSheetAsObjects(spreadsheetId, sheet);
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Error leyendo hoja",
      },
      { status: 500 }
    );
  }
}
