import { NextResponse } from "next/server";
import { readSheetAsObjects } from "@/lib/sheets";

export async function GET() {
  try {
    const masterId = process.env.GOOGLE_MASTER_SHEET_ID;
    if (!masterId) {
      return NextResponse.json(
        { ok: false, error: "Falta GOOGLE_MASTER_SHEET_ID" },
        { status: 500 }
      );
    }

    const { records } = await readSheetAsObjects(
      masterId,
      "Clientes_SaaS",
      "Email Acceso"
    );

    return NextResponse.json({
      ok: true,
      clientesRegistrados: records.length,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Error desconocido",
      },
      { status: 500 }
    );
  }
}
