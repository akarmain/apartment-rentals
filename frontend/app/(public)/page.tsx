import { getFrontendConfig } from "@/lib/config";

const demoListings = [
  {
    id: "demo-1",
    title: "Светлая квартира рядом с метро",
    location: "Москва, Таганский район",
    price: "4 200 ₽",
    guests: "до 3 гостей",
    image:
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "demo-2",
    title: "Тихая студия для короткой поездки",
    location: "Санкт-Петербург, Петроградская сторона",
    price: "3 700 ₽",
    guests: "до 2 гостей",
    image:
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "demo-3",
    title: "Просторные апартаменты для семьи",
    location: "Казань, центр",
    price: "5 600 ₽",
    guests: "до 5 гостей",
    image:
      "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80",
  },
];

export default function HomePage() {
  const config = getFrontendConfig();

  return (
    <main
      className="page-shell"
      data-api-base-url={config.apiBaseUrl}
      data-yandex-maps-configured={String(Boolean(config.yandexMapsApiKey))}
    >
      <header className="topbar">
        <a className="logo" href="/">
          Копейка
        </a>
        <nav className="topbar-nav" aria-label="Основная навигация">
          <a href="/my-listings">Мои объявления</a>
          <a href="/bookings">Заявки и уведомления</a>
        </nav>
        <div className="topbar-actions">
          <select className="pill" aria-label="Активный аккаунт" defaultValue="new_0">
            <option value="new_0">new_0</option>
            <option value="new_1">new_1</option>
            <option value="data_0">data_0</option>
            <option value="data_1">data_1</option>
          </select>
          <a className="button" href="/listings/new">
            Добавить объявление
          </a>
        </div>
      </header>

      <section className="search-section" aria-labelledby="search-title">
        <div className="search-intro">
          <h1 id="search-title">Найдите квартиру на нужные даты</h1>
          <p>Выберите район, бюджет и количество гостей.</p>
        </div>

        <form className="search-form">
          <div className="field">
            <label htmlFor="date-from">Заезд</label>
            <input id="date-from" type="date" name="dateFrom" />
          </div>
          <div className="field">
            <label htmlFor="date-to">Выезд</label>
            <input id="date-to" type="date" name="dateTo" />
          </div>
          <div className="field large">
            <label htmlFor="location">Локация</label>
            <input id="location" name="location" placeholder="Город или район" />
          </div>
          <div className="field">
            <label htmlFor="budget">Бюджет</label>
            <input id="budget" name="budget" placeholder="до 6 000 ₽" />
          </div>
          <button className="button search-submit" type="button">
            Найти
          </button>
        </form>
      </section>

      <section className="listings-section" aria-labelledby="listings-title">
        <div className="section-heading">
          <h2 id="listings-title">Квартиры, которые вам понравятся</h2>
          <div className="view-toggle" aria-label="Вид списка">
            <button className="button secondary" type="button">
              Сетка
            </button>
            <button className="button secondary" type="button">
              Список
            </button>
          </div>
        </div>

        <div className="listing-grid">
          {demoListings.map((listing) => (
            <article className="listing-card" key={listing.id}>
              <img src={listing.image} alt={listing.title} />
              <div className="listing-card-content">
                <div className="listing-meta">
                  <span className="price">{listing.price}</span>
                  <span className="badge">{listing.guests}</span>
                </div>
                <h3>{listing.title}</h3>
                <p>{listing.location}</p>
                <a className="button secondary" href={`/listings/${listing.id}`}>
                  Открыть
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
