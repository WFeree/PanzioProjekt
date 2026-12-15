namespace RCS_PanzioProjekt.DTOs.Statistics
{
    public class StatisticsDashboardDto
    {
        public required DateOnly From { get; set; }
        public required DateOnly To { get; set; }
        public required StatisticsSummaryDto Summary { get; set; }
        public required List<RoomTypeOccupancyDto> OccupancyByRoomType { get; set; }
        public required List<RevenuePeriodDto> RevenueByMonth { get; set; }
        public required List<RoomRatingDto> RoomRatings { get; set; }
        public required List<TopGuestDto> TopGuests { get; set; }
    }

    public class StatisticsSummaryDto
    {
        public required int BookingCount { get; set; }
        public required decimal BookingValue { get; set; }
        public required double OccupancyRate { get; set; }
        public required long OccupiedRoomNights { get; set; }
        public required long AvailableRoomNights { get; set; }
        public double? AverageRating { get; set; }
        public required int ReviewCount { get; set; }
    }

    public class RoomTypeOccupancyDto
    {
        public int RoomTypeId { get; set; }
        public string RoomTypeName { get; set; } = "";
        public long RoomCount { get; set; }
        public long OccupiedRoomNights { get; set; }
        public long AvailableRoomNights { get; set; }
        public double OccupancyRate { get; set; }
    }

    public class RevenuePeriodDto
    {
        public required DateOnly PeriodStart { get; set; }
        public required decimal Revenue { get; set; }
        public required int BookingCount { get; set; }
    }

    public class RoomRatingDto
    {
        public required int RoomId { get; set; }
        public required int RoomNumber { get; set; }
        public required string RoomTypeName { get; set; }
        public double? AverageRating { get; set; }
        public required int ReviewCount { get; set; }
    }

    public class TopGuestDto
    {
        public required int GuestId { get; set; }
        public required string GuestName { get; set; }
        public required int BookingCount { get; set; }
        public required decimal BookingValue { get; set; }
    }

    public class RevenueMonthGroupDto
    {
        public int Year { get; set; }
        public int Month { get; set; }
        public decimal Revenue { get; set; }
        public int BookingCount { get; set; }
    }
}
