import React, { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from "react-leaflet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MapPin, AlertCircle, CheckCircle2 } from "lucide-react";
import { COMUNAS_RM, getShippingCost } from "@/lib/shippingCosts";
import { SITE } from "@/lib/siteConfig";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix: leaflet icons no funciona con Vite por defecto
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const TIENDA = { lat: SITE.location.lat, lng: SITE.location.lng, label: `${SITE.fullName} · ${SITE.commune}` };

// Icono rojo para la tienda
const storeIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

function MapUpdater({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, zoom || 12);
  }, [center, zoom, map]);
  return null;
}

export default function AddressMapPicker({ value, onChange, onShippingChange }) {
  const [query, setQuery] = useState(value || "");
  const [marker, setMarker] = useState(null);
  const [mapCenter, setMapCenter] = useState([TIENDA.lat, TIENDA.lng]);
  const [searching, setSearching] = useState(false);
  const [commune, setCommune] = useState(null);
  const [status, setStatus] = useState(null); // "ok" | "out" | "error"

  const geocode = async () => {
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    setStatus(null);
    setCommune(null);

    try {
      // 1. Geocodificar con Nominatim (OpenStreetMap, gratuito)
      const encoded = encodeURIComponent(`${q}, Región Metropolitana, Chile`);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&limit=1&countrycodes=cl&addressdetails=1`,
        { headers: { "Accept-Language": "es-CL,es" } }
      );
      const results = await res.json();

      if (!results.length) {
        setStatus("error");
        onShippingChange({ cost: 0, comuna: null, zona: null });
        setSearching(false);
        return;
      }

      const { lat, lon, address, display_name } = results[0];
      const pos = [parseFloat(lat), parseFloat(lon)];
      setMarker(pos);
      setMapCenter(pos);

      // 2. Detectar la comuna desde la respuesta de Nominatim
      const city =
        address?.city ||
        address?.town ||
        address?.municipality ||
        address?.suburb ||
        address?.county ||
        "";

      // 3. Buscar coincidencia en nuestra tabla de comunas
      const matched = Object.keys(COMUNAS_RM).find((c) =>
        city.toLowerCase().includes(c.toLowerCase()) ||
        c.toLowerCase().includes(city.toLowerCase()) ||
        display_name.toLowerCase().includes(c.toLowerCase())
      );

      if (matched) {
        setCommune(matched);
        setStatus("ok");
        const shipping = getShippingCost(matched);
        onShippingChange(shipping);
        // Usar la dirección formateada como valor
        const formattedAddress = `${display_name.split(",").slice(0, 3).join(",").trim()}`;
        onChange(formattedAddress);
      } else {
        setStatus("out");
        onShippingChange({ cost: 0, comuna: null, zona: "fuera_de_cobertura" });
        onChange(q);
      }
    } catch {
      setStatus("error");
      onShippingChange({ cost: 0, comuna: null, zona: null });
    }

    setSearching(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      geocode();
    }
  };

  return (
    <div className="space-y-3">
      {/* Buscador de dirección */}
      <div className="flex gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ej: Av. Vicuña Mackenna 1234, La Florida"
          className="font-body text-sm"
        />
        <Button
          type="button"
          variant="outline"
          onClick={geocode}
          disabled={searching}
          className="shrink-0 px-3"
        >
          {searching ? (
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          ) : (
            <Search className="w-4 h-4" />
          )}
        </Button>
      </div>

      {/* Mensajes de estado */}
      {status === "error" && (
        <div className="flex items-center gap-2 text-xs text-destructive font-body bg-destructive/10 rounded-lg px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          No se encontró la dirección. Intenta escribir calle + número + comuna.
        </div>
      )}
      {status === "out" && (
        <div className="flex items-center gap-2 text-xs text-orange-700 font-body bg-orange-50 rounded-lg px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          Esta dirección está fuera de nuestra área de cobertura (Región Metropolitana).
        </div>
      )}
      {status === "ok" && commune && (
        <div className="flex items-center gap-2 text-xs text-green-700 font-body bg-green-50 rounded-lg px-3 py-2">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>
            Comuna detectada: <strong>{commune}</strong> — costo de envío:{" "}
            <strong>
              {getShippingCost(commune).cost === 0
                ? "Sin costo"
                : `$${getShippingCost(commune).cost.toLocaleString("es-CL")} CLP`}
            </strong>
          </span>
        </div>
      )}

      {/* Mapa Leaflet */}
      <div className="rounded-2xl overflow-hidden border-2" style={{ height: 260 }}>
        <MapContainer
          center={[TIENDA.lat, TIENDA.lng]}
          zoom={10}
          style={{ height: "100%", width: "100%" }}
          scrollWheelZoom={false}
          zoomControl={true}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>'
          />
          <MapUpdater center={mapCenter} zoom={marker ? 14 : 10} />

          {/* Círculo de cobertura aprox. (~50 km desde Puente Alto) */}
          <Circle
            center={[TIENDA.lat, TIENDA.lng]}
            radius={50000}
            pathOptions={{ color: "#f43f7a", fillColor: "#f43f7a", fillOpacity: 0.05, weight: 1.5, dashArray: "6 4" }}
          />

          {/* Marcador de la tienda */}
          <Marker position={[TIENDA.lat, TIENDA.lng]} icon={storeIcon}>
            <Popup>
              <strong>🍬 {SITE.fullName}</strong>
              <br />
              {SITE.address}
              <br />
              {SITE.commune}
            </Popup>
          </Marker>

          {/* Marcador de la dirección del cliente */}
          {marker && (
            <Marker position={marker}>
              <Popup>
                📍 Tu dirección de entrega
                {commune && <><br /><strong>{commune}</strong></>}
              </Popup>
            </Marker>
          )}
        </MapContainer>
      </div>

      <p className="text-xs font-body text-muted-foreground flex items-center gap-1.5">
        <MapPin className="w-3 h-3 text-primary shrink-0" />
        El círculo rosado indica nuestra área de cobertura. Escribe tu dirección y presiona
        <Search className="w-3 h-3 inline" /> para verificar el costo de envío.
      </p>
    </div>
  );
}
