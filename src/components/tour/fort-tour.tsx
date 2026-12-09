"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import type { Fort, Landmark } from "@/lib/types";

type Mode = "free" | "guided" | "journey";
type Basemap = "satellite" | "terrain";

const IMAGERY =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const PLACES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";
const RELIEF =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}";
const TOPO =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}";

const ATTRIBUTION =
  'Imagery © <a href="https://www.esri.com">Esri</a>, Maxar, Earthstar Geographics · Terrain © Esri';

export default function FortTour({ fort }: { fort: Fort }) {
  const [mode, setMode] = useState<Mode>("free");
  const [basemap, setBasemap] = useState<Basemap>("satellite");
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState("");
  const [stopIndex, setStopIndex] = useState(0);
  const [openStory, setOpenStory] = useState<Landmark | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const baseRef = useRef<import("leaflet").TileLayer | null>(null);
  const labelsRef = useRef<import("leaflet").TileLayer | null>(null);
  const markerMap = useRef<Record<string, import("leaflet").CircleMarker>>({});
  const leafletRef = useRef<typeof import("leaflet") | null>(null);

  const stops = fort.landmarks;

  /* ---------------- initialise the map ---------------- */
  useEffect(() => {
    let disposed = false;
    (async () => {
      try {
        const L = (await import("leaflet")).default;
        if (disposed || !containerRef.current || mapRef.current) return;
        leafletRef.current = L;

        const map = L.map(containerRef.current, {
          center: [fort.lat, fort.lng],
          zoom: 15,
          zoomControl: true,
          attributionControl: true,
          scrollWheelZoom: false,
        });
        mapRef.current = map;

        baseRef.current = L.tileLayer(IMAGERY, {
          maxZoom: 19,
          maxNativeZoom: 18,
          attribution: ATTRIBUTION,
        }).addTo(map);

        labelsRef.current = L.tileLayer(PLACES, {
          maxZoom: 19,
          opacity: 0.85,
        }).addTo(map);

        layerRef.current = L.layerGroup().addTo(map);

        map.on("click", () => {
          // scroll wheel is opt-in so the page stays scrollable
        });
        map.on("focus", () => map.scrollWheelZoom.enable());

        // real fort footprint outline (approximate plateau, drawn lightly)
        L.circle([fort.lat, fort.lng], {
          radius: 380,
          color: "#C69B55",
          weight: 1,
          opacity: 0.7,
          fillColor: "#C69B55",
          fillOpacity: 0.08,
          dashArray: "5 6",
        }).addTo(map);

        setReady(true);
      } catch (error) {
        setFailure(
          "The satellite viewer could not start in this browser. " +
            (error instanceof Error ? error.message : "Unknown error.")
        );
      }
    })();

    return () => {
      disposed = true;
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [fort.lat, fort.lng]);

  /* ---------------- basemap switching ---------------- */
  useEffect(() => {
    if (!ready || !mapRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    const map = mapRef.current;
    if (baseRef.current) map.removeLayer(baseRef.current);

    baseRef.current =
      basemap === "satellite"
        ? L.tileLayer(IMAGERY, {
            maxZoom: 19,
            maxNativeZoom: 18,
            attribution: ATTRIBUTION,
          }).addTo(map)
        : L.tileLayer(TOPO, {
            maxZoom: 19,
            maxNativeZoom: 18,
            attribution: ATTRIBUTION,
          }).addTo(map);

    if (basemap === "terrain") {
      L.tileLayer(RELIEF, { maxZoom: 19, maxNativeZoom: 16, opacity: 0.35 }).addTo(map);
    }
    baseRef.current.bringToBack();

    if (labelsRef.current) labelsRef.current.setOpacity(basemap === "satellite" ? 0.85 : 0);
  }, [basemap, ready]);

  /* ---------------- markers & modes ---------------- */
  useEffect(() => {
    if (!ready || !mapRef.current || !layerRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    layer.clearLayers();
    markerMap.current = {};

    if (mode === "free") {
      stops.forEach((stop) => {
        const marker = L.circleMarker([stop.lat, stop.lng], {
          radius: 7,
          color: "#F3E3BF",
          weight: 1.5,
          fillColor: "#B58A43",
          fillOpacity: 0.95,
        })
          .bindTooltip(stop.name, { direction: "top", offset: [0, -6] })
          .on("click", () => {
            map.flyTo([stop.lat, stop.lng], 17, { duration: 1.4 });
            setOpenStory(stop);
          })
          .addTo(layer);
        markerMap.current[stop.id] = marker;
      });
      return;
    }

    stops.forEach((stop, index) => {
      const activeStop = mode === "guided" && index === stopIndex;
      const marker = L.circleMarker([stop.lat, stop.lng], {
        radius: activeStop ? 12 : 8,
        color: activeStop ? "#C69B55" : "#F3E3BF",
        weight: activeStop ? 3 : 1.5,
        fillColor: activeStop ? "#641E24" : "#B58A43",
        fillOpacity: 0.95,
      })
        .bindTooltip(`${index + 1}. ${stop.name}`, { direction: "top", offset: [0, -8] })
        .on("click", () => {
          if (mode === "guided") {
            setStopIndex(index);
            map.flyTo([stop.lat, stop.lng], 17, { duration: 1.5 });
          } else {
            map.flyTo([stop.lat, stop.lng], 17.5, { duration: 1.5 });
            setOpenStory(stop);
          }
        })
        .addTo(layer);
      markerMap.current[stop.id] = marker;
    });

    if (mode === "guided" && stops.length) {
      const path = stops.map((s) => [s.lat, s.lng]) as [number, number][];
      L.polyline(path, {
        color: "#C69B55",
        weight: 1.6,
        opacity: 0.8,
        dashArray: "6 7",
      }).addTo(layer);
      if (stops.length > 1) map.fitBounds(L.latLngBounds(path), { padding: [50, 50] });
      const activeStop = stops[stopIndex];
      if (activeStop) map.flyTo([activeStop.lat, activeStop.lng], 16.6, { duration: 1.2 });
    }
  }, [mode, ready, stops, stopIndex]);

  /* ---------------- story audio ---------------- */
  const speak = useCallback(
    (stop: Landmark) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      if (speaking) {
        setSpeaking(false);
        return;
      }
      const text = [stop.name, stop.story || stop.description]
        .concat(stop.people?.length ? [`Associated with ${stop.people.join(", ")}.`] : [])
        .join(". ");
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.94;
      utter.pitch = 0.95;
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      setSpeaking(true);
      window.speechSynthesis.speak(utter);
    },
    [speaking]
  );

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const activeStop = stops[stopIndex];
  const modeInfo = useMemo(
    () =>
      ({
        free: "Move the map, zoom into the ramparts and read the surrounding terrain. Scroll-wheel zoom is on once the map has focus.",
        guided: "A numbered route through the fort's principal places, in the order a visitor would meet them.",
        journey: "Click any gold mark to open a parchment page on what happened there.",
      })[mode],
    []
  );

  return (
    <div id="tour" className="scroll-mt-36">
      <div className="border border-gold/25 bg-[#160f0c]">
        {/* mode bar */}
        <div className="flex flex-col gap-3 border-b border-gold/20 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["free", "Free Explore"],
                ["guided", "Guided Tour"],
                ["journey", "Historical Journey"],
              ] as [Mode, string][]
            ).map(([id, label], i) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMode(id);
                  setOpenStory(null);
                  setStopIndex(0);
                }}
                className={`border px-3 py-2 font-display text-[0.55rem] uppercase tracking-[0.18em] transition-all ${
                  mode === id
                    ? "border-gold bg-gold text-ink-deep"
                    : "border-gold/30 text-parchment/65 hover:border-gold/70 hover:text-parchment"
                }`}
              >
                <span className="mr-1.5 opacity-60">{["A", "B", "C"][i]}.</span>
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="font-display text-[0.5rem] uppercase tracking-[0.18em] text-parchment/40">
              Layer
            </span>
            {(
              [
                ["satellite", "Satellite"],
                ["terrain", "Topographic"],
              ] as [Basemap, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setBasemap(id)}
                className={`border px-2.5 py-1.5 font-display text-[0.5rem] uppercase tracking-[0.16em] transition-colors ${
                  basemap === id
                    ? "border-parchment/60 text-parchment"
                    : "border-parchment/20 text-parchment/45 hover:text-parchment/80"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-[1.6fr_1fr]">
          {/* map */}
          <div className="relative min-h-[360px] sm:min-h-[440px]">
            <div ref={containerRef} className="h-[360px] w-full sm:h-[440px] lg:h-[520px]" />
            {!ready && !failure && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0f0a08]">
                <p className="font-diary text-sm italic text-parchment/50">
                  Unrolling the satellite sheet…
                </p>
              </div>
            )}
            {failure && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0f0a08] p-6 text-center">
                <p className="font-body text-parchment/70">{failure}</p>
              </div>
            )}
            <div className="pointer-events-none absolute bottom-1 left-1 right-1 z-[400] flex justify-between">
              <span className="bg-[#0f0a08]/70 px-2 py-0.5 font-display text-[0.45rem] uppercase tracking-[0.14em] text-parchment/50">
                {fort.lat.toFixed(4)}° N · {fort.lng.toFixed(4)}° E
              </span>
              <span className="bg-[#0f0a08]/70 px-2 py-0.5 font-display text-[0.45rem] uppercase tracking-[0.14em] text-parchment/50">
                {basemap === "satellite" ? "Esri World Imagery" : "Esri Topographic"}
              </span>
            </div>
          </div>

          {/* panel */}
          <div className="border-t border-gold/20 bg-[#1b120e] p-4 lg:border-l lg:border-t-0">
            {mode === "guided" && activeStop ? (
              <div>
                <p className="font-display text-[0.52rem] uppercase tracking-[0.24em] text-gold/70">
                  Stop {stopIndex + 1} of {stops.length}
                </p>
                <h4 className="mt-2 font-display text-lg tracking-[0.06em] text-parchment">
                  {activeStop.name}
                </h4>
                {activeStop.image && (
                  <div className="relative mt-3 h-32 overflow-hidden border border-gold/25">
                    <Image
                      src={activeStop.image}
                      alt={activeStop.name}
                      fill
                      sizes="380px"
                      className="object-cover"
                    />
                  </div>
                )}
                <p className="mt-3 font-body text-[0.95rem] leading-relaxed text-parchment/75">
                  {activeStop.description}
                </p>
                {activeStop.story && (
                  <p className="mt-2 font-body text-[0.9rem] leading-relaxed text-parchment/60">
                    {activeStop.story}
                  </p>
                )}
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={stopIndex === 0}
                    onClick={() => setStopIndex((i) => Math.max(0, i - 1))}
                    className="btn btn-ghost !px-3 !py-2 !text-[0.5rem]"
                  >
                    ← Previous
                  </button>
                  <button
                    type="button"
                    disabled={stopIndex >= stops.length - 1}
                    onClick={() => setStopIndex((i) => Math.min(stops.length - 1, i + 1))}
                    className="btn !px-3 !py-2 !text-[0.5rem]"
                  >
                    Next stop →
                  </button>
                </div>
                <select
                  value={stopIndex}
                  onChange={(e) => setStopIndex(Number(e.target.value))}
                  aria-label="Choose a stop on the guided tour"
                  className="field field-dark mt-3 !py-2 !text-[0.85rem]"
                >
                  {stops.map((s, i) => (
                    <option key={s.id} value={i}>
                      {i + 1}. {s.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <p className="font-display text-[0.52rem] uppercase tracking-[0.24em] text-gold/70">
                  {mode === "free" ? "Mode A — Free explore" : "Mode C — The time journey"}
                </p>
                <h4 className="mt-2 font-display text-lg tracking-[0.06em] text-parchment">
                  {mode === "free" ? "Walk the ground yourself" : "Ask what happened here"}
                </h4>
                <p className="mt-3 font-body text-[0.95rem] leading-relaxed text-parchment/70">
                  {modeInfo}
                </p>
                <ul className="mt-4 max-h-48 space-y-1.5 overflow-y-auto pr-1">
                  {stops.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => {
                          mapRef.current?.flyTo([s.lat, s.lng], 17.5, { duration: 1.4 });
                          setOpenStory(s);
                        }}
                        className="group flex w-full items-center justify-between gap-2 border-b border-gold/10 py-1.5 text-left"
                      >
                        <span className="font-body text-[0.92rem] text-parchment/75 group-hover:text-gold-light">
                          {s.name}
                        </span>
                        <span className="font-display text-[0.45rem] uppercase tracking-[0.16em] text-gold/50 group-hover:text-gold">
                          Visit →
                        </span>
                      </button>
                    </li>
                  ))}
                  {!stops.length && (
                    <li className="font-diary text-[0.85rem] italic text-parchment/45">
                      No marked places yet — add them in the Keeper&apos;s Desk.
                    </li>
                  )}
                </ul>
                <div className="mt-4 border-t border-gold/15 pt-3">
                  <a
                    href={`https://earth.google.com/web/@${fort.lat},${fort.lng},900a,2000d,35y,0h,45t,0r`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-display text-[0.52rem] uppercase tracking-[0.18em] text-gold/80 underline decoration-gold/30 underline-offset-4 hover:text-gold-light"
                  >
                    Open in Google Earth (true 3D) ↗
                  </a>
                  <p className="mt-2 font-diary text-[0.72rem] leading-snug text-parchment/40">
                    Tilt and full 3D terrain are only available in Google Earth itself. This viewer
                    shows genuine Esri satellite and topographic tiles — no invented imagery.
                  </p>
                </div>
              </div>
            )}

            {mode === "journey" && !openStory && (
              <div className="mt-4 border-t border-gold/15 pt-3">
                <p className="font-diary text-[0.8rem] leading-snug text-parchment/45">
                  Select a gold mark on the map, or a name above, to open its parchment page.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* parchment story panel */}
      {openStory && (
        <div className="mt-4 grid gap-4 md:grid-cols-[1.1fr_1fr]">
          <div className="paper corner-ornament relative p-6 sm:p-7">
            <div className="relative z-10">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-display text-[0.5rem] uppercase tracking-[0.26em] text-[#641e24]">
                    {openStory.era || "The record"}
                  </p>
                  <h4 className="mt-2 font-display text-2xl tracking-[0.06em] text-[#3a271b]">
                    {openStory.name}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenStory(null);
                    if (typeof window !== "undefined" && "speechSynthesis" in window) {
                      window.speechSynthesis.cancel();
                      setSpeaking(false);
                    }
                  }}
                  className="border border-[#5f4530]/40 px-2 py-1 font-display text-[0.5rem] uppercase tracking-[0.16em] text-[#5f4530] hover:bg-[#5f4530] hover:text-[#f0e0bc]"
                  aria-label="Close the parchment panel"
                >
                  Close
                </button>
              </div>
              <div className="mt-3 h-px bg-[#5f4530]/30" />
              <p className="mt-4 font-body text-[1.02rem] leading-relaxed text-[#3a271b]">
                {openStory.description}
              </p>
              {openStory.story && (
                <p className="mt-3 font-fell text-[0.98rem] leading-relaxed text-[#4a3221]">
                  {openStory.story}
                </p>
              )}
              {openStory.people?.length ? (
                <p className="mt-4 font-display text-[0.55rem] uppercase tracking-[0.16em] text-[#641e24]">
                  In the company of · {openStory.people.join(" · ")}
                </p>
              ) : null}
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => speak(openStory)}
                  className="btn !px-4 !py-2 !text-[0.55rem]"
                >
                  {speaking ? "❚❚ Stop narration" : "▶ Listen to this account"}
                </button>
                {openStory.audio && (
                  <audio controls src={openStory.audio} className="h-9 max-w-full">
                    <track kind="captions" />
                  </audio>
                )}
              </div>
              <p className="mt-3 font-diary text-[0.7rem] italic text-[#5f4530]">
                Narration uses your browser&apos;s voice. Recorded audio can be attached to this
                place in the Keeper&apos;s Desk.
              </p>
            </div>
          </div>
          {openStory.image && (
            <div className="relative min-h-[220px] overflow-hidden border border-gold/30">
              <Image
                src={openStory.image}
                alt={openStory.name}
                fill
                sizes="(max-width: 768px) 100vw, 40vw"
                className="object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0f0a08] to-transparent p-3">
                <p className="font-diary text-[0.75rem] italic text-parchment/70">
                  {openStory.name} — present day
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
