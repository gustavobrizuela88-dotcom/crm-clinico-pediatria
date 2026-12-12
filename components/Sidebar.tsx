"use client";

interface SidebarProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
  accentColor?: string;
  isOwnerMode?: boolean;
}

const CLINIC_MENU_ITEMS = [
  "Pacientes",
  "Agenda",
  "Consultas",
  "Vacunación",
  "Farmacia y Órdenes",
  "Presupuestos y Caja",
  "Inventario Vacunas e Insumos",
  "Médicos",
  "CIE10",
  "Configuracion",
  "Clientes y Módulos",
];

const OWNER_ONLY_MENU_ITEMS = [
  "Clientes y Módulos",
  "Pacientes",
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  isOpen = false,
  onClose,
  accentColor = "#0284c7",
  isOwnerMode = false,
}: SidebarProps) {
  if (!isOpen) {
    return null;
  }

  const handleSelect = (tab: string) => {
    onSelectTab(tab);
    if (onClose) {
      onClose();
    }
  };

  const itemsToRender = isOwnerMode ? OWNER_ONLY_MENU_ITEMS : CLINIC_MENU_ITEMS;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
        aria-hidden="true"
      />

      <aside className="relative z-10 w-72 max-w-[85vw] bg-slate-900 text-slate-100 min-h-screen flex flex-col border-r border-slate-800 shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-slate-400 font-semibold">
              Gustavo Brizuela
            </p>
            <h1 className="text-base font-bold text-white tracking-tight mt-0.5">
              {isOwnerMode ? "Panel Propietario SaaS" : "Pediatría & Puericultura"}
            </h1>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2.5 py-1 text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition"
            aria-label="Cerrar menú"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {itemsToRender.map((item) => {
            const label =
              isOwnerMode && item === "Pacientes"
                ? "Salir a Operación Clínica"
                : item;
            const isActive = activeTab === item;

            return (
              <button
                key={item}
                type="button"
                onClick={() => handleSelect(item)}
                style={isActive ? { backgroundColor: accentColor } : undefined}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? "text-white shadow-xs"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>
      </aside>
    </div>
  );
}
