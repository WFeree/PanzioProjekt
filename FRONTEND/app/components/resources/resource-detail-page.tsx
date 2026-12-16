import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react"
import { Link, useNavigate, useSearchParams } from "react-router"
import { ArrowLeft, CalendarDays, Pencil, Trash2 } from "lucide-react"
import { api } from "~/lib/api"
import {
  availableBookingStatuses,
  bookingStatuses,
  bookingStatusHelp,
  canCancelBooking,
  cancellationDeadline,
  displayCell,
  fieldLabels,
  formFieldType,
  getApiErrorMessage,
  readGuestId,
  resources,
  type ResourceKey,
} from "~/lib/resources"
import { getNavigationMode, subscribeToAuthChanges } from "~/lib/auth"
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
type RoomTypeOption = { id: number; name: string }
type RoomOption = {
  id: number
  number: number
  floor: number
  roomType: string
  isActive: boolean
}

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
  const [searchParams] = useSearchParams()
  const definition = resources[resource]
  const isCreating = id === "uj"
  const requestedEditMode = searchParams.get("edit") === "1"
  const isBooking = resource === "bookings"
  const isAdmin = useSyncExternalStore(
    subscribeToAuthChanges,
    () => getNavigationMode() === "admin",
    () => false
  )
  const [record, setRecord] = useState<ResourceRecord | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(!isCreating)
  const [saving, setSaving] = useState(false)
  const [guestId, setGuestId] = useState<number | null>(null)
  const [statusDraft, setStatusDraft] = useState("")
  const [statusMessage, setStatusMessage] = useState("")
  const [roomTypes, setRoomTypes] = useState<RoomTypeOption[]>([])
  const [roomTypeId, setRoomTypeId] = useState("")
  const [roomTypesLoading, setRoomTypesLoading] = useState(false)
  const [rooms, setRooms] = useState<RoomOption[]>([])
  const [selectedRoomId, setSelectedRoomId] = useState("")
  const [roomsLoading, setRoomsLoading] = useState(false)
  const canManageRecord = isAdmin && !ownerView
  const currentStatus = String(record?.status ?? "")
  const cancelAllowed = canCancelBooking(record?.checkIn)
  const canOwnerEditBooking =
    ownerView &&
    isBooking &&
    guestId !== null &&
    Number(record?.guestId) === guestId &&
    cancelAllowed &&
    (currentStatus === "Függő" || currentStatus === "Megerősített")
  const isEditing =
    requestedEditMode && (canManageRecord || canOwnerEditBooking)

  useEffect(() => {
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

  useEffect(() => {
    if (resource !== "rooms" || (!isCreating && !isEditing)) return

    let active = true
    setRoomTypesLoading(true)

    api
      .get<{ items: RoomTypeOption[] }>("/api/room-types", {
        params: {
          page: 1,
          pageSize: 100,
          sortBy: "name",
          sortDirection: "asc",
        },
      })
      .then((response) => {
        if (active) setRoomTypes(response.data.items)
      })
      .catch(() => {
        if (active) setError("A szobatípusok betöltése nem sikerült.")
      })
      .finally(() => {
        if (active) setRoomTypesLoading(false)
      })

    return () => {
      active = false
    }
  }, [isCreating, isEditing, resource])

  useEffect(() => {
    if (resource !== "bookings" || (!isCreating && !isEditing)) return

    let active = true
    setRoomsLoading(true)

    api
      .get<{ items: RoomOption[] }>("/api/rooms", {
        params: {
          page: 1,
          pageSize: 100,
          sortBy: "number",
          sortDirection: "asc",
        },
      })
      .then((response) => {
        if (active) setRooms(response.data.items)
      })
      .catch(() => {
        if (active) setError("A szobák betöltése nem sikerült.")
      })
      .finally(() => {
        if (active) setRoomsLoading(false)
      })

    return () => {
      active = false
    }
  }, [isCreating, isEditing, resource])

  useEffect(() => {
    if (resource !== "rooms" || !record?.roomType) return

    const currentType = roomTypes.find((type) => type.name === record.roomType)
    if (currentType) setRoomTypeId(String(currentType.id))
  }, [record?.roomType, resource, roomTypes])

  useEffect(() => {
    if (resource !== "bookings" || !record?.roomId) return
    setSelectedRoomId(String(record.roomId))
  }, [record?.roomId, resource])

  const isOwner = guestId !== null && Number(record?.guestId) === guestId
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
    : isEditing
      ? `Szerkesztés · ${detailTitles[resource]} · ${id}`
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
      const ownerId = Number(ownerView ? record?.guestId : values.guestId)
      if (!Number.isInteger(ownerId) || ownerId < 1) {
        setError("A foglaló vendég azonosítóját meg kell adni.")
        return
      }
      values.guestId = ownerId
      if (ownerView) {
        values.status = String(record?.status ?? "")
      } else if (isCreating) values.status = "Függő"
      else values.status = statusDraft || String(record?.status ?? "")
    }

    if (resource === "rooms") {
      const selectedRoomTypeId = Number(values.roomTypeId)
      if (!Number.isInteger(selectedRoomTypeId) || selectedRoomTypeId < 1) {
        setError("Válasszon szobatípust.")
        return
      }
      values.roomTypeId = selectedRoomTypeId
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
      const isUpdating = !isCreating && record !== null
      const url = isUpdating
        ? `/api/${definition.endpoint}/${id}`
        : `/api/${definition.endpoint}`

      if (isUpdating) values.id = Number(id)

      await api.request({
        method: isUpdating ? "put" : "post",
        url,
        data: values,
      })

      navigate(ownerView ? "/foglalasaim" : `/${definition.path}`)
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

  async function cancelOwnBooking() {
    if (
      !record ||
      !ownerView ||
      !isOwner ||
      !allowedStatuses.includes("Lemondott")
    ) {
      return
    }

    setError("")
    setStatusMessage("")

    try {
      await api.patch(`/api/bookings/${id}/status`, { status: "Lemondott" })
      setRecord((current) =>
        current ? { ...current, status: "Lemondott" } : current
      )
      setStatusDraft("Lemondott")
      setStatusMessage("A foglalást lemondtuk.")
    } catch (reason) {
      setError(getApiErrorMessage(reason, "A foglalás lemondása nem sikerült."))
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
            {ownerView ? "Saját fiók" : "Panzió adminisztráció"}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {pageTitle}
          </h1>
        </div>

        {record && (canManageRecord || canOwnerEditBooking) && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              render={
                <Link
                  to={
                    isEditing
                      ? `/${ownerView ? "foglalasaim" : definition.path}/${id}`
                      : `/${ownerView ? "foglalasaim" : definition.path}/${id}?edit=1`
                  }
                />
              }
            >
              <Pencil aria-hidden="true" />
              {isEditing
                ? "Szerkesztés bezárása"
                : ownerView
                  ? "Foglalás módosítása"
                  : "Szerkesztés"}
            </Button>

            {canManageRecord && (
              <AlertDialog>
                <AlertDialogTrigger
                  render={
                    <Button
                      variant="destructive"
                      className="w-full sm:w-auto"
                    />
                  }
                >
                  <Trash2 aria-hidden="true" />
                  Törlés
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      Biztosan törli ezt a bejegyzést?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      A művelet nem vonható vissza. A kapcsolódó foglalások vagy
                      vélemények miatt a törlés meghiúsulhat.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Mégse</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={deleteRecord}
                    >
                      Törlés
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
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

            {ownerView && isOwner && record.status === "Kijelentkezett" && (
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

      {isBooking && record && !isEditing && (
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

            {ownerView ? (
              isOwner && allowedStatuses.includes("Lemondott") ? (
                <AlertDialog>
                  <AlertDialogTrigger
                    render={<Button variant="destructive" className="w-fit" />}
                  >
                    <Trash2 aria-hidden="true" />
                    Foglalás lemondása
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Lemondja ezt a foglalást?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        A lemondás után a foglalás állapota nem állítható
                        vissza.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Mégse</AlertDialogCancel>
                      <AlertDialogAction
                        variant="destructive"
                        onClick={cancelOwnBooking}
                      >
                        Foglalás lemondása
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Ezt a foglalást ebből a fiókból már nem lehet lemondani.
                </p>
              )
            ) : isAdmin && allowedStatuses.length > 1 ? (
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

      {((isCreating && isAdmin) ||
        (isEditing && (canManageRecord || canOwnerEditBooking))) && (
        <Card>
          <CardHeader>
            <CardTitle>
              {isCreating
                ? "Új bejegyzés adatai"
                : ownerView
                  ? "Foglalás módosítása"
                  : "Bejegyzés szerkesztése"}
            </CardTitle>
            <CardDescription>
              {ownerView
                ? "A közelgő, függő vagy megerősített foglalás adatai módosíthatók."
                : "A csillaggal jelölt mezők kitöltése kötelező. A mentés után visszatér a listához."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="grid gap-5 sm:grid-cols-2" onSubmit={saveRecord}>
              {definition.fields
                .filter(
                  (field) =>
                    !(isBooking && isCreating && field === "status") &&
                    !(ownerView && isBooking && field === "guestId") &&
                    !(ownerView && isBooking && field === "status") &&
                    !(
                      isEditing &&
                      resource === "guests" &&
                      field === "password"
                    )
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

                  if (field === "roomTypeId") {
                    return (
                      <div key={field} className="grid gap-2">
                        <Label htmlFor="field-roomTypeId">
                          Szobatípus {required ? "*" : ""}
                        </Label>
                        <input
                          type="hidden"
                          name="roomTypeId"
                          value={roomTypeId}
                        />
                        <Select
                          value={roomTypeId || null}
                          onValueChange={(value) => setRoomTypeId(value ?? "")}
                          disabled={roomTypesLoading || roomTypes.length === 0}
                        >
                          <SelectTrigger
                            id="field-roomTypeId"
                            className="w-full"
                          >
                            <SelectValue
                              placeholder={
                                roomTypesLoading
                                  ? "Szobatípusok betöltése…"
                                  : "Válasszon szobatípust"
                              }
                            >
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
                                {type.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )
                  }

                  if (field === "roomId") {
                    return (
                      <div key={field} className="grid gap-2">
                        <Label htmlFor="field-roomId">
                          Szoba {required ? "*" : ""}
                        </Label>
                        <input
                          type="hidden"
                          name="roomId"
                          value={selectedRoomId}
                        />
                        <Select
                          value={selectedRoomId || null}
                          onValueChange={(value) =>
                            setSelectedRoomId(value ?? "")
                          }
                          disabled={roomsLoading || rooms.length === 0}
                        >
                          <SelectTrigger id="field-roomId" className="w-full">
                            <SelectValue
                              placeholder={
                                roomsLoading
                                  ? "Szobák betöltése…"
                                  : "Válasszon szobát"
                              }
                            >
                              {(value) => {
                                const selectedRoom = rooms.find(
                                  (room) => String(room.id) === String(value)
                                )

                                if (!selectedRoom) return "Válasszon szobát"

                                return `${selectedRoom.number}. szoba · ${selectedRoom.roomType} · ${selectedRoom.floor}. emelet${selectedRoom.isActive ? "" : " · inaktív"}`
                              }}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {rooms.map((room) => (
                              <SelectItem key={room.id} value={String(room.id)}>
                                {room.number}. szoba · {room.roomType} ·{" "}
                                {room.floor}. emelet
                                {!room.isActive && " · inaktív"}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )
                  }

                  if (field === "status") {
                    const selectedStatus =
                      statusDraft || String(value ?? "Függő")

                    return (
                      <div key={field} className="grid gap-2">
                        <Label htmlFor="field-status">Állapot *</Label>
                        <input
                          type="hidden"
                          name="status"
                          value={selectedStatus}
                        />
                        <Select
                          value={selectedStatus}
                          onValueChange={(value) =>
                            setStatusDraft(value ?? selectedStatus)
                          }
                        >
                          <SelectTrigger id="field-status" className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {bookingStatuses.map((status) => (
                              <SelectItem key={status} value={status}>
                                {status}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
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
                  render={
                    <Link
                      to={
                        isEditing
                          ? `/${ownerView ? "foglalasaim" : definition.path}/${id}`
                          : `/${ownerView ? "foglalasaim" : definition.path}`
                      }
                    />
                  }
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
