import { NextRequest, NextResponse } from "next/server";
import { google } from "googleapis";

const SPREADSHEET_ID =
  process.env.CRM_SPREADSHEET_ID ||
  process.env.SAAS_SPREADSHEET_ID ||
  "1J9pMyZ_rF33nqurBxDjCjEhZPb4bfsRouPmyiX7JAu0";

function limpiarUsuario(raw: unknown): string {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/^@+/, "");
}

function limpiarClave(raw: unknown): string {
  return String(raw || "").trim();
}

function parsePermisosJson(raw: unknown): Record<string, boolean> | undefined {
  const str = String(raw || "").trim();
  if (!str) return undefined;
  try {
    const parsed = JSON.parse(str);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, boolean>;
    }
  } catch {
    // Ignorar JSON inválido
  }
  return undefined;
}

function serializePermisos(raw: unknown): string {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "";
  try {
    return JSON.stringify(raw);
  } catch {
    return "";
  }
}

function normalizarModuloCodigo(raw: unknown): "MOD-1" | "MOD-2" | "MOD-3" {
  const val = String(raw || "").trim().toUpperCase();
  if (val === "MOD-1" || val.includes("ESENCIAL")) return "MOD-1";
  if (val === "MOD-3" || val.includes("MULTI") || val.includes("PRO")) return "MOD-3";
  return "MOD-2";
}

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
  const nombres = new Set(
    (info.data.sheets || []).map((s) => s.properties?.title || "")
  );

  const requests: any[] = [];
  if (!nombres.has("Clientes_SaaS_V2")) {
    requests.push({ addSheet: { properties: { title: "Clientes_SaaS_V2" } } });
  }
  if (!nombres.has("Usuarios_SaaS_V2")) {
    requests.push({ addSheet: { properties: { title: "Usuarios_SaaS_V2" } } });
  }
  if (requests.length) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: SPREADSHEET_ID,
      requestBody: { requests },
    });
  }

  if (!nombres.has("Clientes_SaaS_V2")) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: "Clientes_SaaS_V2!A1:I1",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [
          [
            "ID",
            "Nombre_Clinica",
            "Responsable",
            "Correo",
            "Modulo_Codigo",
            "Estado",
            "Proximo_Vencimiento",
            "Limite_Usuarios",
            "Logo_URL",
          ],
        ],
      },
    });
  }

  if (!nombres.has("Usuarios_SaaS_V2")) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: "Usuarios_SaaS_V2!A1:J1",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [
          [
            "ID",
            "Cliente_ID",
            "Nombre",
            "Usuario",
            "Clave",
            "Rol",
            "Estado",
            "Especialidad",
            "Codigo_MPPS",
            "Permisos_JSON",
          ],
        ],
      },
    });
  }

  return sheets;
}

async function leerTodo() {
  const sheets = await prepararHojas();
  const [cRes, uRes] = await Promise.all([
    sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "Clientes_SaaS_V2!A2:I",
    }),
    sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "Usuarios_SaaS_V2!A2:J",
    }),
  ]);

  const clientes = (cRes.data.values || [])
    .filter((r) => r[0] && r[1])
    .map((r) => ({
      id: String(r[0]).trim(),
      nombreClinica: String(r[1]).trim(),
      responsable: String(r[2] || "").trim(),
      correo: String(r[3] || "").trim(),
      moduloCodigo: normalizarModuloCodigo(r[4]),
      estado:
        r[5] === "Por vencer" || r[5] === "Suspendido" || r[5] === "Inactivo"
          ? r[5]
          : ("Activo" as const),
      proximoVencimiento: String(r[6] || "15/01/2027").trim(),
      limiteUsuarios: Number(r[7] || 3) || 3,
      logoUrl: String(r[8] || "").trim(),
    }));

  const usuarios = (uRes.data.values || [])
    .filter((r) => r[3])
    .map((r, i) => ({
      id: String(r[0] || `USR-${i + 1}`).trim(),
      clienteId: String(r[1] || "").trim(),
      nombre: String(r[2] || "").trim(),
      usuario: limpiarUsuario(r[3]),
      clave: limpiarClave(r[4] || ""),
      rol: String(r[5] || "Médico").trim(),
      estado:
        r[6] === "Inactivo" ? ("Inactivo" as const) : ("Activo" as const),
      especialidad: String(r[7] || "").trim(),
      codigoMpps: String(r[8] || "").trim(),
      permisos: parsePermisosJson(r[9]),
    }));

  return { clientes, usuarios };
}

export async function GET() {
  try {
    const data = await leerTodo();
    return NextResponse.json({ ok: true, ...data });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Error leyendo SaaS CRM" },
      { status: 500 }
    );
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

      const user = actual.usuarios.find(
        (u) => limpiarUsuario(u.usuario) === uBuscado
      );
      if (!user) {
        return NextResponse.json(
          {
            ok: false,
            error: "Usuario no encontrado. Verifica tus credenciales.",
          },
          { status: 401 }
        );
      }
      if (user.estado !== "Activo") {
        return NextResponse.json(
          { ok: false, error: "Este usuario se encuentra inactivo." },
          { status: 403 }
        );
      }
      if (user.clave !== cBuscada) {
        return NextResponse.json(
          { ok: false, error: "Clave incorrecta para el usuario ingresado." },
          { status: 401 }
        );
      }
      const clienteIdNorm = String(user.clienteId || "").trim().toUpperCase();
      const cliente =
        actual.clientes.find(
          (c) => String(c.id || "").trim().toUpperCase() === clienteIdNorm
        ) || null;
      return NextResponse.json({ ok: true, usuario: user, cliente });
    }

    if (body.accion === "crear_cliente") {
      const clienteId =
        String(body.clienteId || "").trim() || `CTA-${Date.now()}`;
      const moduloCodigo = normalizarModuloCodigo(body.moduloCodigo);
      const logoUrl = String(body.logoUrl || "").trim();

      const existingIdx = actual.clientes.findIndex(
        (c) => c.id.toUpperCase() === clienteId.toUpperCase()
      );

      const clientRow = [
        clienteId,
        String(body.nombreClinica || "").trim(),
        String(body.responsable || "").trim(),
        String(body.correo || "").trim(),
        moduloCodigo,
        body.estado || "Activo",
        String(body.proximoVencimiento || "15/01/2027").trim(),
        Number(body.limiteUsuarios || 3),
        logoUrl,
      ];

      if (existingIdx >= 0) {
        const fila = existingIdx + 2;
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: `Clientes_SaaS_V2!A${fila}:I${fila}`,
          valueInputOption: "USER_ENTERED",
          requestBody: { values: [clientRow] },
        });
      } else {
        await sheets.spreadsheets.values.append({
          spreadsheetId: SPREADSHEET_ID,
          range: "Clientes_SaaS_V2!A:I",
          valueInputOption: "USER_ENTERED",
          requestBody: { values: [clientRow] },
        });
      }

      const uIni = limpiarUsuario(body.usuarioInicial);
      const cIni = limpiarClave(body.claveInicial);
      if (uIni && cIni) {
        const usrId =
          String(body.usuarioInicialId || "").trim() || `USR-${Date.now()}`;
        await sheets.spreadsheets.values.append({
          spreadsheetId: SPREADSHEET_ID,
          range: "Usuarios_SaaS_V2!A:J",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [
              [
                usrId,
                clienteId,
                String(body.responsable || body.nombreClinica || "").trim(),
                uIni,
                cIni,
                "Administrador Cliente",
                "Activo",
                String(body.especialidad || "").trim(),
                String(body.codigoMpps || "").trim(),
                serializePermisos(body.permisos),
              ],
            ],
          },
        });
      }

      const actualizado = await leerTodo();
      return NextResponse.json({ ok: true, ...actualizado });
    }

    if (body.accion === "actualizar_cliente") {
      const clienteId = String(body.clienteId || "").trim();
      const moduloCodigo = normalizarModuloCodigo(body.moduloCodigo);
      const logoUrl = String(body.logoUrl || "").trim();
      const existingIdx = actual.clientes.findIndex(
        (c) => c.id.toUpperCase() === clienteId.toUpperCase()
      );

      const clientRow = [
        clienteId,
        String(body.nombreClinica || "").trim(),
        String(body.responsable || "").trim(),
        String(body.correo || "").trim(),
        moduloCodigo,
        body.estado || "Activo",
        String(body.proximoVencimiento || "15/01/2027").trim(),
        Number(body.limiteUsuarios || 3),
        logoUrl,
      ];

      if (existingIdx >= 0) {
        const fila = existingIdx + 2;
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: `Clientes_SaaS_V2!A${fila}:I${fila}`,
          valueInputOption: "USER_ENTERED",
          requestBody: { values: [clientRow] },
        });
      } else if (clienteId && body.nombreClinica) {
        await sheets.spreadsheets.values.append({
          spreadsheetId: SPREADSHEET_ID,
          range: "Clientes_SaaS_V2!A:I",
          valueInputOption: "USER_ENTERED",
          requestBody: { values: [clientRow] },
        });
      }

      const actualizado = await leerTodo();
      return NextResponse.json({ ok: true, ...actualizado });
    }

    if (body.accion === "guardar_usuario") {
      const uNorm = limpiarUsuario(body.usuario);
      const cNorm = limpiarClave(body.clave);
      if (!uNorm) {
        return NextResponse.json(
          { ok: false, error: "Usuario obligatorio." },
          { status: 400 }
        );
      }

      const estadoFinal =
        body.estado === "Inactivo" ? "Inactivo" : "Activo";

      const uRes = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: "Usuarios_SaaS_V2!A2:J",
      });
      const rows = uRes.data.values || [];
      const rowIdx = rows.findIndex(
        (r) =>
          (body.usuarioId &&
            String(r[0]).trim() === String(body.usuarioId).trim()) ||
          limpiarUsuario(r[3] || "") === uNorm
      );

      if (rowIdx >= 0) {
        const existingRow = rows[rowIdx];
        const claveFinal = cNorm || limpiarClave(existingRow[4] || "") || "1234";
        const especialidadFinal =
          body.especialidad !== undefined
            ? String(body.especialidad || "").trim()
            : String(existingRow[7] || "").trim();
        const mppsFinal =
          body.codigoMpps !== undefined
            ? String(body.codigoMpps || "").trim()
            : String(existingRow[8] || "").trim();
        const permisosFinal =
          body.permisos !== undefined
            ? serializePermisos(body.permisos)
            : String(existingRow[9] || "").trim();

        const fila = rowIdx + 2;
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: `Usuarios_SaaS_V2!A${fila}:J${fila}`,
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [
              [
                existingRow[0],
                body.clienteId || existingRow[1],
                String(body.nombre || existingRow[2] || "").trim(),
                uNorm,
                claveFinal,
                body.rol || existingRow[5] || "Médico",
                estadoFinal,
                especialidadFinal,
                mppsFinal,
                permisosFinal,
              ],
            ],
          },
        });
      } else {
        if (!cNorm) {
          return NextResponse.json(
            { ok: false, error: "Usuario y clave obligatorios." },
            { status: 400 }
          );
        }
        const usrId =
          String(body.usuarioId || "").trim() || `USR-${Date.now()}`;
        await sheets.spreadsheets.values.append({
          spreadsheetId: SPREADSHEET_ID,
          range: "Usuarios_SaaS_V2!A:J",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [
              [
                usrId,
                body.clienteId,
                String(body.nombre || "").trim(),
                uNorm,
                cNorm,
                body.rol || "Médico",
                estadoFinal,
                String(body.especialidad || "").trim(),
                String(body.codigoMpps || "").trim(),
                serializePermisos(body.permisos),
              ],
            ],
          },
        });
      }

      const actualizado = await leerTodo();
      return NextResponse.json({ ok: true, ...actualizado });
    }

    if (body.accion === "actualizar_clave") {
      const targetId = String(body.usuarioId || "").trim();
      const targetUsername = limpiarUsuario(body.usuario);
      const nuevaClave = limpiarClave(body.clave);

      const uRes = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: "Usuarios_SaaS_V2!A2:G",
      });
      const rows = uRes.data.values || [];
      const rowIdx = rows.findIndex(
        (r) =>
          (targetId && String(r[0]).trim() === targetId) ||
          (targetUsername && limpiarUsuario(r[3] || "") === targetUsername)
      );

      if (rowIdx >= 0) {
        const fila = rowIdx + 2;
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: `Usuarios_SaaS_V2!E${fila}`,
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [[nuevaClave]],
          },
        });
      } else if (body.clienteId && targetUsername) {
        await sheets.spreadsheets.values.append({
          spreadsheetId: SPREADSHEET_ID,
          range: "Usuarios_SaaS_V2!A:J",
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: [
              [
                targetId || `USR-${Date.now()}`,
                body.clienteId,
                String(body.nombre || targetUsername).trim(),
                targetUsername,
                nuevaClave,
                body.rol || "Médico",
                "Activo",
                String(body.especialidad || "").trim(),
                String(body.codigoMpps || "").trim(),
                serializePermisos(body.permisos),
              ],
            ],
          },
        });
      }

      const actualizado = await leerTodo();
      return NextResponse.json({ ok: true, ...actualizado });
    }

    if (body.accion === "eliminar_usuario") {
      const targetId = String(body.usuarioId || "").trim();
      const targetUsername = limpiarUsuario(body.usuario);
      const nuevosUsuarios = actual.usuarios.filter((u) => {
        const matchId = targetId && u.id === targetId;
        const matchUser =
          targetUsername && limpiarUsuario(u.usuario) === targetUsername;
        return !(matchId || matchUser);
      });

      await sheets.spreadsheets.values.clear({
        spreadsheetId: SPREADSHEET_ID,
        range: "Usuarios_SaaS_V2!A2:J",
      });
      if (nuevosUsuarios.length > 0) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: "Usuarios_SaaS_V2!A2:J",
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
              u.especialidad || "",
              u.codigoMpps || "",
              serializePermisos(u.permisos),
            ]),
          },
        });
      }

      return NextResponse.json({
        ok: true,
        clientes: actual.clientes,
        usuarios: nuevosUsuarios,
      });
    }

    if (body.accion === "eliminar_cliente") {
      const clienteId = String(body.clienteId || "").trim();
      const nuevosClientes = actual.clientes.filter((c) => c.id !== clienteId);
      const nuevosUsuarios = actual.usuarios.filter(
        (u) => u.clienteId !== clienteId
      );

      await sheets.spreadsheets.values.clear({
        spreadsheetId: SPREADSHEET_ID,
        range: "Clientes_SaaS_V2!A2:I",
      });
      if (nuevosClientes.length > 0) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: "Clientes_SaaS_V2!A2:I",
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
              c.logoUrl || "",
            ]),
          },
        });
      }

      await sheets.spreadsheets.values.clear({
        spreadsheetId: SPREADSHEET_ID,
        range: "Usuarios_SaaS_V2!A2:J",
      });
      if (nuevosUsuarios.length > 0) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: SPREADSHEET_ID,
          range: "Usuarios_SaaS_V2!A2:J",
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
              u.especialidad || "",
              u.codigoMpps || "",
              serializePermisos(u.permisos),
            ]),
          },
        });
      }

      return NextResponse.json({
        ok: true,
        clientes: nuevosClientes,
        usuarios: nuevosUsuarios,
      });
    }

    return NextResponse.json(
      { ok: false, error: "Acción no válida" },
      { status: 400 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Error interno" },
      { status: 500 }
    );
  }
}
