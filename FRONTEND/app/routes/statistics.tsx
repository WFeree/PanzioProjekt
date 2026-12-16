import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import {
  Activity,
  BedDouble,
  CalendarRange,
  ChartNoAxesCombined,
  CircleHelp,
  Star,
  Users,
  Wallet,
} from "lucide-react"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { Progress } from "~/components/ui/progress"
import { Skeleton } from "~/components/ui/skeleton"
import { api } from "~/lib/api"

type StatisticsDashboard = {
  from: string
  to: string
  summary: {
    bookingCount: number
    bookingValue: number
    occupancyRate: number
    occupiedRoomNights: number
    availableRoomNights: number
    averageRating: number | null
    reviewCount: number
  }
  occupancyByRoomType: {
    roomTypeId: number
    roomTypeName: string
    roomCount: number
    occupiedRoomNights: number
    availableRoomNights: number
    occupancyRate: number
  }[]
  revenueByMonth: {
    periodStart: string
    revenue: number
    bookingCount: number
  }[]
  roomRatings: {
    roomId: number
    roomNumber: number
    roomTypeName: string
    averageRating: number | null
    reviewCount: number
  }[]
  topGuests: {
    guestId: number
    guestName: string
    bookingCount: number
    bookingValue: number
  }[]
}

type DateRange = { from: string; to: string }

const quickRanges = [
  { label: "3 hónap", months: 3 },
  { label: "6 hónap", months: 6 },
  { label: "12 hónap", months: 12 },
] as const

function localDateValue(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

function initialDateRange(): DateRange {
  const today = new Date()
  const firstDay = new Date(today.getFullYear(), today.getMonth() - 11, 1)
  return { from: localDateValue(firstDay), to: localDateValue(today) }
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("hu-HU", {
    style: "currency",
    currency: "HUF",
    maximumFractionDigits: 0,
  }).format(value)
}

function formatCompactCurrency(value: number) {
  return new Intl.NumberFormat("hu-HU", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value)
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("hu-HU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

function formatMonth(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("hu-HU", {
    year: "2-digit",
    month: "short",
  })
}

function getApiErrorMessage(error: unknown) {
  const data = (
    error as {
      response?: { data?: { detail?: string; title?: string } }
    }
  )?.response?.data

  return (
    data?.detail ??
    data?.title ??
    "A kimutatások betöltése nem sikerült. Ellenőrizze, hogy az API elérhető-e."
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof Wallet
  label: string
  value: string
  detail: string
}) {
  return (
    <Card>
      <CardContent className="gap-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Icon className="size-5" aria-hidden="true" />
          </span>
        </div>
        <strong className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
          {value}
        </strong>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  )
}

export default function StatisticsPage() {
  const [appliedRange, setAppliedRange] = useState<DateRange>(initialDateRange)
  const [from, setFrom] = useState(appliedRange.from)
  const [to, setTo] = useState(appliedRange.to)
  const [dashboard, setDashboard] = useState<StatisticsDashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    setLoading(true)
    setError("")

    api
      .get<StatisticsDashboard>("/api/statistics/dashboard", {
        params: appliedRange,
      })
      .then((response) => {
        if (active) setDashboard(response.data)
      })
      .catch((reason) => {
        if (active) setError(getApiErrorMessage(reason))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [appliedRange])

  function applyRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!from || !to || from > to) {
      setError("A kezdődátum legyen a záródátummal azonos vagy annál korábbi.")
      return
    }

    setAppliedRange({ from, to })
  }

  function applyPreset(months: number | "year") {
    const today = new Date()
    const firstDay =
      months === "year"
        ? new Date(today.getFullYear(), 0, 1)
        : new Date(today.getFullYear(), today.getMonth() - months + 1, 1)
    const range = { from: localDateValue(firstDay), to: localDateValue(today) }

    setFrom(range.from)
    setTo(range.to)
    setAppliedRange(range)
  }

  const rangeLabel = dashboard
    ? `${formatDate(dashboard.from)} – ${formatDate(dashboard.to)}`
    : "Az elmúlt 12 hónap"
  const chartData =
    dashboard?.revenueByMonth.map((period) => ({
      ...period,
      label: formatMonth(period.periodStart),
    })) ?? []

  return (
    <main
      className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8"
      aria-busy={loading}
    >
      <section className="relative overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground shadow-lg sm:p-10">
        <div
          className="absolute -top-32 right-8 size-72 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="absolute -right-20 -bottom-64 size-96 rounded-full border border-white/10"
          aria-hidden="true"
        />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="flex items-center gap-2 text-sm font-medium text-primary-foreground/75">
              <Activity className="size-4" aria-hidden="true" />
              Üzemeltetői áttekintés
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Kimutatások
            </h1>
            <p className="text-primary-foreground/80">
              Lássa egy helyen a panzió foglaltságát, bevételeit és
              vendégélményét.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 text-sm sm:items-end">
            <Badge
              variant="secondary"
              className="border border-white/20 bg-white/10 text-primary-foreground"
            >
              <span
                className="mr-1.5 size-2 rounded-full bg-emerald-300"
                aria-hidden="true"
              />
              Friss adatok
            </Badge>
            <span className="flex items-center gap-2 text-primary-foreground/80">
              <CalendarRange className="size-4" aria-hidden="true" />
              {rangeLabel}
            </span>
          </div>
        </div>
      </section>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-1">
              <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
                Időszak
              </p>
              <CardTitle>Válasszon dátumtartományt</CardTitle>
              <CardDescription>
                A kimutatások a kiválasztott időszakra frissülnek.
              </CardDescription>
            </div>
            <div
              className="flex flex-wrap gap-2"
              aria-label="Gyors időszakválasztó"
            >
              {quickRanges.map((preset) => (
                <Button
                  key={preset.months}
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => applyPreset(preset.months)}
                >
                  {preset.label}
                </Button>
              ))}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => applyPreset("year")}
              >
                Idén
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <form
            className="grid gap-4 md:grid-cols-[1fr_auto_1fr_auto] md:items-end"
            onSubmit={applyRange}
          >
            <div className="grid gap-2">
              <Label htmlFor="statistics-from">Kezdő dátum</Label>
              <Input
                id="statistics-from"
                type="date"
                value={from}
                onChange={(event) => setFrom(event.target.value)}
                required
              />
            </div>
            <span
              className="hidden pb-2 text-muted-foreground md:block"
              aria-hidden="true"
            >
              —
            </span>
            <div className="grid gap-2">
              <Label htmlFor="statistics-to">Záró dátum</Label>
              <Input
                id="statistics-to"
                type="date"
                value={to}
                onChange={(event) => setTo(event.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={loading}>
              <ChartNoAxesCombined aria-hidden="true" />
              Kimutatás frissítése
            </Button>
          </form>

          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <CircleHelp className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            A nem lemondott foglalások teljes ára az érkezési hónapban jelenik
            meg; a foglaltság csak az aktív szobákkal számol.
          </p>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Nem sikerült betölteni a kimutatásokat</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading && !dashboard && <StatisticsSkeleton />}

      {dashboard && (
        <div
          className={`grid gap-6 transition-opacity ${loading ? "pointer-events-none opacity-60" : ""}`}
          aria-live="polite"
        >
          <section
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            aria-label="Összesített mutatók"
          >
            <StatCard
              icon={Wallet}
              label="Várható bevétel"
              value={formatCurrency(dashboard.summary.bookingValue)}
              detail={`${dashboard.summary.bookingCount} nem lemondott foglalás`}
            />
            <StatCard
              icon={BedDouble}
              label="Átlagos foglaltság"
              value={`${dashboard.summary.occupancyRate.toFixed(1)}%`}
              detail={`${dashboard.summary.occupiedRoomNights} foglalt / ${dashboard.summary.availableRoomNights} elérhető szobaéj`}
            />
            <StatCard
              icon={Star}
              label="Vendégértékelés"
              value={
                dashboard.summary.averageRating === null
                  ? "—"
                  : `${dashboard.summary.averageRating.toFixed(1)} / 5`
              }
              detail={`${dashboard.summary.reviewCount} értékelés ebben az időszakban`}
            />
            <StatCard
              icon={Users}
              label="Foglalások"
              value={String(dashboard.summary.bookingCount)}
              detail="Az érkezés dátuma alapján"
            />
          </section>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(20rem,0.9fr)]">
            <Card className="min-w-0">
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
                      Bevétel
                    </p>
                    <CardTitle>Havi bevétel</CardTitle>
                  </div>
                  <Badge variant="secondary">
                    {dashboard.revenueByMonth.length} hónap
                  </Badge>
                </div>
                <CardDescription>
                  Nem lemondott foglalások teljes ára, az érkezés dátuma szerint
                  csoportosítva.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {chartData.length > 0 ? (
                  <div
                    className="h-72 w-full"
                    role="img"
                    aria-label="Havi bevételi diagram"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={chartData}
                        margin={{ top: 12, right: 12, left: 0, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="revenueFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#b88b4b"
                              stopOpacity={0.28}
                            />
                            <stop
                              offset="100%"
                              stopColor="#b88b4b"
                              stopOpacity={0.015}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          vertical={false}
                          stroke="var(--border)"
                          strokeDasharray="4 6"
                        />
                        <XAxis
                          dataKey="label"
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fill: "var(--muted-foreground)",
                            fontSize: 11,
                          }}
                          dy={10}
                          minTickGap={18}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fill: "var(--muted-foreground)",
                            fontSize: 11,
                          }}
                          tickFormatter={(value) =>
                            `${formatCompactCurrency(Number(value))} Ft`
                          }
                          width={66}
                        />
                        <Tooltip
                          formatter={(value) => [
                            formatCurrency(Number(value ?? 0)),
                            "Bevétel",
                          ]}
                          labelFormatter={(label) => String(label)}
                          contentStyle={{
                            border: "1px solid var(--border)",
                            borderRadius: 12,
                            backgroundColor: "var(--popover)",
                            color: "var(--popover-foreground)",
                            boxShadow: "0 12px 30px rgb(23 47 36 / 10%)",
                            padding: "10px 13px",
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          stroke="#a87936"
                          strokeWidth={3}
                          fill="url(#revenueFill)"
                          activeDot={{ r: 5, strokeWidth: 0, fill: "#a87936" }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <EmptyState>
                    Nincs bevételi adat a kiválasztott időszakban.
                  </EmptyState>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <BedDouble
                    className="size-5 text-primary"
                    aria-hidden="true"
                  />
                  <CardTitle>Foglaltság szobatípusonként</CardTitle>
                </div>
                <CardDescription>
                  Foglalt szobaéj az elérhető szobaéjek arányában.
                </CardDescription>
              </CardHeader>
              <CardContent className="gap-5">
                {dashboard.occupancyByRoomType.length > 0 ? (
                  dashboard.occupancyByRoomType.map((item) => (
                    <div key={item.roomTypeId} className="grid gap-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {item.roomTypeName}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {item.roomCount}{" "}
                            {item.roomCount === 1 ? "szoba" : "szoba"}
                          </p>
                        </div>
                        <strong className="shrink-0 tabular-nums">
                          {item.occupancyRate.toFixed(1)}%
                        </strong>
                      </div>
                      <Progress
                        value={Math.min(100, Math.max(0, item.occupancyRate))}
                        aria-label={`${item.roomTypeName} foglaltsága`}
                      />
                      <p className="text-right text-xs text-muted-foreground">
                        {item.occupiedRoomNights} / {item.availableRoomNights}{" "}
                        szobaéj
                      </p>
                    </div>
                  ))
                ) : (
                  <EmptyState>Még nincs rögzített szobatípus.</EmptyState>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Star className="size-5 text-amber-600" aria-hidden="true" />
                  <CardTitle>Átlagpontszám szobánként</CardTitle>
                </div>
                <CardDescription>
                  Az időszakban rögzített vendégértékelések átlaga.
                </CardDescription>
              </CardHeader>
              <CardContent className="gap-1">
                {dashboard.roomRatings.length > 0 ? (
                  dashboard.roomRatings.map((room) => (
                    <div
                      key={room.roomId}
                      className="flex items-center gap-4 border-b py-3 last:border-0"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted font-semibold">
                        {room.roomNumber}
                      </span>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <strong className="truncate">
                            {room.roomTypeName}
                          </strong>
                          <span className="text-xs text-muted-foreground">
                            {room.reviewCount} értékelés
                          </span>
                        </div>
                        {room.averageRating === null ? (
                          <span className="text-sm text-muted-foreground">
                            Még nincs értékelés
                          </span>
                        ) : (
                          <div className="flex items-center gap-3">
                            <Progress
                              value={Math.min(
                                100,
                                Math.max(0, (room.averageRating / 5) * 100)
                              )}
                              aria-label={`${room.averageRating.toFixed(1)} az 5-ből`}
                            />
                            <span
                              className="shrink-0 text-sm font-semibold text-amber-700"
                              aria-label={`${room.averageRating.toFixed(1)} az 5-ből`}
                            >
                              ★★★★★{" "}
                              <span className="text-foreground">
                                {room.averageRating.toFixed(1)}
                              </span>
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState>Még nincs rögzített szoba.</EmptyState>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Users className="size-5 text-primary" aria-hidden="true" />
                  <CardTitle>Legtöbb foglalás</CardTitle>
                </div>
                <CardDescription>
                  A nem lemondott foglalások száma szerint rangsorolva.
                </CardDescription>
              </CardHeader>
              <CardContent className="gap-1">
                {dashboard.topGuests.length > 0 ? (
                  dashboard.topGuests.map((guest, index) => (
                    <div
                      key={guest.guestId}
                      className="flex items-center gap-3 border-b py-3 last:border-0"
                    >
                      <Badge
                        variant={index === 0 ? "default" : "secondary"}
                        className="grid size-9 shrink-0 place-items-center rounded-full p-0 tabular-nums"
                      >
                        {String(index + 1).padStart(2, "0")}
                      </Badge>
                      <div className="min-w-0 flex-1">
                        <strong className="block truncate">
                          {guest.guestName}
                        </strong>
                        <span className="text-sm text-muted-foreground">
                          {guest.bookingCount}{" "}
                          {guest.bookingCount === 1 ? "foglalás" : "foglalás"}
                        </span>
                      </div>
                      <strong className="shrink-0 text-sm tabular-nums">
                        {formatCurrency(guest.bookingValue)}
                      </strong>
                    </div>
                  ))
                ) : (
                  <EmptyState>Nincs foglalás ebben az időszakban.</EmptyState>
                )}
              </CardContent>
            </Card>
          </div>

          <footer className="rounded-lg bg-muted/50 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            Az összesítő a {formatDate(dashboard.from)} és{" "}
            {formatDate(dashboard.to)} közötti időszak adatait mutatja. A
            vendégenkénti rangsor a vendég törlése után névtelenül maradó
            foglalásokat nem tartalmazza.
          </footer>
        </div>
      )}
    </main>
  )
}

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-28 place-items-center rounded-lg border border-dashed bg-muted/20 p-5 text-center text-sm text-muted-foreground">
      {children}
    </div>
  )
}

function StatisticsSkeleton() {
  return (
    <div
      className="grid gap-6"
      role="status"
      aria-label="Kimutatások betöltése"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-36 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  )
}
