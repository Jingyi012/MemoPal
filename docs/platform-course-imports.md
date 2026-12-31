# Platform courses and workbook imports

Use the Admin portal for new courses. An administrator's word list and workbook produce platform drafts. Other administrators can review these drafts before publication. The learner app and classroom authoring endpoints keep personal ownership. Publishing a personal course does not transfer ownership.

## Import

- Download the Excel template from the course workbook dialog. Import a new course separately from appending units. Each workbook accepts up to 50 words.
- Name append workbooks `Course title · 2 · Unit title`. Match the existing public title and language exactly. Do not append when two destinations match.
- For up to 12 workbooks use the interactive preview. For a larger append, choose the batch ZIP option. Include up to 30 Excel workbooks in unit order. One level of nested ZIP files is supported. Include missing WebP images using the picture key as filename and provide the publication credit.
- Images are published separately before submission and remain reusable on failure. The server checks edit rights, target IDs, unit order and image keys. All remaining units in a job commit together. An interrupted older job can retain its already committed prefix.
- Check the latest job before retrying. Reuse unchanged workbooks for a retry. A changed existing unit is rejected. Use the course editor for corrections.
- Deploy API and migrations before the new Admin bundle. The generated metadata column keeps image bytes out of catalog queries. The worker is enabled by default. For maintenance, drain active jobs before disabling `Workbooks:QueueEnabled`.

## Existing administrator-owned courses

Use the promotion tool only for reviewed official content. Do not bulk-promote personal courses by author role or title. Configure the target using standard libpq environment variables, verify the database and review the selected IDs. Never pass a password in the command line.

```sh
uv run deploy/promote-courses.py --course <reviewed-id>
```

The default preview is read-only. Repeat `--course` for related IDs. Optional `--pack <directory> --category <label> --credit <credit>` imports a trusted legacy WebP archive with a map.json index. Include all matching courses together. The archived pack under content/course-art is recovery material and is not embedded by the API. No pack is needed for new courses.

After reviewing the preview, repeat with `--apply` to update course and assessment ownership together. The command checks the creator, visibility, classroom links and existing owners, preserves IDs and compares course and learner data in one transaction. It preserves existing image assignments including opt-outs. Repeat the preview after commit, then verify the platform labels and open the course from a second admin account.
