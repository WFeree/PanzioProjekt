import { index, route } from "@react-router/dev/routes"

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("register", "routes/register.tsx"),
  route("createadmin", "routes/createadmin.tsx"),
  route("ujfoglalas", "routes/new-booking.tsx"),
  route("foglalasaim", "routes/my-bookings.tsx"),
  route("foglalasaim/:id", "routes/my-booking-detail.tsx"),
  route("ujvelemeny/:foglalasid", "routes/new-review.tsx"),
  route("foglalasok", "routes/bookings.tsx"),
  route("foglalasok/:id", "routes/booking-detail.tsx"),
  route("velemenyek", "routes/reviews.tsx"),
  route("velemenyek/:id", "routes/review-detail.tsx"),
  route("vendegek", "routes/guests.tsx"),
  route("vendegek/:id", "routes/guest-detail.tsx"),
  route("szobatipusok", "routes/room-types.tsx"),
  route("szobatipusok/:id", "routes/room-type-detail.tsx"),
  route("szobak", "routes/rooms.tsx"),
  route("szobak/:id", "routes/room-detail.tsx"),
  route("kimutatasok", "routes/statistics.tsx"),
  route("logout", "routes/logout.tsx"),
]
