"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { DragEvent, FormEvent } from "react";

import { ErrorState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useUploadListingImage } from "@/lib/api/hooks";
import type { Listing, ListingFormPayload, UploadedImage } from "@/types/api";

type ImageItem = {
  id: string;
  previewUrl: string;
  imageUrl: string | null;
  s3Key: string | null;
  sortOrder: number;
  isCover: boolean;
  status: "uploading" | "uploaded" | "error";
  fileName?: string;
  file?: File;
  objectUrl?: string;
  error?: string;
};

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
  const [images, setImages] = useState<ImageItem[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [fileDragActive, setFileDragActive] = useState(false);
  const [draggedImageId, setDraggedImageId] = useState<string | null>(null);
  const [dragOverImageId, setDragOverImageId] = useState<string | null>(null);
  const uploadImage = useUploadListingImage();
  const imagesRef = useRef<ImageItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    return () => {
      imagesRef.current.forEach((image) => revokePreview(image));
    };
  }, []);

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
    setImages((current) => {
      current.forEach((image) => revokePreview(image));
      return listing.images.map((image) => ({
        id: image.s3Key,
        previewUrl: image.imageUrl,
        imageUrl: image.imageUrl,
        s3Key: image.s3Key,
        sortOrder: image.sortOrder,
        isCover: image.isCover,
        status: "uploaded",
      }));
    });
  }, [listing]);

  const hasUploadingImages = images.some((image) => image.status === "uploading");
  const isBusy = isSubmitting || hasUploadingImages;

  const previewImages = useMemo(() => normalizeImageOrder(images), [images]);
  const uploadedImages = useMemo(
    () =>
      previewImages
        .filter((image) => image.status === "uploaded" && image.imageUrl && image.s3Key)
        .map<UploadedImage>((image, index) => ({
          imageUrl: image.imageUrl ?? "",
          s3Key: image.s3Key ?? "",
          sortOrder: index,
          isCover: index === 0,
        })),
    [previewImages],
  );

  function patch(next: Partial<ListingFormState>) {
    setForm((current) => ({ ...current, ...next }));
  }

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;

    setUploadErrors([]);
    const errors: string[] = [];

    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) {
        errors.push(`${file.name}: выберите изображение`);
        continue;
      }

      const item = createUploadingImage(file);
      setImages((current) => normalizeImageOrder([...current, item]));
      void uploadSingleImage(item);
    }

    setUploadErrors(errors);
  }

  function handleFileDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setFileDragActive(false);
    void handleFiles(event.dataTransfer.files);
  }

  async function uploadSingleImage(image: ImageItem) {
    if (!image.file) return;

    try {
      const result = await uploadImage.mutateAsync(image.file);
      setImages((current) =>
        normalizeImageOrder(
          current.map((item) =>
            item.id === image.id
              ? {
                  ...item,
                  imageUrl: result.imageUrl,
                  s3Key: result.s3Key,
                  status: "uploaded",
                  error: undefined,
                }
              : item,
          ),
        ),
      );
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "не удалось загрузить";
      setImages((current) =>
        normalizeImageOrder(
          current.map((item) =>
            item.id === image.id ? { ...item, status: "error", error: message } : item,
          ),
        ),
      );
      setUploadErrors((current) => [...current, `${image.fileName ?? "Файл"}: ${message}`]);
    }
  }

  function retryUpload(image: ImageItem) {
    if (!image.file) return;
    setUploadErrors((current) => current.filter((item) => !item.startsWith(`${image.fileName}:`)));
    setImages((current) =>
      normalizeImageOrder(
        current.map((item) =>
          item.id === image.id ? { ...item, status: "uploading", error: undefined } : item,
        ),
      ),
    );
    void uploadSingleImage({ ...image, status: "uploading", error: undefined });
  }

  function removeImage(id: string) {
    setImages((current) => {
      const removed = current.find((image) => image.id === id);
      if (removed) {
        revokePreview(removed);
      }
      return normalizeImageOrder(current.filter((image) => image.id !== id));
    });
  }

  function moveImage(id: string, direction: -1 | 1) {
    setImages((current) => {
      const index = current.findIndex((image) => image.id === id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= current.length) {
        return current;
      }

      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return normalizeImageOrder(next);
    });
  }

  function reorderImage(activeId: string, overId: string) {
    if (activeId === overId) return;

    setImages((current) => {
      const activeIndex = current.findIndex((image) => image.id === activeId);
      const overIndex = current.findIndex((image) => image.id === overId);
      if (activeIndex < 0 || overIndex < 0) return current;

      const next = [...current];
      const [active] = next.splice(activeIndex, 1);
      next.splice(overIndex, 0, active);
      return normalizeImageOrder(next);
    });
  }

  function handleImageDrop(event: DragEvent<HTMLDivElement>, overId: string) {
    event.preventDefault();
    const activeId = draggedImageId ?? event.dataTransfer.getData("text/plain");
    if (activeId) {
      reorderImage(activeId, overId);
    }
    setDraggedImageId(null);
    setDragOverImageId(null);
  }

  function makeCover(id: string) {
    setImages((current) => {
      const selected = current.find((image) => image.id === id);
      if (!selected) return current;
      return normalizeImageOrder([selected, ...current.filter((image) => image.id !== id)]);
    });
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
      images: uploadedImages,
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
        <Input
          required
          value={form.title}
          onChange={(event) => patch({ title: event.target.value })}
        />
      </label>
      <label className="field large">
        <span>Описание</span>
        <Textarea
          required
          value={form.description}
          onChange={(event) => patch({ description: event.target.value })}
          rows={5}
        />
      </label>

      <div className="form-grid">
        <label className="field">
          <span>Цена за сутки</span>
          <Input
            required
            inputMode="numeric"
            value={form.pricePerNight}
            onChange={(event) => patch({ pricePerNight: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Гостей</span>
          <Input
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
          <Input value={form.country} onChange={(event) => patch({ country: event.target.value })} />
        </label>
        <label className="field">
          <span>Город</span>
          <Input
            required
            value={form.city}
            onChange={(event) => patch({ city: event.target.value })}
          />
        </label>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Район</span>
          <Input
            value={form.district}
            onChange={(event) => patch({ district: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Адрес</span>
          <Input
            value={form.addressLine}
            onChange={(event) => patch({ addressLine: event.target.value })}
          />
        </label>
      </div>

      <label className="field large">
        <span>Название локации</span>
        <Input
          required
          value={form.locationLabel}
          onChange={(event) => patch({ locationLabel: event.target.value })}
        />
      </label>

      <div className="form-grid">
        <label className="field">
          <span>Широта</span>
          <Input
            value={form.latitude}
            onChange={(event) => patch({ latitude: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Долгота</span>
          <Input
            value={form.longitude}
            onChange={(event) => patch({ longitude: event.target.value })}
          />
        </label>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Контакт</span>
          <Input
            required
            value={form.contactName}
            onChange={(event) => patch({ contactName: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Телефон</span>
          <Input
            value={form.contactPhone}
            onChange={(event) => patch({ contactPhone: event.target.value })}
          />
        </label>
      </div>

      <label className="field large">
        <span>Email</span>
        <Input
          value={form.contactEmail}
          onChange={(event) => patch({ contactEmail: event.target.value })}
        />
      </label>

      <section className="upload-section">
        <div>
          <h2>Фотографии</h2>
          <p>Добавьте фото, затем перетащите карточки в нужном порядке. Первое фото станет обложкой.</p>
        </div>
        <div
          className={`file-drop ${fileDragActive ? "drag-active" : ""}`}
          onDragEnter={(event) => {
            event.preventDefault();
            setFileDragActive(true);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setFileDragActive(true);
          }}
          onDragLeave={() => setFileDragActive(false)}
          onDrop={handleFileDrop}
        >
          <div className="file-drop-content">
            <strong>Перетащите изображения сюда</strong>
            <span>JPG, PNG или WEBP. Загрузка начнется сразу после выбора.</span>
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              {uploadImage.isPending ? "Загрузка..." : "Добавить фотографии"}
            </Button>
          </div>
          <input
            accept="image/*"
            ref={fileInputRef}
            multiple
            type="file"
            onChange={(event) => {
              void handleFiles(event.target.files);
              event.currentTarget.value = "";
            }}
          />
        </div>
        {previewImages.length ? (
          <div className="image-preview-grid">
            {previewImages.map((image, index) => (
              <div
                className={`image-preview ${image.status} ${
                  draggedImageId === image.id ? "dragging" : ""
                } ${dragOverImageId === image.id ? "drag-over" : ""}`}
                draggable
                key={image.id}
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", image.id);
                  setDraggedImageId(image.id);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  setDragOverImageId(image.id);
                }}
                onDrop={(event) => handleImageDrop(event, image.id)}
                onDragEnd={() => {
                  setDraggedImageId(null);
                  setDragOverImageId(null);
                }}
              >
                <button
                  className="image-remove-button"
                  type="button"
                  aria-label={`Удалить ${image.fileName ?? `фото ${index + 1}`}`}
                  onClick={() => removeImage(image.id)}
                >
                  ×
                </button>
                <img src={image.previewUrl} alt={image.fileName ?? `Фото ${index + 1}`} />
                <div className="image-preview-body">
                  <div>
                    <strong>{index === 0 ? "Обложка" : `Фото ${index + 1}`}</strong>
                    <span className={`image-status ${image.status}`}>
                      {imageStatusLabel(image)}
                    </span>
                  </div>
                  <div className="image-preview-actions">
                    <span className="drag-hint">Перетащите для порядка</span>
                    <button disabled={index === 0} type="button" onClick={() => makeCover(image.id)}>
                      Обложка
                    </button>
                    {image.status === "error" && image.file ? (
                      <button type="button" onClick={() => retryUpload(image)}>
                        Повторить
                      </button>
                    ) : null}
                    <button
                      aria-label="Поднять выше"
                      disabled={index === 0}
                      type="button"
                      onClick={() => moveImage(image.id, -1)}
                    >
                      ↑
                    </button>
                    <button
                      aria-label="Опустить ниже"
                      disabled={index === previewImages.length - 1}
                      type="button"
                      onClick={() => moveImage(image.id, 1)}
                    >
                      ↓
                    </button>
                  </div>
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
        <Input
          value={form.amenities}
          onChange={(event) => patch({ amenities: event.target.value })}
          placeholder="Wi-Fi, кухня, парковка"
        />
      </label>

      <Button type="submit" disabled={isBusy}>
        {hasUploadingImages ? "Загрузка фото..." : isSubmitting ? "Сохранение..." : submitLabel}
      </Button>
    </form>
  );
}

function createUploadingImage(file: File): ImageItem {
  const objectUrl = URL.createObjectURL(file);

  return {
    id: createImageId(),
    previewUrl: objectUrl,
    imageUrl: null,
    s3Key: null,
    sortOrder: 0,
    isCover: false,
    status: "uploading",
    fileName: file.name,
    file,
    objectUrl,
  };
}

function normalizeImageOrder(images: ImageItem[]) {
  return images.map((image, index) => ({
    ...image,
    sortOrder: index,
    isCover: index === 0,
  }));
}

function revokePreview(image: ImageItem) {
  if (image.objectUrl) {
    URL.revokeObjectURL(image.objectUrl);
  }
}

function imageStatusLabel(image: ImageItem) {
  if (image.status === "uploading") return "Загружается";
  if (image.status === "error") return image.error ?? "Не загружено";
  return "Загружено";
}

function createImageId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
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
