using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace MemoPal.Infrastructure.Persistence.Migrations;

// Operational queue only. No tracked entity or change to the EF model.
[DbContext(typeof(AppDbContext))]
[Migration("20261230090000_WorkbookQueue")]
public sealed class WorkbookQueueMigration : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.Sql("""
        CREATE TABLE workbook_job (
            id uuid PRIMARY KEY,
            owner_id text NOT NULL,
            state text NOT NULL CHECK (state IN ('queued','running','done','failed')),
            payload text,
            completed integer NOT NULL DEFAULT 0,
            total integer NOT NULL CHECK (total BETWEEN 1 AND 5),
            attempts integer NOT NULL DEFAULT 0,
            lease uuid,
            available_at timestamptz NOT NULL DEFAULT now(),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            problem text
        );
        CREATE UNIQUE INDEX workbook_job_active ON workbook_job(owner_id) WHERE state IN ('queued','running');
        CREATE INDEX workbook_job_latest ON workbook_job(owner_id,created_at DESC);
        """);

    protected override void Down(MigrationBuilder migrationBuilder) =>
        migrationBuilder.Sql("DROP TABLE workbook_job;");
}
