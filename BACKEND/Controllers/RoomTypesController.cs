using Microsoft.AspNetCore.Mvc;
using RCS_PanzioProjekt.Data;
using RCS_PanzioProjekt.Models;
using Microsoft.EntityFrameworkCore;
using RCS_PanzioProjekt.DTOs.RoomType;

namespace RCS_PanzioProjekt.Controllers
{

    [ApiController]
    [Route("api/room-types")]
    public class RoomTypesController(HotelDbContext context) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<IEnumerable<RoomTypeDisplay>>> GetAll(CancellationToken cancellationToken)
        {
            var items = await context.RoomTypes
                .OrderBy(item => item.Id)
                .Select(item => new RoomTypeDisplay
                {
                    Id = item.Id,
                    Name = item.Name,
                    Capacity = item.Capacity,
                    PricePerNight = item.PricePerNight,
                    Description = item.Description,
                    RoomCount = item.Rooms.Count
                })
                .ToListAsync(cancellationToken);

            return Ok(items);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<RoomTypeDisplay>> GetById(int id, CancellationToken cancellationToken)
        {
            var item = await context.RoomTypes
                .Where(roomType => roomType.Id == id)
                .Select(roomType => new RoomTypeDisplay
                {
                    Id = roomType.Id,
                    Name = roomType.Name,
                    Capacity = roomType.Capacity,
                    PricePerNight = roomType.PricePerNight,
                    Description = roomType.Description,
                    RoomCount = roomType.Rooms.Count
                })
                .FirstOrDefaultAsync(cancellationToken);

            return item is null ? NotFound() : Ok(item);
        }

        [HttpPost]
        public async Task<ActionResult<RoomTypeDisplay>> Create(RoomTypeCreate request, CancellationToken cancellationToken)
        {
            var roomType = new RoomType
            {
                Name = request.Name,
                Capacity = request.Capacity,
                PricePerNight = request.PricePerNight,
                Description = request.Description
            };

            context.RoomTypes.Add(roomType);
            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Conflict(new ProblemDetails { Title = "A room type with that name already exists." });
            }

            var response = new RoomTypeDisplay
            {
                Id = roomType.Id,
                Name = roomType.Name,
                Capacity = roomType.Capacity,
                PricePerNight = roomType.PricePerNight,
                Description = roomType.Description,
                RoomCount = 0
            };
            return CreatedAtAction(nameof(GetById), new { id = roomType.Id }, response);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, RoomTypeEdit request, CancellationToken cancellationToken)
        {
            if (request.Id != 0 && request.Id != id)
                return BadRequest(new ProblemDetails { Title = "The route id and body id must match." });

            var roomType = await context.RoomTypes.FindAsync([id], cancellationToken);
            if (roomType is null)
                return NotFound();

            roomType.Name = request.Name;
            roomType.Capacity = request.Capacity;
            roomType.PricePerNight = request.PricePerNight;
            roomType.Description = request.Description;

            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Conflict(new ProblemDetails { Title = "A room type with that name already exists." });
            }

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
        {
            var roomType = await context.RoomTypes.FindAsync([id], cancellationToken);
            if (roomType is null)
                return NotFound();

            context.RoomTypes.Remove(roomType);
            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Conflict(new ProblemDetails { Title = "This room type is in use and cannot be deleted." });
            }

            return NoContent();
        }
    }

}
