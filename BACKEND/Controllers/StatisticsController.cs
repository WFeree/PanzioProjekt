using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RCS_PanzioProjekt.Data;
using RCS_PanzioProjekt.DTOs.Statistics;
using RCS_PanzioProjekt.Models;

namespace RCS_PanzioProjekt.Controllers
{
    [ApiController]
    [Authorize(Roles = "Admin")]
    [Route("api/statistics")]
    public class StatisticsController(HotelDbContext context) : ControllerBase
    {
        [HttpGet("dashboard")]
        public async Task<ActionResult<StatisticsDashboardDto>> GetDashboard(
            [FromQuery] StatisticsQuery query,
            CancellationToken cancellationToken)
        {
            var today = DateOnly.FromDateTime(DateTime.Today);
            var currentMonth = new DateOnly(today.Year, today.Month, 1);
            var from = query.From ?? currentMonth.AddMonths(-11);
            var to = query.To ?? today;

            if (from > to)
                return BadRequest(new ProblemDetails { Title = "A kezdődátum nem lehet később a záródátumnál." });
            if (to == DateOnly.MaxValue)
                return BadRequest(new ProblemDetails { Title = "A megadott záródátum nem használható." });

            var fromDateTime = from.ToDateTime(TimeOnly.MinValue);
            var toExclusive = to.AddDays(1).ToDateTime(TimeOnly.MinValue);
            var periodDays = to.DayNumber - from.DayNumber + 1;
            var cancelledStatus = (int)BookingStatus.Lemondott;

            var revenueBookings = context.Bookings.AsNoTracking()
                .Where(booking => booking.Status != BookingStatus.Lemondott
                    && booking.CheckIn >= fromDateTime
                    && booking.CheckIn < toExclusive);

            var revenueByMonthRows = await revenueBookings
                .GroupBy(booking => new { booking.CheckIn.Year, booking.CheckIn.Month })
                .Select(group => new RevenueMonthGroupDto
                {
                    Year = group.Key.Year,
                    Month = group.Key.Month,
                    Revenue = group.Sum(booking => booking.TotalPrice),
                    BookingCount = group.Count()
                })
                .ToListAsync(cancellationToken);

            var revenueLookup = revenueByMonthRows.ToDictionary(
                row => (row.Year, row.Month),
                row => row);
            var revenueByMonth = new List<RevenuePeriodDto>();
            var firstMonth = new DateOnly(from.Year, from.Month, 1);
            var lastMonth = new DateOnly(to.Year, to.Month, 1);
            for (var month = firstMonth; month <= lastMonth; month = month.AddMonths(1))
            {
                revenueLookup.TryGetValue((month.Year, month.Month), out var row);
                revenueByMonth.Add(new RevenuePeriodDto
                {
                    PeriodStart = month,
                    Revenue = row?.Revenue ?? 0m,
                    BookingCount = row?.BookingCount ?? 0
                });
            }

            var totalBookingValue = await revenueBookings
                .SumAsync(booking => (decimal?)booking.TotalPrice, cancellationToken) ?? 0m;
            var bookingCount = await revenueBookings.CountAsync(cancellationToken);

            var occupancyByRoomType = await context.Database
                .SqlQuery<RoomTypeOccupancyDto>($"""
                    SELECT
                        rt.Id AS RoomTypeId,
                        rt.Name AS RoomTypeName,
                        COUNT(DISTINCT room.Id) AS RoomCount,
                        COALESCE(SUM(CASE
                            WHEN booking.Id IS NULL THEN 0
                            ELSE CAST(
                                julianday(date(MIN(booking.CheckOut, {toExclusive}))) -
                                julianday(date(MAX(booking.CheckIn, {fromDateTime})))
                                AS INTEGER)
                        END), 0) AS OccupiedRoomNights,
                        COUNT(DISTINCT room.Id) * {periodDays} AS AvailableRoomNights,
                        CASE WHEN COUNT(DISTINCT room.Id) = 0 THEN 0.0
                            ELSE MIN(100.0, COALESCE(SUM(CASE
                                WHEN booking.Id IS NULL THEN 0
                                ELSE CAST(
                                    julianday(date(MIN(booking.CheckOut, {toExclusive}))) -
                                    julianday(date(MAX(booking.CheckIn, {fromDateTime})))
                                    AS INTEGER)
                            END), 0) * 100.0 /
                                (COUNT(DISTINCT room.Id) * {periodDays}))
                        END AS OccupancyRate
                    FROM RoomTypes AS rt
                    LEFT JOIN Rooms AS room ON room.RoomTypeId = rt.Id AND room.IsActive = 1
                    LEFT JOIN Bookings AS booking ON booking.RoomId = room.Id
                        AND booking.Status <> {cancelledStatus}
                        AND booking.CheckIn < {toExclusive}
                        AND booking.CheckOut > {fromDateTime}
                    GROUP BY rt.Id, rt.Name
                    ORDER BY rt.Name
                    """)
                .ToListAsync(cancellationToken);

            var roomRatingsSource = context.Reviews.AsNoTracking()
                .Where(review => review.CreatedAt >= fromDateTime && review.CreatedAt < toExclusive);
            var roomRatings = await context.Rooms.AsNoTracking()
                .Select(room => new RoomRatingDto
                {
                    RoomId = room.Id,
                    RoomNumber = room.Number,
                    RoomTypeName = room.RoomType.Name,
                    AverageRating = roomRatingsSource
                        .Where(review => review.Booking.RoomId == room.Id)
                        .Average(review => (double?)review.Rating),
                    ReviewCount = roomRatingsSource.Count(review => review.Booking.RoomId == room.Id)
                })
                .OrderByDescending(room => room.AverageRating)
                .ThenBy(room => room.RoomNumber)
                .ToListAsync(cancellationToken);

            var reviewCount = await roomRatingsSource.CountAsync(cancellationToken);
            var averageRating = await roomRatingsSource
                .AverageAsync(review => (double?)review.Rating, cancellationToken);

            var guestBookings = context.Bookings.AsNoTracking()
                .Where(booking => booking.GuestId != null
                    && booking.Status != BookingStatus.Lemondott
                    && booking.CheckIn >= fromDateTime
                    && booking.CheckIn < toExclusive)
                .Join(context.Guests.AsNoTracking(),
                    booking => booking.GuestId!.Value,
                    guest => guest.Id,
                    (booking, guest) => new
                    {
                        GuestId = guest.Id,
                        GuestName = guest.Name,
                        booking.TotalPrice
                    });

            var topGuests = await guestBookings
                .GroupBy(item => new { item.GuestId, item.GuestName })
                .Select(group => new TopGuestDto
                {
                    GuestId = group.Key.GuestId,
                    GuestName = group.Key.GuestName,
                    BookingCount = group.Count(),
                    BookingValue = group.Sum(item => item.TotalPrice)
                })
                .OrderByDescending(guest => guest.BookingCount)
                .ThenBy(guest => guest.GuestName)
                .Take(5)
                .ToListAsync(cancellationToken);

            var occupiedRoomNights = occupancyByRoomType.Sum(roomType => roomType.OccupiedRoomNights);
            var availableRoomNights = occupancyByRoomType.Sum(roomType => roomType.AvailableRoomNights);
            var overallOccupancyRate = availableRoomNights == 0
                ? 0
                : Math.Min(100, occupiedRoomNights * 100d / availableRoomNights);

            return Ok(new StatisticsDashboardDto
            {
                From = from,
                To = to,
                Summary = new StatisticsSummaryDto
                {
                    BookingCount = bookingCount,
                    BookingValue = totalBookingValue,
                    OccupancyRate = overallOccupancyRate,
                    OccupiedRoomNights = occupiedRoomNights,
                    AvailableRoomNights = availableRoomNights,
                    AverageRating = averageRating,
                    ReviewCount = reviewCount
                },
                OccupancyByRoomType = occupancyByRoomType,
                RevenueByMonth = revenueByMonth,
                RoomRatings = roomRatings,
                TopGuests = topGuests
            });
        }
    }
}
