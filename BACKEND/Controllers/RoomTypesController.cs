using Microsoft.AspNetCore.Mvc;
using RCS_PanzioProjekt.Data;
using RCS_PanzioProjekt.Models;
using Microsoft.EntityFrameworkCore;
using RCS_PanzioProjekt.DTOs.RoomType;
using RCS_PanzioProjekt.DTOs.Common;

namespace RCS_PanzioProjekt.Controllers
{

    [ApiController]
    [Route("api/room-types")]
    public class RoomTypesController(HotelDbContext context) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<PagedResult<RoomTypeDisplay>>> GetAll(
            [FromQuery] PageQuery pageQuery,
            CancellationToken cancellationToken)
        {
            var source = context.RoomTypes.AsNoTracking().AsQueryable();
            var search = pageQuery.Search?.Trim();
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.ToLower();
                var hasCount = int.TryParse(search, out var count);
                var hasPrice = decimal.TryParse(search, out var price);
                source = source.Where(item =>
                    item.Name.ToLower().Contains(term) ||
                    (item.Description != null && item.Description.ToLower().Contains(term)) ||
                    (hasCount && (item.Id == count || item.Capacity == count || item.Rooms.Count == count)) ||
                    (hasPrice && item.PricePerNight == price));
            }

            var sortBy = pageQuery.SortBy.ToLowerInvariant();
            var descending = pageQuery.IsDescending;
            if (!new[] { "id", "name", "capacity", "pricepernight", "description", "roomcount" }.Contains(sortBy))
                return BadRequest(new ProblemDetails { Title = "Unsupported sort field." });

            IOrderedQueryable<RoomType> ordered = sortBy switch
            {
                "name" => QueryableSort.OrderBy(source, item => item.Name, descending),
                "capacity" => QueryableSort.OrderBy(source, item => item.Capacity, descending),
                "pricepernight" => QueryableSort.OrderBy(source, item => item.PricePerNight, descending),
                "description" => QueryableSort.OrderBy(source, item => item.Description, descending),
                "roomcount" => QueryableSort.OrderBy(source, item => item.Rooms.Count, descending),
                _ => QueryableSort.OrderBy(source, item => item.Id, descending)
            };
            ordered = QueryableSort.ThenBy(ordered, item => item.Id, false);

            var items = await PagedResults.FromQueryAsync(ordered
                .Select(item => new RoomTypeDisplay
                {
                    Id = item.Id,
                    Name = item.Name,
                    Capacity = item.Capacity,
                    PricePerNight = item.PricePerNight,
                    Description = item.Description,
                    RoomCount = item.Rooms.Count
                }), pageQuery, cancellationToken);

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
            if (request.Capacity is < 1 or > 10)
                return BadRequest(new ProblemDetails { Title = "A férőhelynek 1 és 10 között kell lennie." });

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
            if (request.Capacity is < 1 or > 10)
                return BadRequest(new ProblemDetails { Title = "A férőhelynek 1 és 10 között kell lennie." });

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
