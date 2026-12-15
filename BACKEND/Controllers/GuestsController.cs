using Microsoft.AspNetCore.Mvc;
using RCS_PanzioProjekt.Data;
using RCS_PanzioProjekt.Models;
using Microsoft.EntityFrameworkCore;
using RCS_PanzioProjekt.DTOs.Guest;
using RCS_PanzioProjekt.DTOs.Common;

namespace RCS_PanzioProjekt.Controllers
{
    [ApiController]
    [Route("api/guests")]
    public class GuestsController(HotelDbContext context) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<PagedResult<GuestDisplay>>> GetAll(
            [FromQuery] PageQuery pageQuery,
            CancellationToken cancellationToken)
        {
            var source = context.Guests.AsNoTracking().AsQueryable();
            var search = pageQuery.Search?.Trim();
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.ToLower();
                var hasNumber = int.TryParse(search, out var number);
                var hasAdminFilter = bool.TryParse(search, out var isAdmin);
                if (!hasAdminFilter && (search.Equals("igen", StringComparison.OrdinalIgnoreCase) || search.Equals("nem", StringComparison.OrdinalIgnoreCase)))
                {
                    hasAdminFilter = true;
                    isAdmin = search.Equals("igen", StringComparison.OrdinalIgnoreCase);
                }
                var hasDate = DateTime.TryParse(search, out var registeredAt);
                source = source.Where(guest =>
                    guest.Name.ToLower().Contains(term) ||
                    guest.Email.ToLower().Contains(term) ||
                    (guest.Phone != null && guest.Phone.ToLower().Contains(term)) ||
                    (hasNumber && (guest.Id == number || guest.Bookings.Count == number)) ||
                    (hasAdminFilter && guest.IsAdmin == isAdmin) ||
                    (hasDate && guest.RegisteredAt.Date == registeredAt.Date));
            }

            var sortBy = pageQuery.SortBy.ToLowerInvariant();
            var descending = pageQuery.IsDescending;
            if (!new[] { "id", "name", "email", "phone", "isadmin", "registeredat", "bookingcount" }.Contains(sortBy))
                return BadRequest(new ProblemDetails { Title = "Unsupported sort field." });

            IOrderedQueryable<Guest> ordered = sortBy switch
            {
                "name" => QueryableSort.OrderBy(source, guest => guest.Name, descending),
                "email" => QueryableSort.OrderBy(source, guest => guest.Email, descending),
                "phone" => QueryableSort.OrderBy(source, guest => guest.Phone, descending),
                "isadmin" => QueryableSort.OrderBy(source, guest => guest.IsAdmin, descending),
                "registeredat" => QueryableSort.OrderBy(source, guest => guest.RegisteredAt, descending),
                "bookingcount" => QueryableSort.OrderBy(source, guest => guest.Bookings.Count, descending),
                _ => QueryableSort.OrderBy(source, guest => guest.Id, descending)
            };
            ordered = QueryableSort.ThenBy(ordered, guest => guest.Id, false);

            var items = await PagedResults.FromQueryAsync(ordered
                .Select(guest => new GuestDisplay
                {
                    Id = guest.Id,
                    Name = guest.Name,
                    Email = guest.Email,
                    Phone = guest.Phone,
                    IsAdmin = guest.IsAdmin,
                    RegisteredAt = guest.RegisteredAt,
                    BookingCount = guest.Bookings.Count
                }), pageQuery, cancellationToken);

            return Ok(items);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<GuestDisplay>> GetById(int id, CancellationToken cancellationToken)
        {
            var item = await context.Guests
                .Where(guest => guest.Id == id)
                .Select(guest => new GuestDisplay
                {
                    Id = guest.Id,
                    Name = guest.Name,
                    Email = guest.Email,
                    Phone = guest.Phone,
                    IsAdmin = guest.IsAdmin,
                    RegisteredAt = guest.RegisteredAt,
                    BookingCount = guest.Bookings.Count
                })
                .FirstOrDefaultAsync(cancellationToken);

            return item is null ? NotFound() : Ok(item);
        }

        [HttpPost]
        public async Task<ActionResult<GuestDisplay>> Create(GuestCreate request, CancellationToken cancellationToken)
        {
            var guest = new Guest
            {
                Name = request.Name,
                Email = request.Email,
                Phone = request.Phone,
                RegisteredAt = DateTime.UtcNow
            };

            context.Guests.Add(guest);
            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Conflict(new ProblemDetails { Title = "A guest with that email already exists." });
            }

            var response = new GuestDisplay
            {
                Id = guest.Id,
                Name = guest.Name,
                Email = guest.Email,
                Phone = guest.Phone,
                IsAdmin = guest.IsAdmin,
                RegisteredAt = guest.RegisteredAt,
                BookingCount = 0
            };
            return CreatedAtAction(nameof(GetById), new { id = guest.Id }, response);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, GuestEdit request, CancellationToken cancellationToken)
        {
            if (request.Id != 0 && request.Id != id)
                return BadRequest(new ProblemDetails { Title = "The route id and body id must match." });

            var guest = await context.Guests.FindAsync([id], cancellationToken);
            if (guest is null)
                return NotFound();

            guest.Name = request.Name;
            guest.Email = request.Email;
            guest.Phone = request.Phone;
            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Conflict(new ProblemDetails { Title = "A guest with that email already exists." });
            }

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
        {
            var guest = await context.Guests.FindAsync([id], cancellationToken);
            if (guest is null)
                return NotFound();

            context.Guests.Remove(guest);
            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Conflict(new ProblemDetails { Title = "This guest has bookings and cannot be deleted." });
            }

            return NoContent();
        }
    }

}
