# Built-in MemoPal artwork

Keep one source file per image in this directory. User uploads, AI-generated images and local runtime data live in server storage. Editable Rive projects keep their own source materials next to their project files.

| Folder | Contents | Used by |
| --- | --- | --- |
| images | App icons, splash screen, sign-in art, Momo levels and leaderboard | Expo and selected Momo poses served by the API |
| wordArt | Fluent Emoji illustrations, multilingual names and licensing notice | Vocabulary cards and picture choices |
| journey | Course covers and starter words | API and offline starter lessons |
| palaces | Room images and a local preview | API and mobile preview |
| companions | Avatar and character art | API |

Use static Metro imports in the adjacent registries. Each Expo app watches the shared directory. The API project links a subset into its published Assets directory so stored room and lesson URLs stay stable. The living room and four Momo poses have compatibility paths generated during the build.

Build the API container from the repository root with `docker build -f apps/api/Dockerfile .`. The API-specific Docker ignore file restricts the build context. Verify URL mappings with SharedArtworkTests and mobile references with `npm run check:mobile-v2` and `npm run test:deploy`.
