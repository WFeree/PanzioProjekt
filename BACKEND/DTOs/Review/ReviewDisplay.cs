namespace RCS_PanzioProjekt.DTOs.Review
{
    public class ReviewDisplay
    {
        public int Id { get; set; }
        public required int BookingId { get; set; }
        public required string GuestName { get; set; }
        public required string RoomAndFloor { get; set; }
        public required float Rating { get; set; }
        public string? Comment { get; set; }
        public required DateTime CreatedAt { get; set; }
    }
}
