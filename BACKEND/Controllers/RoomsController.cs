using Microsoft.AspNetCore.Mvc;
using RCS_PanzioProjekt.Data;
using RCS_PanzioProjekt.Models;
using Microsoft.EntityFrameworkCore;
using RCS_PanzioProjekt.DTOs.Room;
using RCS_PanzioProjekt.DTOs.Common;

namespace RCS_PanzioProjekt.Controllers
{
    [ApiController]
    [Route("api/rooms")]
    public class RoomsController(HotelDbContext context) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<PagedResult<RoomDisplay>>> GetAll(
            [FromQuery] PageQuery pageQuery,
            CancellationToken cancellationToken)
        {
            var source = context.Rooms.AsNoTracking().AsQueryable();
            var search = pageQuery.Search?.Trim();
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.ToLower();
                var hasNumber = int.TryParse(search, out var number);
                var hasActiveFilter = bool.TryParse(search, out var isActive);
                if (!hasActiveFilter && (search.Equals("igen", StringComparison.OrdinalIgnoreCase) || search.Equals("nem", StringComparison.OrdinalIgnoreCase)))
                {
                    hasActiveFilter = true;
                    isActive = search.Equals("igen", StringComparison.OrdinalIgnoreCase);
                }
                source = source.Where(room =>
                    room.RoomType.Name.ToLower().Contains(term) ||
                    (hasNumber && (room.Id == number || room.Number == number || room.Floor == number)) ||
                    (hasActiveFilter && room.IsActive == isActive));
            }

            var sortBy = pageQuery.SortBy.ToLowerInvariant();
            var descending = pageQuery.IsDescending;
            if (!new[] { "id", "number", "floor", "roomtype", "isactive" }.Contains(sortBy))
                return BadRequest(new ProblemDetails { Title = "Unsupported sort field." });

            IOrderedQueryable<Room> ordered = sortBy switch
            {
                "number" => QueryableSort.OrderBy(source, room => room.Number, descending),
                "floor" => QueryableSort.OrderBy(source, room => room.Floor, descending),
                "roomtype" => QueryableSort.OrderBy(source, room => room.RoomType.Name, descending),
                "isactive" => QueryableSort.OrderBy(source, room => room.IsActive, descending),
                _ => QueryableSort.OrderBy(source, room => room.Id, descending)
            };
            ordered = QueryableSort.ThenBy(ordered, room => room.Id, false);

            var items = await PagedResults.FromQueryAsync(ordered
                .Select(room => new RoomDisplay
                {
                    Id = room.Id,
                    Number = room.Number,
                    Floor = room.Floor,
                    RoomType = room.RoomType.Name,
                    IsActive = room.IsActive
                }), pageQuery, cancellationToken);

            return Ok(items);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<RoomDisplay>> GetById(int id, CancellationToken cancellationToken)
        {
            var item = await context.Rooms
                .Where(room => room.Id == id)
                .Select(room => new RoomDisplay
                {
                    Id = room.Id,
                    Number = room.Number,
                    Floor = room.Floor,
                    RoomType = room.RoomType.Name,
                    IsActive = room.IsActive
                })
                .FirstOrDefaultAsync(cancellationToken);

            return item is null ? NotFound() : Ok(item);
        }

        [HttpPost]
        public async Task<ActionResult<RoomDisplay>> Create(RoomCreate request, CancellationToken cancellationToken)
        {
            if (!await context.RoomTypes.AnyAsync(type => type.Id == request.RoomTypeId, cancellationToken))
                return BadRequest(new ProblemDetails { Title = "The specified room type does not exist." });

            var room = new Room
            {
                Number = request.Number,
                Floor = request.Floor,
                RoomTypeId = request.RoomTypeId,
                IsActive = request.IsActive
            };

            context.Rooms.Add(room);
            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Conflict(new ProblemDetails { Title = "A room with that number already exists." });
            }

            var response = await context.Rooms.Where(item => item.Id == room.Id)
                .Select(item => new RoomDisplay
                {
                    Id = item.Id,
                    Number = item.Number,
                    Floor = item.Floor,
                    RoomType = item.RoomType.Name,
                    IsActive = item.IsActive
                })
                .SingleAsync(cancellationToken);

            return CreatedAtAction(nameof(GetById), new { id = room.Id }, response);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, RoomEdit request, CancellationToken cancellationToken)
        {
            if (request.Id != 0 && request.Id != id)
                return BadRequest(new ProblemDetails { Title = "The route id and body id must match." });

            var room = await context.Rooms.FindAsync([id], cancellationToken);
            if (room is null)
                return NotFound();
            if (!await context.RoomTypes.AnyAsync(type => type.Id == request.RoomTypeId, cancellationToken))
                return BadRequest(new ProblemDetails { Title = "The specified room type does not exist." });

            room.Number = request.Number;
            room.Floor = request.Floor;
            room.RoomTypeId = request.RoomTypeId;
            room.IsActive = request.IsActive;

            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Conflict(new ProblemDetails { Title = "A room with that number already exists." });
            }

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
        {
            var room = await context.Rooms.FindAsync([id], cancellationToken);
            if (room is null)
                return NotFound();

            context.Rooms.Remove(room);
            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Conflict(new ProblemDetails { Title = "This room has bookings and cannot be deleted." });
            }

            return NoContent();
        }
    }

}
