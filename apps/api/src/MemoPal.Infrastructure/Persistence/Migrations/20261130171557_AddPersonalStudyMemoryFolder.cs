using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MemoPal.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddPersonalStudyMemoryFolder : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "MemoryFolderId",
                table: "EducationCourses",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_EducationCourses_MemoryFolderId",
                table: "EducationCourses",
                column: "MemoryFolderId");

            migrationBuilder.AddForeignKey(
                name: "FK_EducationCourses_MemoryFolders_MemoryFolderId",
                table: "EducationCourses",
                column: "MemoryFolderId",
                principalTable: "MemoryFolders",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_EducationCourses_MemoryFolders_MemoryFolderId",
                table: "EducationCourses");

            migrationBuilder.DropIndex(
                name: "IX_EducationCourses_MemoryFolderId",
                table: "EducationCourses");

            migrationBuilder.DropColumn(
                name: "MemoryFolderId",
                table: "EducationCourses");
        }
    }
}
