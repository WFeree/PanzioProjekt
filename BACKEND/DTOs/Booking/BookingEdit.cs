using RCS_PanzioProjekt.Models;
using System.ComponentModel.DataAnnotations;

namespace RCS_PanzioProjekt.DTOs.Booking
{
    public class BookingEdit
    {
        public int Id { get; set; }
        [Range(1, int.MaxValue, ErrorMessage = "A foglaló vendég kötelező.")]
        public int GuestId { get; set; }
        public required int RoomId { get; set; }
        public required DateTime CheckIn { get; set; }
        public required DateTime CheckOut { get; set; }
        [Range(1, int.MaxValue)]
        public required int NumberOfGuests { get; set; }
        public required BookingStatus Status { get; set; }
    }
}
