using RCS_PanzioProjekt.Models;
using System.ComponentModel.DataAnnotations;


namespace RCS_PanzioProjekt.DTOs.Booking
{
    public class BookingCreate
    {
        [Display(Name = "Vendég")]
        public int GuestId { get; set; }
        [Display(Name = "Szoba")]
        public int RoomId { get; set; }
        [Display(Name = "Érkezés")]
        public required DateTime CheckIn { get; set; }
        [Display(Name = "Távozás")]
        public required DateTime CheckOut { get; set; }
        [Display(Name = "Vendégek száma")]
        public required int NumberOfGuests { get; set; }
        [Display(Name = "Állapot")]
        public required BookingStatus Status { get; set; }
    }
}
