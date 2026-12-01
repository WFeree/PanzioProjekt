using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace RCS_PanzioProjekt.Models
{
    [Index(nameof(Name), IsUnique = true)]
    public class RoomType
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }
        [MaxLength(50)]
        public required string Name { get; set; }
        [Range(1, 50)]
        public required int Capacity { get; set; }
        [Range(0.000000001d, Double.MaxValue)]
        public required decimal PricePerNight { get; set; }
        public string? Description { get; set; }

        // Navigation property
        public List<Room> Rooms { get; set; } = new List<Room>();
    }
}
