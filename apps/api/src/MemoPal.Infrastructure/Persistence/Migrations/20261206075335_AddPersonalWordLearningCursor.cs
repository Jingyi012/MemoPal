using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MemoPal.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddPersonalWordLearningCursor : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PersonalWordLearningCursors",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    CourseId = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    ObjectiveId = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    ContentRevision = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    GameVersion = table.Column<int>(type: "integer", nullable: false),
                    ReadingPosition = table.Column<int>(type: "integer", nullable: false),
                    ReadingFinished = table.Column<bool>(type: "boolean", nullable: false),
                    GameStep = table.Column<int>(type: "integer", nullable: true),
                    Version = table.Column<int>(type: "integer", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<string>(type: "text", nullable: true),
                    UpdatedBy = table.Column<string>(type: "text", nullable: true),
                    IsDeleted = table.Column<bool>(type: "boolean", nullable: false),
                    DeletedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    DeletedBy = table.Column<string>(type: "text", nullable: true),
                    UserId = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PersonalWordLearningCursors", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PersonalWordLearningCursors_EducationCourses_CourseId",
                        column: x => x.CourseId,
                        principalTable: "EducationCourses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PersonalWordLearningCursors_EducationObjectives_ObjectiveId",
                        column: x => x.ObjectiveId,
                        principalTable: "EducationObjectives",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_PersonalWordLearningCursors_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PersonalWordLearningCursors_CourseId",
                table: "PersonalWordLearningCursors",
                column: "CourseId");

            migrationBuilder.CreateIndex(
                name: "IX_PersonalWordLearningCursors_ObjectiveId",
                table: "PersonalWordLearningCursors",
                column: "ObjectiveId");

            migrationBuilder.CreateIndex(
                name: "IX_PersonalWordLearningCursors_UserId_CourseId",
                table: "PersonalWordLearningCursors",
                columns: new[] { "UserId", "CourseId" },
                unique: true,
                filter: "\"IsDeleted\" = FALSE");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PersonalWordLearningCursors");
        }
    }
}
