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

### Auth – Hitelesítés

| Metódus | Végpont                          | Leírás                                                                                                       |
| -------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| POST     | `/api/auth/register` | Új vendégfelhasználó regisztrálása a megadott adatok alapján.                                           |
| POST     | `/api/auth/admin`    | Új adminisztrátori felhasználó létrehozása.                                                              |
| POST     | `/api/auth/login`    | Felhasználó bejelentkeztetése, valamint a hozzá tartozó JWT token és felhasználói adatok visszaadása. |

### Bookings – Foglalások

| Metódus | Végpont                                 | Leírás                                                                                       |
| -------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------- |
| GET      | `/api/bookings`             | Foglalások listázása szűrési, keresési, rendezési és lapozási lehetőségekkel.       |
| POST     | `/api/bookings`             | Új szállásfoglalás létrehozása a megadott vendég, szoba és foglalási adatok alapján. |
| GET      | `/api/bookings/{id}`        | Egy adott foglalás részletes adatainak lekérdezése azonosító alapján.                   |
| PUT      | `/api/bookings/{id}`        | Egy meglévő foglalás adatainak teljes körű módosítása.                                 |
| DELETE   | `/api/bookings/{id}`        | Egy adott foglalás törlése azonosító alapján.                                            |
| PATCH    | `/api/bookings/{id}/status` | Egy adott foglalás státuszának módosítása.                                               |

### Guests – Vendégek

| Metódus | Végpont                        | Leírás                                                                       |
| -------- | ------------------------------- | ------------------------------------------------------------------------------ |
| GET      | `/api/guests`      | Vendégek listázása keresési, rendezési és lapozási lehetőségekkel.    |
| POST     | `/api/guests`      | Új vendég létrehozása a megadott személyes és bejelentkezési adatokkal. |
| GET      | `/api/guests/{id}` | Egy adott vendég részletes adatainak lekérdezése azonosító alapján.     |
| PUT      | `/api/guests/{id}` | Egy meglévő vendég adatainak módosítása.                                 |
| DELETE   | `/api/guests/{id}` | Egy adott vendég törlése azonosító alapján.                              |

### Reviews – Értékelések

| Metódus | Végpont                         | Leírás                                                                                                      |
| -------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| GET      | `/api/reviews`      | Értékelések listázása keresési, rendezési és lapozási lehetőségekkel.                              |
| POST     | `/api/reviews`      | Új értékelés rögzítése egy foglaláshoz, pontszám és opcionális szöveges vélemény megadásával. |
| GET      | `/api/reviews/{id}` | Egy adott értékelés részletes adatainak lekérdezése azonosító alapján.                               |
| PUT      | `/api/reviews/{id}` | Egy meglévő értékelés adatainak módosítása.                                                           |
| DELETE   | `/api/reviews/{id}` | Egy adott értékelés törlése azonosító alapján.                                                        |

### Rooms – Szobák

| Metódus | Végpont                       | Leírás                                                                                           |
| -------- | ------------------------------ | -------------------------------------------------------------------------------------------------- |
| GET      | `/api/rooms`      | Szobák listázása keresési, rendezési és lapozási lehetőségekkel.                          |
| POST     | `/api/rooms`      | Új szoba létrehozása az emelet, szobaszám, szobatípus és aktivitási állapot megadásával. |
| GET      | `/api/rooms/{id}` | Egy adott szoba részletes adatainak lekérdezése azonosító alapján.                           |
| PUT      | `/api/rooms/{id}` | Egy meglévő szoba adatainak módosítása.                                                       |
| DELETE   | `/api/rooms/{id}` | Egy adott szoba törlése azonosító alapján.                                                    |

### RoomTypes – Szobatípusok

| Metódus | Végpont                            | Leírás                                                                                                       |
| -------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| GET      | `/api/room-types`      | Szobatípusok listázása keresési, rendezési és lapozási lehetőségekkel.                                |
| POST     | `/api/room-types`      | Új szobatípus létrehozása a név, férőhely, éjszakánkénti ár és opcionális leírás megadásával. |
| GET      | `/api/room-types/{id}` | Egy adott szobatípus részletes adatainak lekérdezése azonosító alapján.                                 |
| PUT      | `/api/room-types/{id}` | Egy meglévő szobatípus adatainak módosítása.                                                             |
| DELETE   | `/api/room-types/{id}` | Egy adott szobatípus törlése azonosító alapján.                                                          |

### Statistics – Statisztikák

| Metódus | Végpont                                 | Leírás                                                                                                                                                                  |
| -------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET      | `/api/statistics/dashboard` | A megadott időszakra vonatkozó szálláshelyi statisztikák lekérdezése, beleértve a bevételeket, kihasználtságot, értékeléseket és legaktívabb vendégeket. |


