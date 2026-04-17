"use client";

import { useEffect, useRef, useState } from "react";

import { getFrontendConfig } from "@/lib/config";

type LocationDraft = {
  locationLabel: string;
  latitude: string;
  longitude: string;
  radiusKm: string;
};

type YandexMapApi = {
  ready: (callback: () => void) => void;
  Map: new (element: HTMLElement, options: unknown) => unknown;
  Placemark: new (coords: number[], properties?: unknown, options?: unknown) => unknown;
  Circle: new (coords: [number[], number], properties?: unknown, options?: unknown) => unknown;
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
  const [draft, setDraft] = useState<LocationDraft>(value);
  const [mapError, setMapError] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraft(value);
  }, [value, open]);

  useEffect(() => {
    if (!open) return;
    const { yandexMapsApiKey } = getFrontendConfig();
    if (!yandexMapsApiKey) {
      setMapError("Ключ Яндекс.Карт не задан. Введите координаты вручную.");
      return;
    }

    loadYandexMaps(yandexMapsApiKey)
      .then(() => {
        if (!mapRef.current || !window.ymaps) return;
        window.ymaps.ready(() => {
          const ymaps = window.ymaps;
          if (!mapRef.current || !ymaps) return;
          const lat = Number(draft.latitude || 55.751244);
          const lng = Number(draft.longitude || 37.618423);
          const radiusMeters = Number(draft.radiusKm || 5) * 1000;
          const map = new ymaps.Map(mapRef.current, {
            center: [lat, lng],
            zoom: 11,
            controls: ["zoomControl"],
          }) as {
            geoObjects: { add: (object: unknown) => void; removeAll: () => void };
            events: { add: (name: string, callback: (event: unknown) => void) => void };
          };

          const renderPoint = (coords: number[]) => {
            map.geoObjects.removeAll();
            map.geoObjects.add(new ymaps.Placemark(coords));
            map.geoObjects.add(new ymaps.Circle([coords, radiusMeters]));
          };

          renderPoint([lat, lng]);
          map.events.add("click", (event: unknown) => {
            const coords = (event as { get: (key: string) => number[] }).get("coords");
            setDraft((current) => ({
              ...current,
              latitude: coords[0].toFixed(6),
              longitude: coords[1].toFixed(6),
            }));
            renderPoint(coords);
          });
        });
      })
      .catch(() => setMapError("Карта не загрузилась. Введите координаты вручную."));
  }, [draft.latitude, draft.longitude, draft.radiusKm, open]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <div className="modal-heading">
          <h2>Место поиска</h2>
          <button className="icon-button" type="button" onClick={onClose}>
            Закрыть
          </button>
        </div>

        <div className="location-layout">
          <div className="location-fields">
            <label className="field">
              <span>Город или адрес</span>
              <input
                value={draft.locationLabel}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, locationLabel: event.target.value }))
                }
                placeholder="Москва, Таганский район"
              />
            </label>
            <label className="field">
              <span>Радиус</span>
              <select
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
              </select>
            </label>
            <div className="coordinate-row">
              <label className="field">
                <span>Широта</span>
                <input
                  value={draft.latitude}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, latitude: event.target.value }))
                  }
                  placeholder="55.751244"
                />
              </label>
              <label className="field">
                <span>Долгота</span>
                <input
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
          <div className="map-surface" ref={mapRef}>
            {mapError ? <span>Ручной ввод координат</span> : <span>Загрузка карты</span>}
          </div>
        </div>

        <div className="modal-actions">
          <button className="button secondary" type="button" onClick={onClose}>
            Отмена
          </button>
          <button
            className="button"
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            Показать объявления
          </button>
        </div>
      </div>
    </div>
  );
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
