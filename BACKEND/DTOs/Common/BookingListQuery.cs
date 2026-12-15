using System.ComponentModel.DataAnnotations;

namespace RCS_PanzioProjekt.DTOs.Common
{
    public class BookingListQuery : PageQuery
    {
        [Range(1, int.MaxValue)]
        public int? GuestId { get; set; }
    }
}
