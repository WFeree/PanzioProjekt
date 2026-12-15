using Microsoft.EntityFrameworkCore.Migrations;
using RCS_PanzioProjekt.Data;

#nullable disable

namespace RCS_PanzioProjekt.Migrations
{
    public partial class AddGuestIsAdmin : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsAdmin",
                table: "Guests",
                type: "INTEGER",
                nullable: false,
                defaultValue: false);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsAdmin",
                table: "Guests");
        }
    }
}
