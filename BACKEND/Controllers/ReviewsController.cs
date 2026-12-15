using Microsoft.AspNetCore.Mvc;
using RCS_PanzioProjekt.Data;
using RCS_PanzioProjekt.Models;
using Microsoft.EntityFrameworkCore;
using RCS_PanzioProjekt.DTOs.Review;
using RCS_PanzioProjekt.DTOs.Common;

namespace RCS_PanzioProjekt.Controllers
{
    [ApiController]
    [Route("api/reviews")]
    public class ReviewsController(HotelDbContext context) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<PagedResult<ReviewDisplay>>> GetAll(
            [FromQuery] PageQuery pageQuery,
            CancellationToken cancellationToken)
        {
            var source = context.Reviews.AsNoTracking().AsQueryable();
            var search = pageQuery.Search?.Trim();
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.ToLower();
                var hasBookingId = int.TryParse(search, out var bookingId);
                var hasRating = float.TryParse(search, out var rating);
                var hasDate = DateTime.TryParse(search, out var date);
                source = source.Where(review =>
                    (review.Comment != null && review.Comment.ToLower().Contains(term)) ||
                    (hasBookingId && (review.Id == bookingId || review.BookingId == bookingId)) ||
                    (hasRating && review.Rating == rating) ||
                    (hasDate && review.CreatedAt.Date == date.Date));
            }

            var sortBy = pageQuery.SortBy.ToLowerInvariant();
            var descending = pageQuery.IsDescending;
            if (!new[] { "id", "bookingid", "rating", "comment", "createdat" }.Contains(sortBy))
                return BadRequest(new ProblemDetails { Title = "Unsupported sort field." });

            IOrderedQueryable<Review> ordered = sortBy switch
            {
                "bookingid" => QueryableSort.OrderBy(source, review => review.BookingId, descending),
                "rating" => QueryableSort.OrderBy(source, review => review.Rating, descending),
                "comment" => QueryableSort.OrderBy(source, review => review.Comment, descending),
                "createdat" => QueryableSort.OrderBy(source, review => review.CreatedAt, descending),
                _ => QueryableSort.OrderBy(source, review => review.Id, descending)
            };
            ordered = QueryableSort.ThenBy(ordered, review => review.Id, false);

            var page = await PagedResults.FromQueryAsync(ordered.Select(ToDisplay()), pageQuery, cancellationToken);
            return Ok(page);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<ReviewDisplay>> GetById(int id, CancellationToken cancellationToken)
        {
            var item = await context.Reviews.Where(review => review.Id == id)
                .Select(ToDisplay())
                .FirstOrDefaultAsync(cancellationToken);

            return item is null ? NotFound() : Ok(item);
        }

        [HttpPost]
        public async Task<ActionResult<ReviewDisplay>> Create(ReviewCreate request, CancellationToken cancellationToken)
        {
            var bookingStatus = await context.Bookings
                .Where(booking => booking.Id == request.BookingId)
                .Select(booking => (BookingStatus?)booking.Status)
                .FirstOrDefaultAsync(cancellationToken);
            if (bookingStatus is null)
                return NotFound(new ProblemDetails { Title = "A megadott foglalás nem található." });
            if (bookingStatus != BookingStatus.Kijelentkezett)
                return Conflict(new ProblemDetails { Title = "Értékelést csak lezárt, kijelentkezett foglalásról lehet írni." });

            var review = new Review
            {
                BookingId = request.BookingId,
                Rating = request.Rating,
                Comment = request.Comment,
                CreatedAt = DateTime.UtcNow,
                Booking = null!
            };

            context.Reviews.Add(review);
            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Conflict(new ProblemDetails { Title = "This booking already has a review." });
            }

            return CreatedAtAction(nameof(GetById), new { id = review.Id }, new ReviewDisplay
            {
                Id = review.Id,
                BookingId = review.BookingId,
                Rating = review.Rating,
                Comment = review.Comment,
                CreatedAt = review.CreatedAt
            });
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, ReviewEdit request, CancellationToken cancellationToken)
        {
            if (request.Id != 0 && request.Id != id)
                return BadRequest(new ProblemDetails { Title = "The route id and body id must match." });
            var review = await context.Reviews.FindAsync([id], cancellationToken);
            if (review is null)
                return NotFound();

            var bookingStatus = await context.Bookings
                .Where(booking => booking.Id == request.BookingId)
                .Select(booking => (BookingStatus?)booking.Status)
                .FirstOrDefaultAsync(cancellationToken);
            if (bookingStatus is null)
                return NotFound(new ProblemDetails { Title = "A megadott foglalás nem található." });
            if (bookingStatus != BookingStatus.Kijelentkezett)
                return Conflict(new ProblemDetails { Title = "Értékelést csak lezárt, kijelentkezett foglaláshoz lehet rendelni." });

            review.BookingId = request.BookingId;
            review.Rating = request.Rating;
            review.Comment = request.Comment;
            try
            {
                await context.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateException)
            {
                return Conflict(new ProblemDetails { Title = "This booking already has a review." });
            }

            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken cancellationToken)
        {
            var review = await context.Reviews.FindAsync([id], cancellationToken);
            if (review is null)
                return NotFound();

            context.Reviews.Remove(review);
            await context.SaveChangesAsync(cancellationToken);
            return NoContent();
        }

        private static System.Linq.Expressions.Expression<Func<Review, ReviewDisplay>> ToDisplay() =>
            review => new ReviewDisplay
            {
                Id = review.Id,
                BookingId = review.BookingId,
                Rating = review.Rating,
                Comment = review.Comment,
                CreatedAt = review.CreatedAt
            };
    }
}
