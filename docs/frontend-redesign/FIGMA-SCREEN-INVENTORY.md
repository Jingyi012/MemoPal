# Figma Make screen inventory

IDs are the `case` names in `src/App.tsx`. Where a row has no loading or error note, the mock screen renders from synchronous fixtures. The success and validation column captures visible local feedback.

| Screen ID | Entry → destination | Composition, state and feedback |
| --- | --- | --- |
| `welcome` | Launch → learner or home | Wordmark, floating fish, two entry actions. Existing account jumps straight to home |
| `learner` | Welcome → goal | Three illustrated age cards and segmented progress. Tap stores Kid, Teen or Adult |
| `goal` | Learner → level | English, Chinese, Malay, Memory Skills grid and subject-specific art |
| `level` | Goal → lesson-start | Three difficulty rows; tap resets the lesson state |
| `lesson-start` | Level → discover or input-method | Animated word collage, first-lesson CTA and custom-input alternative |
| `discover` | Starter, course or custom entry → listen | Large illustrated bilingual card, audio and left/right navigation or swipe |
| `listen` | Discover → speak | Replay the target, choose from illustrated answers. Correct or retry feedback advances indexed questions |
| `speak` | Listen → spell | Word illustration, microphone, playback, skip and self-confirm. Recognition mismatch and unavailable-mic messages |
| `spell` | Speak → room-intro | Arrange and undo letter tiles or use word choices, submit, see feedback and continue |
| `room-intro` | Spell → room | Memory-room preview and how to place words |
| `room` | Intro or room-detail → recall | Ten hotspots, filled markers, active word token, association popup. Rejects already occupied hotspots |
| `recall` | Room, success retry or room-detail → success or lesson-complete | Highlighted locus, up to four answers, local score and association hint |
| `success` | Starter or custom recall → save, share, home, recall | Confetti, score, XP, badge, optional retry |
| `save` | Success → home | Saves prototype progress on device or continues without saving, with toast |
| `share` | Success → home | Result card, Web Share or clipboard, download result image |
| `home` | Account shortcut, save, tabs → lesson-detail, courses, word-lists, learning-path, review-dashboard, rooms | XP, continue, two learning choices, recent rooms/lists and review timing |
| `learning-path` | Home or course-detail → lesson-detail | Numbered nodes, completed/current/locked styling. Locked taps show message |
| `courses` | Home → course-detail | Search, chips, featured course and compact course grid. Search/chips static in reference |
| `course-detail` | Catalog → learning-path or lesson-detail | Course hero, units, counts, locks and continue button |
| `lesson-detail` | Home, course or path → discover | Lesson introduction, stages and preview art |
| `lesson-complete` | Course recall → learning-path or home | Completed lesson, score, XP and onward navigation |
| `memory-academy` | Memory tab → rooms, techniques, review, room-creator | Memory world hero, four tiles and recent room scene |
| `techniques` | Academy → technique-detail | Seven memory methods with distinct colors and icons |
| `technique-detail` | Techniques → room-detail | Illustrated Memory Palace explanation and practice CTA |
| `rooms` | Academy or Home → room-detail or room-creator | Room grid with a usable living room and illustrative locked rooms |
| `room-detail` | Home, academy, rooms or technique → room or recall | Room map, placed words, recall and placement actions |
| `room-creator` | Academy, rooms or choose-room → rooms | Name and template choices. Create shows a toast and returns |
| `review-dashboard` | Review tab or Home → review, weak-words, vocabulary | Due hero, start button and four summary counts |
| `weak-words` | Review → daily-review | Sample weak-word rows and practice action |
| `vocabulary` | Review | Saved and custom word rows with audio and word status |
| `daily-review`, `review` | Review or academy challenge → home | Shared room-based answer player, feedback and completed review interval strip |
| `progress-dashboard` | Progress tab → calendar, achievements, statistics | Total XP, level, badge and four stat tiles |
| `calendar` | Progress | Month grid and markers, date selection shows illustrative activity toast |
| `achievements` | Progress | Earned and locked badge grid with reward art |
| `statistics` | Progress | Recognition, spelling and recall percentages plus seven activity bars |
| `profile` | Profile tab → edit-profile, preferences, notifications, family, settings | Identity, learner mode, subject, XP and badge count |
| `edit-profile` | Profile → back | Name and learner mode, writes local record and confirms |
| `preferences` | Profile or settings | Subjects, level, daily target and sound, saves through local record |
| `notifications` | Profile | Review reminder toggle, time picker and encouragement example. Local preference toast |
| `settings` | Profile → preferences | Privacy, account, accessibility and help rows. Confirm before removing prototype local progress |
| `family` | Profile → parent-dashboard or child-progress | Privacy note, sample child and illustrative add action |
| `parent-dashboard` | Family → child-progress | Sample activity totals and suggested next practice |
| `child-progress` | Family or parent dashboard | Child course, progress stats and illustrative weak words |
| `word-lists` | Home → input-method or custom-ready | Empty state or previously saved word-list preview and create action |
| `input-method` | Word lists or lesson-start → word-input or upload | Type, paste, file or OCR. OCR only displays an integration notice |
| `word-input` | Input method → word-edit | Title and multiline word pairs with preview count and invalid/empty guard |
| `upload` | Input method → word-edit | CSV/TXT file, parsed-row preview, file-type and read-error feedback |
| `word-edit` | Input or upload → organize | Editable word/translation pairs, add/remove rows and save |
| `organize` | Word edit → choose-room | Summary of custom words and next placement step |
| `choose-room` | Organize → room-creator or custom-ready | Current room or create; choose persists the list and signals success |
| `custom-ready` | Choose-room or lists → discover or word-lists | Saved-list preview and mini-lesson entry |
