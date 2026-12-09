using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RCS_PanzioProjekt.Migrations
{
    /// <inheritdoc />
    public partial class AddGuestPasswordHash : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PasswordHash",
                table: "Guests",
                type: "TEXT",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PasswordHash",
                table: "Guests");
        }
    }
}
