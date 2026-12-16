import { useEffect, useState, type FormEvent } from "react"
import { startOfToday } from "date-fns"
import { Link, useNavigate } from "react-router"
import { ArrowLeft, CalendarDays, Users, Wallet } from "lucide-react"
import DateField, { fromISO } from "~/components/DateField"
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert"
import { Button } from "~/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { Input } from "~/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { api } from "~/lib/api"
import { getApiErrorMessage, readGuestId } from "~/lib/resources"

type RoomType = {
  id: number
  name: string
  description?: string | null
  capacity: number
  pricePerNight: number
}

type Room = {
  id: number
  roomType: string
  isActive: boolean
}

function formatCurrency(value: number) {
  return `${value.toLocaleString("hu-HU")} Ft`
}

export default function NewBookingPage() {
  const navigate = useNavigate()
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [selectedTypeId, setSelectedTypeId] = useState("")
  const [arrival, setArrival] = useState("")
  const [departure, setDeparture] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true
    const listParams = {
      page: 1,
      pageSize: 100,
      sortBy: "name",
      sortDirection: "asc",
    }

    Promise.all([
      api.get("/api/room-types", { params: listParams }),
      api.get("/api/rooms", { params: { ...listParams, sortBy: "number" } }),
    ])
      .then(([typeResponse, roomResponse]) => {
        if (!active) return
        setRoomTypes(typeResponse.data.items as RoomType[])
        setRooms(roomResponse.data.items as Room[])
      })
      .catch(() => {
        if (active) setError("A szobatípusok betöltése nem sikerült.")
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const selectedType = roomTypes.find(
    (type) => String(type.id) === selectedTypeId
  )
  const nights =
    arrival && departure
      ? Math.round(
          (new Date(`${departure}T00:00:00`).getTime() -
            new Date(`${arrival}T00:00:00`).getTime()) /
            86_400_000
        )
      : 0
  const estimatedTotal =
    selectedType && nights > 0 ? selectedType.pricePerNight * nights : null
  const latestArrivalDate = fromISO(arrival)
  const departureMinDate = latestArrivalDate
    ? new Date(latestArrivalDate.getTime() + 86_400_000)
    : startOfToday()

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedType) {
      setError("Válasszon szobatípust a foglaláshoz.")
      return
    }

    const formData = new FormData(event.currentTarget)
    const currentGuestId = readGuestId()
    const checkIn = String(formData.get("checkIn") ?? "")
    const checkOut = String(formData.get("checkOut") ?? "")
    const numberOfGuests = Number(formData.get("numberOfGuests"))
    const room = rooms.find(
      (candidate) =>
        candidate.roomType === selectedType.name && candidate.isActive
    )

    if (!checkIn || !checkOut || checkOut <= checkIn) {
      setError("A távozás napja legalább egy nappal az érkezés után legyen.")
      return
    }

    if (
      !Number.isInteger(numberOfGuests) ||
      numberOfGuests < 1 ||
      numberOfGuests > selectedType.capacity
    ) {
      setError(`A vendégek száma 1 és ${selectedType.capacity} között lehet.`)
      return
    }

    if (currentGuestId === null || !room) {
      setError("A foglaláshoz szükséges vendég vagy aktív szoba nem található.")
      return
    }

    setSaving(true)
    setError("")

    try {
      await api.post("/api/bookings", {
        guestId: currentGuestId,
        roomId: room.id,
        checkIn,
        checkOut,
        numberOfGuests,
        status: "Függő",
      })

      navigate("/foglalasaim")
    } catch (reason) {
      setError(
        getApiErrorMessage(
          reason,
          "A foglalás mentése nem sikerült. Ellenőrizze a megadott adatokat."
        )
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="space-y-3">
        <Button
          variant="ghost"
          className="-ml-3 w-fit"
          render={<Link to="/foglalasaim" />}
        >
          <ArrowLeft aria-hidden="true" />
          Vissza a foglalásaimhoz
        </Button>
        <div className="space-y-2">
          <p className="text-sm font-semibold tracking-[0.16em] text-primary uppercase">
            Pihenés, ahogy megálmodta
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Új foglalás
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Válasszon szobatípust és időpontot. A várható végösszeg a
            kiválasztás után azonnal frissül.
          </p>
        </div>
      </header>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Nem sikerült elkészíteni a foglalást</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <form className="grid gap-5" onSubmit={submitBooking}>
          <Card>
            <CardHeader>
              <CardTitle>Szállás kiválasztása</CardTitle>
              <CardDescription>
                Válassza ki az Önnek megfelelő szobatípust.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p role="status" className="text-sm text-muted-foreground">
                  Szobatípusok betöltése…
                </p>
              ) : roomTypes.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Jelenleg nincs foglalható szobatípus.
                </p>
              ) : (
                <>
                  <Select
                    name="roomTypeId"
                    required
                    value={selectedTypeId}
                    onValueChange={(value) => setSelectedTypeId(value ?? "")}
                  >
                    <SelectTrigger className="w-full" aria-label="Szobatípus">
                      <SelectValue placeholder="Válasszon szobatípust">
                        {(value) =>
                          roomTypes.find(
                            (type) => String(type.id) === String(value)
                          )?.name ?? "Válasszon szobatípust"
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {roomTypes.map((type) => (
                        <SelectItem key={type.id} value={String(type.id)}>
                          {type.name} · {formatCurrency(type.pricePerNight)} /
                          éj · {type.capacity} fő
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {selectedType && (
                    <div className="mt-4 flex flex-col gap-2 rounded-lg bg-muted/50 p-4 sm:flex-row sm:items-start sm:justify-between">
                      <p className="text-sm text-muted-foreground">
                        {selectedType.description ||
                          "Kényelmes szállás a pihenéshez."}
                      </p>
                      <p className="shrink-0 font-semibold">
                        {formatCurrency(selectedType.pricePerNight)}{" "}
                        <span className="font-normal text-muted-foreground">
                          / éj
                        </span>
                      </p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays
                  className="size-5 text-primary"
                  aria-hidden="true"
                />{" "}
                Tartózkodás időpontja
              </CardTitle>
              <CardDescription>
                Adja meg az érkezés és a távozás napját.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <DateField
                label="Érkezés"
                name="checkIn"
                value={arrival}
                minDate={startOfToday()}
                onChange={(value) => {
                  setArrival(value)
                  if (departure && value && departure <= value) setDeparture("")
                }}
              />
              <DateField
                label="Távozás"
                name="checkOut"
                value={departure}
                minDate={departureMinDate}
                onChange={setDeparture}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-5 text-primary" aria-hidden="true" />{" "}
                Vendégek
              </CardTitle>
              <CardDescription>Adja meg, hányan érkeznek.</CardDescription>
            </CardHeader>
            <CardContent className="max-w-sm">
              <label
                className="grid gap-2 text-sm font-medium"
                htmlFor="reservation-guests"
              >
                Vendégek száma
                <Input
                  id="reservation-guests"
                  type="number"
                  name="numberOfGuests"
                  min={1}
                  max={selectedType?.capacity ?? 10}
                  defaultValue={1}
                  required
                />
              </label>
            </CardContent>
          </Card>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={saving || loading || roomTypes.length === 0}
          >
            {saving ? "Foglalás küldése…" : "Foglalás elküldése"}
          </Button>
        </form>

        <Card className="lg:sticky lg:top-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="size-5 text-primary" aria-hidden="true" />{" "}
              Foglalás összesítése
            </CardTitle>
            <CardDescription>
              Az előzetes ár a megadott éjszakák száma alapján készül.
            </CardDescription>
          </CardHeader>
          <CardContent className="gap-4">
            <SummaryRow
              label="Szobatípus"
              value={selectedType?.name ?? "Válasszon szobatípust"}
            />
            <SummaryRow
              label="Időtartam"
              value={nights > 0 ? `${nights} éjszaka` : "Adja meg a dátumokat"}
            />
            <SummaryRow
              label="Éjszakánként"
              value={
                selectedType ? formatCurrency(selectedType.pricePerNight) : "—"
              }
            />
            <div className="flex items-center justify-between border-t pt-4">
              <span className="font-medium">Várható végösszeg</span>
              <strong className="text-xl">
                {estimatedTotal === null ? "—" : formatCurrency(estimatedTotal)}
              </strong>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              A végleges ár a foglalás rögzítésekor kerül megerősítésre.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <strong className="text-right">{value}</strong>
    </div>
  )
}
