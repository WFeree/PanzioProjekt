export type NavigationMode = "anonymous" | "guest" | "admin"

const AUTH_CHANGE_EVENT = "panzio-auth-change"
const ROLE_CLAIM =
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role"

type StoredGuest = {
  role?: string
  isAdmin?: boolean
}

type TokenPayload = {
  role?: string
  roles?: string | string[]
  [claim: string]: unknown
}

function readStoredValue(key: string) {
  return localStorage.getItem(key) ?? sessionStorage.getItem(key)
}

function tokenContainsAdminRole(token: string) {
  try {
    const encodedPayload = token.split(".")[1]
    if (!encodedPayload) return false

    const normalizedPayload = encodedPayload
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(encodedPayload.length / 4) * 4, "=")
    const payload = JSON.parse(atob(normalizedPayload)) as TokenPayload
    const role = payload.role ?? payload[ROLE_CLAIM] ?? payload.roles
    const roles = Array.isArray(role) ? role : [role]

    return roles.some((value) => String(value ?? "").toLowerCase() === "admin")
  } catch {
    return false
  }
}

export function getNavigationMode(): NavigationMode {
  if (typeof window === "undefined") return "anonymous"

  const token = readStoredValue("token")
  if (!token) return "anonymous"

  let guestIsAdmin = false
  const storedGuest = readStoredValue("guest")

  if (storedGuest) {
    try {
      const guest = JSON.parse(storedGuest) as StoredGuest
      guestIsAdmin =
        guest.isAdmin === true || guest.role?.toLowerCase() === "admin"
    } catch {
      // Fall back to the signed token role if stored guest data is malformed.
    }
  }

  return guestIsAdmin || tokenContainsAdminRole(token) ? "admin" : "guest"
}

export function subscribeToAuthChanges(onChange: () => void) {
  if (typeof window === "undefined") return () => {}

  window.addEventListener(AUTH_CHANGE_EVENT, onChange)
  window.addEventListener("storage", onChange)

  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, onChange)
    window.removeEventListener("storage", onChange)
  }
}

export function notifyAuthChange() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT))
}
