"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { REGIONS } from "@/lib/constants";
import { ScrollArea } from "@/components/ui/scroll-area";

const MapComponent = dynamic(() => import("@/components/map/MapComponent"), {
  ssr: false,
});

const regionalData = [
  { name: "Jakarta", karbon: 68.5 },
  { name: "Bogor", karbon: 124.2 },
  { name: "Depok", karbon: 92.1 },
  { name: "Tangerang", karbon: 85.4 },
  { name: "Bekasi", karbon: 78.9 },
];

const getCarbonAnalysis = (value) => {
  if (value < 70) {
    return {
      label: "Rendah",
      color: "text-rose-700 bg-rose-100",
      desc: "Indikasi tutupan vegetasi yang sangat minim. Area ini rentan terhadap peningkatan Suhu Permukaan Kota (Urban Heat Island), polusi udara yang terperangkap, dan rendahnya kapasitas resapan air permukaan.",
    };
  }
  if (value <= 110) {
    return {
      label: "Normal",
      color: "text-blue-700 bg-blue-100",
      desc: "Kerapatan vegetasi menengah (pertanian campuran/taman kota). Ekosistem relatif seimbang dalam menyerap sebagian emisi gas buang harian dan menjaga sirkulasi suhu lingkungan tetap stabil.",
    };
  }
  return {
    label: "Tinggi",
    color: "text-emerald-700 bg-emerald-100",
    desc: "Indikasi tutupan tajuk pohon lebat atau hutan kota yang sehat. Sangat optimal berfungsi sebagai paru-paru kota, penyerap emisi karbon utama, dan penjaga utama cadangan air tanah di area aglomerasi.",
  };
};

export default function WebGISPage() {
  const [mapTarget, setMapTarget] = useState({ center: null, zoom: 10 });
  const [basemap, setBasemap] = useState("jalan");
  const [geeTileUrl, setGeeTileUrl] = useState("");
  const [showCarbon, setShowCarbon] = useState(true);
  const [carbonOpacity, setCarbonOpacity] = useState([80]);
  const [loadingCarbon, setLoadingCarbon] = useState(false);
  const [stats, setStats] = useState({
    totalKarbon: "...",
    r2: "...",
    rmse: "...",
    mae: "...",
  });

  const [activeAnalysis, setActiveAnalysis] = useState(null);

  useEffect(() => {
    async function fetchLayers() {
      setLoadingCarbon(true);
      fetch("/api/carbon")
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setGeeTileUrl(data.tileUrl);
            setStats({
              totalKarbon: data.totalKarbon.toLocaleString(),
              r2: data.r2.toFixed(2),
              rmse: data.rmse.toFixed(2),
              mae: data.mae.toFixed(2),
            });
          }
          setLoadingCarbon(false);
        });
    }
    fetchLayers();
  }, []);

  const handleRegionChange = (value) => {
    const region = REGIONS[value];
    if (region) setMapTarget({ center: region.center, zoom: region.zoom });

    const regionStat = regionalData.find(
      (r) => r.name.toLowerCase() === value.toLowerCase(),
    );
    if (regionStat) {
      setActiveAnalysis({
        title: `Wilayah: ${regionStat.name}`,
        value: regionStat.karbon,
      });
    }
  };

  const handleMapPointClick = (carbonValue) => {
    if (carbonValue !== null && carbonValue !== undefined) {
      setActiveAnalysis({
        title: "Titik Peta Terpilih",
        value: carbonValue,
      });
    } else {
      setActiveAnalysis(null);
    }
  };

  return (
    <main className="relative w-full h-screen overflow-hidden bg-slate-100">
      
      {/* LAYER PETA */}
      <div className="absolute inset-0 z-0">
        <MapComponent
          targetCenter={mapTarget.center}
          targetZoom={mapTarget.zoom}
          basemapType={basemap}
          tileUrl={geeTileUrl}
          showCarbon={showCarbon}
          carbonOpacity={carbonOpacity[0] / 100}
          onPointClick={handleMapPointClick}
        />
      </div>

      {/* DASHBOARD KIRI (Sudah diperbaiki) */}
      {/* Penambahan top-4 dan bottom-4 untuk mengunci tinggi, menghindari elemen terpotong */}
      <div className="absolute top-4 left-4 bottom-4 z-20 w-[360px] pointer-events-none flex flex-col">
        <Card className="flex flex-col h-full rounded-2xl shadow-2xl bg-white/95 backdrop-blur-md border-none pointer-events-auto overflow-hidden">
          
          <CardHeader className="border-b pb-4 shrink-0">
            <CardTitle className="text-xl font-bold text-slate-800">
              Web GIS Karbon
            </CardTitle>
            <p className="text-xs text-slate-500 uppercase font-semibold">
              Jabodetabek (GTB Model)
            </p>
          </CardHeader>

          {/* Penambahan min-h-0 di sini memaksa flex-1 membaca batas tinggi layar dan memunculkan Scroll */}
          <ScrollArea className="flex-1 min-h-0 w-full">
            <div className="p-4 space-y-6">
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Terbang ke
                  </label>
                  <Select onValueChange={handleRegionChange}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Pilih..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="jakarta">Jakarta</SelectItem>
                      <SelectItem value="bogor">Bogor</SelectItem>
                      <SelectItem value="depok">Depok</SelectItem>
                      <SelectItem value="tangerang">Tangerang</SelectItem>
                      <SelectItem value="bekasi">Bekasi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Peta Dasar
                  </label>
                  <Select onValueChange={setBasemap} defaultValue="jalan">
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Basemap" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="jalan">OSM Jalan</SelectItem>
                      <SelectItem value="satelit">Esri Satelit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-800 border-b pb-1">
                  Kontrol Layer
                </h3>
                <div className="p-3 rounded-lg bg-slate-50 border space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">
                      Estimasi Karbon
                    </span>
                    <Switch
                      checked={showCarbon}
                      onCheckedChange={setShowCarbon}
                      disabled={loadingCarbon}
                    />
                  </div>
                  {showCarbon && (
                    <div className="space-y-2 pt-2 border-t">
                      <div className="flex justify-between text-[10px] font-medium text-slate-500">
                        <span>Transparansi</span>
                        <span>{carbonOpacity[0]}%</span>
                      </div>
                      <Slider
                        value={carbonOpacity}
                        onValueChange={setCarbonOpacity}
                        max={100}
                        step={1}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border text-xs text-slate-700 space-y-2">
                <div className="flex justify-between items-center border-b pb-1.5 mb-1.5">
                  <span className="font-semibold">Total Karbon (Est)</span>
                  <span className="font-bold text-sm text-green-700">
                    {stats.totalKarbon} Ton
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">Akurasi (R²)</span>
                  <span className="font-semibold text-slate-900">{stats.r2}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">RMSE</span>
                  <span className="font-semibold text-slate-900">
                    {stats.rmse} Ton/Ha
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium">MAE</span>
                  <span className="font-semibold text-slate-900">
                    {stats.mae} Ton/Ha
                  </span>
                </div>
              </div>

              {activeAnalysis && (
                <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm space-y-2 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1 h-full bg-slate-300" />
                  <div className="flex justify-between items-start pl-2">
                    <h4 className="text-xs font-bold text-slate-800">
                      Analisis {activeAnalysis.title}
                    </h4>
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${getCarbonAnalysis(activeAnalysis.value).color}`}
                    >
                      {getCarbonAnalysis(activeAnalysis.value).label}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed pl-2">
                    {getCarbonAnalysis(activeAnalysis.value).desc}
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-800 border-b pb-1">
                  Rata-rata Regional (Ton/Ha)
                </h3>
                <div className="w-full pt-2">
                  <ResponsiveContainer width="100%" height={160}>
                    <BarChart data={regionalData}>
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                        width={30}
                      />
                      <Tooltip
                        cursor={{ fill: "#f1f5f9" }}
                        contentStyle={{ borderRadius: "8px", fontSize: "12px" }}
                      />
                      <Bar
                        dataKey="karbon"
                        fill="#16a34a"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              
            </div>
          </ScrollArea>
        </Card>
      </div>

      {/* LEGENDA KARBON BAWAH KANAN */}
      {showCarbon && geeTileUrl && (
        <div className="absolute bottom-6 right-6 z-20 pointer-events-none">
          <Card className="p-3 shadow-xl border-none bg-white/90 backdrop-blur pointer-events-auto">
            <p className="text-[10px] font-bold text-slate-500 uppercase mb-2 text-center">
              Karbon (Ton/Ha)
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium">50</span>
              <div className="h-3 w-40 rounded-full bg-linear-to-r from-[#ffffcc] via-[#78c679] to-[#006837]" />
              <span className="text-xs font-medium">140</span>
            </div>
          </Card>
        </div>
      )}
    </main>
  );
}