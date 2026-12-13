# Figma Make source analysis

The reference is `docs/Build MemoPal UI v2/`. `src/main.tsx` mounts a React tree inside Strict Mode. `src/App.tsx` contains the screen union, both render switches, illustration components, learning interactions, navigation, and prototype fixtures. `src/index.css` contains the responsive layout, token values, component rules, and animation keyframes. The package and lockfile specify React 19.2.4, Vite 8, Tailwind 4.2, and TypeScript 5.9 for the reference. The Vite and `.figma/make` files supply the Figma development and publishing scaffold.

The five bottom tabs map to `home`, `memory-academy`, `review-dashboard`, `progress-dashboard`, and `profile`. A `Screen` state and a ref-backed history stack drive navigation. `go` pushes the old screen and resets scroll. `back` pops that stack. The reference has 52 switch cases including the duplicate review-player alias.

`lessonSets` contains ten words per subject and `locations` holds ten named hotspot coordinates. Activity size and answer options vary with word count, age, or difficulty. Discovery advances with arrows or swipe. Listening uses synthesized speech and rendered options. Speaking tries browser recognition and falls back to playback with self-confirmation. Spelling uses letter tiles and a word-choice path. Room placement consumes a unique hotspot and displays an association for 1.25 seconds before advancing. The recall round measures first selection across up to five placed words and gives coaching feedback. Course and starter completions branch to different result screens.

The only saved prototype record is `memopal-progress` in `localStorage`. The prototype derives XP locally and calculates the next review from the browser clock. Profile and word lists reuse the same record. CSV/TXT import uses browser file reading. Result sharing uses Web Share or clipboard, and result image download uses a Canvas. Account, family, course availability, calendar, achievements, and many summary numbers are illustrative. Several controls either display a toast or have no handler, including the catalog filters and photo OCR entry. The production mapping uses existing server data and native capabilities for these areas.

## Reference assets

| Asset | Source and implementation |
| --- | --- |
| Memo mascot | The reference uses an inline SVG with three moods. V2 uses the existing MemoPal Momo portraits and reaction sprites next to the same screen elements |
| Logo | The reference includes a typographic wordmark with a CSS fish silhouette. V2 keeps its Welcome branding separate and does not place a MemoPal icon or wordmark in page headers. |
| Lesson illustrations | Inline paths in `WordIllustration`, plus `LearnerArt` and `GoalArt` for the onboarding steps |
| Palace artwork | Inline layered room SVG inside `MemoryRoom`; named hotspots are positioned over the artwork |
| Reward artwork | Inline badge, star and XP compositions, plus CSS confetti |
| Icons | Inline paths in `iconPaths`; runtime navigation currently uses the existing Lucide dependency |
| Font | Nunito 400, 500, 600, 700, 800, 900 via Google Fonts. Native uses the existing Expo Google Fonts package |
| Image file | `public/favicon.png` is the standalone raster in the export |

The reference was started from a temporary copy. The checked-in workspace copy was treated as read-only.
