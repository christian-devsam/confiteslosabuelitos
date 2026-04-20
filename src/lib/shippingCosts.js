/**
 * Costo de envío por comuna de la Región Metropolitana.
 * Calculado en función de la distancia estimada a Puente Alto.
 * Máximo: 6000 CLP. Retiro en tienda: 0 CLP.
 *
 * Rangos:
 *  - Zona 1 (0-10 km): 1500 CLP  — comunas limítrofes a Puente Alto
 *  - Zona 2 (10-20 km): 2500 CLP — comunas del sector sur/oriente
 *  - Zona 3 (20-35 km): 3500 CLP — comunas centro y poniente
 *  - Zona 4 (35-50 km): 5000 CLP — comunas nororiente y norte
 *  - Zona 5 (>50 km):   6000 CLP — comunas más lejanas
 */

export const COMUNAS_RM = {
  // Zona 1 — 1500 CLP
  "Puente Alto": 0,
  "La Florida": 1500,
  "San Bernardo": 1500,
  "La Pintana": 1500,
  "El Bosque": 1500,
  "La Granja": 1500,
  "San José de Maipo": 1500,

  // Zona 2 — 2500 CLP
  "Pirque": 2500,
  "La Cisterna": 2500,
  "Lo Espejo": 2500,
  "Pedro Aguirre Cerda": 2500,
  "San Joaquín": 2500,
  "San Miguel": 2500,
  "Macul": 2500,
  "Peñalolén": 2500,

  // Zona 3 — 3500 CLP
  "Ñuñoa": 3500,
  "Santiago": 3500,
  "Providencia": 3500,
  "Las Condes": 3500,
  "Vitacura": 3500,
  "Lo Barnechea": 3500,
  "Estación Central": 3500,
  "Cerrillos": 3500,
  "Maipú": 3500,
  "Cerro Navia": 3500,
  "Lo Prado": 3500,
  "Recoleta": 3500,
  "Independencia": 3500,
  "Conchalí": 3500,

  // Zona 4 — 5000 CLP
  "Quilicura": 5000,
  "Pudahuel": 5000,
  "Renca": 5000,
  "Huechuraba": 5000,
  "La Reina": 5000,
  "Quinta Normal": 5000,
  "Colina": 5000,
  "Lampa": 5000,
  "TilTil": 5000,

  // Zona 5 — 6000 CLP
  "Buin": 6000,
  "Calera de Tango": 6000,
  "El Monte": 6000,
  "Isla de Maipo": 6000,
  "Melipilla": 6000,
  "Paine": 6000,
  "Padre Hurtado": 6000,
  "Peñaflor": 6000,
  "Talagante": 6000,
  "Alhué": 6000,
  "Curacaví": 6000,
  "María Pinto": 6000,
  "San Pedro": 6000,
};

/**
 * Obtiene el costo de envío según la comuna ingresada.
 * Busca coincidencia parcial (case-insensitive).
 * @param {string} address — dirección ingresada por el usuario
 * @returns {{ cost: number, comuna: string|null, zona: string }}
 */
export function getShippingCost(address) {
  if (!address || address.trim() === "") return { cost: 0, comuna: null, zona: null };

  const normalized = address.toLowerCase();

  const match = Object.keys(COMUNAS_RM).find((comuna) =>
    normalized.includes(comuna.toLowerCase())
  );

  if (!match) return { cost: 2500, comuna: null, zona: "estimado" };

  const cost = COMUNAS_RM[match];
  const zona =
    cost === 0 ? "Puente Alto (sin costo)" :
    cost <= 1500 ? "Zona 1 — cerca de Puente Alto" :
    cost <= 2500 ? "Zona 2 — sector sur/oriente" :
    cost <= 3500 ? "Zona 3 — sector centro" :
    cost <= 5000 ? "Zona 4 — sector norte/poniente" :
    "Zona 5 — comunas lejanas";

  return { cost, comuna: match, zona };
}