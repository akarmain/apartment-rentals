"use client";

import { useEffect, useRef, useState } from "react";
import type { MutableRefObject } from "react";

import { getFrontendConfig } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type LocationDraft = {
  locationLabel: string;
  latitude: string;
  longitude: string;
  radiusKm: string;
};

type YandexMapApi = {
  ready: (callback: () => void) => void;
  Map: new (element: HTMLElement, options: unknown) => YandexMapInstance;
  Placemark: new (coords: number[], properties?: unknown, options?: unknown) => unknown;
  Circle: new (coords: [number[], number], properties?: unknown, options?: unknown) => unknown;
};

type YandexMapInstance = {
  geoObjects: { add: (object: unknown) => void; removeAll: () => void };
  events: { add: (name: string, callback: (event: unknown) => void) => void };
  setCenter?: (coords: number[]) => void;
  destroy: () => void;
};

declare global {
  interface Window {
    ymaps?: YandexMapApi;
  }
}

export function LocationModal({
  open,
  value,
  onClose,
  onApply,
}: {
  open: boolean;
  value: LocationDraft;
  onClose: () => void;
  onApply: (value: LocationDraft) => void;
}) {
  const [draft, setDraft] = useState<LocationDraft>(() => normalizeLocationDraft(value));
  const [mapError, setMapError] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<YandexMapInstance | null>(null);
  const draftRef = useRef<LocationDraft>(value);

  useEffect(() => {
    setDraft(normalizeLocationDraft(value));
  }, [value, open]);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    if (!open) {
      destroyMap(mapInstanceRef, mapRef);
      setMapReady(false);
      return;
    }

    const { yandexMapsApiKey } = getFrontendConfig();
    setMapError(null);

    if (!yandexMapsApiKey) {
      destroyMap(mapInstanceRef, mapRef);
      setMapReady(false);
      setMapError("Ключ Яндекс.Карт не задан. Введите координаты вручную.");
      return;
    }

    let canceled = false;

    loadYandexMaps(yandexMapsApiKey)
      .then(() => {
        if (!mapRef.current || !window.ymaps || canceled) return;
        window.ymaps.ready(() => {
          const ymaps = window.ymaps;
          if (!mapRef.current || !ymaps || canceled || mapInstanceRef.current) return;
          const coords = coordsFromDraft(draftRef.current, true) ?? DEFAULT_COORDS;
          const radiusMeters = radiusFromDraft(draftRef.current);
          mapRef.current.innerHTML = "";
          const map = new ymaps.Map(mapRef.current, {
            center: coords,
            zoom: 11,
            controls: ["zoomControl"],
          });

          map.events.add("click", (event: unknown) => {
            const nextCoords = (event as { get: (key: string) => number[] }).get("coords");
            setDraft((current) => ({
              ...current,
              latitude: nextCoords[0].toFixed(6),
              longitude: nextCoords[1].toFixed(6),
            }));
          });

          mapInstanceRef.current = map;
          renderMapPoint({ map, ymaps, coords, radiusMeters });
          setMapReady(true);
        });
      })
      .catch(() => {
        if (!canceled) {
          destroyMap(mapInstanceRef, mapRef);
          setMapReady(false);
          setMapError("Карта не загрузилась. Введите координаты вручную.");
        }
      });

    return () => {
      canceled = true;
      destroyMap(mapInstanceRef, mapRef);
      setMapReady(false);
    };
  }, [open]);

  useEffect(() => {
    const ymaps = window.ymaps;
    const map = mapInstanceRef.current;
    if (!open || !mapReady || !ymaps || !map) return;

    const coords = coordsFromDraft(draft, false);
    if (!coords) return;

    renderMapPoint({
      map,
      ymaps,
      coords,
      radiusMeters: radiusFromDraft(draft),
    });
  }, [draft.latitude, draft.longitude, draft.radiusKm, mapReady, open, draft]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-heading">
          <h2>Место поиска</h2>
          <Button type="button" variant="outline" onClick={onClose}>
            Закрыть
          </Button>
        </div>

        <div className="location-layout">
          <div className="location-fields">
            <label className="field">
              <span>Радиус</span>
              <Select
                value={draft.radiusKm}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, radiusKm: event.target.value }))
                }
              >
                {["1", "3", "5", "10", "15", "20"].map((radius) => (
                  <option key={radius} value={radius}>
                    {radius} км
                  </option>
                ))}
              </Select>
            </label>
            <div className="coordinate-row">
              <label className="field">
                <span>Широта</span>
                <Input
                  value={draft.latitude}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, latitude: event.target.value }))
                  }
                  placeholder="55.751244"
                />
              </label>
              <label className="field">
                <span>Долгота</span>
                <Input
                  value={draft.longitude}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, longitude: event.target.value }))
                  }
                  placeholder="37.618423"
                />
              </label>
            </div>
            {mapError ? <div className="alert-box compact">{mapError}</div> : null}
          </div>
          <div className="map-surface">
            <div className="map-canvas" ref={mapRef} />
            {mapError ? <span className="map-message">Ручной ввод координат</span> : null}
            {!mapError && !mapReady ? <span className="map-message">Загрузка карты</span> : null}
          </div>
        </div>

        <div className="modal-actions">
          <Button type="button" variant="outline" onClick={onClose}>
            Отмена
          </Button>
          <Button
            type="button"
            onClick={() => {
              onApply(normalizeLocationDraft(draft));
              onClose();
            }}
          >
            Показать объявления
          </Button>
        </div>
      </div>
    </div>
  );
}

const DEFAULT_COORDS = [55.751244, 37.618423];
const DEFAULT_LOCATION_LABEL = "Москва";

function normalizeLocationDraft(draft: LocationDraft): LocationDraft {
  const coords = coordsFromDraft(draft, true) ?? DEFAULT_COORDS;
  const shouldUseDefault = shouldUseDefaultCoords(draft);

  return {
    locationLabel:
      draft.locationLabel.trim() || (shouldUseDefault ? DEFAULT_LOCATION_LABEL : draft.locationLabel),
    latitude: coords[0].toFixed(6),
    longitude: coords[1].toFixed(6),
    radiusKm: draft.radiusKm.trim() || "5",
  };
}

function coordsFromDraft(draft: LocationDraft, allowFallback: boolean) {
  const hasLat = draft.latitude.trim() !== "";
  const hasLng = draft.longitude.trim() !== "";
  const lat = Number(draft.latitude);
  const lng = Number(draft.longitude);

  if (Number.isFinite(lat) && Number.isFinite(lng) && !isNullIsland(lat, lng)) {
    return [lat, lng];
  }

  if (allowFallback && (!hasLat || !hasLng || isNullIsland(lat, lng))) {
    return DEFAULT_COORDS;
  }

  return null;
}

function shouldUseDefaultCoords(draft: LocationDraft) {
  const lat = Number(draft.latitude);
  const lng = Number(draft.longitude);
  return (
    !draft.latitude.trim() ||
    !draft.longitude.trim() ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    isNullIsland(lat, lng)
  );
}

function isNullIsland(lat: number, lng: number) {
  return Math.abs(lat) < 0.000001 && Math.abs(lng) < 0.000001;
}

function radiusFromDraft(draft: LocationDraft) {
  const radiusKm = Number(draft.radiusKm);
  return (Number.isFinite(radiusKm) && radiusKm > 0 ? radiusKm : 5) * 1000;
}

function renderMapPoint({
  map,
  ymaps,
  coords,
  radiusMeters,
}: {
  map: YandexMapInstance;
  ymaps: YandexMapApi;
  coords: number[];
  radiusMeters: number;
}) {
  map.geoObjects.removeAll();
  map.geoObjects.add(new ymaps.Placemark(coords));
  map.geoObjects.add(new ymaps.Circle([coords, radiusMeters]));
  map.setCenter?.(coords);
}

function destroyMap(
  mapInstanceRef: MutableRefObject<YandexMapInstance | null>,
  mapRef: MutableRefObject<HTMLDivElement | null>,
) {
  mapInstanceRef.current?.destroy();
  mapInstanceRef.current = null;
  if (mapRef.current) {
    mapRef.current.innerHTML = "";
  }
}

function loadYandexMaps(apiKey: string) {
  if (window.ymaps) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-yandex-maps]");
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Yandex Maps failed")));
      return;
    }

    const script = document.createElement("script");
    script.src = `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(apiKey)}&lang=ru_RU`;
    script.async = true;
    script.dataset.yandexMaps = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Yandex Maps failed"));
    document.head.appendChild(script);
  });
}
