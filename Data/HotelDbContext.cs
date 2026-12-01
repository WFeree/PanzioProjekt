using Microsoft.EntityFrameworkCore;

namespace RCS_PanzioProjekt.Data
{
    public class HotelDbContext : DbContext
    {
        public HotelDbContext(DbContextOptions<HotelDbContext> options) : base(options)
        {

        }
        public DbSet<Models.RoomType> RoomTypes { get; set; }
        public DbSet<Models.Room> Rooms { get; set; }
        public DbSet<Models.Booking> Bookings { get; set; }
        public DbSet<Models.Review> Reviews { get; set; }
        public DbSet<Models.Guest> Guests { get; set; }
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<Models.Review>()
                .Property(m => m.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            modelBuilder.Entity<Models.Booking>()
                .Property(m => m.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            modelBuilder.Entity<Models.Booking>()
                .ToTable(t => t.HasCheckConstraint(
                    "CK_Booking_Checkin_Checkout",
                    "[CheckOut] > [CheckIn]"));

            modelBuilder.Entity<Models.Room>()
                .HasMany(r => r.Bookings)
                .WithOne(b => b.Room)
                .HasForeignKey(b => b.RoomId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Models.RoomType>()
                .HasMany(rt => rt.Rooms)
                .WithOne(r => r.RoomType)
                .HasForeignKey(r => r.RoomTypeId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Models.Booking>()
                .HasMany(b => b.Reviews)
                .WithOne(r => r.Booking)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
