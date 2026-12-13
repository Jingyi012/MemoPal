# MemoPal user flows

## Figma entry and lesson

```mermaid
flowchart TD
  Welcome --> Learner --> Goal --> Level --> Starter[Lesson start]
  Welcome -->|Existing account shortcut| Learn
  Starter --> Discover --> Listen --> Speak --> Spell --> Intro[Room intro]
  Intro --> Place[Place each word on a unique hotspot] --> Recall
  Recall -->|Onboarding or custom| Success
  Recall -->|Published course| Complete[Lesson complete]
  Complete --> Path[Learning path]
  Success --> Save --> Learn
  Success --> Share --> Learn
  Success -->|Retry| Recall
```

## Figma product routes

```mermaid
flowchart TD
  Tabs --> Learn & Memory & Review & Progress & Profile
  Learn --> Courses --> Course[Course overview] --> Lesson[Lesson preview]
  Learn --> Path[Learning path] --> Lesson
  Learn --> Lists[My own words] --> Import[Type, paste, upload or photo]
  Import --> Edit[Preview and edit] --> Organize --> Choose[Choose room] --> Ready[Start mini-lesson]
  Memory --> Techniques & Rooms & Create[Create room] & Review
  Rooms --> Room[Room detail] --> Place[Placement or recall]
  Review --> Daily[Daily review] --> Result[Review result] --> Learn
  Review --> Weak[Weak words] --> Daily
  Review --> Vocabulary
  Progress --> Calendar & Achievements & Statistics
  Profile --> EditProfile[Edit profile] & Preferences & Notifications & Settings & Family
  Family --> Parent[Parent dashboard] --> Child[Child progress]
```

## Current guest starter flow

```mermaid
flowchart TD
  Welcome --> Learner --> Goal --> Level --> Intro[Bundled starter lesson]
  Intro --> Discovery --> Listen --> Speak --> WordPlay[Spelling, pictures and meanings]
  WordPlay --> Room[Room intro and placement] --> Recall --> Result[Guest result]
  Result -->|Retry| Recall
  Result --> Share[Preview, share or save image]
  Share -->|Continue| Result
  Result -->|Save My Memory| Auth[Create account or sign in]
  Auth --> Confirm[Confirm private memory] --> Palace[Saved Palace memory]
  Intro -->|I have my own words| AuthImport[Create account or sign in]
  AuthImport --> Import[Word import]
```

Available activities are determined by the bundled lesson. The guest trial and pending save stay in memory. Saved Palace items and associations belong to the account that confirms the save.

## Current custom word-list flow

```mermaid
flowchart TD
  Lists[My Own Words] --> Import[Type, paste or upload]
  Import --> Edit[Preview and edit] --> Groups[Review groups of up to ten words]
  Groups --> Choose[Choose a memory room]
  Choose --> Creator[Create a room from a template] --> Choose
  Choose --> Save[Save the private word list]
  Save --> Cards[Study the unit's cards] --> Games[Listen, speak and play word games]
  Games -->|Selected room| Palace[Place this unit's words in the room]
  Palace --> Memory[Save as a private Palace memory]
  Games --> Next[Continue to the next unit or course]
  Folder[Memory collection] -->|Create| Import
  Folder -->|Study lists| Cards
  Folder -->|Saved memories| Memory
```

The latest room selection is remembered with recent learning activity on the device. A folder lists its associated private study lists separately from saved memories; a list becomes a Palace memory after placement. A saved Palace memory uses the server's room ID and landmark bindings. Personal word-game position can sync to the server, but its games are not yet server-scored.

## Current family flow

```mermaid
flowchart TD
  Profile --> Family[Child Profiles]
  Family --> Request[Request a link with the learner account ID]
  Request --> Consent[Learner confirms in Assignments] --> Verification[Administrator verifies the link]
  Verification --> Family
  Family --> Dashboard[Parent Dashboard]
  Family --> Progress[Child Progress]
  Dashboard --> Progress
  Progress --> Published[Read results after publication]
```

Child Progress requests the report after a fresh verified-children read. Family queries are excluded from persisted client storage.

## Current signed-in course flow

```mermaid
flowchart TD
  Explore[Explore Courses] --> Overview[Course overview and units]
  Learn --> Preview[Lesson preview]
  Path[Learning Path] --> Preview
  Overview --> Preview
  Preview --> Cards[Published study cards]
  Cards --> Player[Guided questions]
  Preview -->|Resume or no study cards| Player
  Player -->|API confirms completion| Complete[Lesson Complete]
  Complete --> Share[Preview, share or save image]
  Share -->|Continue| Complete
  Complete --> Path
  Complete --> Learn
```

## Current signed-in Palace flow

```mermaid
flowchart TD
  Academy[Memory Academy] --> Rooms[Memory Rooms] --> Room[Room detail]
  Room --> Walk[Walk through saved landmarks]
  Room --> Edit[Edit an association]
  Edit -->|Server confirms the update| Room
  Room --> Recall[Signed-in recall]
  Academy --> Create[Choose a template or upload a photo]
  Rooms --> Create
  Create --> Preview[Preview template room]
  Preview -->|Server grants creation| Room
```

## Current native review flow

```mermaid
sequenceDiagram
  participant Learner
  participant Review as Review tab and recall player
  participant API as Existing .NET API
  Learner->>Review: Open Review
  Review->>API: Read due and upcoming review scopes
  API-->>Review: Authorized schedules grouped by memory set in UI
  Learner->>Review: Start an available round
  Review->>API: Read set and fresh server review progress
  API-->>Review: Original item, technique, and eligibility information
  Learner->>Review: Answer and finish recall
  Review->>API: Submit through existing idempotent attempt batch
  API-->>Review: Saved attempt, XP and scheduling result
  Review->>Review: Invalidate due, upcoming, activity and profile queries
  opt Learner opens Palace result sharing
    Learner->>Review: Preview aggregate first-try score and earned XP
    Review-->>Learner: Share, save image, or continue to the result
  end
  Learner->>Review: Back to Review
```

Daily review and relearning share the established Palace and Number Peg players. Daily review starts at recall with server `isDue` items. Relearning uses `needsRelearning` and can start at study to support assisted practice.

## Current vocabulary and technique paths

```mermaid
flowchart TD
  Review --> Vocabulary[My Vocabulary]
  Vocabulary --> Search[Search words, meanings or sources]
  Vocabulary --> Filter[All, Learning, Strong, Favorites]
  Filter --> Row[Word and source]
  Row --> Audio[Play saved pronunciation or read aloud]
  Row --> Favorite[Favorite on this device]
  Academy[Memory Academy] --> Techniques[Memory Techniques]
  Techniques --> Tutorial[Technique guide]
  Tutorial --> Practice[Open the relevant existing practice tool]
```
