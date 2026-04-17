"use client";

import { useRouter } from "next/navigation";

import { ErrorState, LoadingState } from "@/components/common/states";
import { ListingForm } from "@/components/listings/listing-form";
import { useCreateListing, useListing, useMyListings, useUpdateListing } from "@/lib/api/hooks";

export function NewListingPage() {
  const router = useRouter();
  const createListing = useCreateListing();

  return (
    <main className="page-shell narrow-page">
      <h1>Добавить объявление</h1>
      <ListingForm
        submitLabel="Создать объявление"
        isSubmitting={createListing.isPending}
        error={createListing.error}
        onSubmit={(payload) =>
          createListing.mutate(payload, {
            onSuccess: (listing) => router.push(`/listings/${listing.id}`),
          })
        }
      />
    </main>
  );
}

export function EditListingPage({ id }: { id: string }) {
  const router = useRouter();
  const listing = useListing(id);
  const myListings = useMyListings();
  const updateListing = useUpdateListing(id);

  if (listing.isLoading || myListings.isLoading) return <LoadingState label="Загрузка объявления" />;

  const isOwned = myListings.data?.some((item) => String(item.id) === String(id));
  if (myListings.data && !isOwned) {
    return (
      <main className="page-shell narrow-page">
        <ErrorState
          title="Редактирование недоступно"
          error={new Error("Текущий аккаунт не владеет этим объявлением.")}
        />
      </main>
    );
  }

  return (
    <main className="page-shell narrow-page">
      <h1>Редактировать объявление</h1>
      <ListingForm
        listing={listing.data}
        submitLabel="Сохранить"
        isSubmitting={updateListing.isPending}
        error={listing.error ?? updateListing.error}
        onSubmit={(payload) =>
          updateListing.mutate(payload, {
            onSuccess: (updated) => router.push(`/listings/${updated.id}`),
          })
        }
      />
    </main>
  );
}
