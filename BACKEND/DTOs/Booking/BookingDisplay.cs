using RCS_PanzioProjekt.Models;
using System.ComponentModel.DataAnnotations;

namespace RCS_PanzioProjekt.DTOs.Booking
{
    public class BookingDisplay
    {
        public int Id { get; set; }
        public int? GuestId { get; set; }
        public int RoomId { get; set; }
        [Display(Name = "Vendég")]
        public string GuestName { get; set; }
        [Display(Name = "Szoba")]
        public string RoomAndFloor { get; set; }
        [Display(Name = "Érkezés")]
        public required DateTime CheckIn { get; set; }
        [Display(Name = "Távozás")]
        public required DateTime CheckOut { get; set; }
        [Display(Name = "Vendégek száma")]
        public required int NumberOfGuests { get; set; }
        [Display(Name = "Állapot")]
        public required BookingStatus Status { get; set; }
        [Display(Name = "Teljes ár")]
        public required decimal TotalPrice { get; set; }
        [Display(Name = "Felvétel ideje")]
        public required DateTime CreatedAt { get; set; }
    }
}
