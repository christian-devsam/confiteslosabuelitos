import React from "react";
import { Button } from "@/components/ui/button";
import { Leaf, Mountain } from "lucide-react";

const CATEGORIES = [
  { value: "all", label: "Todo", icon: null },
  { value: "planta", label: "Plantas", icon: Leaf },
  { value: "macetero", label: "Maceteros", icon: null },
  { value: "tierra", label: "Tierras", icon: Mountain },
];

export default function CategoryFilter({ active, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORIES.map((cat) => (
        <Button
          key={cat.value}
          variant={active === cat.value ? "default" : "outline"}
          size="sm"
          onClick={() => onChange(cat.value)}
          className={`font-body text-sm ${
            active === cat.value
              ? "bg-accent text-accent-foreground"
              : "border-border text-muted-foreground hover:text-foreground"
          }`}
        >
          {cat.icon && <cat.icon className="w-3.5 h-3.5 mr-1.5" />}
          {cat.label}
        </Button>
      ))}
    </div>
  );
}