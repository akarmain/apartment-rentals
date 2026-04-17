import { Suspense } from "react";

import { LoadingState } from "@/components/common/states";
import { SearchPage } from "@/components/search/search-page";

export default function HomePage() {
  return (
    <Suspense fallback={<LoadingState label="Загрузка поиска" />}>
      <SearchPage />
    </Suspense>
  );
}
