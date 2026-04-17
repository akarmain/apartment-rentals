"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import { ErrorState } from "@/components/common/states";
import { useUploadListingImage } from "@/lib/api/hooks";
import type { Listing, ListingFormPayload, UploadedImage } from "@/types/api";

type ListingFormState = {
  title: string;
  description: string;
  pricePerNight: string;
  maxGuests: string;
  country: string;
  city: string;
  district: string;
  addressLine: string;
  locationLabel: string;
  latitude: string;
  longitude: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  amenities: string;
};

const emptyForm: ListingFormState = {
  title: "",
  description: "",
  pricePerNight: "",
  maxGuests: "",
  country: "",
  city: "",
  district: "",
  addressLine: "",
  locationLabel: "",
  latitude: "",
  longitude: "",
  contactName: "",
  contactPhone: "",
  contactEmail: "",
  amenities: "",
};

export function ListingForm({
  listing,
  isSubmitting,
  error,
  submitLabel,
  onSubmit,
}: {
  listing?: Listing;
  isSubmitting: boolean;
  error: unknown;
  submitLabel: string;
  onSubmit: (payload: ListingFormPayload) => void;
}) {
  const [form, setForm] = useState<ListingFormState>(emptyForm);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const uploadImage = useUploadListingImage();

  useEffect(() => {
    if (!listing) return;
    setForm({
      title: listing.title,
      description: listing.description,
      pricePerNight: String(Number(listing.pricePerNight)),
      maxGuests: String(listing.maxGuests),
      country: listing.country ?? "",
      city: listing.city,
      district: listing.district ?? "",
      addressLine: listing.addressLine ?? "",
      locationLabel: listing.locationLabel,
      latitude: listing.latitude ?? "",
      longitude: listing.longitude ?? "",
      contactName: listing.contactName,
      contactPhone: listing.contactPhone ?? "",
      contactEmail: listing.contactEmail ?? "",
      amenities: listing.amenities.map((amenity) => amenity.amenityName).join(", "),
    });
    setImages(
      listing.images.map((image) => ({
        imageUrl: image.imageUrl,
        s3Key: image.s3Key,
        sortOrder: image.sortOrder,
        isCover: image.isCover,
      })),
    );
  }, [listing]);

  const isBusy = isSubmitting || uploadImage.isPending;

  const previewImages = useMemo(
    () =>
      images.map((image, index) => ({
        ...image,
        sortOrder: index,
        isCover: index === 0,
      })),
    [images],
  );

  function patch(next: Partial<ListingFormState>) {
    setForm((current) => ({ ...current, ...next }));
  }

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;

    setUploadErrors([]);
    const uploaded: UploadedImage[] = [];
    const errors: string[] = [];

    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) {
        errors.push(`${file.name}: выберите изображение`);
        continue;
      }

      try {
        const result = await uploadImage.mutateAsync(file);
        uploaded.push({
          imageUrl: result.imageUrl,
          s3Key: result.s3Key,
          sortOrder: images.length + uploaded.length,
          isCover: images.length + uploaded.length === 0,
        });
      } catch (uploadError) {
        errors.push(
          `${file.name}: ${
            uploadError instanceof Error ? uploadError.message : "не удалось загрузить"
          }`,
        );
      }
    }

    if (uploaded.length) {
      setImages((current) => [...current, ...uploaded]);
    }
    setUploadErrors(errors);
  }

  function removeImage(s3Key: string) {
    setImages((current) => current.filter((image) => image.s3Key !== s3Key));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errorMessage = validateForm(form);
    setValidationError(errorMessage);

    if (errorMessage) {
      return;
    }

    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      pricePerNight: Number(form.pricePerNight),
      maxGuests: Number(form.maxGuests),
      country: form.country.trim() || undefined,
      city: form.city.trim(),
      district: form.district.trim() || undefined,
      addressLine: form.addressLine.trim() || undefined,
      locationLabel: form.locationLabel.trim() || form.city.trim(),
      latitude: form.latitude ? Number(form.latitude) : undefined,
      longitude: form.longitude ? Number(form.longitude) : undefined,
      contactName: form.contactName.trim(),
      contactPhone: form.contactPhone.trim() || undefined,
      contactEmail: form.contactEmail.trim() || undefined,
      isActive: listing?.isActive ?? true,
      images: previewImages,
      amenities: form.amenities
        .split(",")
        .map((amenity) => amenity.trim())
        .filter(Boolean)
        .map((amenityName) => ({ amenityName })),
    });
  }

  return (
    <form className="form-panel" onSubmit={handleSubmit}>
      {error ? <ErrorState error={error} /> : null}
      {validationError ? <div className="alert-box compact">{validationError}</div> : null}
      {uploadErrors.length ? (
        <div className="alert-box compact">
          <strong>Не все файлы загружены</strong>
          {uploadErrors.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      ) : null}

      <label className="field large">
        <span>Название</span>
        <input
          required
          value={form.title}
          onChange={(event) => patch({ title: event.target.value })}
        />
      </label>
      <label className="field large">
        <span>Описание</span>
        <textarea
          required
          value={form.description}
          onChange={(event) => patch({ description: event.target.value })}
          rows={5}
        />
      </label>

      <div className="form-grid">
        <label className="field">
          <span>Цена за сутки</span>
          <input
            required
            inputMode="numeric"
            value={form.pricePerNight}
            onChange={(event) => patch({ pricePerNight: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Гостей</span>
          <input
            required
            inputMode="numeric"
            value={form.maxGuests}
            onChange={(event) => patch({ maxGuests: event.target.value })}
          />
        </label>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Страна</span>
          <input value={form.country} onChange={(event) => patch({ country: event.target.value })} />
        </label>
        <label className="field">
          <span>Город</span>
          <input
            required
            value={form.city}
            onChange={(event) => patch({ city: event.target.value })}
          />
        </label>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Район</span>
          <input
            value={form.district}
            onChange={(event) => patch({ district: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Адрес</span>
          <input
            value={form.addressLine}
            onChange={(event) => patch({ addressLine: event.target.value })}
          />
        </label>
      </div>

      <label className="field large">
        <span>Название локации</span>
        <input
          required
          value={form.locationLabel}
          onChange={(event) => patch({ locationLabel: event.target.value })}
        />
      </label>

      <div className="form-grid">
        <label className="field">
          <span>Широта</span>
          <input
            value={form.latitude}
            onChange={(event) => patch({ latitude: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Долгота</span>
          <input
            value={form.longitude}
            onChange={(event) => patch({ longitude: event.target.value })}
          />
        </label>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Контакт</span>
          <input
            required
            value={form.contactName}
            onChange={(event) => patch({ contactName: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Телефон</span>
          <input
            value={form.contactPhone}
            onChange={(event) => patch({ contactPhone: event.target.value })}
          />
        </label>
      </div>

      <label className="field large">
        <span>Email</span>
        <input
          value={form.contactEmail}
          onChange={(event) => patch({ contactEmail: event.target.value })}
        />
      </label>

      <section className="upload-section">
        <div>
          <h2>Фотографии</h2>
          <p>Можно загрузить несколько изображений. Первое станет обложкой.</p>
        </div>
        <label className="file-drop">
          <span>{uploadImage.isPending ? "Загрузка..." : "Выбрать изображения"}</span>
          <input
            accept="image/*"
            multiple
            type="file"
            onChange={(event) => void handleFiles(event.target.files)}
          />
        </label>
        {previewImages.length ? (
          <div className="image-preview-grid">
            {previewImages.map((image, index) => (
              <div className="image-preview" key={image.s3Key}>
                <img src={image.imageUrl} alt={`Фото ${index + 1}`} />
                <div>
                  <span>{index === 0 ? "Обложка" : `Фото ${index + 1}`}</span>
                  <button type="button" onClick={() => removeImage(image.s3Key)}>
                    Удалить
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted-text">Если фотографий нет, в выдаче будет fallback-preview.</p>
        )}
      </section>

      <label className="field large">
        <span>Удобства через запятую</span>
        <input
          value={form.amenities}
          onChange={(event) => patch({ amenities: event.target.value })}
          placeholder="Wi-Fi, кухня, парковка"
        />
      </label>

      <button className="button" type="submit" disabled={isBusy}>
        {isBusy ? "Сохранение..." : submitLabel}
      </button>
    </form>
  );
}

function validateForm(form: ListingFormState) {
  if (!form.title.trim()) return "Название обязательно.";
  if (!form.description.trim()) return "Описание обязательно.";
  const price = Number(form.pricePerNight);
  const maxGuests = Number(form.maxGuests);
  const latitude = Number(form.latitude);
  const longitude = Number(form.longitude);

  if (!Number.isFinite(price) || price <= 0) {
    return "Цена должна быть больше 0.";
  }
  if (!Number.isInteger(maxGuests) || maxGuests <= 0) {
    return "Количество гостей должно быть целым числом больше 0.";
  }
  if (!form.city.trim() || !form.locationLabel.trim()) {
    return "Укажите город и локацию.";
  }
  if (form.latitude && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) {
    return "Широта должна быть от -90 до 90.";
  }
  if (form.longitude && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)) {
    return "Долгота должна быть от -180 до 180.";
  }
  if (!form.contactName.trim()) return "Контактное имя обязательно.";
  return null;
}
