using System.ComponentModel.DataAnnotations;
using RCS_PanzioProjekt.Models;

namespace RCS_PanzioProjekt.DTOs.Common
{
    public class BookingListQuery : PageQuery
    {
        [Range(1, int.MaxValue)]
        public int? GuestId { get; set; }

        public BookingStatus? Status { get; set; }

        public DateTime? FromDate { get; set; }

        public DateTime? ToDate { get; set; }
    }
}
