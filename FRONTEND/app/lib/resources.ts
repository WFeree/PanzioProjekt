export type ResourceKey =
  "bookings" | "reviews" | "guests" | "room-types" | "rooms"

export type ResourceDefinition = {
  key: ResourceKey
  path: string
  endpoint: string
  title: string
  fields: string[]
  columns: string[]
  canCreate?: boolean
}

export const bookingStatuses = [
  "Függő",
  "Megerősített",
  "Bejelentkezett",
  "Kijelentkezett",
  "Lemondott",
]

export const pageSizes = [5, 10, 20, 50]

export const fieldLabels: Record<string, string> = {
  id: "Azonosító",
  guestId: "Vendég azonosító",
  roomId: "Szoba azonosító",
  guestName: "Vendég neve",
  roomAndFloor: "Szoba / emelet",
  checkIn: "Érkezés",
  checkOut: "Távozás",
  numberOfGuests: "Vendégek száma",
  status: "Állapot",
  totalPrice: "Teljes ár",
  createdAt: "Rögzítve",
  bookingId: "Foglalás azonosító",
  rating: "Értékelés",
  comment: "Vélemény",
  name: "Név",
  email: "Email",
  phone: "Telefon",
  isAdmin: "Adminisztrátor",
  registeredAt: "Regisztráció",
  bookingCount: "Foglalások",
  capacity: "Férőhely",
  pricePerNight: "Éjszakánkénti ár",
  description: "Leírás",
  roomCount: "Szobák",
  number: "Szobaszám",
  floor: "Emelet",
  roomTypeId: "Szobatípus azonosító",
  roomType: "Szobatípus",
  isActive: "Aktív",
}

export const resources: Record<ResourceKey, ResourceDefinition> = {
  bookings: {
    key: "bookings",
    path: "foglalasok",
    endpoint: "bookings",
    title: "Foglalások",
    fields: [
      "guestId",
      "roomId",
      "checkIn",
      "checkOut",
      "numberOfGuests",
      "status",
    ],
    columns: [
      "id",
      "guestName",
      "roomAndFloor",
      "checkIn",
      "checkOut",
      "numberOfGuests",
      "status",
      "totalPrice",
      "createdAt",
    ],
    canCreate: true,
  },
  reviews: {
    key: "reviews",
    path: "velemenyek",
    endpoint: "reviews",
    title: "Vélemények",
    fields: ["bookingId", "rating", "comment"],
    columns: [
      "id",
      "guestName",
      "roomAndFloor",
      "rating",
      "comment",
      "createdAt",
    ],
  },
  guests: {
    key: "guests",
    path: "vendegek",
    endpoint: "guests",
    title: "Vendégek",
    fields: ["name", "email", "phone", "password"],
    columns: [
      "id",
      "name",
      "email",
      "phone",
      "isAdmin",
      "registeredAt",
      "bookingCount",
    ],
    canCreate: true,
  },
  "room-types": {
    key: "room-types",
    path: "szobatipusok",
    endpoint: "room-types",
    title: "Szobatípusok",
    fields: ["name", "capacity", "pricePerNight", "description"],
    columns: [
      "id",
      "name",
      "capacity",
      "pricePerNight",
      "description",
      "roomCount",
    ],
    canCreate: true,
  },
  rooms: {
    key: "rooms",
    path: "szobak",
    endpoint: "rooms",
    title: "Szobák",
    fields: ["number", "floor", "roomTypeId", "isActive"],
    columns: ["id", "number", "floor", "roomType", "isActive"],
    canCreate: true,
  },
}

export function displayCell(value: unknown, field: string) {
  if (value === null || value === undefined || value === "") return "—"
  if (typeof value === "boolean") return value ? "Igen" : "Nem"

  if (field === "totalPrice" || field === "pricePerNight") {
    return `${Number(value).toLocaleString("hu-HU")} Ft`
  }

  if (field === "checkIn" || field === "checkOut") {
    return new Date(String(value)).toLocaleDateString("hu-HU")
  }

  if (field === "createdAt" || field === "registeredAt") {
    return new Date(String(value)).toLocaleString("hu-HU")
  }

  return String(value)
}

export function readGuestId() {
  if (typeof window === "undefined") return null

  const rawGuest =
    localStorage.getItem("guest") ?? sessionStorage.getItem("guest")
  if (!rawGuest) return null

  try {
    const guestId = Number((JSON.parse(rawGuest) as { id?: number }).id)
    return Number.isInteger(guestId) && guestId > 0 ? guestId : null
  } catch {
    return null
  }
}

export function readIsAdmin() {
  if (typeof window === "undefined") return false

  const rawGuest =
    localStorage.getItem("guest") ?? sessionStorage.getItem("guest")
  if (!rawGuest) return false

  try {
    return (JSON.parse(rawGuest) as { isAdmin?: boolean }).isAdmin === true
  } catch {
    return false
  }
}

function parseBookingDate(checkIn: unknown) {
  if (typeof checkIn !== "string") return null

  const match = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(checkIn)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)

  const isValidDate =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day

  return isValidDate ? date : null
}

export function canCancelBooking(checkIn: unknown) {
  const arrivalDate = parseBookingDate(checkIn)
  if (!arrivalDate) return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return arrivalDate > today
}

export function cancellationDeadline(checkIn: unknown) {
  const deadline = parseBookingDate(checkIn)
  if (!deadline) return null

  deadline.setDate(deadline.getDate() - 1)
  return deadline.toLocaleDateString("hu-HU", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

export function availableBookingStatuses(
  current: string,
  checkIn: unknown,
  isAdmin: boolean,
  isOwner: boolean
) {
  const transitions: Record<string, string[]> = {
    Függő: ["Megerősített", "Lemondott"],
    Megerősített: ["Bejelentkezett", "Lemondott"],
    Bejelentkezett: ["Kijelentkezett"],
    Kijelentkezett: [],
    Lemondott: [],
  }

  const nextStatuses = (transitions[current] ?? []).filter(
    (status) => status !== "Lemondott" || canCancelBooking(checkIn)
  )
  const allowedStatuses = isAdmin
    ? nextStatuses
    : isOwner
      ? nextStatuses.filter((status) => status === "Lemondott")
      : []

  return [...new Set([current, ...allowedStatuses])]
}

export function bookingStatusHelp(
  current: string,
  isAdmin: boolean,
  isOwner: boolean,
  canCancel: boolean,
  deadline: string | null
) {
  const cancellationHelp = canCancel
    ? `Lemondási határidő: ${deadline ? `${deadline} (az érkezést megelőző nap vége)` : "az érkezés napja előtt"}.`
    : `A lemondási határidő${deadline ? ` (${deadline})` : ""} lejárt.`

  if (!isAdmin) {
    if (!isOwner)
      return "A foglalást csak a foglaló vendég mondhatja le a saját fiókjából."

    if ((current === "Függő" || current === "Megerősített") && canCancel) {
      return `${cancellationHelp} Az állapot többi változtatását az üzemeltető végzi.`
    }

    if (current === "Függő" || current === "Megerősített") {
      return `${cancellationHelp} Az állapotot az üzemeltető kezeli.`
    }

    return "Ebből az állapotból már nem indítható lemondás vagy más állapotmódosítás. Az állapot kezelését az üzemeltető végzi."
  }

  switch (current) {
    case "Függő":
      return `Visszaigazolhatja a foglalást. ${cancellationHelp}`
    case "Megerősített":
      return `Bejelentkeztetheti a vendéget. ${cancellationHelp}`
    case "Bejelentkezett":
      return "A foglalás kijelentkezés után lezárható."
    case "Kijelentkezett":
      return "A lezárt foglalás állapota már nem módosítható."
    case "Lemondott":
      return "A lemondott foglalás állapota már nem módosítható."
    default:
      return "Válasszon egy engedélyezett következő állapotot."
  }
}

export function getApiErrorMessage(error: unknown, fallback: string) {
  const response = (
    error as {
      response?: { data?: { detail?: string; title?: string } }
    }
  )?.response

  return response?.data?.detail ?? response?.data?.title ?? fallback
}

export type FormFieldType =
  "date" | "email" | "number" | "password" | "tel" | "text" | "textarea"

export function formFieldType(field: string): FormFieldType {
  if (field === "checkIn" || field === "checkOut") return "date"
  if (field === "password") return "password"
  if (field === "email") return "email"
  if (field === "phone") return "tel"
  if (field === "comment" || field === "description") return "textarea"

  const numericFields = [
    "pricePerNight",
    "rating",
    "number",
    "floor",
    "capacity",
    "roomId",
    "guestId",
    "roomTypeId",
    "numberOfGuests",
    "bookingId",
  ]

  return numericFields.includes(field) ? "number" : "text"
}
