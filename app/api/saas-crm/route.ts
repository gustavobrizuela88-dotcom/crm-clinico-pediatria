import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";
import {
  ClienteRegistro,
  ModuloCodigo,
  UsuarioRegistro,
  limpiarClave,
  limpiarUsuario,
} from "../../../lib/crmSaaSData";

const SPREADSHEET_ID =
  process.env.CRM_SPREADSHEET_ID || "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0";

function getSheets() {
  const client_email = process.env.GOOGLE_CLIENT_EMAIL;
  const private_key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!client_email || !private_key) {
    throw new Error("Faltan GOOGLE_CLIENT_EMAIL o GOOGLE_PRIVATE_KEY");
  }
  const auth = new google.auth.GoogleAuth({
    credentials: { client_email, private_key },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}

async function prepararHojas() {
  const sheets = getSheets();
  const info = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  const nombres = new Set((info.data.sheets || []).map((s) => s.properties?.title || ""));

  const requests: any[] = [];
  if (!nombres.has("Clientes_SaaS_V2")) {
    requests.push({ addSheet: { properties: { title: "Clientes_SaaS_V2" } } });
  }
  if (!nombres.has("Usuarios_SaaS_V2")) {
    requests.push({ addSheet: { properties: { title: "Usuarios_SaaS_V2" } } });
  }
  if (requests.length) {
    await sheets.spreadsheets.batchUpdate({ spreadsheetId: SPREADSHEET_ID, requestBody: { requests } });
  }

  if (!nombres.has("Clientes_SaaS_V2")) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: "Clientes_SaaS_V2!A1:H1",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[
          "ID",
          "Nombre_Clinica",
          "Responsable",
          "Correo",
          "Modulo_Codigo",
          "Estado",
          "Proximo_Vencimiento",
          "Limite_Usuarios",
        ]],
      },
    });
  }

  if (!nombres.has("Usuarios_SaaS_V2")) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: "Usuarios_SaaS_V2!A1:G1",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [["ID", "Cliente_ID", "Nombre", "Usuario", "Clave", "Rol", "Estado"]],
      },
    });
  }

  return sheets;
}

async function leerTodo(): Promise<{ clientes: ClienteRegistro[]; usuarios: UsuarioRegistro[] }> {
  const sheets = await prepararHojas();
  const [cRes, uRes] = await Promise.all([
    sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: "Clientes_SaaS_V2!A2:H" }),
    sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: "Usuarios_SaaS_V2!A2:G" }),
  ]);

  const clientes: ClienteRegistro[] = (cRes.data.values || [])
    .filter((r) => r[0] && r[1])
    .map((r) => ({
      id: String(r[0]).trim(),
      nombreClinica: String(r[1]).trim(),
      responsable: String(r[2] || "").trim(),
      correo: String(r[3] || "").trim(),
      moduloCodigo: (r[4] === "MOD-1" || r[4] === "MOD-3" ? r[4] : "MOD-2") as ModuloCodigo,
      estado: (r[5] === "Por vencer" || r[5] === "Inactivo" ? r[5] : "Activo") as
        | "Activo"
        | "Por vencer"
        | "Inactivo",
      proximoVencimiento: String(r[6] || "15/01/2027").trim(),
      limiteUsuarios: Number(r[7] || 3) || 3,
    }));

  const usuarios: UsuarioRegistro[] = (uRes.data.values || [])
    .filter((r) => r[3])
    .map((r, i) => ({
      id: String(r[0] || `USR-${i + 1}`).trim(),
      clienteId: String(r[1] || "").trim(),
      nombre: String(r[2] || "").trim(),
      usuario: limpiarUsuario(r[3]),
      clave: limpiarClave(r[4] || ""),
      rol: (r[5] || "Médico") as UsuarioRegistro["rol"],
      estado: (r[6] === "Inactivo" ? "Inactivo" : "Activo") as "Activo" | "Inactivo",
    }));

  return { clientes, usuarios };
}

export async function GET() {
  try {
    const data = await leerTodo();
    return NextResponse.json({ ok: true, ...data });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sheets = await prepararHojas();
    const actual = await leerTodo();

    if (body.accion === "login") {
      const uBuscado = limpiarUsuario(body.usuario);
      const cBuscada = limpiarClave(body.clave);
      const user = actual.usuarios.find((u) => limpiarUsuario(u.usuario) === uBuscado);
      if (!user) {
        return NextResponse.json(
          { ok: false, error: "Usuario no encontrado. Verifica tus credenciales." },
          { status: 401 }
        );
      }
      if (user.estado !== "Activo") {
        return NextResponse.json({ ok: false, error: "Usuario inactivo." }, { status: 403 });
      }
      if (user.clave !== cBuscada) {
        return NextResponse.json(
          { ok: false, error: "Clave incorrecta. Verifica tus credenciales." },
          { status: 401 }
        );
      }
      const cliente = actual.clientes.find((c) => c.id === user.clienteId) || null;
      return NextResponse.json({ ok: true, usuario: user, cliente });
    }

    if (body.accion === "crear_cliente") {
      const nextNum = actual.clientes.length + 1;
      const clienteId = `CTA-${String(nextNum).padStart(3, "0")}`;
      const moduloCodigo: ModuloCodigo =
        body.moduloCodigo === "MOD-1" || body.moduloCodigo === "MOD-3" ? body.moduloCodigo : "MOD-2";

      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: "Clientes_SaaS_V2!A:H",
        valueInputOption: "USER_ENTERED",
        requestBody: {
          values: [[
            clienteId,
            String(body.nombreClinica || "").trim(),
            String(body.responsable || "").trim(),
            String(body.correo || "").trim(),
            moduloCodigo,
            body.estado || "Activo",
            String(body.proximoVencimiento || "15/01/2027").trim(),
            Number(body.limiteUsuarios || 3),
          ]],
        },
      });

      const uIni = limpiarUsuario(body.usuarioInicial);
      const cIni = limpiarClave(body.claveInicial);
      if (uIni && cIni) {
        const usrId = `USR-${String(actual.usuarios.length + 1).padStart(3, "0")}`;
        await sheets.spreadsheets.values.append({
          spreadsheetId: SPREADSHEET_ID,
          range: "Usuarios_SaaS_V2!A:G",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [[
              usrId,
              clienteId,
              String(body.responsable || body.nombreClinica || "").trim(),
              uIni,
              cIni,
              "Administrador Clínica",
              "Activo",
            ]],
          },
        });
      }

      const actualizado = await leerTodo();
      return NextResponse.json({ ok: true, ...actualizado });
    }

    if (body.accion === "guardar_usuario") {
      const uNorm = limpiarUsuario(body.usuario);
      const cNorm = limpiarClave(body.clave);
      if (!uNorm || !cNorm) {
        return NextResponse.json({ ok: false, error: "Usuario y clave obligatorios." }, { status: 400 });
      }

      const uRes = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: "Usuarios_SaaS_V2!A2:G",
      });
      const rows = uRes.data.values || [];
      const rowIdx = rows.findIndex((r) => limpiarUsuario(r[3] || "") === uNorm);

      if (rowIdx >= 0) {
        const fila = rowIdx + 2;
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: `Usuarios_SaaS_V2!A${fila}:G${fila}`,
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [[
              rows[rowIdx][0],
              body.clienteId || rows[rowIdx][1],
              String(body.nombre || rows[rowIdx][2] || "").trim(),
              uNorm,
              cNorm,
              body.rol || rows[rowIdx][5] || "Médico",
              body.estado || "Activo",
            ]],
          },
        });
      } else {
        const usrId = `USR-${String(rows.length + 1).padStart(3, "0")}`;
        await sheets.spreadsheets.values.append({
          spreadsheetId: SPREADSHEET_ID,
          range: "Usuarios_SaaS_V2!A:G",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [[
              usrId,
              body.clienteId,
              String(body.nombre || "").trim(),
              uNorm,
              cNorm,
              body.rol || "Médico",
              "Activo",
            ]],
          },
        });
      }

      const actualizado = await leerTodo();
      return NextResponse.json({ ok: true, ...actualizado });
    }

    if (body.accion === "eliminar_cliente") {
      const clienteId = String(body.clienteId || "").trim();
      const nuevosClientes = actual.clientes.filter((c) => c.id !== clienteId);
      const nuevosUsuarios = actual.usuarios.filter((u) => u.clienteId !== clienteId);

      await sheets.spreadsheets.values.clear({
        spreadsheetId: SPREADSHEET_ID,
        range: "Clientes_SaaS_V2!A2:H",
      });
      if (nuevosClientes.length > 0) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: "Clientes_SaaS_V2!A2:H",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: nuevosClientes.map((c) => [
              c.id,
              c.nombreClinica,
              c.responsable,
              c.correo,
              c.moduloCodigo,
              c.estado,
              c.proximoVencimiento,
              c.limiteUsuarios,
            ]),
          },
        });
      }

      await sheets.spreadsheets.values.clear({
        spreadsheetId: SPREADSHEET_ID,
        range: "Usuarios_SaaS_V2!A2:G",
      });
      if (nuevosUsuarios.length > 0) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: "Usuarios_SaaS_V2!A2:G",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: nuevosUsuarios.map((u) => [
              u.id,
              u.clienteId,
              u.nombre,
              u.usuario,
              u.clave,
              u.rol,
              u.estado,
            ]),
          },
        });
      }

      return NextResponse.json({ ok: true, clientes: nuevosClientes, usuarios: nuevosUsuarios });
    }


    if (body.accion === "sincronizar_todo") {
      const listaClientes = Array.isArray(body.clientes) ? body.clientes : [];
      const listaUsuarios = Array.isArray(body.usuarios) ? body.usuarios : [];

      await sheets.spreadsheets.values.clear({
        spreadsheetId: SPREADSHEET_ID,
        range: "Clientes_SaaS_V2!A2:H",
      });
      if (listaClientes.length > 0) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: "Clientes_SaaS_V2!A2:H",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: listaClientes.map((c: any) => [
              c.id,
              c.nombreClinica,
              c.responsable,
              c.correo,
              c.moduloCodigo,
              c.estado,
              c.proximoVencimiento,
              c.limiteUsuarios,
            ]),
          },
        });
      }

      await sheets.spreadsheets.values.clear({
        spreadsheetId: SPREADSHEET_ID,
        range: "Usuarios_SaaS_V2!A2:G",
      });
      if (listaUsuarios.length > 0) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: "Usuarios_SaaS_V2!A2:G",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: listaUsuarios.map((u: any) => [
              u.id,
              u.clienteId,
              u.nombre,
              limpiarUsuario(u.usuario),
              limpiarClave(u.clave),
              u.rol,
              u.estado,
            ]),
          },
        });
      }

      return NextResponse.json({ ok: true, clientes: listaClientes, usuarios: listaUsuarios });
    }

    return NextResponse.json({ ok: false, error: "Acción no válida" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
