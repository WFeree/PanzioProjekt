using Microsoft.AspNetCore.Mvc;
using RCS_PanzioProjekt.Data;
using RCS_PanzioProjekt.Models;
using Microsoft.EntityFrameworkCore;
using RCS_PanzioProjekt.DTOs.Guest;

namespace RCS_PanzioProjekt.Controllers
{
    [ApiController]
    [Route("api/guests")]
    public class GuestsController(HotelDbContext context) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<IEnumerable<GuestDisplay>>> GetAll(CancellationToken cancellationToken)
        {
            var items = await context.Guests
                .OrderBy(guest => guest.Id)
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
                .ToListAsync(cancellationToken);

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
