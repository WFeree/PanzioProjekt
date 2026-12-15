using System.ComponentModel.DataAnnotations;

namespace RCS_PanzioProjekt.DTOs.RoomType
{
    public class RoomTypeEdit
    {
        public int Id { get; set; }
        [Display(Name = "Név")]
        public required string Name { get; set; }
        [Display(Name = "Férőhelyek")]
        [Range(1, 10, ErrorMessage = "A férőhelynek 1 és 10 között kell lennie.")]
        public required int Capacity { get; set; }
        [Display(Name = "Ár/éj (Ft)")]
        public required decimal PricePerNight { get; set; }
        [Display(Name = "Leírás")]
        public string? Description { get; set; }
    }
}
