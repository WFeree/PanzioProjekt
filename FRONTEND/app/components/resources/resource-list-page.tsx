import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { Link, useNavigate } from "react-router"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react"
import { api } from "~/lib/api"
import {
  bookingStatuses,
  displayCell,
  fieldLabels,
  getApiErrorMessage,
  pageSizes,
  readGuestId,
  canCancelBooking,
  resources,
  type ResourceKey,
} from "~/lib/resources"
import type { PagedResult } from "~/lib/types"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"

type ResourceListPageProps = {
  resource: ResourceKey
  ownerOnly?: boolean
}

type ResourceRecord = Record<string, unknown>

const emptyResult: PagedResult<ResourceRecord> = {
  items: [],
  page: 1,
  pageSize: 10,
  totalCount: 0,
  totalPages: 0,
  sortBy: "id",
  sortDirection: "asc",
}

function SortIcon({
  active,
  direction,
}: {
  active: boolean
  direction: "asc" | "desc"
}) {
  if (!active)
    return (
      <ArrowUpDown
        className="size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
    )
  return direction === "asc" ? (
    <ArrowUp className="size-3.5" aria-hidden="true" />
  ) : (
    <ArrowDown className="size-3.5" aria-hidden="true" />
  )
}

export function ResourceListPage({
  resource,
  ownerOnly = false,
}: ResourceListPageProps) {
  const navigate = useNavigate()
  const definition = resources[resource]
  const isBookingList = resource === "bookings"
  const isAdminUser = useSyncExternalStore(
    subscribeToAuthChanges,
    () => getNavigationMode() === "admin",
    () => false
  )
  const basePath = ownerOnly ? "/foglalasaim" : `/${definition.path}`

  const [listData, setListData] = useState(emptyResult)
  const [error, setError] = useState("")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortBy, setSortBy] = useState("id")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const [loading, setLoading] = useState(true)
  const [bookingStatus, setBookingStatus] = useState("")
  const [fromDate, setFromDate] = useState("")
  const [toDate, setToDate] = useState("")
  const [recordToDelete, setRecordToDelete] = useState<ResourceRecord | null>(
    null
  )
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const effectiveSortBy = definition.columns.includes(sortBy) ? sortBy : "id"
  const totalPages = Math.max(listData.totalPages, 1)
  const filterIsInvalid =
    isBookingList && fromDate && toDate && fromDate > toDate
  const description = useMemo(() => {
    if (ownerOnly)
      return "Kövesse a foglalásai állapotát, és nyissa meg a részleteket."
    const descriptions: Record<ResourceKey, string> = {
      bookings: "Tekintse át és kezelje a vendégek foglalásait.",
      reviews: "Olvassa el a vendégek visszajelzéseit.",
      guests: "Kezelje a regisztrált vendégek adatait.",
      "room-types": "Állítsa be a kínált szobatípusokat és áraikat.",
      rooms: "Tekintse át a szobákat és azok elérhetőségét.",
    }

    return descriptions[resource]
  }, [ownerOnly, resource])

  useEffect(() => {
    let active = true

    if (ownerOnly && readGuestId() === null) {
      navigate("/login")
      return
    }

    if (filterIsInvalid) {
      setError("Az időszak kezdete nem lehet később a végénél.")
      setLoading(false)
      return
    }

    setError("")
    setLoading(true)

    api
      .get<PagedResult<ResourceRecord>>(`/api/${definition.endpoint}`, {
        params: {
          page,
          pageSize,
          sortBy: effectiveSortBy,
          sortDirection,
          search: query.trim() || undefined,
          guestId: ownerOnly ? (readGuestId() ?? undefined) : undefined,
          status: isBookingList ? bookingStatus || undefined : undefined,
          fromDate: isBookingList ? fromDate || undefined : undefined,
          toDate: isBookingList ? toDate || undefined : undefined,
        },
      })
      .then((response) => {
        if (!active) return
        setListData(response.data)
        if (response.data.page !== page) setPage(response.data.page)
      })
      .catch(() => {
        if (active) {
          setError(
            "Az adatok betöltése nem sikerült. Ellenőrizze, hogy az API elérhető-e."
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [
    definition.endpoint,
    effectiveSortBy,
    filterIsInvalid,
    fromDate,
    isBookingList,
    navigate,
    ownerOnly,
    page,
    pageSize,
    query,
    sortDirection,
    toDate,
    bookingStatus,
    refreshKey,
  ])

  function chooseSort(field: string) {
    if (effectiveSortBy === field) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"))
    } else {
      setSortBy(field)
      setSortDirection("asc")
    }

    setPage(1)
  }

  function resetPage() {
    setPage(1)
  }

  async function deleteRecord() {
    if (!recordToDelete) return

    setDeleteLoading(true)
    setError("")

    try {
      if (ownerOnly) {
        await api.patch(`/api/bookings/${recordToDelete.id}/status`, {
          status: "Lemondott",
        })
      } else {
        await api.delete(`/api/${definition.endpoint}/${recordToDelete.id}`)
      }
      setRecordToDelete(null)

      if (listData.items.length === 1 && page > 1) {
        setPage((current) => Math.max(1, current - 1))
      } else {
        setRefreshKey((current) => current + 1)
      }
    } catch (reason) {
      setRecordToDelete(null)
      setError(
        getApiErrorMessage(
          reason,
          ownerOnly
            ? "A foglalás lemondása nem sikerült."
            : "A törlés nem sikerült. Próbálja újra később."
        )
      )
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-sm font-semibold tracking-[0.16em] text-primary uppercase">
            {ownerOnly ? "Saját fiók" : "Panzió adminisztráció"}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {ownerOnly ? "Foglalásaim" : definition.title}
          </h1>
          <p className="max-w-2xl text-muted-foreground">{description}</p>
        </div>

        {definition.canCreate && !ownerOnly && isAdminUser && (
          <Button
            render={<Link to={`${basePath}/uj`} />}
            className="w-full sm:w-auto"
          >
            <Plus aria-hidden="true" />
            Új hozzáadása
          </Button>
        )}
      </header>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Nem sikerült betölteni az adatokat</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            {ownerOnly
              ? "Saját foglalások"
              : `Összes ${definition.title.toLocaleLowerCase("hu-HU")}`}
          </CardTitle>
          <CardDescription>
            Kereshet, rendezhet, és a sor megnyitásával megtekintheti a részleteket.
          </CardDescription>
        </CardHeader>

        <CardContent className="gap-5">
          <div className="grid gap-3 md:grid-cols-[minmax(14rem,1fr)_12rem_12rem_auto] md:items-end">
            <div className="grid gap-2">
              <Label htmlFor="resource-search">Keresés</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="resource-search"
                  className="pl-9"
                  placeholder="Név, azonosító vagy más adat"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value)
                    resetPage()
                  }}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="sort-field">Rendezés mező</Label>
              <Select
                value={effectiveSortBy}
                onValueChange={(value) => {
                  if (!value) return
                  setSortBy(value)
                  resetPage()
                }}
              >
                <SelectTrigger id="sort-field" className="w-full">
                  <SelectValue>
                    {(value) =>
                      fieldLabels[String(value)] ?? String(value ?? "")
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {definition.columns.map((column) => (
                    <SelectItem key={column} value={column}>
                      {fieldLabels[column] ?? column}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="sort-direction">Rendezés iránya</Label>
              <Select
                value={sortDirection}
                onValueChange={(value) => {
                  if (value !== "asc" && value !== "desc") return
                  setSortDirection(value)
                  resetPage()
                }}
              >
                <SelectTrigger id="sort-direction" className="w-full">
                  <SelectValue>
                    {(value) =>
                      value === "asc"
                        ? "Növekvő"
                        : value === "desc"
                          ? "Csökkenő"
                          : ""
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="asc">Növekvő</SelectItem>
                  <SelectItem value="desc">Csökkenő</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isBookingList && (
            <section className="grid gap-3 rounded-lg border bg-muted/30 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_12rem_12rem_12rem_auto] lg:items-end">
              <div className="space-y-1 sm:col-span-2 lg:col-span-1">
                <h2 className="font-medium">Foglalások szűrése</h2>
                <p className="text-sm text-muted-foreground">
                  Az időszakkal átfedő foglalások jelennek meg.
                </p>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="booking-status-filter">Állapot</Label>
                <Select
                  value={bookingStatus || "all"}
                  onValueChange={(value) => {
                    setBookingStatus(value === "all" ? "" : (value ?? ""))
                    resetPage()
                  }}
                >
                  <SelectTrigger id="booking-status-filter" className="w-full">
                    <SelectValue>
                      {(value) =>
                        value === "all" ? "Minden állapot" : String(value ?? "")
                      }
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Minden állapot</SelectItem>
                    {bookingStatuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="booking-from-date">Időszak kezdete</Label>
                <Input
                  id="booking-from-date"
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(event) => {
                    setFromDate(event.target.value)
                    resetPage()
                  }}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="booking-to-date">Időszak vége</Label>
                <Input
                  id="booking-to-date"
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(event) => {
                    setToDate(event.target.value)
                    resetPage()
                  }}
                />
              </div>

              {(bookingStatus || fromDate || toDate) && (
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full lg:w-auto"
                  onClick={() => {
                    setBookingStatus("")
                    setFromDate("")
                    setToDate("")
                    resetPage()
                  }}
                >
                  Szűrők törlése
                </Button>
              )}
            </section>
          )}

          <div className="rounded-lg border">
            <Table className="p-2">
              <TableHeader className="bg-muted/50">
                <TableRow>
                  {definition.columns.map((column) => (
                    <TableHead
                      key={column}
                      aria-sort={
                        effectiveSortBy === column
                          ? sortDirection === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-ml-2 gap-2 px-2"
                        onClick={() => chooseSort(column)}
                      >
                        {fieldLabels[column] ?? column}
                        <SortIcon
                          active={effectiveSortBy === column}
                          direction={sortDirection}
                        />
                      </Button>
                    </TableHead>
                  ))}
                  <TableHead className="w-64">Műveletek</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell
                      colSpan={definition.columns.length + 1}
                      className="h-28 text-center text-muted-foreground"
                    >
                      <span role="status">A lista betöltése…</span>
                    </TableCell>
                  </TableRow>
                ) : listData.items.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={definition.columns.length + 1}
                      className="h-36 text-center"
                    >
                      <p className="font-medium">
                        Nincs megjeleníthető találat.
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Próbáljon más keresőkifejezést vagy módosítsa a
                        szűrőket.
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  listData.items.map((item) => (
                    <TableRow key={String(item.id)}>
                      {definition.columns.map((column) => (
                        <TableCell
                          key={column}
                          className="max-w-72 whitespace-normal"
                        >
                          {column === "id" ? (
                            <span className="font-medium">
                              #{String(item.id)}
                            </span>
                          ) : column === "status" ? (
                            <Badge
                              variant={
                                item.status === "Lemondott"
                                  ? "destructive"
                                  : "secondary"
                              }
                            >
                              {displayCell(item[column], column)}
                            </Badge>
                          ) : (
                            displayCell(item[column], column)
                          )}
                        </TableCell>
                      ))}
                      <TableCell className="min-w-64">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            render={<Link to={`${basePath}/${item.id}`} />}
                          >
                            <Eye aria-hidden="true" />
                            Részletek
                          </Button>

                          {ownerOnly && item.status === "Kijelentkezett" && (
                            <Button
                              size="sm"
                              variant="secondary"
                              render={<Link to={`/ujvelemeny/${item.id}`} />}
                            >
                              Vélemény
                            </Button>
                          )}

                          {ownerOnly &&
                            (item.status === "Függő" ||
                              item.status === "Megerősített") &&
                            canCancelBooking(item.checkIn) && (
                              <>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  render={
                                    <Link
                                      to={`${basePath}/${item.id}?edit=1`}
                                    />
                                  }
                                >
                                  <Pencil aria-hidden="true" />
                                  Módosítás
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-destructive hover:text-destructive"
                                  onClick={() => setRecordToDelete(item)}
                                >
                                  <Trash2 aria-hidden="true" />
                                  Lemondás
                                </Button>
                              </>
                            )}

                          {!ownerOnly && isAdminUser && (
                            <>
                              <Button
                                size="sm"
                                variant="secondary"
                                render={
                                  <Link to={`${basePath}/${item.id}?edit=1`} />
                                }
                              >
                                <Pencil aria-hidden="true" />
                                Szerkesztés
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive hover:text-destructive"
                                onClick={() => setRecordToDelete(item)}
                              >
                                <Trash2 aria-hidden="true" />
                                Törlés
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <AlertDialog
            open={recordToDelete !== null}
            onOpenChange={(open) => {
              if (!open && !deleteLoading) setRecordToDelete(null)
            }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {ownerOnly
                    ? "Biztosan lemondja ezt a foglalást?"
                    : "Biztosan törli ezt a bejegyzést?"}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {ownerOnly
                    ? "A lemondás után a foglalás állapota nem állítható vissza."
                    : "A művelet nem vonható vissza. A kapcsolódó foglalások vagy vélemények miatt a törlés meghiúsulhat."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleteLoading}>
                  Mégse
                </AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={deleteLoading}
                  onClick={deleteRecord}
                >
                  {deleteLoading
                    ? ownerOnly
                      ? "Lemondás…"
                      : "Törlés…"
                    : ownerOnly
                      ? "Lemondás"
                      : "Törlés"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <footer className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {listData.totalCount} találat · {listData.page} / {totalPages}.
              oldal
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2">
                <Label htmlFor="page-size" className="whitespace-nowrap">
                  Elemek oldalanként
                </Label>
                <Select
                  value={String(pageSize)}
                  onValueChange={(value) => {
                    if (!value) return
                    setPageSize(Number(value))
                    resetPage()
                  }}
                >
                  <SelectTrigger id="page-size" className="w-24">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pageSizes.map((size) => (
                      <SelectItem key={size} value={String(size)}>
                        {size}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={listData.page <= 1 || loading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Előző
                </Button>
                <Button
                  variant="outline"
                  disabled={listData.page >= listData.totalPages || loading}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Következő
                </Button>
              </div>
            </div>
          </footer>
        </CardContent>
      </Card>
    </main>
  )
}
