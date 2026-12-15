using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using RCS_PanzioProjekt.Data;
using RCS_PanzioProjekt.DTOs.Auth;
using RCS_PanzioProjekt.DTOs.Guest;
using GuestEntity = RCS_PanzioProjekt.Models.Guest;

namespace RCS_PanzioProjekt.Controllers
{
    [ApiController]
    [Route("api/auth")]
    public class AuthController(
        HotelDbContext db,
        IPasswordHasher<GuestEntity> hasher,
        IConfiguration config) : ControllerBase
    {
        [HttpPost("register")]
        public async Task<ActionResult<GuestDisplay>> Register(GuestCreate dto)
        {
            var email = dto.Email.Trim().ToLowerInvariant();

            if (await db.Guests.AnyAsync(g => g.Email == email))
                return Conflict(new ProblemDetails { Title = "Email already registered" });

            var guest = new GuestEntity
            {
                Name = dto.Name.Trim(),
                Email = email,
                Phone = string.IsNullOrWhiteSpace(dto.Phone) ? null : dto.Phone.Trim(),
                RegisteredAt = DateTime.UtcNow,
            };
            guest.PasswordHash = hasher.HashPassword(guest, dto.Password);

            db.Guests.Add(guest);
            await db.SaveChangesAsync();

            return StatusCode(StatusCodes.Status201Created, ToDisplay(guest, 0));
        }

        [AllowAnonymous]
        [HttpPost("admin")]
        public async Task<ActionResult<GuestDisplay>> CreateAdmin(AdminCreate dto)
        {
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);

            var adminExists = await db.Guests.AnyAsync(g => g.IsAdmin);
            if (adminExists && !User.IsInRole("Admin"))
                return Forbid();

            var email = dto.Email.Trim().ToLowerInvariant();
            if (await db.Guests.AnyAsync(g => g.Email == email))
                return Conflict(new ProblemDetails { Title = "Email already registered" });

            var admin = new GuestEntity
            {
                Name = dto.Name.Trim(),
                Email = email,
                Phone = string.IsNullOrWhiteSpace(dto.Phone) ? null : dto.Phone.Trim(),
                IsAdmin = true,
                RegisteredAt = DateTime.UtcNow
            };
            admin.PasswordHash = hasher.HashPassword(admin, dto.Password);

            db.Guests.Add(admin);
            await db.SaveChangesAsync();
            await transaction.CommitAsync();

            return StatusCode(StatusCodes.Status201Created, ToDisplay(admin, 0));
        }

        [HttpPost("login")]
        public async Task<ActionResult<LoginResponse>> Login(LoginRequest dto)
        {
            var email = dto.Email.Trim().ToLowerInvariant();
            var guest = await db.Guests.FirstOrDefaultAsync(g => g.Email == email);

            var ok = guest != null &&
                hasher.VerifyHashedPassword(guest, guest.PasswordHash, dto.Password)
                    != PasswordVerificationResult.Failed;

            if (!ok)
                return Unauthorized(new ProblemDetails { Title = "Invalid email or password" });

            var bookingCount = await db.Bookings.CountAsync(b => b.GuestId == guest!.Id);

            return Ok(new LoginResponse
            {
                Token = CreateToken(guest!),
                Guest = ToDisplay(guest!, bookingCount)
            });
        }

        private static GuestDisplay ToDisplay(GuestEntity g, int bookingCount) => new()
        {
            Id = g.Id,
            Name = g.Name,
            Email = g.Email,
            Phone = g.Phone,
            RegisteredAt = g.RegisteredAt,
            BookingCount = bookingCount,
            IsAdmin = g.IsAdmin
        };

        private string CreateToken(GuestEntity guest)
        {
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Key"]!));
            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, guest.Id.ToString()),
                new Claim(ClaimTypes.Email, guest.Email),
                new Claim(ClaimTypes.Name, guest.Name),
                new Claim(ClaimTypes.Role, guest.IsAdmin ? "Admin" : "Guest")
            };

            var token = new JwtSecurityToken(
                issuer: config["Jwt:Issuer"],
                audience: config["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddHours(2),
                signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
