export type ModuloId = "MOD-1" | "MOD-2" | "MOD-3";

export interface ClienteSaaSItem {
  id: string;
  nombreClinica: string;
  responsable: string;
  correo: string;
  moduloId: ModuloId;
  estado: "Activo" | "Por vencer" | "Inactivo";
  proximoVencimiento: string;
  limiteUsuarios: number;
}

export interface UsuarioSaaSItem {
  id: string;
  clienteId: string;
  nombre: string;
  usuario: string; // siempre guardado limpio sin @ duplicado, ej: clinicadel.admin
  clave: string;
  rol: string;
  estado: "Activo" | "Inactivo";
}

const STORAGE_CLIENTES = "crm_saas_clientes_v1";
const STORAGE_USUARIOS = "crm_saas_usuarios_v1";

export function normalizarLogin(raw: string): string {
  return String(raw || "").trim().toLowerCase().replace(/^@+/, "");
}

export function formatearUsuarioVisual(raw: string): string {
  const limpio = normalizarLogin(raw);
  return limpio ? `@${limpio}` : "";
}

export function leerClientesLocal(): ClienteSaaSItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_CLIENTES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function leerUsuariosLocal(): UsuarioSaaSItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_USUARIOS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function guardarClientesLocal(lista: ClienteSaaSItem[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_CLIENTES, JSON.stringify(lista));
  window.dispatchEvent(new Event("crm-saas-updated"));
}

export function guardarUsuariosLocal(lista: UsuarioSaaSItem[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_USUARIOS, JSON.stringify(lista));
  window.dispatchEvent(new Event("crm-saas-updated"));
}

export function crearClienteConUsuario(params: {
  nombreClinica: string;
  responsable: string;
  correo: string;
  moduloId: ModuloId;
  estado?: "Activo" | "Por vencer" | "Inactivo";
  proximoVencimiento?: string;
  limiteUsuarios?: number;
  usuarioAdmin: string;
  claveAdmin: string;
}) {
  const clientes = leerClientesLocal();
  const usuarios = leerUsuariosLocal();

  const clienteId = `CTA-${String(clientes.length + 1).padStart(3, "0")}`;
  const nuevoCliente: ClienteSaaSItem = {
    id: clienteId,
    nombreClinica: params.nombreClinica.trim(),
    responsable: params.responsable.trim(),
    correo: params.correo.trim(),
    moduloId: params.moduloId,
    estado: params.estado || "Activo",
    proximoVencimiento: params.proximoVencimiento || "15/01/2027",
    limiteUsuarios: params.limiteUsuarios || 3,
  };

  const loginNorm = normalizarLogin(params.usuarioAdmin);
  const claveNorm = String(params.claveAdmin || "").trim();

  const nuevosClientes = [...clientes, nuevoCliente];
  guardarClientesLocal(nuevosClientes);

  let nuevosUsuarios = [...usuarios];
  if (loginNorm && claveNorm) {
    const existenteIdx = nuevosUsuarios.findIndex((u) => normalizarLogin(u.usuario) === loginNorm);
    const registroUsuario: UsuarioSaaSItem = {
      id: existenteIdx >= 0 ? nuevosUsuarios[existenteIdx].id : `USR-${Date.now()}`,
      clienteId,
      nombre: params.responsable.trim() || params.nombreClinica.trim(),
      usuario: loginNorm,
      clave: claveNorm,
      rol: "Administrador Cliente",
      estado: "Activo",
    };
    if (existenteIdx >= 0) {
      nuevosUsuarios[existenteIdx] = registroUsuario;
    } else {
      nuevosUsuarios.push(registroUsuario);
    }
    guardarUsuariosLocal(nuevosUsuarios);
  }

  return { clientes: nuevosClientes, usuarios: nuevosUsuarios, nuevoCliente };
}

export function guardarUsuarioParaCliente(params: {
  clienteId: string;
  nombre: string;
  usuario: string;
  clave: string;
  rol: string;
}) {
  const usuarios = leerUsuariosLocal();
  const loginNorm = normalizarLogin(params.usuario);
  const claveNorm = String(params.clave || "").trim();

  if (!loginNorm || !claveNorm) {
    throw new Error("Debes escribir usuario y clave.");
  }

  const idx = usuarios.findIndex((u) => normalizarLogin(u.usuario) === loginNorm);
  const registro: UsuarioSaaSItem = {
    id: idx >= 0 ? usuarios[idx].id : `USR-${Date.now()}`,
    clienteId: params.clienteId,
    nombre: params.nombre.trim(),
    usuario: loginNorm,
    clave: claveNorm,
    rol: params.rol.trim() || "Médico",
    estado: "Activo",
  };

  const actualizados = [...usuarios];
  if (idx >= 0) {
    actualizados[idx] = registro;
  } else {
    actualizados.push(registro);
  }
  guardarUsuariosLocal(actualizados);
  return actualizados;
}

export function validarLoginLocal(usuarioInput: string, claveInput: string) {
  const loginNorm = normalizarLogin(usuarioInput);
  const claveNorm = String(claveInput || "").trim();
  const usuarios = leerUsuariosLocal();
  const clientes = leerClientesLocal();

  const user = usuarios.find((u) => normalizarLogin(u.usuario) === loginNorm);
  if (!user) {
    return { ok: false as const, error: "Usuario no encontrado. Verifica tus credenciales." };
  }
  if (user.estado !== "Activo") {
    return { ok: false as const, error: "Este usuario está inactivo." };
  }
  if (user.clave !== claveNorm) {
    return { ok: false as const, error: "Clave incorrecta. Verifica tus credenciales." };
  }

  const cliente = clientes.find((c) => c.id === user.clienteId) || null;
  return {
    ok: true as const,
    usuario: user,
    cliente,
    moduloId: cliente?.moduloId || "MOD-2",
  };
}
