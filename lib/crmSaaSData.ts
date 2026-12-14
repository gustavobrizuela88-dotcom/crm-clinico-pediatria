export type ModuloCodigo = "MOD-1" | "MOD-2" | "MOD-3";

export interface ModuloDefinicion {
  codigo: ModuloCodigo;
  nombre: string;
  precio: string;
  descripcion: string;
  permisos: string;
  limiteDefault: number;
  seccionesHabilitadas: string[];
}

export interface ClienteRegistro {
  id: string;
  nombreClinica: string;
  responsable: string;
  correo: string;
  moduloCodigo: ModuloCodigo;
  estado: "Activo" | "Por vencer" | "Inactivo";
  proximoVencimiento: string;
  limiteUsuarios: number;
}

export interface UsuarioRegistro {
  id: string;
  clienteId: string;
  nombre: string;
  usuario: string;
  clave: string;
  rol: "Administrador Clínica" | "Médico" | "Recepción";
  estado: "Activo" | "Inactivo";
}

export const MODULOS_SAAS: Record<ModuloCodigo, ModuloDefinicion> = {
  "MOD-1": {
    codigo: "MOD-1",
    nombre: "Módulo Esencial Clínico",
    precio: "$25/mes",
    descripcion: "Base operativa para consultorio o clínica: agenda, registro de pacientes y fichas esenciales.",
    permisos: "Agenda y ficha base de registro (hasta 2 usuarios).",
    limiteDefault: 2,
    seccionesHabilitadas: ["Agenda", "Pacientes", "Ficha Esencial"],
  },
  "MOD-2": {
    codigo: "MOD-2",
    nombre: "Módulo Pediátrico Integral",
    precio: "$45/mes",
    descripcion: "Gestión pediátrica completa: consultas, crecimiento/antropometría, vacunación, órdenes/PDF y caja.",
    permisos: "Historial clínico, vacunación, órdenes y caja (hasta 3 usuarios).",
    limiteDefault: 3,
    seccionesHabilitadas: ["Agenda", "Pacientes", "Consultas Pediátricas", "Vacunación", "Órdenes y PDF", "Caja"],
  },
  "MOD-3": {
    codigo: "MOD-3",
    nombre: "Módulo Multi-Consultorio Pro",
    precio: "$75/mes",
    descripcion: "Operación avanzada con inventario de vacunas/insumos, múltiples médicos y hasta 5 usuarios activos.",
    permisos: "Operación completa, inventario, reportes y multi-sede (hasta 5 usuarios).",
    limiteDefault: 5,
    seccionesHabilitadas: [
      "Agenda",
      "Pacientes",
      "Consultas Pediátricas",
      "Vacunación",
      "Órdenes y PDF",
      "Caja",
      "Inventario",
      "Reportes Multi-Sede",
    ],
  },
};

export function limpiarUsuario(u: string): string {
  return String(u || "").trim().toLowerCase().replace(/^@+/, "");
}

export function limpiarClave(c: string): string {
  return String(c || "").trim();
}
