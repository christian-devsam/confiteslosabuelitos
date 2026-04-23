import React from "react";
import { Home, Sun, Leaf, Apple } from "lucide-react";

const FILTERS = [
  {
    key: "indoor",
    label: "Interior",
    icon: Home,
    activeBg: "bg-teal-50 border-teal-400 text-teal-700",
    inactiveBg: "border-border text-muted-foreground hover:border-teal-300 hover:text-teal-600",
  },
  {
    key: "outdoor",
    label: "Exterior",
    icon: Sun,
    activeBg: "bg-amber-50 border-amber-400 text-amber-700",
    inactiveBg: "border-border text-muted-foreground hover:border-amber-300 hover:text-amber-600",
  },
  {
    key: "arboles_frutales",
    label: "Árboles Frutales",
    icon: Apple,
    activeBg: "bg-green-50 border-green-500 text-green-700",
    inactiveBg: "border-border text-muted-foreground hover:border-green-400 hover:text-green-600",
  },
  {
    key: "low_maintenance",
    label: "Bajo Mantenimiento",
    icon: Leaf,
    activeBg: "bg-emerald-50 border-emerald-400 text-emerald-700",
    inactiveBg: "border-border text-muted-foreground hover:border-emerald-300 hover:text-emerald-600",
  },
];

export default function SmartFilters({ active, onToggle }) {
  return (
    <div className="flex flex-wrap gap-2">
      {FILTERS.map((f) => {
        const Icon = f.icon;
        const isActive = active.includes(f.key);
        return (
          <button
            key={f.key}
            onClick={() => onToggle(f.key)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 text-xs font-body font-medium transition-all duration-200 ${
              isActive ? f.activeBg : f.inactiveBg
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {f.label}
          </button>
        );
      })}
    </div>
  );
}
