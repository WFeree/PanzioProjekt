using System.ComponentModel.DataAnnotations;

namespace RCS_PanzioProjekt.DTOs.Review
{
    public class ReviewEdit
    {
        public int Id { get; set; }
        public required int BookingId { get; set; }
        [Range(1, 5)]
        public required float Rating { get; set; }
        public string? Comment { get; set; }
    }
}
