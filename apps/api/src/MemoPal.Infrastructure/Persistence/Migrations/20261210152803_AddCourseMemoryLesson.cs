using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MemoPal.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddCourseMemoryLesson : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AssessmentId",
                table: "MemoryCourseMigrations",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_MemoryCourseMigrations_AssessmentId",
                table: "MemoryCourseMigrations",
                column: "AssessmentId");

            migrationBuilder.AddForeignKey(
                name: "FK_MemoryCourseMigrations_EducationAssessments_AssessmentId",
                table: "MemoryCourseMigrations",
                column: "AssessmentId",
                principalTable: "EducationAssessments",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_MemoryCourseMigrations_EducationAssessments_AssessmentId",
                table: "MemoryCourseMigrations");

            migrationBuilder.DropIndex(
                name: "IX_MemoryCourseMigrations_AssessmentId",
                table: "MemoryCourseMigrations");

            migrationBuilder.DropColumn(
                name: "AssessmentId",
                table: "MemoryCourseMigrations");
        }
    }
}
