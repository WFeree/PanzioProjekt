# RCS_PanzioProjekt

## 1. Indítási lépések:
- a BACKEND mappában a megszokott módon (akár editorból) elindítjuk a projektet.
- a FRONTEND mappában vagy Docker használatával, vagy ha nincs, akkor `npm ci && npm run dev` parancsok használatával elindítjuk a frontendet. 

Ezt követően meg tudjuk nyitni az oldalt a http://localhost:5173/ címen.

## 2. Felhasználók és bejelentkezés
A navigációs sávban találjuk bejelentkezés előtt a regisztráció és bejelentkezés gombokat. Ha már van felhasználónk, egyértelműen a bejelentkezésre kattintva haladunk tovább. Egyéb esetben egy új vendég regisztrációjához használhatjuk a regisztráció fület és az utasításokat ott. 
Az admin felhasználó  belépési adatai:

- email: admin@admin.com
- jelszó: Admin222

## 3. Egyéb beadandó fájlok
- Az adatbázis séma a BACKEND mappában található egy képfájlként
- Az önértékelés a BACKEND mappában található a tanulók neveivel a fájlok neveként (.md fájlok)
- a .http fájl a BACKEND mappában található

## 4. Üzleti elvek, amik eltérnek a feladattól
- A vendég objektumok törölhetők, de nem kaszkádolódnak a booking objektumok, hogy lehessen visszamenőleges elszámolásokat írni.

## 5. Végpontok
// FERI IDE JÖSSZ TE