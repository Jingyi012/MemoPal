using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MemoPal.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddMemoryCourseItemLinks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "MemoryCourseItemLinks",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    MigrationId = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    StudyItemId = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    MemoryItemId = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    CreatedBy = table.Column<string>(type: "text", nullable: true),
                    UpdatedBy = table.Column<string>(type: "text", nullable: true),
                    IsDeleted = table.Column<bool>(type: "boolean", nullable: false),
                    DeletedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    DeletedBy = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MemoryCourseItemLinks", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MemoryCourseItemLinks_EducationObjectiveStudyItems_StudyIte~",
                        column: x => x.StudyItemId,
                        principalTable: "EducationObjectiveStudyItems",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_MemoryCourseItemLinks_MemoryCourseMigrations_MigrationId",
                        column: x => x.MigrationId,
                        principalTable: "MemoryCourseMigrations",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_MemoryCourseItemLinks_MemoryItems_MemoryItemId",
                        column: x => x.MemoryItemId,
                        principalTable: "MemoryItems",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_MemoryCourseItemLinks_MemoryItemId",
                table: "MemoryCourseItemLinks",
                column: "MemoryItemId");

            migrationBuilder.CreateIndex(
                name: "IX_MemoryCourseItemLinks_MigrationId_MemoryItemId",
                table: "MemoryCourseItemLinks",
                columns: new[] { "MigrationId", "MemoryItemId" },
                unique: true,
                filter: "\"IsDeleted\" = FALSE");

            migrationBuilder.CreateIndex(
                name: "IX_MemoryCourseItemLinks_MigrationId_StudyItemId",
                table: "MemoryCourseItemLinks",
                columns: new[] { "MigrationId", "StudyItemId" },
                unique: true,
                filter: "\"IsDeleted\" = FALSE");

            migrationBuilder.CreateIndex(
                name: "IX_MemoryCourseItemLinks_StudyItemId",
                table: "MemoryCourseItemLinks",
                column: "StudyItemId");

            // Earlier imports recorded the source memory item ID in StableKey.
            // Backfill only exact, active matches belonging to the linked memory set.
            migrationBuilder.Sql("""
                INSERT INTO "MemoryCourseItemLinks"
                    ("Id", "MigrationId", "StudyItemId", "MemoryItemId", "CreatedAt", "UpdatedAt", "CreatedBy", "UpdatedBy", "IsDeleted")
                SELECT 'mci-' || md5(m."Id" || ':' || s."Id"), m."Id", s."Id", i."Id",
                       CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, m."UserId", m."UserId", FALSE
                FROM "MemoryCourseMigrations" AS m
                JOIN "EducationObjectiveStudyItems" AS s ON s."ObjectiveId" = m."ObjectiveId" AND NOT s."IsDeleted"
                JOIN "MemoryItems" AS i ON i."Id" = s."StableKey" AND i."MemorySetId" = m."MemorySetId" AND NOT i."IsDeleted"
                WHERE NOT m."IsDeleted";
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "MemoryCourseItemLinks");
        }
    }
}
