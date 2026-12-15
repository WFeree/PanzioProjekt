using RCS_PanzioProjekt.Models;
using System.ComponentModel.DataAnnotations;


namespace RCS_PanzioProjekt.DTOs.Booking
{
    public class BookingCreate
    {
        [Display(Name = "Vendég")]
        [Range(1, int.MaxValue, ErrorMessage = "A foglaló vendég kötelező.")]
        public int GuestId { get; set; }
        [Display(Name = "Szoba")]
        public int RoomId { get; set; }
        [Display(Name = "Érkezés")]
        public required DateTime CheckIn { get; set; }
        [Display(Name = "Távozás")]
        public required DateTime CheckOut { get; set; }
        [Display(Name = "Vendégek száma")]
        [Range(1, int.MaxValue, ErrorMessage = "Legalább egy vendég szükséges.")]
        public required int NumberOfGuests { get; set; }
        [Display(Name = "Állapot")]
        public required BookingStatus Status { get; set; }
    }
}
