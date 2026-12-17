// ---------- Auth ----------
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  guest: GuestDisplay;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  sortBy: string;
  sortDirection: "asc" | "desc";
}

// ---------- Guest ----------
export interface GuestDisplay {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  isAdmin: boolean;
  registeredAt: string;      // ISO date-time string
  bookingCount: number;
}

export interface GuestCreate {
  name: string;
  email: string;
  phone?: string | null;
  password: string;
}

export interface GuestEdit {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
}

// ---------- RoomType ----------
export interface RoomTypeDisplay {
  id: number;
  name: string;
  capacity: number;
  pricePerNight: number;
  description?: string | null;
  roomCount: number;
}

export interface RoomTypeCreate {
  name: string;
  capacity: number;
  pricePerNight: number;
  description?: string | null;
}

export interface RoomTypeEdit extends RoomTypeCreate {
  id: number;
}

// ---------- Room ----------
export interface RoomDisplay {
  id: number;
  number: number;
  floor: number;
  roomType: string;
  isActive: boolean;
}

export interface RoomCreate {
  number: number;
  floor: number;
  roomTypeId: number;
  isActive: boolean;
}

export interface RoomEdit extends RoomCreate {
  id: number;
}

// ---------- Booking ----------
export type BookingStatus =
  | "Függő"
  | "Megerősített"
  | "Bejelentkezett"
  | "Kijelentkezett"
  | "Lemondott";

export interface BookingDisplay {
  id: number;
  guestName: string;
  roomAndFloor: string;
  checkIn: string;
  checkOut: string;
  numberOfGuests: number;
  status: BookingStatus;
  totalPrice: number;
  createdAt: string;
}

export interface BookingCreate {
  guestId: number;
  roomId: number;
  checkIn: string;
  checkOut: string;
  numberOfGuests: number;
  status: BookingStatus;
}

export interface BookingEdit {
  id: number;
  guestId?: number | null;
  roomId: number;
  checkIn: string;
  checkOut: string;
  numberOfGuests: number;
  status: BookingStatus;
}

// ---------- Review ----------
export interface ReviewDisplay {
  id: number;
  bookingId: number;
  guestName: string;
  roomAndFloor: string;
  rating: number;
  comment?: string | null;
  createdAt: string;
}

export interface ReviewCreate {
  bookingId: number;
  rating: number;
  comment?: string | null;
}

export interface ReviewEdit extends ReviewCreate {
  id: number;
}
