"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { PUBLIC_MAP_RADIUS_METERS } from "@/lib/constants";
import { BENGALURU_CENTER, BENGALURU_ZOOM, escapeHtml } from "@/lib/mapConfig";
import { fuzzCoordinate } from "@/lib/matching";

export default function FoundMap({
  reports = [],
  selectedPoint = null,
  onSelectPoint = null,
  heightClass = "h-72 sm:h-96",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const onSelectRef = useRef(onSelectPoint);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    onSelectRef.current = onSelectPoint;
  }, [onSelectPoint]);

  useEffect(() => {
    let active = true;

    async function initMap() {
      const L = (await import("leaflet")).default;
      if (!active || !containerRef.current || mapRef.current) return;

      const initialCenter = selectedPoint
        ? [selectedPoint.lat, selectedPoint.lng]
        : BENGALURU_CENTER;

      const map = L.map(containerRef.current, {
        center: initialCenter,
        zoom: BENGALURU_ZOOM,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;
      setMapReady(true);

      map.on("click", (event) => {
        if (typeof onSelectRef.current === "function") {
          onSelectRef.current({
            lat: fuzzCoordinate(event.latlng.lat),
            lng: fuzzCoordinate(event.latlng.lng),
          });
        }
      });
    }

    initMap();

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
    // Initialize map instance once; data updates flow through the second effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function syncLayers() {
      if (!mapReady || !mapRef.current || !layerGroupRef.current) return;
      const L = (await import("leaflet")).default;
      if (cancelled || !mapRef.current || !layerGroupRef.current) return;

      const group = layerGroupRef.current;
      group.clearLayers();

      for (const report of reports) {
        const lat = fuzzCoordinate(report.approxLat);
        const lng = fuzzCoordinate(report.approxLng);
        if (Number.isNaN(lat) || Number.isNaN(lng)) continue;

        const isFound = report.type === "found";
        const stroke = isFound ? "#047857" : "#b45309";
        const fill = isFound ? "#10b981" : "#f59e0b";

        L.circle([lat, lng], {
          radius: PUBLIC_MAP_RADIUS_METERS,
          color: stroke,
          weight: 1.5,
          dashArray: isFound ? undefined : "5 5",
          fillColor: fill,
          fillOpacity: 0.14,
        }).addTo(group);

        const marker = L.circleMarker([lat, lng], {
          radius: 8,
          color: "#ffffff",
          weight: 2,
          fillColor: stroke,
          fillOpacity: 0.95,
        }).addTo(group);

        marker.bindPopup(
          `<div style="font-family: ui-monospace, monospace; font-size: 12px; line-height: 1.5; min-width: 170px;">
            <div style="font-weight: 700; text-transform: uppercase; color: ${stroke};">${
              isFound ? "Found" : "Lost"
            } &bull; ${escapeHtml(report.category)}</div>
            <div style="font-weight: 700; color: #0f172a; margin-top: 2px;">${escapeHtml(
              report.title
            )}</div>
            <div style="color: #475569; margin-top: 2px;">~${escapeHtml(
              report.zoneLabel
            )}</div>
            <div style="color: #64748b;">${escapeHtml(report.eventDate)}</div>
          </div>`
        );
      }

      if (
        selectedPoint &&
        !Number.isNaN(selectedPoint.lat) &&
        !Number.isNaN(selectedPoint.lng)
      ) {
        const pLat = fuzzCoordinate(selectedPoint.lat);
        const pLng = fuzzCoordinate(selectedPoint.lng);

        L.circle([pLat, pLng], {
          radius: PUBLIC_MAP_RADIUS_METERS,
          color: "#059669",
          weight: 2,
          dashArray: "4 4",
          fillColor: "#34d399",
          fillOpacity: 0.2,
        }).addTo(group);

        L.circleMarker([pLat, pLng], {
          radius: 9,
          color: "#064e3b",
          weight: 2.5,
          fillColor: "#ffffff",
          fillOpacity: 1,
        })
          .bindTooltip("Selected approximate zone", { direction: "top" })
          .addTo(group);

        mapRef.current.panTo([pLat, pLng], { animate: false });
      }
    }

    syncLayers();
    return () => {
      cancelled = true;
    };
  }, [mapReady, reports, selectedPoint]);

  return (
    <div
      role="region"
      aria-label={`Interactive approximate lost and found map centered on Bengaluru showing ${reports.length} reports`}
      className="relative z-0 isolate"
    >
      <div
        ref={containerRef}
        aria-label="Interactive approximate lost and found map"
        className={`${heightClass} w-full overflow-hidden rounded-md border border-slate-300 bg-slate-100`}
      />
    </div>
  );
}
