import { Suspense } from "react";

import { LoadingState } from "@/components/common/states";
import { BookingsPage } from "@/components/bookings/bookings-page";

export default function Page() {
  return (
    <Suspense fallback={<LoadingState label="Загрузка заявок" />}>
      <BookingsPage />
    </Suspense>
  );
}
