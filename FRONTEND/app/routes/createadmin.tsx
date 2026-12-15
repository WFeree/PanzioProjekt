import { useState } from "react"
import { Link, useNavigate } from "react-router"
import axios from "axios"
import { api } from "~/lib/api"
import InputPwd from "~/components/InputPwd"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"

type FieldErrors = Partial<Record<"name" | "email" | "phone" | "password", string>>

const CreateAdmin = () => {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})

    const fd = new FormData(e.currentTarget)
    const password = String(fd.get("password") ?? "")
    if (password !== String(fd.get("confirmPassword") ?? "")) {
      setFieldErrors({ password: "A két jelszó nem egyezik." })
      return
    }

    setLoading(true)
    const phone = String(fd.get("phone") ?? "").trim()

    try {
      await api.post("/api/auth/admin", {
        name: String(fd.get("name") ?? "").trim(),
        email: String(fd.get("email") ?? "").trim(),
        phone: phone || null,
        password,
      })

      navigate("/login", { state: { registered: true, accountType: "admin" } })
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status

        if (status === 403) {
          setError("Már létezik admin fiók. Újabb admin felvételéhez jelentkezzen be adminisztrátorként.")
        } else if (status === 409) {
          setFieldErrors({ email: "Ezzel az email címmel már regisztráltak." })
        } else if (status === 400) {
          const errors = err.response?.data?.errors as Record<string, string[]> | undefined
          if (errors) {
            const mapped: FieldErrors = {}
            for (const [key, messages] of Object.entries(errors)) {
              const field = (key.charAt(0).toLowerCase() + key.slice(1)) as keyof FieldErrors
              mapped[field] = messages[0]
            }
            setFieldErrors(mapped)
          } else {
            setError("Kérjük, ellenőrizze a megadott adatokat.")
          }
        } else if (!err.response) {
          setError("A szerver nem érhető el. Próbálja újra később.")
        } else {
          setError("Váratlan hiba történt.")
        }
      } else {
        setError("Váratlan hiba történt.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex justify-center items-center min-h-screen">
      <Card className="w-[90%] max-w-125 md:max-w-125 my-4">
        <CardHeader className="flex flex-col items-center text-center">
          <CardTitle className="font-bold text-xl">Admin fiók létrehozása</CardTitle>
          <CardDescription>
            Ha még nincs admin fiók, itt hozható létre az első. Később új admint csak bejelentkezett admin vehet fel.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="admin_name">Név<span className="text-red-600">*</span></Label>
                <Input id="admin_name" name="name" autoComplete="name" required maxLength={100} aria-invalid={!!fieldErrors.name} />
                {fieldErrors.name && <p className="text-sm text-destructive">{fieldErrors.name}</p>}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="admin_email">Email cím<span className="text-red-600">*</span></Label>
                <Input id="admin_email" name="email" type="email" autoComplete="email" required maxLength={254} aria-invalid={!!fieldErrors.email} />
                {fieldErrors.email && <p className="text-sm text-destructive">{fieldErrors.email}</p>}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="admin_phone">Telefonszám</Label>
                <Input id="admin_phone" name="phone" type="tel" autoComplete="tel" maxLength={30} aria-invalid={!!fieldErrors.phone} />
                {fieldErrors.phone && <p className="text-sm text-destructive">{fieldErrors.phone}</p>}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="admin_password">Jelszó<span className="text-red-600">*</span></Label>
                <InputPwd id="admin_password" name="password" autoComplete="new-password" required minLength={8} maxLength={100} />
                <p className="text-xs text-muted-foreground">Legalább 8 karakter.</p>
                {fieldErrors.password && <p className="text-sm text-destructive">{fieldErrors.password}</p>}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="admin_confirm_password">Jelszó megerősítése<span className="text-red-600">*</span></Label>
                <InputPwd id="admin_confirm_password" name="confirmPassword" autoComplete="new-password" required minLength={8} maxLength={100} />
              </div>
            </div>

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

            <div className="flex flex-col gap-3 mt-2">
              <Button className="w-full" type="submit" disabled={loading}>
                {loading ? "Admin fiók létrehozása..." : "Admin fiók létrehozása"}
              </Button>
              <Link to="/login" className="text-blue-500 hover:underline text-center text-sm">Vissza a bejelentkezéshez</Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default CreateAdmin
