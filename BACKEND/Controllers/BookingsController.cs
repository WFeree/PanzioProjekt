using Microsoft.AspNetCore.Mvc;
using RCS_PanzioProjekt.Data;
using RCS_PanzioProjekt.Models;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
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
            if (request.Status != BookingStatus.Függő)
                return BadRequest(new ProblemDetails { Title = "Új foglalás csak függő állapotban hozható létre." });

            if (request.CheckOut.Date <= request.CheckIn.Date)
                return BadRequest(new ProblemDetails { Title = "Check-out must be after check-in." });

            var roomType = await context.Rooms
                .Where(room => room.Id == request.RoomId)
                .Select(room => room.RoomType)
                .FirstOrDefaultAsync(cancellationToken);
            if (roomType is null)
                return BadRequest(new ProblemDetails { Title = "The specified room does not exist." });
            if (request.GuestId <= 0 || !await context.Guests.AnyAsync(guest => guest.Id == request.GuestId, cancellationToken))
                return BadRequest(new ProblemDetails { Title = "Érvényes foglaló vendég megadása kötelező." });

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
            if (User.Identity?.IsAuthenticated != true)
                return Unauthorized(new ProblemDetails { Title = "A foglalás módosításához jelentkezzen be." });
            if (!User.IsInRole("Admin"))
                return Forbid();

            if (request.Id != 0 && request.Id != id)
                return BadRequest(new ProblemDetails { Title = "The route id and body id must match." });
            if (request.CheckOut.Date <= request.CheckIn.Date)
                return BadRequest(new ProblemDetails { Title = "Check-out must be after check-in." });
            if (!await context.Rooms.AnyAsync(room => room.Id == request.RoomId, cancellationToken))
                return BadRequest(new ProblemDetails { Title = "The specified room does not exist." });
            if (request.GuestId <= 0 || !await context.Guests.AnyAsync(guest => guest.Id == request.GuestId, cancellationToken))
                return BadRequest(new ProblemDetails { Title = "Érvényes foglaló vendég megadása kötelező." });

            var booking = await context.Bookings.FindAsync([id], cancellationToken);
            if (booking is null)
                return NotFound();

            var statusError = ValidateStatusChange(booking, request.Status);
            if (statusError is not null)
                return statusError;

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

        [HttpPatch("{id:int}/status")]
        public async Task<IActionResult> UpdateStatus(
            int id,
            BookingStatusUpdate request,
            CancellationToken cancellationToken)
        {
            var booking = await context.Bookings.FindAsync([id], cancellationToken);
            if (booking is null)
                return NotFound();

            var statusError = ValidateStatusChange(booking, request.Status);
            if (statusError is not null)
                return statusError;
            if (booking.Status == request.Status)
                return NoContent();

            booking.Status = request.Status;
            await context.SaveChangesAsync(cancellationToken);
            return NoContent();
        }

        private IActionResult? ValidateStatusChange(Booking booking, BookingStatus nextStatus)
        {
            if (User.Identity?.IsAuthenticated != true)
                return Unauthorized(new ProblemDetails { Title = "A foglalás módosításához jelentkezzen be." });
            if (!Enum.IsDefined(typeof(BookingStatus), nextStatus))
                return BadRequest(new ProblemDetails { Title = "Érvénytelen foglalási állapot." });
            if (booking.Status == nextStatus)
                return null;

            if (!User.IsInRole("Admin"))
            {
                if (nextStatus != BookingStatus.Lemondott)
                    return Forbid();

                if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var guestId) || booking.GuestId != guestId)
                    return Forbid();
            }

            if (!IsAllowedTransition(booking.Status, nextStatus))
                return Conflict(new ProblemDetails
                {
                    Title = $"A foglalás nem módosítható {booking.Status} állapotból {nextStatus} állapotba."
                });

            if (nextStatus == BookingStatus.Lemondott && booking.CheckIn.Date <= DateTime.Today)
                return Conflict(new ProblemDetails
                {
                    Title = "A foglalás az érkezés napján vagy utána már nem mondható le."
                });

            return null;
        }

        private static bool IsAllowedTransition(BookingStatus current, BookingStatus next) =>
            (current, next) switch
            {
                (BookingStatus.Függő, BookingStatus.Megerősített or BookingStatus.Lemondott) => true,
                (BookingStatus.Megerősített, BookingStatus.Bejelentkezett or BookingStatus.Lemondott) => true,
                (BookingStatus.Bejelentkezett, BookingStatus.Kijelentkezett) => true,
                _ => false
            };

        private static System.Linq.Expressions.Expression<Func<Booking, BookingDisplay>> ToDisplay() =>
            booking => new BookingDisplay
            {
                Id = booking.Id,
                GuestId = booking.GuestId,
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
