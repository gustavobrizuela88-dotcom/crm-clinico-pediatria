import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";

async function getSheetsClient() {
  const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!clientEmail || !privateKey) {
    throw new Error("Faltan GOOGLE_CLIENT_EMAIL o GOOGLE_PRIVATE_KEY en las variables de entorno.");
  }

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: clientEmail,
      private_key: privateKey,
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  return google.sheets({ version: "v4", auth });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const {
      idCliente,
      nombreClinica,
      emailAcceso,
      claveAcceso,
      spreadsheetId,
      modulo,
      plan,
      precio,
      estado = "Activo",
      fechaVencimiento,
      permisoCrearUsuarios = "Sí",
      notas = "",
    } = body ?? {};

    if (!nombreClinica || !emailAcceso || !claveAcceso) {
      return NextResponse.json(
        {
          error:
            "Completa Nombre Clínica / Médico, Correo de acceso y Contraseña inicial.",
        },
        { status: 400 }
      );
    }

    const saasSpreadsheetId = process.env.SAAS_SPREADSHEET_ID;
    if (!saasSpreadsheetId) {
      return NextResponse.json(
        {
          error:
            "Falta configurar SAAS_SPREADSHEET_ID en las variables de entorno.",
        },
        { status: 500 }
      );
    }

    const sheets = await getSheetsClient();

    const existing = await sheets.spreadsheets.values.get({
      spreadsheetId: saasSpreadsheetId,
      range: "Clientes_SaaS!A:A",
    });

    const rowCount = existing.data.values?.length ?? 1;
    const generatedId =
      String(idCliente || "").trim() ||
      `CLI-${String(Math.max(1, rowCount)).padStart(3, "0")}`;

    const newRow = [
      generatedId,
      String(nombreClinica).trim(),
      String(emailAcceso).trim().toLowerCase(),
      String(claveAcceso),
      String(spreadsheetId || "").trim(),
      String(modulo || "Módulo 3 - Clínica Multi-Médico").trim(),
      String(plan || "Activo").trim(),
      String(precio || "$45 / mes").trim(),
      String(estado || "Activo").trim(),
      String(fechaVencimiento || "").trim(),
      String(permisoCrearUsuarios || "Sí").trim(),
      String(notas || "").trim(),
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId: saasSpreadsheetId,
      range: "Clientes_SaaS!A:L",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [newRow],
      },
    });

    return NextResponse.json({
      ok: true,
      client: {
        idCliente: generatedId,
        nombreClinica: newRow[1],
        emailAcceso: newRow[2],
        estado: newRow[8],
      },
    });
  } catch (error) {
    console.error("Error al crear usuario/cliente en Clientes_SaaS:", error);
    return NextResponse.json(
      {
        error: "No se pudo guardar el acceso del cliente en Google Sheets.",
      },
      { status: 500 }
    );
  }
}
