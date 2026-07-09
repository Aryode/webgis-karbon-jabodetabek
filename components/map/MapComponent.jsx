// MapComponent.jsx
"use client";

import React, { useEffect, useState, useRef } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

if (typeof window !== "undefined") {
  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  });
}

const getCarbonBadge = (value) => {
  if (value < 70) return { label: "Rendah", color: "text-rose-700 bg-rose-100" };
  if (value <= 110) return { label: "Normal", color: "text-blue-700 bg-blue-100" };
  return { label: "Tinggi", color: "text-emerald-700 bg-emerald-100" };
};

function ChangeView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom, { animate: true, duration: 1.5 });
    }
  }, [center, zoom, map]);
  return null;
}

// Tambahkan prop onPointClick di sini
function MapClickHandler({ onPointClick }) {
  const [clickedPos, setClickedPos] = useState(null);
  const [carbonValue, setCarbonValue] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const markerRef = useRef(null);

  useMapEvents({
    async click(e) {
      const { lat, lng } = e.latlng;
      setClickedPos({ lat, lng });
      setCarbonValue(null);
      setIsLoading(true);
      
      // Reset deskripsi di dashboard saat mulai loading
      if (onPointClick) onPointClick(null); 

      try {
        const response = await fetch(`/api/carbon/value?lat=${lat}&lng=${lng}`);
        const data = await response.json();
        if (data.success) {
          setCarbonValue(data.value);
          // Kirim data ke parent (app.jsx) setelah berhasil
          if (onPointClick) onPointClick(data.value);
        }
      } catch (error) {
        console.error("Error fetching carbon value:", error);
      } finally {
        setIsLoading(false);
      }
    },
  });

  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.openPopup();
    }
  }, [clickedPos, isLoading, carbonValue]);

  return clickedPos === null ? null : (
    <Marker position={clickedPos} ref={markerRef}>
      <Popup className="font-sans shadow-lg rounded-xl">
        <div className="text-center min-w-[140px] py-1">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
            Estimasi Karbon
          </p>
          
          {isLoading ? (
            <p className="text-sm font-semibold text-amber-600 animate-pulse">
              Menghitung...
            </p>
          ) : carbonValue !== null && carbonValue !== undefined ? (
            <div className="flex flex-col items-center gap-1">
              <p className="text-lg font-extrabold text-slate-800">
                {carbonValue.toFixed(2)} <span className="text-xs font-medium text-slate-600">Ton/Ha</span>
              </p>
              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${getCarbonBadge(carbonValue).color}`}>
                {getCarbonBadge(carbonValue).label}
              </span>
            </div>
          ) : (
            <p className="text-xs font-semibold text-slate-500">
              Di Luar Area Model
            </p>
          )}
          
          <p className="text-[9px] text-slate-400 mt-2 border-t pt-1">
            {clickedPos.lat.toFixed(4)}, {clickedPos.lng.toFixed(4)}
          </p>
        </div>
      </Popup>
    </Marker>
  );
}

export default function MapComponent({ 
  targetCenter, 
  targetZoom, 
  basemapType, 
  tileUrl, 
  showCarbon, 
  carbonOpacity,
  onPointClick // Tambahkan prop ini
}) {
  const defaultCenter = [-6.35, 106.85];
  const defaultZoom = 10;

  const basemapUrls = {
    jalan: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    satelit: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
  };

  return (
    <MapContainer center={defaultCenter} zoom={defaultZoom} className="w-full h-full" zoomControl={false}>
      <TileLayer 
        key={`basemap-${basemapType}`} 
        attribution="&copy; OSM & Esri" 
        url={basemapUrls[basemapType] || basemapUrls.jalan} 
        zIndex={10}
      />
      {showCarbon && tileUrl && (
        <TileLayer 
          key="layer-carbon" 
          attribution="&copy; Google Earth Engine" 
          url={tileUrl} 
          opacity={carbonOpacity} 
          zIndex={30}
        />
      )}
      <ChangeView center={targetCenter} zoom={targetZoom} />
      
      {/* Teruskan prop onPointClick ke MapClickHandler */}
      <MapClickHandler onPointClick={onPointClick} /> 
    </MapContainer>
  );
}