import { useSyncExternalStore, type ReactNode } from "react"
import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router"
import type { Route } from "./+types/root"
import { getNavigationMode, subscribeToAuthChanges } from "~/lib/auth"
import { Button } from "~/components/ui/button"
import "./app.css"

const guestLinks = [
  { href: "/ujfoglalas", label: "Új foglalás" },
  { href: "/foglalasaim", label: "Foglalásaim" },
  { href: "/logout", label: "Kilépés" },
]

const adminLinks = [
  { href: "/foglalasok", label: "Foglalások" },
  { href: "/velemenyek", label: "Vélemények" },
  { href: "/vendegek", label: "Vendégek" },
  { href: "/szobatipusok", label: "Szobatípusok" },
  { href: "/szobak", label: "Szobák" },
  { href: "/kimutatasok", label: "Kimutatások" },
  { href: "/logout", label: "Kilépés" },
]

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="hu">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

export default function App() {
  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-background/95 shadow-sm backdrop-blur supports-backdrop-filter:bg-background/80">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <Link
            to="/"
            className="w-fit text-xl font-semibold tracking-tight text-primary"
          >
            Panzió
          </Link>
          <AuthLinks />
        </div>
      </header>
      <Outlet />
    </>
  )
}

function AuthLinks() {
  const mode = useSyncExternalStore(
    subscribeToAuthChanges,
    getNavigationMode,
    () => "anonymous"
  )

  const links =
    mode === "admin"
      ? adminLinks
      : mode === "guest"
        ? guestLinks
        : [
            { href: "/login", label: "Bejelentkezés" },
            { href: "/register", label: "Regisztráció" },
          ]

  return (
    <nav aria-label="Fő navigáció" className="flex flex-wrap gap-1">
      {links.map(({ href, label }) => (
        <Button
          key={href}
          variant={href === "/logout" ? "ghost" : "secondary"}
          size="sm"
          render={<Link to={href} />}
        >
          {label}
        </Button>
      ))}
    </nav>
  )
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = "Hiba történt"
  let details = "Váratlan hiba történt. Próbálja újra később."
  let stack: string | undefined

  if (isRouteErrorResponse(error)) {
    title =
      error.status === 404 ? "Az oldal nem található" : `Hiba (${error.status})`
    details =
      error.status === 404
        ? "A keresett oldal nem érhető el."
        : error.statusText || details
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message
    stack = error.stack
  }

  return (
    <main className="mx-auto grid min-h-[50vh] w-full max-w-3xl content-center gap-4 px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted-foreground">{details}</p>
      {stack && (
        <pre className="overflow-x-auto rounded-lg bg-muted p-4 text-sm">
          <code>{stack}</code>
        </pre>
      )}
      <Button className="w-fit" render={<Link to="/" />}>
        Vissza a főoldalra
      </Button>
    </main>
  )
}
