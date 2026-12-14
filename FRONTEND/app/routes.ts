import { index, route } from "@react-router/dev/routes";

export default [
    index("routes/home.tsx"),
    route("login", "routes/login.tsx"),
    route("register", "routes/register.tsx"),
    route("admin", "routes/admin.tsx"),
    route("ujfoglalas", "routes/resource.tsx", { id: "new-booking" }),
    route("foglalasaim", "routes/resource.tsx", { id: "my-bookings" }),
    route("foglalasaim/:id", "routes/resource.tsx", { id: "booking-detail" }),
    route("ujvelemeny/:foglalasid", "routes/resource.tsx", { id: "new-review" }),
    route("foglalasok", "routes/resource.tsx", { id: "bookings" }),
    route("foglalasok/:id", "routes/resource.tsx", { id: "booking-admin-detail" }),
    route("velemenyek", "routes/resource.tsx", { id: "reviews" }),
    route("velemenyek/:id", "routes/resource.tsx", { id: "review-detail" }),
    route("vendegek", "routes/resource.tsx", { id: "guests" }),
    route("vendegek/:id", "routes/resource.tsx", { id: "guest-detail" }),
    route("szobatipusok", "routes/resource.tsx", { id: "room-types" }),
    route("szobatipusok/:id", "routes/resource.tsx", { id: "room-type-detail" }),
    route("szobak", "routes/resource.tsx", { id: "rooms" }),
    route("szobak/:id", "routes/resource.tsx", { id: "room-detail" }),
    route("kimutatasok", "routes/resource.tsx", { id: "statistics" }),
    route("logout", "routes/resource.tsx", { id: "logout" }),
];
