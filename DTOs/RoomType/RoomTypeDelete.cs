using System.ComponentModel.DataAnnotations;

namespace RCS_PanzioProjekt.DTOs.RoomType
{
    public class RoomTypeDelete
    {
        public required int Id { get; set; }
        [Display(Name = "Név")]
        public required string Name { get; set; }
        [Display(Name = "Ilyen szobák")]
        public int RoomCount { get; set; }
    }
}
