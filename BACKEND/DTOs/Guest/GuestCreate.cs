using System.ComponentModel.DataAnnotations;

namespace RCS_PanzioProjekt.DTOs.Guest
{
    public class GuestCreate
    {
        [Display(Name = "Név")]
        [Required, MaxLength(100)]
        public required string Name { get; set; }

        [Display(Name = "Email")]
        [Required, EmailAddress, MaxLength(254)]
        public required string Email { get; set; }

        [Display(Name = "Telefon")]
        [Phone, MaxLength(30)]
        public string? Phone { get; set; }

        [Display(Name = "Jelszó")]
        [Required, MinLength(8), MaxLength(100)]
        public required string Password { get; set; }
    }
}