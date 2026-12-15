import { useEffect, useState, type FormEvent } from "react";
import { Activity, BedDouble, CalendarRange, ChartNoAxesCombined, CircleHelp, Star, Users, Wallet } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "~/lib/api";

type StatisticsDashboard = {
  from: string;
  to: string;
  summary: {
    bookingCount: number;
    bookingValue: number;
    occupancyRate: number;
    occupiedRoomNights: number;
    availableRoomNights: number;
    averageRating: number | null;
    reviewCount: number;
  };
  occupancyByRoomType: {
    roomTypeId: number;
    roomTypeName: string;
    roomCount: number;
    occupiedRoomNights: number;
    availableRoomNights: number;
    occupancyRate: number;
  }[];
  revenueByMonth: { periodStart: string; revenue: number; bookingCount: number }[];
  roomRatings: {
    roomId: number;
    roomNumber: number;
    roomTypeName: string;
    averageRating: number | null;
    reviewCount: number;
  }[];
  topGuests: { guestId: number; guestName: string; bookingCount: number; bookingValue: number }[];
};

type DateRange = { from: string; to: string };

function localDateValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function initialDateRange(): DateRange {
  const today = new Date();
  const from = new Date(today.getFullYear(), today.getMonth() - 11, 1);
  return { from: localDateValue(from), to: localDateValue(today) };
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("hu-HU", { style: "currency", currency: "HUF", maximumFractionDigits: 0 }).format(value);
}

function formatCompactCurrency(value: number) {
  return new Intl.NumberFormat("hu-HU", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("hu-HU", { year: "numeric", month: "long", day: "numeric" });
}

function formatMonth(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("hu-HU", { year: "2-digit", month: "short" });
}

function apiError(error: unknown) {
  const data = (error as { response?: { data?: { detail?: string; title?: string } } })?.response?.data;
  return data?.detail ?? data?.title ?? "A kimutatások betöltése nem sikerült. Ellenőrizze, hogy az API elérhető-e.";
}

function DatePresetButton({ label, onClick }: { label: string; onClick: () => void }) {
  return <button className="stats-preset" type="button" onClick={onClick}>{label}</button>;
}

export default function StatisticsPage() {
  const [appliedRange, setAppliedRange] = useState<DateRange>(initialDateRange);
  const [from, setFrom] = useState(appliedRange.from);
  const [to, setTo] = useState(appliedRange.to);
  const [dashboard, setDashboard] = useState<StatisticsDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api.get<StatisticsDashboard>("/api/statistics/dashboard", { params: appliedRange })
      .then(response => { if (active) setDashboard(response.data); })
      .catch(reason => { if (active) setError(apiError(reason)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [appliedRange]);

  function applyRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!from || !to || from > to) {
      setError("A kezdődátum legyen a záródátummal azonos vagy annál korábbi.");
      return;
    }
    setAppliedRange({ from, to });
  }

  function applyPreset(months: number | "year") {
    const today = new Date();
    const start = months === "year"
      ? new Date(today.getFullYear(), 0, 1)
      : new Date(today.getFullYear(), today.getMonth() - months + 1, 1);
    const range = { from: localDateValue(start), to: localDateValue(today) };
    setFrom(range.from);
    setTo(range.to);
    setAppliedRange(range);
  }

  const rangeLabel = dashboard ? `${formatDate(dashboard.from)} – ${formatDate(dashboard.to)}` : "Az elmúlt 12 hónap";
  const chartData = dashboard?.revenueByMonth.map(period => ({ ...period, label: formatMonth(period.periodStart) })) ?? [];

  return <main className="stats-dashboard" aria-busy={loading}>
    <section className="stats-hero">
      <div className="stats-hero-copy">
        <p className="stats-eyebrow"><Activity size={15} aria-hidden="true" /> Üzemeltetői áttekintés</p>
        <h1>Kimutatások</h1>
        <p>Lássa egy helyen a panzió foglaltságát, bevételeit és vendégélményét.</p>
      </div>
      <div className="stats-hero-meta">
        <span className="stats-live"><i /> Friss adatok</span>
        <span><CalendarRange size={16} aria-hidden="true" /> {rangeLabel}</span>
      </div>
      <div className="stats-hero-orb stats-hero-orb-one" />
      <div className="stats-hero-orb stats-hero-orb-two" />
    </section>

    <form className="stats-filter-card" onSubmit={applyRange}>
      <div className="stats-filter-heading">
        <div>
          <span className="stats-section-kicker">Időszak</span>
          <h2>Válasszon dátumtartományt</h2>
        </div>
        <div className="stats-presets" aria-label="Gyors időszakválasztó">
          <DatePresetButton label="3 hónap" onClick={() => applyPreset(3)} />
          <DatePresetButton label="6 hónap" onClick={() => applyPreset(6)} />
          <DatePresetButton label="12 hónap" onClick={() => applyPreset(12)} />
          <DatePresetButton label="Idén" onClick={() => applyPreset("year")} />
        </div>
      </div>
      <div className="stats-filter-controls">
        <label>Kezdő dátum<input type="date" value={from} onChange={event => setFrom(event.target.value)} required /></label>
        <span className="stats-date-separator" aria-hidden="true">—</span>
        <label>Záró dátum<input type="date" value={to} onChange={event => setTo(event.target.value)} required /></label>
        <button className="stats-apply" type="submit"><ChartNoAxesCombined size={17} aria-hidden="true" /> Kimutatás frissítése</button>
      </div>
      <p className="stats-filter-note"><CircleHelp size={14} aria-hidden="true" /> A nem lemondott foglalások teljes ára az érkezési hónapban jelenik meg; a foglaltság csak az aktív szobákkal számol.</p>
    </form>

    {error && <div className="stats-error" role="alert">{error}</div>}
    {loading && !dashboard && <div className="stats-loading"><span /> Kimutatások betöltése…</div>}

    {dashboard && <div className={`stats-content${loading ? " is-refreshing" : ""}`}>
      <section className="stats-kpis" aria-label="Összesített mutatók">
        <article className="stats-kpi stats-kpi-revenue">
          <div className="stats-kpi-icon"><Wallet size={19} aria-hidden="true" /></div>
          <p>Várható bevétel</p>
          <strong>{formatCurrency(dashboard.summary.bookingValue)}</strong>
          <span>{dashboard.summary.bookingCount} nem lemondott foglalás</span>
        </article>
        <article className="stats-kpi">
          <div className="stats-kpi-icon"><BedDouble size={19} aria-hidden="true" /></div>
          <p>Átlagos foglaltság</p>
          <strong>{dashboard.summary.occupancyRate.toFixed(1)}<small>%</small></strong>
          <span>{dashboard.summary.occupiedRoomNights} foglalt / {dashboard.summary.availableRoomNights} elérhető szobaéj</span>
        </article>
        <article className="stats-kpi">
          <div className="stats-kpi-icon"><Star size={19} aria-hidden="true" /></div>
          <p>Vendégértékelés</p>
          <strong>{dashboard.summary.averageRating === null ? "—" : dashboard.summary.averageRating.toFixed(1)}<small>{dashboard.summary.averageRating === null ? "" : "/5"}</small></strong>
          <span>{dashboard.summary.reviewCount} értékelés ebben az időszakban</span>
        </article>
        <article className="stats-kpi">
          <div className="stats-kpi-icon"><Users size={19} aria-hidden="true" /></div>
          <p>Foglalások</p>
          <strong>{dashboard.summary.bookingCount}</strong>
          <span>Érkezés dátuma alapján</span>
        </article>
      </section>

      <div className="stats-main-grid">
        <section className="stats-card stats-revenue-card">
          <div className="stats-card-heading">
            <div><span className="stats-section-kicker">Bevétel</span><h2>Havi bevétel</h2></div>
            <span className="stats-card-badge">{dashboard.revenueByMonth.length} hónap</span>
          </div>
          <p className="stats-card-description">Nem lemondott foglalások teljes ára, az érkezés dátuma szerint csoportosítva.</p>
          {chartData.length > 0 ? <div className="stats-chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
                <defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#b88b4b" stopOpacity={0.28} /><stop offset="100%" stopColor="#b88b4b" stopOpacity={0.015} /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="#e9ede7" strokeDasharray="4 6" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#879188", fontSize: 11 }} dy={10} minTickGap={18} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: "#879188", fontSize: 11 }} tickFormatter={value => `${formatCompactCurrency(Number(value))} Ft`} width={66} />
                <Tooltip
                  formatter={value => [formatCurrency(Number(value ?? 0)), "Bevétel"]}
                  labelFormatter={label => String(label)}
                  contentStyle={{ border: "1px solid #e3e8e1", borderRadius: 12, boxShadow: "0 12px 30px #172f2418", padding: "10px 13px" }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#a87936" strokeWidth={3} fill="url(#revenueFill)" activeDot={{ r: 5, strokeWidth: 0, fill: "#a87936" }} />
              </AreaChart>
            </ResponsiveContainer>
          </div> : <div className="stats-empty">Nincs bevételi adat a kiválasztott időszakban.</div>}
        </section>

        <section className="stats-card stats-occupancy-card">
          <div className="stats-card-heading">
            <div><span className="stats-section-kicker">Kapacitás</span><h2>Foglaltság szobatípusonként</h2></div>
            <BedDouble size={20} className="stats-heading-icon" aria-hidden="true" />
          </div>
          <p className="stats-card-description">Foglalt szobaéj az elérhető szobaéjek arányában.</p>
          <div className="stats-occupancy-list">
            {dashboard.occupancyByRoomType.map(item => <article className="stats-occupancy-item" key={item.roomTypeId}>
              <div className="stats-occupancy-title"><div><strong>{item.roomTypeName}</strong><span>{item.roomCount} {item.roomCount === 1 ? "szoba" : "szoba"}</span></div><b>{item.occupancyRate.toFixed(1)}%</b></div>
              <div className="stats-progress"><span style={{ width: `${Math.min(100, Math.max(0, item.occupancyRate))}%` }} /></div>
              <small>{item.occupiedRoomNights} / {item.availableRoomNights} szobaéj</small>
            </article>)}
            {dashboard.occupancyByRoomType.length === 0 && <div className="stats-empty">Még nincs rögzített szobatípus.</div>}
          </div>
        </section>
      </div>

      <div className="stats-lower-grid">
        <section className="stats-card">
          <div className="stats-card-heading">
            <div><span className="stats-section-kicker">Értékelések</span><h2>Átlagpontszám szobánként</h2></div>
            <Star size={20} className="stats-heading-icon stats-star-icon" aria-hidden="true" />
          </div>
          <p className="stats-card-description">Az időszakban rögzített vendégértékelések átlaga.</p>
          <div className="stats-room-rating-list">
            {dashboard.roomRatings.map(room => <article className="stats-room-rating" key={room.roomId}>
              <div className="stats-room-number">{room.roomNumber}</div>
              <div className="stats-room-rating-info">
                <div className="stats-room-title"><strong>{room.roomTypeName}</strong><span>{room.reviewCount} értékelés</span></div>
                {room.averageRating === null ? <span className="stats-no-rating">Még nincs értékelés</span> : <>
                  <div className="stats-rating-track"><span style={{ width: `${Math.min(100, Math.max(0, room.averageRating / 5 * 100))}%` }} /></div>
                  <div className="stats-stars" aria-label={`${room.averageRating.toFixed(1)} az 5-ből`}>★★★★★ <b>{room.averageRating.toFixed(1)}</b></div>
                </>}
              </div>
            </article>)}
            {dashboard.roomRatings.length === 0 && <div className="stats-empty">Még nincs rögzített szoba.</div>}
          </div>
        </section>

        <section className="stats-card">
          <div className="stats-card-heading">
            <div><span className="stats-section-kicker">Vendégek</span><h2>Legtöbb foglalás</h2></div>
            <Users size={20} className="stats-heading-icon" aria-hidden="true" />
          </div>
          <p className="stats-card-description">A nem lemondott foglalások száma szerint rangsorolva.</p>
          <div className="stats-guest-list">
            {dashboard.topGuests.map((guest, index) => <article className="stats-guest-row" key={guest.guestId}>
              <span className={`stats-rank${index === 0 ? " is-first" : ""}`}>{String(index + 1).padStart(2, "0")}</span>
              <div className="stats-guest-info"><strong>{guest.guestName}</strong><span>{guest.bookingCount} {guest.bookingCount === 1 ? "foglalás" : "foglalás"}</span></div>
              <b className="stats-guest-value">{formatCurrency(guest.bookingValue)}</b>
            </article>)}
            {dashboard.topGuests.length === 0 && <div className="stats-empty">Nincs foglalás ebben az időszakban.</div>}
          </div>
        </section>
      </div>

      <footer className="stats-footnote">Az összesítő a {formatDate(dashboard.from)} és {formatDate(dashboard.to)} közötti időszak adatait mutatja. A vendégenkénti rangsor a vendég törlése után névtelenül maradó foglalásokat nem tartalmazza.</footer>
    </div>}
  </main>;
}
