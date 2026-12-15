import {
  Links,
  Meta,
  Outlet,
  Link,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
} from "react-router"

import type { Route } from "./+types/root"
import "./app.css"

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function App() {
  return <><header className="site-nav"><Link className="brand" to="/">Panzió</Link><nav><AuthLinks /></nav></header><Outlet /></>
}

function AuthLinks() {
  const token = typeof window !== "undefined" && (localStorage.getItem("token") || sessionStorage.getItem("token"))
  const guestRaw = typeof window !== "undefined" && (localStorage.getItem("guest") || sessionStorage.getItem("guest"))
  let guest: { role?: string; isAdmin?: boolean } = {}
  try { if (guestRaw) guest = JSON.parse(guestRaw) } catch { /* ignore invalid session data */ }
  try { const token = typeof window !== "undefined" ? (localStorage.getItem("token") || sessionStorage.getItem("token") || "") : ""; const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); guest.role = payload.role ?? payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"] } catch { /* role may not be included in the token */ }
  if (!token) return <><Link to="/login">Bejelentkezés</Link><Link to="/register">Regisztráció</Link></>
  if (guest.isAdmin || guest.role?.toLowerCase() === "admin") return <><Link to="/foglalasok">Foglalások</Link><Link to="/velemenyek">Vélemények</Link><Link to="/vendegek">Vendégek</Link><Link to="/szobatipusok">Szobatípusok</Link><Link to="/szobak">Szobák</Link><Link to="/kimutatasok">Kimutatások</Link><Link to="/logout">Kilépés</Link></>
  return <><Link to="/ujfoglalas">Új foglalás</Link><Link to="/foglalasaim">Foglalásaim</Link><Link to="/logout">Kilépés</Link></>
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Oops!"
  let details = "An unexpected error occurred."
  let stack: string | undefined

  if (isRouteErrorResponse(error)) {
    message = error.status === 404 ? "404" : "Error"
    details =
      error.status === 404
        ? "The requested page could not be found."
        : error.statusText || details
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message
    stack = error.stack
  }

  return (
    <main className="container mx-auto p-4 pt-16">
      <h1>{message}</h1>
      <p>{details}</p>
      {stack && (
        <pre className="w-full overflow-x-auto p-4">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  )
}
