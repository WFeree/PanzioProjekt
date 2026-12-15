using Microsoft.AspNetCore.Mvc;
using RCS_PanzioProjekt.Data;
using RCS_PanzioProjekt.Models;
using Microsoft.EntityFrameworkCore;
using RCS_PanzioProjekt.DTOs.Booking;
using RCS_PanzioProjekt.DTOs.Common;

namespace RCS_PanzioProjekt.Controllers
{
    [ApiController]
    [Route("api/bookings")]
    public class BookingsController(HotelDbContext context) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<PagedResult<BookingDisplay>>> GetAll(
            [FromQuery] BookingListQuery pageQuery,
            CancellationToken cancellationToken)
        {
            var source = context.Bookings.AsNoTracking().AsQueryable();
            if (pageQuery.GuestId is int guestId)
                source = source.Where(booking => booking.GuestId == guestId);

            var search = pageQuery.Search?.Trim();
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.ToLower();
                var hasNumber = int.TryParse(search, out var number);
                var hasStatus = Enum.TryParse<BookingStatus>(search, true, out var status);
                var hasPrice = decimal.TryParse(search, out var price);
                var hasDate = DateTime.TryParse(search, out var date);
                source = source.Where(booking =>
                    (booking.Guest != null && booking.Guest.Name.ToLower().Contains(term)) ||
                    (booking.Guest != null && booking.Guest.Email.ToLower().Contains(term)) ||
                    (hasNumber && (booking.Id == number || booking.Room.Number == number || booking.NumberOfGuests == number)) ||
                    (hasStatus && booking.Status == status) ||
                    (hasPrice && booking.TotalPrice == price) ||
                    (hasDate && (booking.CheckIn.Date == date.Date || booking.CheckOut.Date == date.Date)));
            }

            var sortBy = pageQuery.SortBy.ToLowerInvariant();
            var descending = pageQuery.IsDescending;
            if (!new[] { "id", "guestname", "roomandfloor", "checkin", "checkout", "numberofguests", "status", "totalprice", "createdat" }.Contains(sortBy))
                return BadRequest(new ProblemDetails { Title = "Unsupported sort field." });

            IOrderedQueryable<Booking> ordered = sortBy switch
            {
                "guestname" => QueryableSort.OrderBy(source, booking => booking.Guest == null ? "" : booking.Guest.Name, descending),
                "roomandfloor" => QueryableSort.OrderBy(source, booking => booking.Room.Floor, descending),
                "checkin" => QueryableSort.OrderBy(source, booking => booking.CheckIn, descending),
                "checkout" => QueryableSort.OrderBy(source, booking => booking.CheckOut, descending),
                "numberofguests" => QueryableSort.OrderBy(source, booking => booking.NumberOfGuests, descending),
                "status" => QueryableSort.OrderBy(source, booking => booking.Status, descending),
                "totalprice" => QueryableSort.OrderBy(source, booking => booking.TotalPrice, descending),
                "createdat" => QueryableSort.OrderBy(source, booking => booking.CreatedAt, descending),
                _ => QueryableSort.OrderBy(source, booking => booking.Id, descending)
            };
            if (sortBy == "roomandfloor")
                ordered = QueryableSort.ThenBy(ordered, booking => booking.Room.Number, descending);
            ordered = QueryableSort.ThenBy(ordered, booking => booking.Id, false);

            var page = await PagedResults.FromQueryAsync(ordered.Select(ToDisplay()), pageQuery, cancellationToken);
            return Ok(page);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<BookingDisplay>> GetById(int id, CancellationToken cancellationToken)
        {
            var item = await context.Bookings
                .Where(booking => booking.Id == id)
                .Select(ToDisplay())
                .FirstOrDefaultAsync(cancellationToken);

            return item is null ? NotFound() : Ok(item);
        }

        [HttpPost]
        public async Task<ActionResult<BookingDisplay>> Create(BookingCreate request, CancellationToken cancellationToken)
        {
            if (request.CheckOut.Date <= request.CheckIn.Date)
                return BadRequest(new ProblemDetails { Title = "Check-out must be after check-in." });

            var roomType = await context.Rooms
                .Where(room => room.Id == request.RoomId)
                .Select(room => room.RoomType)
                .FirstOrDefaultAsync(cancellationToken);
            if (roomType is null)
                return BadRequest(new ProblemDetails { Title = "The specified room does not exist." });
            if (!await context.Guests.AnyAsync(guest => guest.Id == request.GuestId, cancellationToken))
                return BadRequest(new ProblemDetails { Title = "The specified guest does not exist." });

            var nights = (request.CheckOut.Date - request.CheckIn.Date).Days;
            var booking = new Booking
            {
                GuestId = request.GuestId,
                RoomId = request.RoomId,
                CheckIn = request.CheckIn,
                CheckOut = request.CheckOut,
                NumberOfGuests = request.NumberOfGuests,
                Status = request.Status,
                TotalPrice = roomType.PricePerNight * nights,
                CreatedAt = DateTime.UtcNow
            };

            context.Bookings.Add(booking);
            await context.SaveChangesAsync(cancellationToken);

            var response = await context.Bookings.Where(item => item.Id == booking.Id)
                .Select(ToDisplay())
                .SingleAsync(cancellationToken);
            return CreatedAtAction(nameof(GetById), new { id = booking.Id }, response);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, BookingEdit request, CancellationToken cancellationToken)
        {
            if (request.Id != 0 && request.Id != id)
                return BadRequest(new ProblemDetails { Title = "The route id and body id must match." });
            if (request.CheckOut.Date <= request.CheckIn.Date)
                return BadRequest(new ProblemDetails { Title = "Check-out must be after check-in." });
            if (!await context.Rooms.AnyAsync(room => room.Id == request.RoomId, cancellationToken))
                return BadRequest(new ProblemDetails { Title = "The specified room does not exist." });
            if (request.GuestId is not null
                && !await context.Guests.AnyAsync(guest => guest.Id == request.GuestId, cancellationToken))
                return BadRequest(new ProblemDetails { Title = "The specified guest does not exist." });

            var booking = await context.Bookings.FindAsync([id], cancellationToken);
            if (booking is null)
                return NotFound();

            var nightlyRate = await context.Rooms
                .Where(room => room.Id == request.RoomId)
                .Select(room => room.RoomType.PricePerNight)
                .SingleAsync(cancellationToken);

            booking.GuestId = request.GuestId;
            booking.RoomId = request.RoomId;
            booking.CheckIn = request.CheckIn;
            booking.CheckOut = request.CheckOut;
            booking.NumberOfGuests = request.NumberOfGuests;
            booking.Status = request.Status;
            booking.TotalPrice = nightlyRate * (request.CheckOut.Date - request.CheckIn.Date).Days;

            await context.SaveChangesAsync(cancellationToken);
            return NoContent();
        }

        private static System.Linq.Expressions.Expression<Func<Booking, BookingDisplay>> ToDisplay() =>
            booking => new BookingDisplay
            {
                Id = booking.Id,
                GuestName = booking.Guest == null ? "(no guest)" : booking.Guest.Name,
                RoomAndFloor = $"{booking.Room.Floor}/{booking.Room.Number}",
                CheckIn = booking.CheckIn,
                CheckOut = booking.CheckOut,
                NumberOfGuests = booking.NumberOfGuests,
                Status = booking.Status,
                TotalPrice = booking.TotalPrice,
                CreatedAt = booking.CreatedAt
            };
    }

}
