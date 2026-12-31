using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace MemoPal.Infrastructure.Persistence;

// Keep the public catalog small even when full illustrations are stored in the library.
// PostgreSQL maintains this projection for existing rows, imports and replacements.
[DbContext(typeof(AppDbContext))]
[Migration("20261230170000_WordPictureMetadata")]
public sealed class WordPictureMetadata : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.Sql("""
        ALTER TABLE word_picture ADD COLUMN metadata jsonb GENERATED ALWAYS AS (
            (payload::jsonb - 'Full' - 'Thumb') ||
            ('{"Version":"' || upper(encode(sha256(decode(payload::jsonb->>'Full','base64')), 'hex')) || '"}')::jsonb
        ) STORED;
        """);

    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.Sql("ALTER TABLE word_picture DROP COLUMN metadata;");
}
