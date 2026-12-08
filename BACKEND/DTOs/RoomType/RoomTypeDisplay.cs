using System.ComponentModel.DataAnnotations;

namespace RCS_PanzioProjekt.DTOs.RoomType
{
    public class RoomTypeDisplay
    {
        public required int Id { get; set; }
        [Display(Name = "Név")]
        public required string Name { get; set; }
        [Display(Name = "Férőhelyek")]
        public required int Capacity { get; set; }
        [Display(Name = "Ár/éj (Ft)")]
        public required decimal PricePerNight { get; set; }
        [Display(Name = "Leírás")]
        public string? Description { get; set; }
        [Display(Name = "Ilyen szobák")]
        public int RoomCount { get; set; }
    }
}
