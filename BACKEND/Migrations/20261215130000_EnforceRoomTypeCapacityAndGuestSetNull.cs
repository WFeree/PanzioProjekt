using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace RCS_PanzioProjekt.Migrations
{
    /// <inheritdoc />
    public partial class EnforceRoomTypeCapacityAndGuestSetNull : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Bookings_Guests_GuestId",
                table: "Bookings");

            migrationBuilder.AddCheckConstraint(
                name: "CK_RoomTypes_Capacity",
                table: "RoomTypes",
                sql: "[Capacity] >= 1 AND [Capacity] <= 10");

            migrationBuilder.AddForeignKey(
                name: "FK_Bookings_Guests_GuestId",
                table: "Bookings",
                column: "GuestId",
                principalTable: "Guests",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Bookings_Guests_GuestId",
                table: "Bookings");

            migrationBuilder.DropCheckConstraint(
                name: "CK_RoomTypes_Capacity",
                table: "RoomTypes");

            migrationBuilder.AddForeignKey(
                name: "FK_Bookings_Guests_GuestId",
                table: "Bookings",
                column: "GuestId",
                principalTable: "Guests",
                principalColumn: "Id");
        }
    }
}
