import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import {
  Compass,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
} from "lucide-react";

type MapFilter =
  | "all"
  | "studios"
  | "events"
  | "venues"
  | "cafes";

interface CommunityPlace {
  id: string;
  name: string;
  category: string;
  filterKey: Exclude<MapFilter, "all">;
  lat: number;
  lon: number;
  distanceKm: number;
  address?: string;
  website?: string;
}

const DEFAULT_COORDS = {
  lat: 11.2189,
  lon: 78.1677,
  label: "Namakkal, Tamil Nadu",
};

const QUICK_CITIES = [
  { label: "Namakkal", lat: 11.2189, lon: 78.1677 },
  { label: "Bengaluru", lat: 12.9716, lon: 77.5946 },
  { label: "Chennai", lat: 13.0827, lon: 80.2707 },
  { label: "Coimbatore", lat: 11.0168, lon: 76.9558 },
];

const FILTER_OPTIONS: { key: MapFilter; label: string }[] = [
  { key: "all", label: "All Nearby" },
  { key: "studios", label: "Studios & Tech Offices" },
  { key: "events", label: "Colleges & Event Venues" },
  { key: "venues", label: "Gaming Venues" },
  { key: "cafes", label: "Cafes & Co-working" },
];

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function classifyOsmTags(tags: Record<string, string>): {
  category: string;
  filterKey: Exclude<MapFilter, "all">;
} {
  if (
    tags.leisure === "amusement_arcade" ||
    tags.shop === "video_games" ||
    tags.amenity === "internet_cafe"
  ) {
    return { category: "Gaming Venue", filterKey: "venues" };
  }
  if (tags.office === "it" || tags.office === "company") {
    return { category: "Studio / Tech Office", filterKey: "studios" };
  }
  if (
    tags.amenity === "college" ||
    tags.amenity === "university" ||
    tags.amenity === "community_centre"
  ) {
    return { category: "Campus / Event Venue", filterKey: "events" };
  }
  return { category: "Cafe / Co-working", filterKey: "cafes" };
}

export default function CommunityMap() {
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [center, setCenter] = useState(DEFAULT_COORDS);
  const [searchText, setSearchText] = useState("");
  const [activeFilter, setActiveFilter] = useState<MapFilter>("all");
  const [places, setPlaces] = useState<CommunityPlace[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<CommunityPlace | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapElRef.current || mapInstanceRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [DEFAULT_COORDS.lat, DEFAULT_COORDS.lon],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layer;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Fetch real nearby POIs from OpenStreetMap Overpass API whenever center changes
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function loadNearby() {
      setLoading(true);
      setStatusMessage(null);
      setSelectedPlace(null);

      const radius = 5000;
      const query = `
        [out:json][timeout:12];
        (
          node["office"~"it|company"](around:${radius},${center.lat},${center.lon});
          node["leisure"="amusement_arcade"](around:${radius},${center.lat},${center.lon});
          node["shop"="video_games"](around:${radius},${center.lat},${center.lon});
          node["amenity"~"internet_cafe|college|university|community_centre|cafe|coworking_space"](around:${radius},${center.lat},${center.lon});
        );
        out body 30;
      `;

      try {
        const res = await fetch("https://overpass-api.de/api/interpreter", {
          method: "POST",
          body: `data=${encodeURIComponent(query)}`,
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`OpenStreetMap Overpass returned status ${res.status}`);
        }

        const data = (await res.json()) as {
          elements?: Array<{
            id: number;
            lat: number;
            lon: number;
            tags?: Record<string, string>;
          }>;
        };

        if (cancelled) return;

        const mapped: CommunityPlace[] = (data.elements ?? [])
          .filter((el) => el.tags?.name && typeof el.lat === "number" && typeof el.lon === "number")
          .map((el) => {
            const tags = el.tags ?? {};
            const classified = classifyOsmTags(tags);
            return {
              id: String(el.id),
              name: tags.name,
              category: classified.category,
              filterKey: classified.filterKey,
              lat: el.lat,
              lon: el.lon,
              distanceKm: haversineKm(center.lat, center.lon, el.lat, el.lon),
              address:
                [tags["addr:street"], tags["addr:city"]].filter(Boolean).join(", ") ||
                undefined,
              website: tags.website || tags["contact:website"] || undefined,
            };
          })
          .sort((a, b) => a.distanceKm - b.distanceKm)
          .slice(0, 24);

        setPlaces(mapped);
        if (mapped.length === 0) {
          setStatusMessage(
            `No tagged studios, venues, or tech hubs found in OpenStreetMap within 5 km of ${center.label}. Try searching a larger tech hub like Bengaluru or Chennai.`
          );
        }
      } catch (err) {
        if (cancelled || (err instanceof DOMException && err.name === "AbortError")) {
          return;
        }
        setPlaces([]);
        setStatusMessage(
          "Could not reach OpenStreetMap Overpass API right now. Map tiles remain interactive, and you can retry or search another city."
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadNearby();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [center]);

  const visiblePlaces =
    activeFilter === "all"
      ? places
      : places.filter((p) => p.filterKey === activeFilter);

  // Sync markers to Leaflet map
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    map.setView([center.lat, center.lon], 13);

    // Current selected location pin
    L.circleMarker([center.lat, center.lon], {
      radius: 9,
      color: "#f5b454",
      weight: 3,
      fillColor: "#060913",
      fillOpacity: 1,
    })
      .bindPopup(`<strong>Selected Area:</strong> ${center.label}`)
      .addTo(layer);

    visiblePlaces.forEach((place) => {
      const marker = L.circleMarker([place.lat, place.lon], {
        radius: 7,
        color: "#38bdf8",
        weight: 2,
        fillColor: "#38bdf8",
        fillOpacity: 0.75,
      }).addTo(layer);

      marker.on("click", () => {
        setSelectedPlace(place);
      });

      marker.bindPopup(
        `<div style="font-size:12px;">
          <strong>${place.name}</strong><br/>
          <span>${place.category} · ${place.distanceKm.toFixed(1)} km</span>
        </div>`
      );
    });
  }, [center, visiblePlaces]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setStatusMessage("Browser geolocation is unavailable on this device.");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          label: "Your Current Location",
        });
      },
      (err) => {
        setLoading(false);
        setStatusMessage(
          err.code === err.PERMISSION_DENIED
            ? "Location permission was denied. You can search any city manually below."
            : "Unable to retrieve GPS location. Try searching a city manually."
        );
      },
      { enableHighAccuracy: false, timeout: 9000 }
    );
  };

  const handleSearchLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) return;
    setLoading(true);
    setStatusMessage(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          q
        )}`
      );
      const rows = (await res.json()) as Array<{
        lat: string;
        lon: string;
        display_name: string;
      }>;
      if (rows.length === 0) {
        setLoading(false);
        setStatusMessage(`No location matched "${q}" on OpenStreetMap.`);
        return;
      }
      setCenter({
        lat: Number(rows[0].lat),
        lon: Number(rows[0].lon),
        label: rows[0].display_name.split(",").slice(0, 2).join(", "),
      });
    } catch {
      setLoading(false);
      setStatusMessage("Could not search OpenStreetMap Nominatim right now.");
    }
  };

  return (
    <section
      id="community-map"
      className="section relative bg-[var(--color-paper)] border-t border-[var(--color-line)]"
    >
      <div className="max-w-[1400px] mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-8">
          <div>
            <div className="tick text-sky-400 mb-3">
              — Live OpenStreetMap Community Radar
            </div>
            <h2 className="font-display font-bold text-[clamp(2rem,4.5vw,3.4rem)] leading-[1.02] tracking-tight">
              Nearby <span className="text-sky-400">Studios</span>, Events &amp;
              Tech Venues
            </h2>
          </div>

          <button
            type="button"
            onClick={handleUseMyLocation}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-400 text-[#040711] font-mono text-[11px] font-bold uppercase tracking-[.15em] hover:bg-amber-400 transition-colors"
          >
            <LocateFixed size={14} /> Use My Location
          </button>
        </div>

        {/* Search + Quick Cities + Filters */}
        <div className="glass-panel rounded-2xl p-4 md:p-5 mb-6 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <form
              onSubmit={handleSearchLocation}
              className="flex-1 min-w-[240px] flex gap-2"
            >
              <div className="relative flex-1">
                <Search
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search city or area (e.g. Bengaluru, Chennai, Tokyo)…"
                  className="w-full pl-10 pr-3 py-2 rounded-xl bg-[#070b15] border border-white/15 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl border border-sky-400/40 bg-sky-400/15 font-mono text-[11px] uppercase tracking-[.14em] text-sky-200 hover:bg-sky-400 hover:text-[#040711] transition-colors"
              >
                Go
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_CITIES.map((city) => (
                <button
                  key={city.label}
                  type="button"
                  onClick={() => setCenter(city)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-[10px] uppercase tracking-[.14em] border ${
                    center.label.startsWith(city.label)
                      ? "bg-amber-400 text-[#040711] border-amber-400 font-bold"
                      : "border-white/15 text-slate-300 hover:border-white/40"
                  }`}
                >
                  {city.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
            <div className="flex flex-wrap gap-2">
              {FILTER_OPTIONS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setActiveFilter(f.key)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-[10px] uppercase tracking-[.14em] border ${
                    activeFilter === f.key
                      ? "bg-sky-400 text-[#040711] border-sky-400 font-bold"
                      : "border-white/15 text-slate-300 hover:border-sky-400/40"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="font-mono text-[11px] text-slate-400 flex items-center gap-2">
              <MapPin size={13} className="text-amber-400" />
              <span>{center.label}</span>
              {loading && <Loader2 size={13} className="animate-spin text-sky-400" />}
            </div>
          </div>
        </div>

        {/* Map + Results Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-sky-400/30 min-h-[380px] h-[440px]">
            <div ref={mapElRef} className="w-full h-full" />
          </div>

          <div className="lg:col-span-5 glass-panel rounded-2xl p-5 border border-white/10 flex flex-col max-h-[440px]">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[11px] uppercase tracking-[.16em] text-sky-300 flex items-center gap-1.5">
                <Compass size={13} /> OpenStreetMap Results ({visiblePlaces.length})
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                5 km radius
              </span>
            </div>

            {selectedPlace && (
              <div className="mb-3 p-3.5 rounded-xl bg-sky-400/10 border border-sky-400/40">
                <div className="font-mono text-[10px] uppercase tracking-[.14em] text-sky-300">
                  Selected · {selectedPlace.category}
                </div>
                <div className="font-bold text-white text-sm mt-0.5">
                  {selectedPlace.name}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {selectedPlace.distanceKm.toFixed(2)} km away
                  {selectedPlace.address ? ` · ${selectedPlace.address}` : ""}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <a
                    href={`https://www.openstreetmap.org/directions?to=${selectedPlace.lat},${selectedPlace.lon}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-400 text-[#040711] font-mono text-[10px] font-bold uppercase tracking-[.12em]"
                  >
                    Directions <ExternalLink size={10} />
                  </a>
                  {selectedPlace.website && (
                    <a
                      href={selectedPlace.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-white/25 font-mono text-[10px] uppercase tracking-[.12em] text-white"
                    >
                      Website <ExternalLink size={10} />
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {visiblePlaces.length > 0 ? (
                visiblePlaces.map((place) => (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => {
                      setSelectedPlace(place);
                      mapInstanceRef.current?.setView([place.lat, place.lon], 15);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      selectedPlace?.id === place.id
                        ? "bg-sky-400/15 border-sky-400/50"
                        : "bg-white/[0.02] border-white/10 hover:border-white/30"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-white">
                        {place.name}
                      </span>
                      <span className="num text-xs text-amber-300 shrink-0">
                        {place.distanceKm.toFixed(1)} km
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-slate-400 mt-0.5">
                      {place.category}
                    </div>
                  </button>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-white/15 rounded-xl">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {loading
                      ? "Querying live OpenStreetMap Overpass data…"
                      : statusMessage ||
                        "No matching OpenStreetMap entries found for this filter in the 5 km radius."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
