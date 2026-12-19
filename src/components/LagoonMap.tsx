import React, { useEffect, useRef, useState } from 'react';
import { AL_MIRFA_CENTER, AL_MIRFA_ZOOM, HOTSPOT_ZONES, MANGROVE_HABITAT_ZONES } from '../data';
import { PollutionReport, Severity } from '../types';

declare global {
  interface Window {
    L: any;
  }
}

interface LagoonMapProps {
  reports: PollutionReport[];
  selectedId?: string | null;
  onSelectReport?: (report: PollutionReport) => void;
  pickLocation?: { lat: number; lng: number } | null;
  onPickLocation?: (lat: number, lng: number) => void;
  height?: string;
}

const SEVERITY_COLORS: Record<Severity, string> = {
  Critical: '#dc2626',
  High: '#ea580c',
  Medium: '#d97706',
  Low: '#0d9488',
};

export const LagoonMap: React.FC<LagoonMapProps> = ({
  reports,
  selectedId,
  onSelectReport,
  pickLocation,
  onPickLocation,
  height = '100%',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const layersRef = useRef<{
    markers: any;
    habitats: any;
    hotspots: any;
    picker: any;
    satellite: any;
    street: any;
  } | null>(null);

  const [baseLayer, setBaseLayer] = useState<'satellite' | 'street'>('satellite');
  const [showHabitats, setShowHabitats] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);

  useEffect(() => {
    if (!containerRef.current || !window.L || mapRef.current) return;
    const L = window.L;

    const map = L.map(containerRef.current, {
      // Reopening the picker keeps the reporter's pin in view.
      center: pickLocation ? [pickLocation.lat, pickLocation.lng] : AL_MIRFA_CENTER,
      zoom: AL_MIRFA_ZOOM,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const satellite = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Esri World Imagery · Al Mirfa Lagoon',
        maxZoom: 19,
      }
    );

    const street = L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }
    );

    satellite.addTo(map);

    const habitats = L.layerGroup().addTo(map);
    MANGROVE_HABITAT_ZONES.forEach((zone) => {
      L.polygon(zone.coords, {
        color: '#10b981',
        weight: 2,
        dashArray: '5 5',
        fillColor: '#10b981',
        fillOpacity: 0.14,
      })
        .bindTooltip(`${zone.name} (${zone.note})`, { sticky: true })
        .addTo(habitats);
    });

    const hotspots = L.layerGroup().addTo(map);
    HOTSPOT_ZONES.forEach((spot) => {
      L.circle([spot.lat, spot.lng], {
        radius: spot.radius,
        color: '#f59e0b',
        weight: 1.5,
        fillColor: '#f97316',
        fillOpacity: 0.22,
      })
        .bindTooltip(`Hotspot: ${spot.name}`, { sticky: true })
        .addTo(hotspots);
    });

    const markers = L.layerGroup().addTo(map);
    const picker = L.layerGroup().addTo(map);

    mapRef.current = map;
    layersRef.current = { markers, habitats, hotspots, picker, satellite, street };

    return () => {
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
    };
  }, []);

  // Handle click-to-pick mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const handler = (e: any) => {
      if (onPickLocation) {
        onPickLocation(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
      }
    };
    map.on('click', handler);
    return () => {
      map.off('click', handler);
    };
  }, [onPickLocation]);

  // Switch tile layer
  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers) return;
    if (baseLayer === 'satellite') {
      if (map.hasLayer(layers.street)) map.removeLayer(layers.street);
      if (!map.hasLayer(layers.satellite)) layers.satellite.addTo(map);
    } else {
      if (map.hasLayer(layers.satellite)) map.removeLayer(layers.satellite);
      if (!map.hasLayer(layers.street)) layers.street.addTo(map);
    }
  }, [baseLayer]);

  // Toggle habitat & hotspot overlays
  useEffect(() => {
    const map = mapRef.current;
    const layers = layersRef.current;
    if (!map || !layers) return;
    if (showHabitats) {
      if (!map.hasLayer(layers.habitats)) layers.habitats.addTo(map);
    } else if (map.hasLayer(layers.habitats)) {
      map.removeLayer(layers.habitats);
    }

    if (showHotspots) {
      if (!map.hasLayer(layers.hotspots)) layers.hotspots.addTo(map);
    } else if (map.hasLayer(layers.hotspots)) {
      map.removeLayer(layers.hotspots);
    }
  }, [showHabitats, showHotspots]);

  // Render report markers
  useEffect(() => {
    const L = window.L;
    const layers = layersRef.current;
    if (!L || !layers) return;
    layers.markers.clearLayers();

    reports.forEach((report) => {
      const effectiveSeverity = report.priorityOverride || report.severity;
      const isVerified = report.status === 'Verified';
      const color = isVerified ? '#10b981' : SEVERITY_COLORS[effectiveSeverity];
      const isSelected = selectedId === report.id;

      const marker = L.circleMarker([report.lat, report.lng], {
        radius: isSelected ? 12 : 9,
        color: '#ffffff',
        weight: isSelected ? 3.5 : 2,
        fillColor: color,
        fillOpacity: 0.95,
      });

      const label = document.createElement('span');
      label.textContent = [report.id, report.category, report.status, 'Priority '+report.priorityScore+'/100'].join(' / ');
      marker.bindTooltip(
        label,
        { direction: 'top', offset: [0, -8] }
      );

      marker.on('click', () => {
        if (onSelectReport) onSelectReport(report);
      });

      marker.addTo(layers.markers);
    });
  }, [reports, selectedId, onSelectReport]);

  // Render location picker marker
  useEffect(() => {
    const L = window.L;
    const layers = layersRef.current;
    if (!L || !layers) return;
    layers.picker.clearLayers();
    if (pickLocation) {
      L.circleMarker([pickLocation.lat, pickLocation.lng], {
        radius: 10,
        color: '#0d3b32',
        weight: 3,
        fillColor: '#38bdf8',
        fillOpacity: 0.9,
      })
        .bindTooltip('Selected Report Pin', { permanent: true, direction: 'top', offset: [0, -8] })
        .addTo(layers.picker);
      // GPS can place the pin outside the current view.
      const here: [number, number] = [pickLocation.lat, pickLocation.lng];
      if (!mapRef.current.getBounds().contains(here)) mapRef.current.setView(here, AL_MIRFA_ZOOM);
    }
  }, [pickLocation]);

  return (
    <div className="map-shell" style={{ height }}>
      <div ref={containerRef} className="map-canvas" />
      <div className="map-floating-controls">
        <div className="map-pill-group">
          <button
            type="button"
            className={`map-pill ${baseLayer === 'satellite' ? 'is-active' : ''}`}
            onClick={() => setBaseLayer('satellite')}
          >
            Satellite
          </button>
          <button
            type="button"
            className={`map-pill ${baseLayer === 'street' ? 'is-active' : ''}`}
            onClick={() => setBaseLayer('street')}
          >
            Map
          </button>
        </div>
        <button
          type="button"
          className={`map-pill ${showHabitats ? 'is-active' : ''}`}
          onClick={() => setShowHabitats((v) => !v)}
        >
          Illustrative mangrove zones
        </button>
        <button
          type="button"
          className={`map-pill ${showHotspots ? 'is-active' : ''}`}
          onClick={() => setShowHotspots((v) => !v)}
        >
          Illustrative hotspots
        </button>
        <button
          type="button"
          className="map-pill"
          onClick={() => mapRef.current?.setView(AL_MIRFA_CENTER, AL_MIRFA_ZOOM)}
        >
          Reset to lagoon
        </button>
      </div>

      <div className="map-legend">
        <span>
          <i style={{ background: '#dc2626' }} /> Critical
        </span>
        <span>
          <i style={{ background: '#ea580c' }} /> High
        </span>
        <span>
          <i style={{ background: '#d97706' }} /> Medium
        </span>
        <span>
          <i style={{ background: '#10b981' }} /> Verified
        </span>
      </div>
    </div>
  );
};
