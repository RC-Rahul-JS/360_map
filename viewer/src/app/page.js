"use client";

import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";

const DynamicPanoramaViewer = dynamic(() => import("./PanoramaViewer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-screen flex items-center justify-center bg-black">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500" />
    </div>
  ),
});

const DIRECTIONS = [
  { dir: "straight", label: "Straight", defaultText: "Straight" },
  { dir: "back",    label: "Back",     defaultText: "Back"     },
  { dir: "left",    label: "Left",     defaultText: "Left"     },
  { dir: "right",   label: "Right",    defaultText: "Right"    },
];

const DIR_TO_ROT = { straight: 0, right: 90, back: 180, left: -90 };
function DirIcon({ dir, rotation, size = 24 }) {
  const rot = rotation !== undefined ? rotation : (DIR_TO_ROT[dir] || 0);
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" style={{ transform: `rotate(${rot}deg)` }}>
      <path d="M18 32 L18 6 M10 14 L18 6 L26 14" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Home() {
  const [images, setImages]             = useState([]);
  const [loading, setLoading]           = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentView, setCurrentView]   = useState(null);

  const [editMode, setEditMode]           = useState(false);
  const [localHotspots, setLocalHotspots] = useState(null);  // hotspot array while editing
  const [toast, setToast]                 = useState("");
  const [showMap, setShowMap]             = useState(false);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2500); };

  const fetchImages = useCallback(async () => {
    try {
      const res  = await fetch("/api/images");
      const data = await res.json();
      if (data.images?.length) setImages(data.images);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchImages(); }, [fetchImages]);

  if (loading) return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500" />
    </div>
  );
  if (!images.length) return (
    <div className="min-h-screen bg-black flex items-center justify-center text-neutral-500">No images found.</div>
  );

  const currentImageObj  = images[currentIndex];
  const currentImageName = currentImageObj.name;
  const activeHotspots   = localHotspots ?? currentImageObj.hotspots ?? [];

  /* ── Navigate ── */
  const goTo = (name) => {
    const idx = images.findIndex(i => i.name === name);
    if (idx !== -1) { setCurrentIndex(idx); setCurrentView(null); setLocalHotspots(null); setEditMode(false); }
  };

  /* ── Save default view angle ── */
  const handleSaveAngle = async () => {
    if (!currentView) return;
    await fetch("/api/angles", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: currentImageName, yaw: currentView.yaw, pitch: currentView.pitch, hfov: currentView.hfov }),
    });
    setImages(prev => {
      const n = [...prev];
      n[currentIndex] = { ...n[currentIndex], yaw: currentView.yaw, pitch: currentView.pitch, hfov: currentView.hfov };
      return n;
    });
    showToast("Default angle & zoom saved ✓");
  };

  /* ── Open edit mode ── */
  const openEdit = () => {
    setLocalHotspots(currentImageObj.hotspots ? [...currentImageObj.hotspots] : []);
    setEditMode(true);
  };
  const cancelEdit = () => { setLocalHotspots(null); setEditMode(false); };

  /* ── Add arrow from palette ── */
  const addArrow = (dir) => {
    // Place at current view centre, slightly below
    const yaw   = currentView?.yaw   ?? 0;
    const pitch = (currentView?.pitch ?? 0) - 10;
    const otherImg = images.find(img => img.name !== currentImageName);
    const newHs = {
      dir,
      text:   DIRECTIONS.find(d => d.dir === dir)?.defaultText ?? dir,
      target: otherImg?.name ?? "",
      yaw,
      pitch,
    };
    setLocalHotspots(prev => [...(prev ?? []), newHs]);
    showToast(`${newHs.text} arrow added — drag it to position`);
  };

  /* ── Update arrow field (text / target) ── */
  const updateArrow = (i, field, value) => {
    setLocalHotspots(prev => {
      const n = [...prev];
      n[i] = { ...n[i], [field]: value };
      return n;
    });
  };

  /* ── Remove arrow ── */
  const removeArrow = (i) => {
    setLocalHotspots(prev => prev.filter((_, idx) => idx !== i));
  };

  /* ── Drag end → update yaw/pitch ── */
  const handleDragEnd = (i, { yaw, pitch }) => {
    setLocalHotspots(prev => {
      const n = [...prev];
      n[i] = { ...n[i], yaw, pitch };
      return n;
    });
    showToast(`Arrow repositioned ✓`);
  };

  /* ── Save to map.json ── */
  const saveHotspots = async () => {
    const res  = await fetch("/api/map", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageName: currentImageName, hotspots: activeHotspots }),
    });
    const data = await res.json();
    if (data.success) {
      await fetchImages();
      setLocalHotspots(null);
      setEditMode(false);
      showToast("Saved ✓");
    }
  };

  return (
    <main className="w-screen h-screen bg-black relative overflow-hidden">

      {/* ── Toast ── */}
      {toast && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[100] bg-black/80 text-green-400 text-xs font-bold px-4 py-2 rounded-full border border-green-700/50 backdrop-blur-md shadow-xl pointer-events-none">
          {toast}
        </div>
      )}

      {/* ── TOP BAR ── */}
      <div className="absolute top-0 left-0 right-0 z-50 px-4 py-3 bg-gradient-to-b from-black/80 to-transparent flex justify-between items-center pointer-events-none">
        <span className="text-white font-bold text-base pointer-events-none">Street View</span>
        <div className="flex items-center gap-2 pointer-events-auto">
          <button 
            onClick={() => setShowMap(!showMap)}
            className="text-white/80 hover:text-white text-xs bg-black/40 hover:bg-black/60 px-3 py-1.5 rounded-full backdrop-blur-sm transition-colors border border-white/10 flex items-center gap-1.5"
          >
            <span className="text-[10px]">🗺️</span> 
            {currentImageName} · {currentIndex + 1}/{images.length}
          </button>
          {!editMode && (
            <>
              <button onClick={handleSaveAngle}
                className="bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-full text-xs font-semibold transition-colors backdrop-blur-sm border border-white/10">
                Save Angle
              </button>
              <button onClick={openEdit}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-full text-xs font-bold transition-colors">
                ✎ Edit Arrows
              </button>
            </>
          )}
          {editMode && (
            <button onClick={cancelEdit}
              className="bg-red-700 hover:bg-red-600 text-white px-3 py-1.5 rounded-full text-xs font-bold transition-colors">
              ✕ Cancel
            </button>
          )}
        </div>
      </div>

      {/* ── MAP / IMAGE LIST OVERLAY ── */}
      {showMap && (
        <div className="absolute inset-0 z-[60] bg-black/60 backdrop-blur-xl flex flex-col pt-16 pb-8 px-8 overflow-y-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-white text-2xl font-bold tracking-tight">All Locations</h2>
            <button onClick={() => setShowMap(false)} className="text-white/60 hover:text-white text-sm font-semibold bg-white/5 hover:bg-white/10 px-4 py-2 rounded-full transition-colors border border-white/10">
              Close ✕
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {images.map((img) => (
              <button 
                key={img.name} 
                onClick={() => { goTo(img.name); setShowMap(false); }}
                className={`relative aspect-video rounded-xl overflow-hidden group border transition-all ${
                  img.name === currentImageName 
                    ? 'border-indigo-500 shadow-[0_0_20px_rgba(99,102,241,0.4)]' 
                    : 'border-white/10 hover:border-white/30'
                }`}
              >
                <img 
                  src={img.url ? img.url : `/api/image?name=${encodeURIComponent(img.name)}`} 
                  alt={img.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-3 text-left">
                  <span className="text-white text-xs font-semibold truncate">{img.name}</span>
                  {img.name === currentImageName && (
                    <span className="text-indigo-400 text-[9px] font-bold uppercase tracking-wider mt-0.5">Current</span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── EDIT PANEL ── */}
      {editMode && (
        <div className="absolute right-0 top-0 bottom-0 z-50 w-72 bg-neutral-950/95 backdrop-blur-md border-l border-white/10 flex flex-col overflow-hidden"
          style={{ paddingTop: 56 }}>

          {/* Direction palette */}
          <div className="px-4 py-3 border-b border-white/10">
            <p className="text-white text-xs font-bold mb-2">Add Arrow</p>
            <p className="text-white/40 text-xs mb-3 leading-relaxed">
              Click a direction to add it. Then <span className="text-white/70">drag</span> it on the 360° scene to position it.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DIRECTIONS.map(({ dir, label }) => (
                <button key={dir} onClick={() => addArrow(dir)}
                  className="flex items-center gap-2 bg-white/5 hover:bg-indigo-600/40 border border-white/10 hover:border-indigo-500 text-white text-xs font-semibold px-3 py-2 rounded-xl transition-all">
                  <DirIcon dir={dir} size={20} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Arrow list */}
          <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2">
            <p className="text-white/50 text-xs font-semibold">
              Arrows on this image ({activeHotspots.length})
            </p>
            {activeHotspots.length === 0 && (
              <p className="text-white/25 text-xs italic">None yet — add one above</p>
            )}
            {activeHotspots.map((hs, i) => (
              <div key={i} className="bg-white/5 rounded-xl border border-white/10 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DirIcon dir={hs.dir || "straight"} rotation={hs.rotation} size={18} />
                    <input
                      value={hs.text}
                      onChange={e => updateArrow(i, "text", e.target.value)}
                      className="bg-white/10 text-white text-xs rounded-lg px-2 py-1 outline-none border border-white/10 focus:border-indigo-500 w-28"
                    />
                  </div>
                  <button onClick={() => removeArrow(i)} className="text-red-400 hover:text-red-300 text-sm transition-colors">✕</button>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-white/40 text-xs">Goes to image</label>
                  <select value={hs.target} onChange={e => updateArrow(i, "target", e.target.value)}
                    className="bg-neutral-900 text-white text-xs rounded-lg px-2 py-1.5 outline-none border border-white/10 focus:border-indigo-500 w-full">
                    {images.filter(img => img.name !== currentImageName).map(img => (
                      <option key={img.name} value={img.name}>{img.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-white/40 text-xs">Rotation (deg)</label>
                  <div className="flex items-center gap-2">
                    <input type="range" min="-180" max="180"
                      value={hs.rotation !== undefined ? hs.rotation : (DIR_TO_ROT[hs.dir] || 0)}
                      onChange={e => updateArrow(i, "rotation", Number(e.target.value))}
                      className="w-full accent-indigo-500"
                    />
                    <span className="text-white/50 text-[10px] w-6 text-right">
                      {hs.rotation !== undefined ? hs.rotation : (DIR_TO_ROT[hs.dir] || 0)}°
                    </span>
                  </div>
                </div>

                <p className="text-white/25 text-xs font-mono">
                  yaw {hs.yaw?.toFixed(1)}° / pitch {hs.pitch?.toFixed(1)}°
                  &nbsp;·&nbsp;<span className="text-indigo-400">drag on scene</span>
                </p>
              </div>
            ))}
          </div>

          {/* Save */}
          <div className="px-4 py-4 border-t border-white/10 flex flex-col gap-2">
            <button onClick={saveHotspots}
              className="w-full bg-green-700 hover:bg-green-600 text-white text-sm font-bold py-2.5 rounded-xl transition-colors">
              💾 Save Arrows
            </button>
          </div>
        </div>
      )}

      {/* ── 360 VIEWER ── */}
      <div className="w-full h-full">
        <DynamicPanoramaViewer
          key={currentImageName}
          imagePath={currentImageObj.url ? currentImageObj.url : `/api/image?name=${encodeURIComponent(currentImageName)}`}
          initialYaw={currentImageObj.yaw}
          initialPitch={currentImageObj.pitch}
          initialHfov={currentImageObj.hfov}
          onViewChange={setCurrentView}
          hotspots={activeHotspots}
          onHotspotClick={goTo}
          editMode={editMode}
          onHotspotDragEnd={handleDragEnd}
        />
      </div>
    </main>
  );
}

