using RCS_PanzioProjekt.DTOs.Guest;

namespace RCS_PanzioProjekt.DTOs.Auth
{
    public class LoginResponse
    {
        public string Token { get; set; } = null!;
        public GuestDisplay Guest { get; set; } = null!;
    }
}
