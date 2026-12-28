using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace MemoPal.Infrastructure.Persistence.Migrations;

// Earlier UAT builds created these SQL-only catalog tables on the first HTTP request.
[DbContext(typeof(AppDbContext))]
[Migration("20261228110000_RegisterWordPictureLibrary")]
public sealed class RegisterWordPictureLibrary : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) =>
        migrationBuilder.Sql("""
            CREATE TABLE IF NOT EXISTS word_picture (code text PRIMARY KEY, payload text NOT NULL);
            CREATE TABLE IF NOT EXISTS word_picture_link (item text PRIMARY KEY, code text NOT NULL);
            """);

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Leave pre-existing UAT artwork and assignments available to older clients.
    }
}
