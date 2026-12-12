"use client";

interface SidebarProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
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
];

export default function Sidebar({ activeTab, onSelectTab }: SidebarProps) {
  return (
    <aside className="w-64 bg-[#2d3e50] text-white min-h-screen flex flex-col">
      <div className="p-5 border-b border-slate-700">
        <span className="text-xs uppercase tracking-wider text-orange-400 font-semibold">
          CRM Clínico
        </span>
        <h1 className="text-lg font-bold mt-1">Pediatría &amp; Puericultura</h1>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {MENU_ITEMS.map((item) => {
          const isActive = activeTab === item;
          return (
            <button
              key={item}
              onClick={() => onSelectTab(item)}
              className={`w-full text-left px-3 py-2.5 rounded-md text-sm font-medium transition ${
                isActive
                  ? "bg-[#ff7a59] text-white"
                  : "text-slate-200 hover:bg-slate-700"
              }`}
            >
              {item}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
