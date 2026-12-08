import InputPwd from "../components/InputPwd"
import { Button } from "../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"

const page = () => {
  return (
    <div className="flex justify-center items-center min-h-screen">
      <Card className="w-[90%] max-w-125 md:max-w-125 my-4">
        <CardHeader className="flex justify-center items-center flex-col">
          <CardTitle className="font-bold text-xl">Hozza létre fiókját</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-4 md:flex-row">
              <div className="flex flex-col gap-2 flex-1">
                <Label htmlFor="regi_fname">Keresztnév</Label>
                <Input type="text" id="regi_fname" autoComplete="given-name"/>
              </div>
              <div className="flex flex-col gap-2 flex-1">
                <Label htmlFor="regi_lname">Vezetéknév</Label>
                <Input type="text" id="regi_lname" autoComplete="family-name"/>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="regi_email">Email cím</Label>
              <Input id="regi_email" autoComplete="email"/>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="regi_pwd">Jelszó</Label>
              <InputPwd id="regi_pwd" autoComplete="new-password"/>
            </div>
          </div>
          <div className="flex flex-col gap-4 mt-4">
            <Button className="w-full" type="submit">Fiók létrehozása</Button>
            <span className="md:mx-auto text-muted-foreground  whitespace-nowrap text-center text-sm">Van már fiókja? <a href="/login" className="text-blue-500 hover:underline">Lépjen be itt!</a></span>
            <CardDescription className="text-[12px] md:mx-auto text-center text-xs">A regisztráicóval elfogadja a <br className="block md:hidden"/><u>Felhasználási feltételeket</u><br className="hidden md:block"/> és az <u>Adatkezelési tájékoztatót</u></CardDescription>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default page