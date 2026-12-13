BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;

WITH journey_settings AS MATERIALIZED (
    SELECT "Key",
           CASE WHEN pg_input_is_valid("Value", 'jsonb') THEN "Value"::jsonb END AS payload
    FROM "SystemSettings"
    WHERE NOT "IsDeleted"
      AND ("Key" = 'journey.publication' OR "Key" LIKE 'private.learning-settings.%')
),
publications AS (
    SELECT payload FROM journey_settings WHERE "Key" = 'journey.publication'
),
courses AS (
    SELECT course.value
    FROM publications p
    CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(p.payload #> '{catalog,courses}') = 'array'
        THEN p.payload #> '{catalog,courses}' ELSE '[]'::jsonb END) AS course(value)
),
units AS (
    SELECT unit.value
    FROM courses c
    CROSS JOIN LATERAL jsonb_array_elements(c.value->'units') AS unit(value)
),
lessons AS (
    SELECT lesson.value
    FROM units u
    CROSS JOIN LATERAL jsonb_array_elements(u.value->'lessons') AS lesson(value)
),
words AS (
    SELECT word.value
    FROM lessons l
    CROSS JOIN LATERAL jsonb_array_elements(l.value->'words') AS word(value)
),
activities AS (
    SELECT activity.value->>'kind' AS kind
    FROM lessons l
    CROSS JOIN LATERAL jsonb_array_elements(l.value->'activities') AS activity(value)
),
legacy_scenes AS (
    SELECT "Id", "ImageUrl" FROM "PalaceScenes"
    WHERE NOT "IsDeleted" AND ("Id" LIKE 'published-room-%' OR "ImageUrl" LIKE '%/assets/journey/%')
),
legacy_plans AS (
    SELECT p."Id" FROM "TechniquePlans" p
    JOIN "MemorySets" m ON m."Id" = p."MemorySetId" AND NOT m."IsDeleted"
    WHERE NOT p."IsDeleted" AND (p."PalaceSceneId" LIKE 'published-room-%' OR
        p."PalaceSceneId" IN (SELECT "Id" FROM legacy_scenes))
)
SELECT jsonb_build_object(
    'publicationRows', (SELECT count(*) FROM publications),
    'invalidPublicationRows', (SELECT count(*) FROM publications WHERE
        jsonb_typeof(payload #> '{catalog,courses}') IS DISTINCT FROM 'array'),
    'publishedCourses', (SELECT count(*) FROM courses),
    'publishedUnits', (SELECT count(*) FROM units),
    'publishedLessons', (SELECT count(*) FROM lessons),
    'publishedWordsWithImage', (SELECT count(*) FROM words WHERE value->>'image' <> ''),
    'publishedWordsWithAudio', (SELECT count(*) FROM words WHERE value->>'audio' <> ''),
    'publishedActivities', (SELECT jsonb_build_object(
        'listen', count(*) FILTER (WHERE kind = 'listen'),
        'speak', count(*) FILTER (WHERE kind = 'speak'),
        'spell', count(*) FILTER (WHERE kind = 'spell'),
        'picture', count(*) FILTER (WHERE kind = 'picture'),
        'meaning', count(*) FILTER (WHERE kind = 'meaning'),
        'other', count(*) FILTER (WHERE kind IS NULL OR kind NOT IN ('listen', 'speak', 'spell', 'picture', 'meaning'))
    ) FROM activities),
    'learningSettingsRows', (SELECT count(*) FROM journey_settings
        WHERE "Key" LIKE 'private.learning-settings.%' AND "Key" NOT LIKE '%.journey-checkpoint'),
    'checkpointRows', (SELECT count(*) FROM journey_settings WHERE "Key" LIKE '%.journey-checkpoint'),
    'nonemptyCheckpointRows', (SELECT count(*) FROM journey_settings
        WHERE "Key" LIKE '%.journey-checkpoint' AND jsonb_typeof(payload->'checkpoint') = 'object'),
    'unrecognizedCheckpointRows', (SELECT count(*) FROM journey_settings
        WHERE "Key" LIKE '%.journey-checkpoint'
          AND coalesce(jsonb_typeof(payload->'checkpoint'), 'missing') NOT IN ('object', 'null')),
    'versionedAttemptRows', (SELECT count(*) FROM "PracticeAttempts" WHERE NOT "IsDeleted" AND "ClientAttemptId" LIKE 'j1-%'),
    'legacyPalaceScenes', (SELECT count(*) FROM legacy_scenes),
    'palaceScenesUsingLegacyMedia', (SELECT count(*) FROM legacy_scenes WHERE "ImageUrl" LIKE '%/assets/journey/%'),
    'savedPalacePlans', (SELECT count(*) FROM legacy_plans),
    'savedPalaceBindings', (SELECT count(*) FROM "PalaceBindings" b
        WHERE NOT b."IsDeleted" AND (b."TechniquePlanId" IN (SELECT "Id" FROM legacy_plans)
            OR b."LocusId" LIKE 'published-locus-%')),
    'predefinedLessonsUsingLegacyScenes', (SELECT count(*) FROM "PredefinedMemoryLessons" l
        WHERE NOT l."IsDeleted" AND (l."PalaceSceneId" LIKE 'published-room-%'
            OR l."PalaceSceneId" IN (SELECT "Id" FROM legacy_scenes)))
) AS journey_cutover_audit;

ROLLBACK;
