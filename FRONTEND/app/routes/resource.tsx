import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { api } from "~/lib/api";
import type { PagedResult } from "~/lib/types";

const resources = [
  { path: "foglalasok", endpoint: "bookings", title: "Foglalások" },
  { path: "foglalasaim", endpoint: "bookings", title: "Foglalásaim" },
  { path: "velemenyek", endpoint: "reviews", title: "Vélemények" },
  { path: "vendegek", endpoint: "guests", title: "Vendégek" },
  { path: "szobatipusok", endpoint: "room-types", title: "Szobatípusok" },
  { path: "szobak", endpoint: "rooms", title: "Szobák" },
];
const fields: Record<string, string[]> = {
  bookings: ["guestId", "roomId", "checkIn", "checkOut", "numberOfGuests", "status"],
  reviews: ["bookingId", "rating", "comment"],
  guests: ["name", "email", "phone", "password"],
  "room-types": ["name", "capacity", "pricePerNight", "description"],
  rooms: ["number", "floor", "roomTypeId", "isActive"],
};
const guestBookingFields = ["roomTypeId", "checkIn", "checkOut", "numberOfGuests"];
const labels: Record<string, string> = { id: "Azonosító", guestId: "Vendég azonosító", roomId: "Szoba azonosító", guestName: "Vendég", roomAndFloor: "Szoba / emelet", checkIn: "Érkezés", checkOut: "Távozás", numberOfGuests: "Vendégek száma", status: "Állapot", totalPrice: "Teljes ár", createdAt: "Rögzítve", bookingId: "Foglalás azonosító", rating: "Értékelés", comment: "Vélemény", name: "Név", email: "Email", phone: "Telefon", isAdmin: "Admin", registeredAt: "Regisztráció", bookingCount: "Foglalások", capacity: "Férőhely", pricePerNight: "Éjszakánkénti ár", description: "Leírás", roomCount: "Szobák", number: "Szobaszám", floor: "Emelet", roomTypeId: "Szobatípus", roomType: "Szobatípus", isActive: "Aktív" };
const listColumns: Record<string, string[]> = {
  bookings: ["id", "guestName", "roomAndFloor", "checkIn", "checkOut", "numberOfGuests", "status", "totalPrice", "createdAt"],
  reviews: ["id", "bookingId", "rating", "comment", "createdAt"],
  guests: ["id", "name", "email", "phone", "isAdmin", "registeredAt", "bookingCount"],
  "room-types": ["id", "name", "capacity", "pricePerNight", "description", "roomCount"],
  rooms: ["id", "number", "floor", "roomType", "isActive"],
};
const pageSizes = [5, 10, 20, 50];

function displayCell(value: unknown, field: string) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Igen" : "Nem";
  if (field === "totalPrice" || field === "pricePerNight") return `${Number(value).toLocaleString("hu-HU")} Ft`;
  if (field === "checkIn" || field === "checkOut") return new Date(String(value)).toLocaleDateString("hu-HU");
  if (field === "createdAt" || field === "registeredAt") return new Date(String(value)).toLocaleString("hu-HU");
  return String(value);
}

function readGuestId() {
  const raw = localStorage.getItem("guest") ?? sessionStorage.getItem("guest");
  if (!raw) return null;
  try {
    const id = Number((JSON.parse(raw) as { id?: number }).id);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

export default function ResourcePage() {
  const { pathname } = useLocation(); const navigate = useNavigate();
  const key = pathname.split("/")[1] ?? ""; const rawId = pathname.split("/")[2]; const creating = rawId === "uj"; const id = creating ? undefined : rawId;
  const resource = resources.find(item => item.path === key);
  const isNewBooking = key === "ujfoglalas", isNewReview = key === "ujvelemeny", isLogout = key === "logout", isStats = key === "kimutatasok";
  const selected = resource ?? (isNewBooking ? resources[1] : isNewReview ? resources[2] : undefined);
  const [listData, setListData] = useState<PagedResult<Record<string, unknown>>>({ items: [], page: 1, pageSize: 10, totalCount: 0, totalPages: 0, sortBy: "id", sortDirection: "asc" }); const [record, setRecord] = useState<Record<string, unknown> | null>(null); const [error, setError] = useState(""); const [query, setQuery] = useState(""); const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(10); const [sortBy, setSortBy] = useState("id"); const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc"); const [listLoading, setListLoading] = useState(false); const [roomTypes, setRoomTypes] = useState<Record<string, unknown>[]>([]); const [rooms, setRooms] = useState<Record<string, unknown>[]>([]);
  const items = listData.items;
  const [reservationType, setReservationType] = useState(""); const [arrival, setArrival] = useState(""); const [departure, setDeparture] = useState("");
  const columns = selected ? listColumns[selected.endpoint] ?? [] : [];
  const effectiveSortBy = columns.includes(sortBy) ? sortBy : "id";
  useEffect(() => { if (isLogout) { localStorage.removeItem("token"); localStorage.removeItem("guest"); sessionStorage.removeItem("token"); sessionStorage.removeItem("guest"); navigate("/login"); } }, [isLogout, navigate]);
  useEffect(() => {
    if (!selected || isNewBooking || isNewReview || creating || id || isLogout) return;
    let active = true;
    const guestId = key === "foglalasaim" ? readGuestId() : null;
    if (key === "foglalasaim" && guestId === null) { navigate("/login"); return; }
    setError("");
    setListLoading(true);
    api.get(`/api/${selected.endpoint}`, { params: { page, pageSize, sortBy: effectiveSortBy, sortDirection, search: query.trim() || undefined, guestId: key === "foglalasaim" ? guestId : undefined } })
      .then(response => { if (!active) return; const result = response.data as PagedResult<Record<string, unknown>>; setListData(result); if (result.page !== page) setPage(result.page); })
      .catch(() => { if (active) setError("Az adatok betöltése nem sikerült. Ellenőrizze, hogy az API elérhető-e."); })
      .finally(() => { if (active) setListLoading(false); });
    return () => { active = false; };
  }, [selected?.endpoint, key, isNewBooking, isNewReview, creating, id, isLogout, page, pageSize, effectiveSortBy, sortDirection, query, navigate]);
  useEffect(() => { if (selected && id && !isNewReview) api.get(`/api/${selected.endpoint}/${id}`).then(r => setRecord(r.data)).catch(() => setError("A keresett elem nem található.")); }, [selected?.endpoint, id]);
  useEffect(() => { if (isNewBooking) { const params = { page: 1, pageSize: 100, sortBy: "name", sortDirection: "asc" }; Promise.all([api.get("/api/room-types", { params }), api.get("/api/rooms", { params: { ...params, sortBy: "number" } })]).then(([types, availableRooms]) => { setRoomTypes(types.data.items); setRooms(availableRooms.data.items); }).catch(() => setError("A szobatípusok betöltése nem sikerült.")); } }, [isNewBooking]);
  if (isStats) return <main className="page"><h1>Kimutatások</h1><p>A statisztikák megjelenítéséhez az API-nak statisztikai végpontot kell biztosítania.</p></main>;
  if (!selected) return <main className="page"><h1>Az oldal nem található</h1></main>;
  const formFields = isNewBooking ? guestBookingFields : isNewReview ? fields.reviews : fields[selected.endpoint];
  const chosenType = roomTypes.find(type => String(type.id) === reservationType);
  const stayNights = arrival && departure ? Math.round((new Date(`${departure}T00:00:00`).getTime() - new Date(`${arrival}T00:00:00`).getTime()) / 86400000) : 0;
  const price = chosenType && stayNights > 0 && Number.isFinite(Number(chosenType.pricePerNight)) ? Number(chosenType.pricePerNight) * stayNights : null;
  async function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!selected) return; const values = Object.fromEntries(new FormData(event.currentTarget)); const data: Record<string, unknown> = { ...values }; for (const k of Object.keys(data)) { if (["guestId","roomId","numberOfGuests","bookingId","rating","capacity","pricePerNight","number","floor","roomTypeId"].includes(k)) data[k] = Number(data[k]); if (k === "isActive") data[k] = data[k] === "on"; }
    if (isNewBooking) {
      const savedGuest = localStorage.getItem("guest") ?? sessionStorage.getItem("guest");
      const guestId = savedGuest ? Number((JSON.parse(savedGuest) as { id?: number }).id) : NaN;
      const selectedType = Number(values.roomTypeId);
      const selectedRoomType = roomTypes.find(item => Number(item.id) === selectedType);
      const room = rooms.find(item => item.roomType === selectedRoomType?.name && item.isActive === true);
      if (!Number.isFinite(guestId) || !room) { setError("A foglaláshoz szükséges vendég vagy aktív szoba nem található."); return; }
      data.guestId = guestId; data.roomId = room.id; data.status = "Függő"; delete data.roomTypeId;
    }
    try { if (isNewReview) data.bookingId = Number(id); const edit = Boolean(id && record); if (edit) data.id = Number(id); await api.request({ method: edit ? "put" : "post", url: edit ? `/api/${selected.endpoint}/${id}` : `/api/${selected.endpoint}`, data }); navigate(`/${key}`); } catch { setError("A mentés nem sikerült. Ellenőrizze a megadott adatokat."); } }
  async function remove() { if (!selected || !id) return; try { await api.delete(`/api/${selected.endpoint}/${id}`); navigate(`/${key}`); } catch { setError("A törlés nem sikerült. Lehet, hogy az elem használatban van."); } }
  function chooseSort(field: string) { if (effectiveSortBy === field) setSortDirection(current => current === "asc" ? "desc" : "asc"); else { setSortBy(field); setSortDirection("asc"); } setPage(1); }
  const totalPages = Math.max(listData.totalPages, 1);
  if (isNewBooking) return <main className="reservation-page">
    <div className="reservation-intro"><span className="eyebrow">Pihenés, ahogy megálmodta</span><h1>Új foglalás</h1><p>Válassza ki a szobatípust és az időpontot. A foglalás végösszege azonnal frissül.</p></div>
    <div className="reservation-layout"><form className="reservation-form" onSubmit={submit}>
      <section className="reservation-section"><span className="section-number">01</span><div className="section-content"><h2>Szállás kiválasztása</h2><p>Válassza ki az Önnek megfelelő szobatípust.</p><label htmlFor="reservation-room-type">Szobatípus</label><select id="reservation-room-type" name="roomTypeId" required value={reservationType} onChange={event => setReservationType(event.target.value)}><option value="">Válasszon szobatípust</option>{roomTypes.map(type => <option key={String(type.id)} value={String(type.id)}>{String(type.name)} · {Number(type.pricePerNight).toLocaleString("hu-HU")} Ft / éj · {String(type.capacity)} fő</option>)}</select>{chosenType && <div className="type-hint"><span>{String(chosenType.description || "Kényelmes szállás pihenéshez és feltöltődéshez.")}</span><b>{Number(chosenType.pricePerNight).toLocaleString("hu-HU")} Ft <small>/ éj</small></b></div>}</div></section>
      <section className="reservation-section"><span className="section-number">02</span><div className="section-content"><h2>Tartózkodás időpontja</h2><p>Adja meg az érkezés és távozás napját.</p><div className="date-fields"><label>Érkezés<input type="date" name="checkIn" required value={arrival} onChange={event => setArrival(event.target.value)} min={new Date().toISOString().slice(0,10)} /></label><label>Távozás<input type="date" name="checkOut" required value={departure} onChange={event => setDeparture(event.target.value)} min={arrival || new Date().toISOString().slice(0,10)} /></label></div></div></section>
      <section className="reservation-section"><span className="section-number">03</span><div className="section-content"><h2>Vendégek</h2><p>Hányan érkeznek?</p><label htmlFor="reservation-guests">Vendégek száma</label><input id="reservation-guests" type="number" name="numberOfGuests" min="1" max={Number(chosenType?.capacity) || 10} defaultValue="1" required /></div></section>
      {error && <p role="alert" className="notice">{error}</p>}<button type="submit" className="reservation-submit">Foglalás elküldése <span>→</span></button>
    </form><aside className="price-card"><span className="price-kicker">Foglalás összesítése</span><h2>Az Ön tartózkodása</h2><div className="price-summary-row"><span>Szobatípus</span><b>{chosenType ? String(chosenType.name) : "--"}</b></div><div className="price-summary-row"><span>Időtartam</span><b>{stayNights > 0 ? `${stayNights} éjszaka` : "--"}</b></div><div className="price-summary-row"><span>Éjszakánként</span><b>{chosenType ? `${Number(chosenType.pricePerNight).toLocaleString("hu-HU")} Ft` : "--"}</b></div><div className="price-total"><span>Várható végösszeg</span><strong>{price === null ? "--" : `${price.toLocaleString("hu-HU")} Ft`}</strong></div><p>A végleges ár a foglalás rögzítésekor kerül megerősítésre.</p></aside></div>
  </main>;
  return <main className="page"><div className="page-heading"><div><p className="eyebrow">Panzió adminisztráció</p><h1>{isNewBooking ? "Új foglalás" : isNewReview ? "Vélemény írása" : id ? `${selected.title} · ${id}` : selected.title}</h1></div></div>
    {error && <p role="alert" className="notice">{error}</p>}
    {record && id && <section className="detail-card"><div><b>Azonosító</b><span>#{id}</span></div>{Object.entries(record).filter(([k])=>k!=="id").map(([k,v])=><div key={k}><b>{labels[k] ?? k}</b><span>{String(v ?? "—")}</span></div>)}<div className="actions"><button type="button" onClick={remove}>Törlés</button>{key === "foglalasaim" && <Link to={`/ujvelemeny/${id}`}>Értékelem a foglalást</Link>}</div></section>}
    {(isNewBooking || isNewReview || creating || (id && record)) && (
      <form className="editor" onSubmit={submit}>
        <h2>{id ? "Adatok módosítása" : "Adatok megadása"}</h2>
        {formFields.map(field => <label key={field}>{labels[field]}
          {field === "roomTypeId" && isNewBooking ? <select name={field} required defaultValue=""><option value="" disabled>Válasszon szobatípust</option>{roomTypes.map(type => <option key={String(type.id)} value={String(type.id)}>{String(type.name)} · {String(type.pricePerNight)} Ft / éj · {String(type.capacity)} fő</option>)}</select>
          : field === "status" ? <select name={field} defaultValue={String(record?.[field] ?? "Függő")}><option>Függő</option><option>Megerősített</option><option>Bejelentkezett</option><option>Kijelentkezett</option><option>Lemondott</option></select>
            : field === "isActive" ? <input type="checkbox" name={field} defaultChecked={Boolean(record?.[field])} />
            : <input name={field} defaultValue={field === "checkIn" || field === "checkOut" ? String(record?.[field] ?? "").slice(0, 10) : String(record?.[field] ?? "")} type={field === "checkIn" || field === "checkOut" ? "date" : field === "password" ? "password" : ["pricePerNight", "rating", "number", "floor", "capacity", "roomId", "guestId", "roomTypeId", "numberOfGuests", "bookingId"].includes(field) ? "number" : "text"} required={field !== "comment" && field !== "phone" && !(field === "password" && Boolean(id))} min={field === "rating" ? 1 : undefined} max={field === "rating" ? 5 : undefined} />}
        </label>)}
        <button type="submit">Mentés</button>
      </form>
    )}
    {!isNewBooking && !isNewReview && !id && <>
      <div className="toolbar list-toolbar">
        <input aria-label="Keresés a listában" placeholder="Keresés…" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} />
        <label>Rendezés mező
          <select value={effectiveSortBy} onChange={event => { setSortBy(event.target.value); setPage(1); }}>
            {columns.map(column => <option key={column} value={column}>{labels[column] ?? column}</option>)}
          </select>
        </label>
        <label>Rendezés iránya
          <select value={sortDirection} onChange={event => { setSortDirection(event.target.value as "asc" | "desc"); setPage(1); }}>
            <option value="asc">Növekvő</option>
            <option value="desc">Csökkenő</option>
          </select>
        </label>
        {["szobatipusok", "szobak", "vendegek", "foglalasok"].includes(key) && <Link className="primary-link" to={`/${key}/uj`}>+ Új hozzáadása</Link>}
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr>{columns.map(column => <th key={column} aria-sort={effectiveSortBy === column ? (sortDirection === "asc" ? "ascending" : "descending") : "none"}>
            <button type="button" className="sort-button" onClick={() => chooseSort(column)}>{labels[column] ?? column}{effectiveSortBy === column ? (sortDirection === "asc" ? " ▲" : " ▼") : ""}</button>
          </th>)}</tr></thead>
          <tbody>
            {listLoading ? <tr><td colSpan={columns.length} className="table-empty">Betöltés…</td></tr>
              : items.length === 0 ? <tr><td colSpan={columns.length} className="table-empty">Nincs megjeleníthető találat.</td></tr>
                : items.map(item => <tr key={String(item.id)}>{columns.map(column => <td key={column}>
                  {column === "id" ? <span className="table-actions"><Link to={`/${key}/${item.id}`}>#{String(item.id)}</Link>{key === "foglalasaim" && <Link className="subtle-link" to={`/ujvelemeny/${item.id}`}>Véleményt írok</Link>}</span> : displayCell(item[column], column)}
                </td>)}</tr>)}
          </tbody>
        </table>
      </div>
      <div className="pagination-bar">
        <span>{listData.totalCount} találat · {listData.page} / {totalPages}. oldal</span>
        <label>Elemek oldalanként
          <select value={pageSize} onChange={event => { setPageSize(Number(event.target.value)); setPage(1); }}>
            {pageSizes.map(size => <option key={size} value={size}>{size}</option>)}
          </select>
        </label>
        <div className="pagination-actions">
          <button type="button" disabled={listData.page <= 1 || listLoading} onClick={() => setPage(current => Math.max(1, current - 1))}>Előző</button>
          <button type="button" disabled={listData.page >= listData.totalPages || listLoading} onClick={() => setPage(current => current + 1)}>Következő</button>
        </div>
      </div>
    </>}
  </main>;
}
