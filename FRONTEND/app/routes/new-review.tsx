import { useEffect, useState, type FormEvent } from "react"
import { Link, useParams, useNavigate } from "react-router"
import { ArrowLeft, Star } from "lucide-react"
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
import { Label } from "~/components/ui/label"
import { Textarea } from "~/components/ui/textarea"
import { api } from "~/lib/api"
import { getApiErrorMessage } from "~/lib/resources"

type Booking = {
  id: number
  status: string
  checkIn?: string
  checkOut?: string
}

export default function NewReviewPage() {
  const { foglalasid } = useParams()
  const navigate = useNavigate()
  const [booking, setBooking] = useState<Booking | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!foglalasid) return

    let active = true
    setLoading(true)
    setError("")

    api
      .get<Booking>(`/api/bookings/${foglalasid}`)
      .then((response) => {
        if (active) setBooking(response.data)
      })
      .catch(() => {
        if (active) setError("A foglalás adatait nem sikerült betölteni.")
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [foglalasid])

  const reviewAllowed = booking?.status === "Kijelentkezett"

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!foglalasid || !reviewAllowed) {
      setError("Értékelést csak lezárt, kijelentkezett foglalásról lehet írni.")
      return
    }

    const formData = new FormData(event.currentTarget)
    setSaving(true)
    setError("")

    try {
      await api.post("/api/reviews", {
        bookingId: Number(foglalasid),
        rating: Number(formData.get("rating")),
        comment: String(formData.get("comment") ?? ""),
      })

      navigate("/foglalasaim")
    } catch (reason) {
      setError(getApiErrorMessage(reason, "Az értékelés mentése nem sikerült."))
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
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
            Vendégélmény
          </p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Vélemény írása
          </h1>
          <p className="text-muted-foreground">
            Ossza meg tapasztalatát, hogy segítsen a következő vendégeknek.
          </p>
        </div>
      </header>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Nem sikerült elküldeni az értékelést</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card aria-live="polite">
        <CardHeader>
          <CardTitle>Értékelés feltétele</CardTitle>
          <CardDescription>
            {loading
              ? "Ellenőrizzük a foglalás állapotát."
              : reviewAllowed
                ? "A foglalás lezárult. Már megoszthatja tapasztalatát."
                : "Véleményt csak a kijelentkezést követően lehet beküldeni."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p role="status" className="text-sm text-muted-foreground">
              Foglalás ellenőrzése…
            </p>
          ) : booking ? (
            <p className="text-sm text-muted-foreground">
              Foglalás #{booking.id} · Állapot: {booking.status}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              A foglalás nem található.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Star className="size-5 text-primary" aria-hidden="true" />
            <CardTitle>Az Ön értékelése</CardTitle>
          </div>
          <CardDescription>
            Válasszon egy pontszámot, és írja le röviden a tapasztalatait.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-5" onSubmit={submitReview}>
            <div className="grid max-w-xs gap-2">
              <Label htmlFor="review-rating">Értékelés (1–5) *</Label>
              <Input
                id="review-rating"
                type="number"
                name="rating"
                min={1}
                max={5}
                required
                disabled={!reviewAllowed || loading}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="review-comment">Vélemény</Label>
              <Textarea
                id="review-comment"
                name="comment"
                rows={5}
                placeholder="Mi tetszett a legjobban?"
                disabled={!reviewAllowed || loading}
              />
            </div>

            <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                render={<Link to="/foglalasaim" />}
              >
                Mégse
              </Button>
              <Button
                type="submit"
                disabled={saving || loading || !reviewAllowed}
              >
                {saving ? "Értékelés küldése…" : "Értékelés elküldése"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
