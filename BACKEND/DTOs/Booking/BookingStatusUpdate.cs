using System.ComponentModel.DataAnnotations;
using RCS_PanzioProjekt.Models;

namespace RCS_PanzioProjekt.DTOs.Booking
{
    public class BookingStatusUpdate
    {
        [EnumDataType(typeof(BookingStatus))]
        public required BookingStatus Status { get; set; }
    }
}
