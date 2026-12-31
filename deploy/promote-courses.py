"""Promote explicitly reviewed courses, preserving IDs, audit fields and learner rows.

Run with uv run deploy/promote-courses.py --help. Connection via libpq environment.
"""
# /// script
# requires-python = ">=3.11"
# dependencies = ["psycopg[binary]>=3.2,<4", "Pillow>=11"]
# ///
import argparse
import base64
import hashlib
import io
import json
import re
import zipfile
from pathlib import Path

import psycopg
from PIL import Image


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def read_pack(folder):
    mapping, pictures = {}, {}
    for path in sorted(folder.glob("*.zip")):
        with zipfile.ZipFile(path) as pack:
            for entry in pack.infolist():
                require(entry.file_size < 1_000_000, "Oversized entry")
                if entry.filename == "map.json":
                    require(not mapping, "Duplicate index")
                    mapping = json.loads(pack.read(entry))
                else:
                    key = Path(entry.filename).stem
                    require(re.fullmatch("[a-z0-9_-]{1,80}", key) and key not in pictures, "Invalid picture key")
                    pictures[key] = pack.read(entry)
    require(mapping and set(mapping.values()) == set(pictures), "Incomplete pack")
    return mapping, pictures


def payload(key, raw, category, credit):
    with Image.open(io.BytesIO(raw), formats=["WEBP"]) as image:
        image.thumbnail((144, 144))
        thumb = io.BytesIO()
        image.save(thumb, format="WEBP", quality=82)
    return json.dumps(dict(Key=key, Names=[key], Category=category, Credit=credit,
                           Full=base64.b64encode(raw).decode(), Thumb=base64.b64encode(thumb.getvalue()).decode()))


def import_art(db, ids, args):
    mapping, pictures = read_pack(args.pack)
    rows = db.execute("""
        SELECT i."Id", upper(encode(sha256(convert_to(concat_ws(chr(10), btrim(c."Title"),
            btrim(o."Title"), btrim(i."Primary"), coalesce(btrim(i."Secondary"), '')), 'UTF8')), 'hex')),
            l.code
        FROM "EducationCourses" c JOIN "EducationObjectives" o ON o."CourseId"=c."Id"
        JOIN "EducationObjectiveStudyItems" i ON i."ObjectiveId"=o."Id"
        LEFT JOIN word_picture_link l ON l.item=i."Id"
        WHERE c."Id"=ANY(%s) AND NOT o."IsDeleted" AND NOT i."IsDeleted"
            AND i."Status"='Published' AND coalesce(i."MediaRef",'')=''
    """, (ids,)).fetchall()
    matches = [(item, mapping[digest], current) for item, digest, current in rows if digest in mapping]
    require({digest for _, digest, _ in rows if digest in mapping} == set(mapping), "Missing picture identity")
    require(len(matches) == len(mapping), "Pack does not match selected courses")
    links = [(item, key) for item, key, current in matches if current is None]
    keys = sorted({key for _, key in links})
    conflicts = db.execute("SELECT count(*) FROM word_picture WHERE code=ANY(%s)", (keys,)).fetchone()[0]
    require(not conflicts, "Picture key already assigned; review before importing")
    print("Matched", len(matches), "new links", len(links), "new images", len(keys))
    if not args.apply:
        return
    with db.cursor() as cur:
        with cur.copy("COPY word_picture(code,payload) FROM STDIN") as copy:
            for key in keys:
                copy.write_row((key, payload(key, pictures[key], args.category, args.credit)))
        with cur.copy("COPY word_picture_link(item,code) FROM STDIN") as copy:
            for row in links:
                copy.write_row(row)
    stored = db.execute("""
        SELECT l.item, l.code, encode(sha256(decode(p.payload::json->>'Full','base64')), 'hex')
        FROM word_picture_link l JOIN word_picture p ON p.code=l.code WHERE l.item=ANY(%s)
    """, ([item for item, _ in links],)).fetchall()
    expected = {(item, key, hashlib.sha256(pictures[key]).hexdigest()) for item, key in links}
    require(set(stored) == expected, "Stored image mismatch")


def snapshot(db, ids):
    # Compare full rows inside the same repeatable-read snapshot. Only counts leave the process.
    sources = {
        "EducationCourses": '"Id"', "EducationCourseUnits": '"CourseId"',
        "EducationObjectives": '"CourseId"', "EducationAssessments": '"CourseId"',
        "EducationSavedCourses": '"CourseId"', "EducationPublicPracticeProgress": '"CourseId"',
        "EducationGuidedLearningSessions": '"CourseId"', "PersonalWordLearningCursors": '"CourseId"',
        "EducationObjectiveStudyItems": '"ObjectiveId"', "EducationQuestions": '"AssessmentId"',
        "EducationAssessmentAttempts": '"AssessmentId"', "EducationGuidedLearningQuestionProgress": '"QuestionId"',
    }
    filters = {
        '"ObjectiveId"': 'IN (SELECT "Id" FROM "EducationObjectives" WHERE "CourseId"=ANY(%s))',
        '"AssessmentId"': 'IN (SELECT "Id" FROM "EducationAssessments" WHERE "CourseId"=ANY(%s))',
        '"QuestionId"': 'IN (SELECT "Id" FROM "EducationQuestions" WHERE "AssessmentId" IN (SELECT "Id" FROM "EducationAssessments" WHERE "CourseId"=ANY(%s)))',
    }
    result = {}
    for table, col in sources.items():
        value = "to_jsonb(t)"
        if table in ("EducationCourses", "EducationAssessments"):
            value += " - 'UserId'"
        query = f"""SELECT count(*), md5(string_agg(h,'' ORDER BY h)) FROM
            (SELECT md5(({value})::text) h FROM "{table}" t WHERE {col} {filters.get(col, '=ANY(%s)')}) rows"""
        result[table] = db.execute(query, (ids,)).fetchone()
    return result


def promote(db, args):
    ids = args.course
    db.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ" + ("" if args.apply else " READ ONLY"))
    db.execute("SET LOCAL lock_timeout='4s'")
    rows = db.execute("""
        SELECT c."Id", c."Title", c."UserId"='system'
        FROM "EducationCourses" c LEFT JOIN "Users" u ON c."UserId"=u."Id"
        WHERE c."Id"=ANY(%s) AND c."IsPublic" AND c."PubliclyPublishedAt" IS NOT NULL
          AND NOT c."IsModerationHidden" AND NOT c."IsDeleted" AND c."MemoryFolderId" IS NULL
          AND (c."UserId"='system' OR (u."Role"='Admin' AND NOT u."IsDeleted" AND c."CreatedBy"=u."Id"))
          AND NOT EXISTS (SELECT 1 FROM "EducationAssessments" a
              WHERE a."CourseId"=c."Id" AND a."UserId"<>c."UserId")
          AND NOT EXISTS (SELECT 1 FROM "EducationClassroomCourses" l WHERE l."CourseId"=c."Id")
    """ + (" FOR UPDATE OF c" if args.apply else ""), (ids,)).fetchall()
    require(len(rows) == len(ids), "Check exact IDs, author, publication, ownership and classroom links")
    print([(title, "platform" if system else "admin") for _, title, system in rows])
    before = snapshot(db, ids)
    print({table: count for table, (count, _) in before.items()})
    if args.pack:
        import_art(db, ids, args)
    if args.apply:
        for table, key in (("EducationAssessments", "CourseId"), ("EducationCourses", "Id")):
            updated = db.execute(f"""UPDATE "{table}" SET "UserId"='system'
                WHERE "{key}"=ANY(%s) AND "UserId"<>'system'""", (ids,)).rowcount
            print(table, "promoted", updated)
        require(snapshot(db, ids) == before, "Unexpected content or progress changes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--course", action="append", required=True, help="Reviewed public course ID (repeatable)")
    parser.add_argument("--pack", type=Path, help="Optional trusted legacy artwork directory")
    parser.add_argument("--category", default="Course illustrations")
    parser.add_argument("--credit", default="MemoPal")
    parser.add_argument("--apply", action="store_true", help="Commit after verification; default is read-only")
    args = parser.parse_args()
    with psycopg.connect() as connection:
        promote(connection, args)
    print("Committed" if args.apply else "Read-only preview")
