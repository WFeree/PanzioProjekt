using Microsoft.AspNetCore.Mvc;
using RCS_PanzioProjekt.Data;
using RCS_PanzioProjekt.Models;
using Microsoft.EntityFrameworkCore;
using RCS_PanzioProjekt.DTOs.Review;

namespace RCS_PanzioProjekt.Controllers
{
    [ApiController]
    [Route("api/reviews")]
    public class ReviewsController(HotelDbContext context) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<IEnumerable<ReviewDisplay>>> GetAll(CancellationToken cancellationToken)
        {
            var items = await context.Reviews
                .OrderByDescending(review => review.CreatedAt)
                .Select(ToDisplay())
                .ToListAsync(cancellationToken);

            return Ok(items);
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
            if (!await context.Bookings.AnyAsync(booking => booking.Id == request.BookingId, cancellationToken))
                return BadRequest(new ProblemDetails { Title = "The specified booking does not exist." });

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
            if (!await context.Bookings.AnyAsync(booking => booking.Id == request.BookingId, cancellationToken))
                return BadRequest(new ProblemDetails { Title = "The specified booking does not exist." });

            var review = await context.Reviews.FindAsync([id], cancellationToken);
            if (review is null)
                return NotFound();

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
