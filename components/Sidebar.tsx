"use client";

interface SidebarProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
}

const MENU_ITEMS = [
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

export default function Sidebar({
  activeTab,
  onSelectTab,
  isOpen = false,
  onClose,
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

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/50"
        aria-hidden="true"
      />

      <aside className="relative z-10 w-72 max-w-[85vw] bg-[#2d3e50] text-white min-h-screen flex flex-col shadow-xl">
        <div className="p-5 border-b border-slate-700 flex items-center justify-between gap-2">
          <div>
            <span className="text-xs uppercase tracking-wider text-orange-400 font-semibold">
              CRM Clínico · Gustavo Brizuela
            </span>
            <h1 className="text-lg font-bold mt-1">Pediatría &amp; Puericultura</h1>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2.5 py-1 text-sm text-slate-200 hover:bg-slate-700"
            aria-label="Cerrar menú"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {MENU_ITEMS.map((item) => {
            const isActive = activeTab === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => handleSelect(item)}
                className={`w-full text-left px-3.5 py-2.5 rounded-md text-sm font-medium transition flex items-center gap-2.5 ${
                  isActive
                    ? "bg-[#ff7a59] text-white"
                    : "text-slate-200 hover:bg-slate-700"
                }`}
              >
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-white/10 text-[11px] font-bold">
                  {item.charAt(0).toUpperCase()}
                </span>
                <span className="truncate">{item}</span>
              </button>
            );
          })}
        </nav>
      </aside>
    </div>
  );
}
