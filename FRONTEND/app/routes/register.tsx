import { useState } from "react"
import { Link, useNavigate } from "react-router"
import axios from "axios"
import { api } from "~/lib/api"
import InputPwd from "../components/InputPwd"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"

type FieldErrors = Partial<Record<"name" | "email" | "phone" | "password", string>>

const Register = () => {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setFieldErrors({})
    setLoading(true)

    const fd = new FormData(e.currentTarget)
    const phone = String(fd.get("phone") ?? "").trim()

    try {
      await api.post("/api/auth/register", {
        name: String(fd.get("name") ?? "").trim(),
        email: String(fd.get("email") ?? "").trim(),
        phone: phone || null,
        password: String(fd.get("password") ?? ""),
      })

      navigate("/login", { state: { registered: true } })
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status

        if (status === 409) {
          setFieldErrors({ email: "Ezzel az email címmel már regisztráltak." })
        } else if (status === 400) {
          // ASP.NET validation shape: { errors: { Email: ["..."], Password: ["..."] } }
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
        <CardHeader className="flex justify-center items-center flex-col">
          <CardTitle className="font-bold text-xl">Hozza létre fiókját a foglaláshoz</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="regi_name">Név<span className="text-red-600">*</span></Label>
                <Input
                  type="text" id="regi_name" name="name" autoComplete="name"
                  required maxLength={100} aria-invalid={!!fieldErrors.name}
                />
                {fieldErrors.name && <p className="text-sm text-destructive">{fieldErrors.name}</p>}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="regi_email">Email cím<span className="text-red-600">*</span></Label>
                <Input
                  id="regi_email" name="email" type="email" autoComplete="email"
                  required aria-invalid={!!fieldErrors.email}
                />
                {fieldErrors.email && <p className="text-sm text-destructive">{fieldErrors.email}</p>}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="regi_phone">Telefonszám</Label>
                <Input
                  id="regi_phone" name="phone" type="tel" autoComplete="tel"
                  maxLength={30} aria-invalid={!!fieldErrors.phone}
                />
                {fieldErrors.phone && <p className="text-sm text-destructive">{fieldErrors.phone}</p>}
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="regi_pwd">Jelszó<span className="text-red-600">*</span></Label>
                <InputPwd
                  id="regi_pwd" name="password" autoComplete="new-password"
                  required minLength={8} maxLength={100}
                />
                <p className="text-xs text-muted-foreground">Legalább 8 karakter.</p>
                {fieldErrors.password && <p className="text-sm text-destructive">{fieldErrors.password}</p>}
              </div>
            </div>

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

            <div className="flex flex-col gap-4 mt-4">
              <Button className="w-full" type="submit" disabled={loading}>
                {loading ? "Fiók létrehozása..." : "Fiók létrehozása"}
              </Button>
              <span className="md:mx-auto text-muted-foreground whitespace-nowrap text-center text-sm">
                Van már fiókja?{" "}
                <Link to="/login" className="text-blue-500 hover:underline">Lépjen be itt!</Link>
              </span>
              <CardDescription className="text-[12px] md:mx-auto text-center text-xs">
                A regisztrációval elfogadja a <br className="block md:hidden" />
                <u>Felhasználási feltételeket</u>
                <br className="hidden md:block" /> és az <u>Adatkezelési tájékoztatót</u>
              </CardDescription>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default Register