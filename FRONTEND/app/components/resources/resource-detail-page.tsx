import { useEffect, useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router"
import { ArrowLeft, CalendarDays, Trash2 } from "lucide-react"
import { api } from "~/lib/api"
import {
  availableBookingStatuses,
  bookingStatusHelp,
  canCancelBooking,
  cancellationDeadline,
  displayCell,
  fieldLabels,
  formFieldType,
  getApiErrorMessage,
  readGuestId,
  readIsAdmin,
  resources,
  type ResourceKey,
} from "~/lib/resources"
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { Textarea } from "~/components/ui/textarea"

type ResourceDetailPageProps = {
  resource: ResourceKey
  id: string
  ownerView?: boolean
}

type ResourceRecord = Record<string, unknown>

const numericFields = new Set([
  "guestId",
  "roomId",
  "numberOfGuests",
  "bookingId",
  "rating",
  "capacity",
  "pricePerNight",
  "number",
  "floor",
  "roomTypeId",
])

export function ResourceDetailPage({
  resource,
  id,
  ownerView = false,
}: ResourceDetailPageProps) {
  const navigate = useNavigate()
  const definition = resources[resource]
  const isCreating = id === "uj"
  const isBooking = resource === "bookings"
  const [record, setRecord] = useState<ResourceRecord | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(!isCreating)
  const [saving, setSaving] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [guestId, setGuestId] = useState<number | null>(null)
  const [statusDraft, setStatusDraft] = useState("")
  const [statusMessage, setStatusMessage] = useState("")

  useEffect(() => {
    setIsAdmin(readIsAdmin())
    setGuestId(readGuestId())
  }, [])

  useEffect(() => {
    if (isCreating) return

    let active = true
    setLoading(true)
    setError("")

    api
      .get<ResourceRecord>(`/api/${definition.endpoint}/${id}`)
      .then((response) => {
        if (!active) return
        setRecord(response.data)
        setStatusDraft(String(response.data.status ?? ""))
      })
      .catch(() => {
        if (active) setError("A keresett elem nem található.")
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [definition.endpoint, id, isCreating])

  const isOwner = guestId !== null && Number(record?.guestId) === guestId
  const currentStatus = String(record?.status ?? "")
  const cancelAllowed = canCancelBooking(record?.checkIn)
  const deadline = cancellationDeadline(record?.checkIn)
  const allowedStatuses =
    isBooking && record
      ? availableBookingStatuses(
          currentStatus,
          record.checkIn,
          isAdmin,
          isOwner
        )
      : []
  const createTitles: Record<ResourceKey, string> = {
    bookings: "Új foglalás",
    reviews: "Új vélemény",
    guests: "Új vendég",
    "room-types": "Új szobatípus",
    rooms: "Új szoba",
  }
  const detailTitles: Record<ResourceKey, string> = {
    bookings: "Foglalás",
    reviews: "Vélemény",
    guests: "Vendég",
    "room-types": "Szobatípus",
    rooms: "Szoba",
  }
  const pageTitle = isCreating
    ? createTitles[resource]
    : `${detailTitles[resource]} · ${id}`

  async function saveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const values: Record<string, unknown> = Object.fromEntries(
      formData.entries()
    )

    for (const field of Object.keys(values)) {
      if (numericFields.has(field)) values[field] = Number(values[field])
      if (field === "isActive") values[field] = values[field] === "on"
    }

    if (resource === "rooms") values.isActive = formData.has("isActive")

    if (resource === "bookings") {
      const ownerId = Number(values.guestId)
      if (!Number.isInteger(ownerId) || ownerId < 1) {
        setError("A foglaló vendég azonosítóját meg kell adni.")
        return
      }
      values.guestId = ownerId
      if (isCreating) values.status = "Függő"
    }

    if (resource === "room-types") {
      const capacity = Number(values.capacity)
      if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10) {
        setError("A férőhelynek 1 és 10 között kell lennie.")
        return
      }
    }

    setSaving(true)
    setError("")

    try {
      const isEditing = !isCreating && record !== null
      const url = isEditing
        ? `/api/${definition.endpoint}/${id}`
        : `/api/${definition.endpoint}`

      if (isEditing) values.id = Number(id)

      await api.request({
        method: isEditing ? "put" : "post",
        url,
        data: values,
      })

      navigate(`/${definition.path}`)
    } catch (reason) {
      setError(
        getApiErrorMessage(
          reason,
          "A mentés nem sikerült. Ellenőrizze a megadott adatokat."
        )
      )
    } finally {
      setSaving(false)
    }
  }

  async function deleteRecord() {
    if (isCreating) return

    try {
      await api.delete(`/api/${definition.endpoint}/${id}`)
      navigate(`/${definition.path}`)
    } catch {
      setError("A törlés nem sikerült. Lehet, hogy az elem használatban van.")
    }
  }

  async function updateBookingStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!record || isCreating) return

    const nextStatus = statusDraft
    setError("")
    setStatusMessage("")

    try {
      await api.patch(`/api/bookings/${id}/status`, { status: nextStatus })
      setRecord((current) =>
        current ? { ...current, status: nextStatus } : current
      )
      setStatusDraft(nextStatus)
      setStatusMessage("A foglalás állapotát frissítettük.")
    } catch (reason) {
      setError(
        getApiErrorMessage(reason, "Az állapot módosítása nem sikerült.")
      )
    }
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <p role="status" className="text-muted-foreground">
          Az adatok betöltése…
        </p>
      </main>
    )
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Button
            variant="ghost"
            className="-ml-3 w-fit"
            render={
              <Link to={`/${ownerView ? "foglalasaim" : definition.path}`} />
            }
          >
            <ArrowLeft aria-hidden="true" />
            Vissza a listához
          </Button>
          <p className="text-sm font-semibold tracking-[0.16em] text-primary uppercase">
            Panzió adminisztráció
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {pageTitle}
          </h1>
        </div>

        {record && !isBooking && (
          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button variant="destructive" className="w-full sm:w-auto" />
              }
            >
              <Trash2 aria-hidden="true" />
              Törlés
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Biztosan törli ezt az elemet?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  A művelet nem vonható vissza. Ha az elemhez más adat
                  kapcsolódik, a törlés sikertelen lehet.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Mégse</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={deleteRecord}>
                  Törlés
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Nem sikerült végrehajtani a műveletet</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {record && (
        <Card>
          <CardHeader>
            <CardTitle>Részletek</CardTitle>
            <CardDescription>Az elem azonosítója: #{id}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {Object.entries(record)
              .filter(([field]) => field !== "id" && field !== "guestId")
              .map(([field, value]) => (
                <div
                  key={field}
                  className="flex min-w-0 flex-col gap-1 border-b pb-3 last:border-0"
                >
                  <span className="text-sm text-muted-foreground">
                    {fieldLabels[field] ?? field}
                  </span>
                  <span className="font-medium break-words">
                    {displayCell(value, field)}
                  </span>
                </div>
              ))}

            {ownerView && record.status === "Kijelentkezett" && (
              <div className="sm:col-span-2">
                <Button
                  variant="outline"
                  render={<Link to={`/ujvelemeny/${id}`} />}
                >
                  Véleményt írok erről a foglalásról
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {isBooking && record && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CalendarDays
                className="size-5 text-primary"
                aria-hidden="true"
              />
              <CardTitle>Foglalás állapota</CardTitle>
            </div>
            <CardDescription>
              {bookingStatusHelp(
                currentStatus,
                isAdmin,
                isOwner,
                cancelAllowed,
                deadline
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="gap-4">
            <Badge
              variant={
                currentStatus === "Lemondott" ? "destructive" : "secondary"
              }
              className="w-fit"
            >
              {currentStatus}
            </Badge>

            {allowedStatuses.length > 1 ? (
              <form
                className="grid max-w-md gap-3"
                onSubmit={updateBookingStatus}
              >
                <Label htmlFor="booking-status">Következő állapot</Label>
                <input
                  type="hidden"
                  name="status"
                  value={statusDraft || currentStatus}
                />
                <Select
                  value={statusDraft || currentStatus}
                  onValueChange={(value) =>
                    setStatusDraft(value ?? currentStatus)
                  }
                >
                  <SelectTrigger id="booking-status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {allowedStatuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status === currentStatus
                          ? `${status} · jelenlegi`
                          : status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="submit"
                  disabled={(statusDraft || currentStatus) === currentStatus}
                >
                  Állapot mentése
                </Button>
              </form>
            ) : (
              <p className="text-sm text-muted-foreground">
                Ehhez az állapothoz nincs további engedélyezett lépés.
              </p>
            )}

            {statusMessage && (
              <p role="status" className="text-sm text-primary">
                {statusMessage}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {(!isBooking || isCreating) && (
        <Card>
          <CardHeader>
            <CardTitle>
              {isCreating ? "Adatok megadása" : "Adatok módosítása"}
            </CardTitle>
            <CardDescription>
              A csillaggal jelölt mezők kitöltése kötelező. A mentés után
              visszatér a listához.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-5 sm:grid-cols-2" onSubmit={saveRecord}>
              {definition.fields
                .filter(
                  (field) => !(isBooking && isCreating && field === "status")
                )
                .map((field) => {
                  const fieldType = formFieldType(field)
                  const required =
                    field !== "comment" &&
                    field !== "description" &&
                    field !== "phone" &&
                    !(field === "password" && !isCreating)
                  const value = record?.[field]

                  if (field === "isActive") {
                    return (
                      <label
                        key={field}
                        className="flex min-h-10 items-center gap-3 sm:col-span-2"
                      >
                        <input
                          type="checkbox"
                          className="size-4 accent-primary"
                          name={field}
                          defaultChecked={Boolean(value)}
                        />
                        <span className="text-sm font-medium">
                          {fieldLabels[field]}
                        </span>
                      </label>
                    )
                  }

                  return (
                    <div
                      key={field}
                      className={
                        fieldType === "textarea"
                          ? "grid gap-2 sm:col-span-2"
                          : "grid gap-2"
                      }
                    >
                      <Label htmlFor={`field-${field}`}>
                        {fieldLabels[field] ?? field}
                        {required ? " *" : ""}
                      </Label>

                      {fieldType === "textarea" ? (
                        <Textarea
                          id={`field-${field}`}
                          name={field}
                          defaultValue={String(value ?? "")}
                          required={required}
                          rows={4}
                        />
                      ) : (
                        <Input
                          id={`field-${field}`}
                          name={field}
                          type={fieldType}
                          defaultValue={
                            fieldType === "date"
                              ? String(value ?? "").slice(0, 10)
                              : String(value ?? "")
                          }
                          required={required}
                          min={
                            field === "rating" ||
                            field === "capacity" ||
                            field === "guestId"
                              ? 1
                              : undefined
                          }
                          max={
                            field === "rating"
                              ? 5
                              : field === "capacity"
                                ? 10
                                : undefined
                          }
                        />
                      )}
                    </div>
                  )
                })}

              <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:col-span-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  render={<Link to={`/${definition.path}`} />}
                >
                  Mégse
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Mentés…" : "Mentés"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </main>
  )
}
