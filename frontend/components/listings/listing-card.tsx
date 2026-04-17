import Link from "next/link";

import type { Listing } from "@/types/api";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1560448204-603b3fc33ddc?auto=format&fit=crop&w=900&q=80";

export function ListingCard({ listing, view }: { listing: Listing; view: "grid" | "list" }) {
  const cover = listing.images.find((image) => image.isCover) ?? listing.images[0];
  const imageUrl = cover?.imageUrl || FALLBACK_IMAGE;
  const amenities = listing.amenities.slice(0, 3).map((amenity) => amenity.amenityName);

  return (
    <article className={`listing-card ${view === "list" ? "list-card" : ""}`}>
      <Link href={`/listings/${listing.id}`} className="listing-image-link">
        <img src={imageUrl} alt={listing.title} />
      </Link>
      <div className="listing-card-content">
        <div className="listing-meta">
          <span className="price">{formatPrice(listing.pricePerNight)}</span>
          <span className="badge">до {listing.maxGuests} гостей</span>
        </div>
        <Link href={`/listings/${listing.id}`}>
          <h3>{listing.title}</h3>
        </Link>
        <p>{listing.locationLabel}</p>
        {view === "list" ? <p className="listing-description">{listing.description}</p> : null}
        {amenities.length ? (
          <div className="tag-row">
            {amenities.map((amenity) => (
              <span className="tag" key={amenity}>
                {amenity}
              </span>
            ))}
          </div>
        ) : null}
        <div className="card-actions">
          <Link className="button secondary" href={`/listings/${listing.id}`}>
            Открыть
          </Link>
        </div>
      </div>
    </article>
  );
}

export function formatPrice(value: string | number) {
  const amount = Number(value);
  if (Number.isNaN(amount)) {
    return `${value} ₽`;
  }
  return `${new Intl.NumberFormat("ru-RU").format(amount)} ₽`;
}
