using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MemoPal.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class SupportCourseMemoryRooms : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_MemoryCourseMigrations_CourseId",
                table: "MemoryCourseMigrations");

            migrationBuilder.AddColumn<string>(
                name: "MappingKind",
                table: "MemoryCourseMigrations",
                type: "character varying(16)",
                maxLength: 16,
                nullable: false,
                defaultValue: "imported");

            migrationBuilder.CreateIndex(
                name: "IX_MemoryCourseMigrations_CourseId_ObjectiveId",
                table: "MemoryCourseMigrations",
                columns: new[] { "CourseId", "ObjectiveId" },
                filter: "\"IsDeleted\" = FALSE");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_MemoryCourseMigrations_CourseId_ObjectiveId",
                table: "MemoryCourseMigrations");

            migrationBuilder.DropColumn(
                name: "MappingKind",
                table: "MemoryCourseMigrations");

            migrationBuilder.CreateIndex(
                name: "IX_MemoryCourseMigrations_CourseId",
                table: "MemoryCourseMigrations",
                column: "CourseId",
                unique: true,
                filter: "\"IsDeleted\" = FALSE");
        }
    }
}
