export type FrontendConfig = {
  apiBaseUrl: string;
  yandexMapsApiKey: string;
};

export function getFrontendConfig(): FrontendConfig {
  return {
    apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api",
    yandexMapsApiKey: process.env.NEXT_PUBLIC_YANDEX_MAPS_API_KEY ?? "",
  };
}
