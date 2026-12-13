# MemoPal Journey 现有 API 复用清单

> **实施状态更新（2026-11-30）：** 本文前半部分记录早期 Journey 原型，不代表当前 `mobile-v2` 的 API 使用情况。V2 不调用旧的 Journey catalog、progress、checkpoint 或 `/users/learning-settings` 路由；当前 API 源码已移除这些 HTTP 路由，`RetiredJourneyRoutesTests` 集成测试验证旧路径返回 404。`localhost:5080` 上仍能返回 5 门课程、9 节课目录的进程加载的是旧版本；比较结果包含 7 处词图字段差异和 2 门已移除课程，而 V2 资源包与当前 starter 版本一致。由于 Palace 记录仍引用 Journey 媒体 URL，暂时保留 publication/checkpoint 数据、打包的 starter catalog 和 `Assets/Journey/Media`。外部客户端、Admin 流量及生产数据库引用尚未核实，因此部署和数据/媒体清理仍须先完成文档中的审计。参见[后端变更审计](frontend-redesign/BACKEND-CHANGE-AUDIT.md)、[交付报告](frontend-redesign/DELIVERY-REPORT.md)和[部署切换说明](../deploy/README.md#legacy-journey-cutover)。

Journey 是同一个 MemoPal 的 Figma 新版界面。登录后的账号资料、学习和通知偏好、词表、房间、回忆、复习、目录课节完成状态、月历和成就，都使用同一套 MemoPal API。已核验家庭成员和作业报告沿用现有监护权限。 [当前功能与用户流程报告](memopal-journey-status.md)

## 访客到账号的验证

- 欢迎页、Learn 首页、Profile 和 Settings 提供直接登录入口。访客课程结算页提供「登录并保存进度」和「保存到本机」。使用 `GET /auth/login-methods` 读取 Admin 的邮箱、Google、Facebook 开关，并复用现有 `/auth/login`、`/auth/register`、`/auth/google` 和 `/auth/facebook`。
- 已在 Web 验证访客完成目录课节、先保存到本机、回到 Profile 后登录并确认保存到账号。独立 API 会话读回 1 条目录课节完成记录、1 份词表、10 个房间落点、1 次回忆和 10 分钟的学习目标。
- 访客结算交接使用最新的已完成课节断点。之前版本已结束又没有完整断点的访客历史、个人词表和自建房间，仍在访客本机档案。访客及个人词表迷你课节断点、录音、听辨／拼写／跟读的历史统计、昵称儿童档案和每份词表的发音偏好仍在本机。采用独立预览 ID 时，Google 和 Facebook 仍需对应预览身份的 OAuth 注册。

## 设置与进度接口验证

| 页面或操作 | 当前 API | 验证与边界 |
| --- | --- | --- |
| 编辑资料 | `GET /auth/me`、`PATCH /auth/profile` | Web 修改显示名称，第二个账号会话读回新名称。Momo 显示是新版账号界面偏好。 |
| 学习引导、学习偏好、无障碍 | `GET/PATCH /users/learning-settings` | Web 保存每日目标、声音、减少动画，刷新后仍显示保存值。集成测试验证合并部分更新、无效输入拒绝、未登录拒绝、其他账号及通用设置查询无法读取。 |
| 提醒和站内通知 | `GET/PATCH /users/learning-settings`、`GET /notifications`、`PUT /notifications/{id}` | Web 保存提醒偏好后刷新读回，站内消息标记已读后服务端同步。移动端通知权限及投递需要真机验证。 |
| 隐私与帮助 | `GET /system-settings/privacy-policy`、`GET /system-settings/help-faq` | Web 读取从 Admin 配置的测试隐私内容。配置缺失时使用已发布目录中的说明。 |
| 家庭 | `GET /v1/education/family/children`、`GET /v1/education/family/children/{studentUserId}/report` | Web 打开已核验家庭成员报告。沿用现有后台核验流程。仅用昵称建立的档案在本机。 |
| 每日活动、月历与成就 | `GET /v1/practice-attempts/activity`、`GET /milestones`、`GET /v1/practice-attempts/stats` | Web 看到账号练习出现在月历，并显示已达成成就。活动接口校验时间范围和账号归属。细分的听辨、拼写、跟读记录仍在本机。 |
| 目录课节学习路径 | `GET /v1/journey/progress`、`GET/PUT /v1/journey/checkpoint` | 从现有回忆练习记录计算账号已完成课节，集成测试验证未练习和练习后的变化。Web 验证目录课节的中途断点和冲突处理。既有 Education 测验从公开课程库或课堂入口进入。 |

这次新增的学习偏好只保存有限的选项、时间和开关，沿用现有设置表的私有键。通用设置 API 与 Admin 配置列表排除此命名空间。公开课节目录、账号记录和数据库模型继续沿用现有 schema。

## 数据库不新增 migration 时的范围

**现有 Entity 可以支撑 Journey 的核心学习流程。** 可以在已有表里建立 Journey 的课程、词条、房间和练习记录，再调整 API 的映射、筛选与授权。无需为新 UI 再建一套课程、词表或复习表。

| 能力 | 现有 Entity 与适配方式 |
| --- | --- |
| 课程、单元、词汇和题目 | `EducationCourse`、`EducationCourseUnit`、`EducationObjectiveStudyItem`、`EducationAssessment` 和 `EducationQuestion` 已能存课程结构、词义、素材引用与测验。`PredefinedMemoryLesson` 和 `PredefinedMemoryCollection` 可作为房间记忆素材的来源。Journey 目录继续在已有 `SystemSetting.Value` 保存页面编排、素材引用和发布版本。 |
| 个人词表、房间和落点 | `MemorySet`、`MemoryItem` 能保存个人词表。`PalaceScene`、`PalaceLocus`、`TechniquePlan` 和 `PalaceBinding` 能保存房间、热点和词汇关联。两版界面按账号读取已有集合和房间，并使用原有可见性与权限规则。 |
| 回忆、复习和统计 | `PracticeAttempt`、`PracticeResponse`、`MemoryReviewSchedule` 可为词条记录回忆和排程。`UserStats`、`XpEvent`、`UserMilestone` 提供共享的账号进度、XP 和成就。 |
| 自动续课和家庭 | `EducationGuidedLearningSession` 可恢复已发布测验的题目进度。现有模型缺少 Figma 完整课节的阶段断点，例如词卡页和放置到一半的位置。`EducationGuardianLink` 能管理两个账号之间的监护关系。仅用昵称创建的本机儿童档案目前没有对应的服务端用户模型。 |

现有 `EducationObjectiveDerivedMemorySet` 和 `EducationDerivedItemMap` 已经把 Education 学习目标及词条映射到指定用户的 `MemorySet` 和 `MemoryItem`。Journey 可从这条路径接到记忆练习和复习。仍需为 Journey 课节绑定相应的学习目标，并核对现有派生逻辑所支持的内容及房间类型。 [现有派生映射 Entity](../apps/api/src/MemoPal.Domain/Entities/EducationObjectiveDerivedMemorySet.cs)

现有 `EducationGuidedLearningSession` 为旧版已发布评估保存进度，已在新版公开课程和课堂练习中复用。新版目录课节需要恢复词卡步骤、已选房间地标和回忆进度，因此新增 `GET/PUT /v1/journey/checkpoint`，沿用私有账号设置的存储和访问限制。每个账号只保留一个官方课节断点，带版本检查。断点只存位置、ID 和答题结果，不存单词内容、联想文本、录音或成绩。课程完成、练习历史、XP 和复习仍由原 API 处理，无数据库迁移。访客、个人词表迷你课节的断点和昵称儿童档案继续保存在本机。 [Memory 集合查询](../apps/api/src/MemoPal.Application/Features/MemorySets/Queries/GetMemorySetsQuery.cs) · [旧版评估会话](../apps/api/src/MemoPal.Domain/Entities/EducationGuidedLearningSession.cs)

已重新构建当前 `AppDbContext`，并运行 `dotnet ef migrations has-pending-model-changes`。EF 未发现待迁移的模型差异。后续用同一账号验证新旧界面能否读取和更新同一条学习记录。

## 页面、接口与数据差距

下表的接口均已存在。除公开 Journey 目录和匿名认证入口外，这里列出的学习数据接口要求登录，管理写入有 Admin 权限限制。

| Journey 页面 | 可以复用的接口 | 能提供什么，还差什么 |
| --- | --- | --- |
| Profile／账号 | `GET /auth/me`、`PATCH /auth/profile`，现有注册、登录、刷新和退出接口 | 可用服务端账号资料显示姓名等字段。Journey 的科目、难度和每日目标属于学习偏好，现有账号接口没有相同字段。 [AuthController](../apps/api/src/MemoPal.Api/Controllers/AuthController.cs) |
| Learn／课程与路径 | `GET /v1/journey/catalog` 已接入。Education 有 `GET /v1/education/public/courses/{courseId}`、`GET /v1/education/public/objectives/{objectiveId}/study-items`，以及 `/v1/education/guided/courses/{courseId}/progress` | Education 已有课程、目标、学习素材、已完成课节和下一课推荐。Journey 的目录 ID、房间和活动编排需要与真实的 `courseId`、`assessmentId` 映射。现有 Journey 访客入口继续使用公开目录。 [Education 课程](../apps/api/src/MemoPal.Api/Controllers/EducationPublicLearningController.cs) · [Education 进度](../apps/api/src/MemoPal.Api/Controllers/EducationGuidedLearningController.cs) |
| Lesson／续课与判题 | `POST /v1/education/guided/courses/{courseId}/assessments/{assessmentId}/sessions`、`GET /v1/education/guided/sessions/{sessionId}`、`POST /v1/education/guided/sessions/{sessionId}/questions/{questionId}/check` | 服务端已有开始／恢复会话、按题判分、首答结果和版本检查。可复用在映射到已发布测验的题目阶段。现有会话没有 Journey 的词卡页码、跟读参与、房间放置和回忆断点，还需保存这些状态的方式。 [会话返回字段](../apps/api/src/MemoPal.Application/Features/Education/GuidedLearning/DTOs/EducationGuidedLearningDtos.cs) |
| My Own Words／个人词表 | `GET/POST /v1/memory-sets`，以及 Education 的 `POST /v1/education/course-drafts/from-study-list` 和 `GET /v1/education/my-courses` | 已读写现有 MemorySet，并在新版生成迷你课节。账号词表遵循 MemorySet 单份 100 词上限，访客词表仍允许 500 词。需要将词表正式转为 Education 课节时，可复用私有课程导入。 [Education 导入与限制](../apps/api/src/MemoPal.Application/Features/Education/Authoring/Commands/CreateStudyCourseDraft.cs) · [个人课程读接口](../apps/api/src/MemoPal.Application/Features/Education/Authoring/Queries/GetPersonalStudyCourses.cs) |
| Memory／我的房间与词汇落点 | `GET/POST /v1/palace-scenes`、`GET/PUT /v1/palace-scenes/{palaceSceneId}`、`GET/POST /v1/memory-sets`、`PUT /v1/memory-sets/{memorySetId}` | 房间接口保存名字、图片和热点，词汇集合可用 Palace 绑定把每个词连到服务端热点。已转换坐标并保存服务端房间、落点与词条 ID。沿用已发布公共模板、本人房间和已有套餐限额。 [房间接口字段](../apps/api/src/MemoPal.Application/Features/PalaceScenes/DTOs/PalaceSceneDtos.cs) · [词汇与落点字段](../apps/api/src/MemoPal.Application/Features/MemorySets/DTOs/MemorySetDtos.cs) |
| Review／到期和薄弱词 | `POST /v1/practice-attempts/batch`、`GET /v1/reviews/due`、`GET /v1/reviews/upcoming`、`GET /v1/reviews/memory-set/{memorySetId}/progress` | 已有按词调度、到期队列、预计时间和 `NeedsRelearning`。提交必须引用本人服务端集合和词条，稳定的 `ClientAttemptId` 用于重试。现有排程采用 1、3、7、14、30 天，并处理答错和辅助作答。登录后沿用平台统一排程，Journey Studio 的间隔用于访客体验。 [练习与复习接口](../apps/api/src/MemoPal.Api/Controllers/PracticeAttemptsController.cs) · [复习规则](../apps/api/src/MemoPal.Domain/Entities/MemoryReviewSchedule.cs) |
| Progress／统计、等级和徽章 | `GET /auth/me`、`GET /v1/practice-attempts/stats`、`GET /v1/practice-attempts/activity`、`GET /milestones` 及房间列表 | 登录后显示账号 XP、等级、连续天数、回忆次数、练过的词、首答正确率、本周活动、月历和成就。听辨、拼写及跟读细项使用本机记录。 [账号接口](../apps/api/src/MemoPal.Api/Controllers/AuthController.cs) · [练习统计计算](../apps/api/src/MemoPal.Application/Features/PracticeAttempts/Queries/GetPracticeStatsQuery.cs) |
| Profile／家庭和家长页 | `/v1/education/guardian-links` 及确认、核验路由，`GET /v1/education/family/children`、`GET /v1/education/family/children/{studentUserId}/report` | 已有账号之间的监护关系、学生确认、管理员核验和已核验家长的作业报告。可直接复用身份和访问控制。Journey 的昵称档案仍需和真实账号建立关联，只向监护人返回经过授权的 Journey 统计。 [监护接口](../apps/api/src/MemoPal.Api/Controllers/EducationRelationshipsController.cs) · [家庭报告权限和数据](../apps/api/src/MemoPal.Application/Features/Education/Family/Queries/GetEducationFamilyReportQuery.cs) |
| Admin／素材、发布和奖励配置 | `POST /admin/media/images` 已复用。另有 `/admin/palace-scenes`、`/admin/milestone-definitions`、`/system-settings/level-configs`、`/system-settings/gamification-rules`，以及 Education 的课程编辑、测验发布、修订草稿接口 | 已有集中图片存储、房间模板编辑、平台级奖励设置和 Education 发布流程。Journey Studio 继续负责 Figma 学习流程所需的目录和配置。可复用底层模板及发布能力。账号奖励继续使用平台级配置。现有 Admin 图片上传接口只接图片。 [Admin 素材](../apps/api/src/MemoPal.Api/Controllers/AdminMediaController.cs) · [Admin 房间](../apps/api/src/MemoPal.Api/Controllers/AdminPalaceScenesController.cs) · [系统配置](../apps/api/src/MemoPal.Api/Controllers/SystemSettingsController.cs) |
| Profile／提醒 | `GET /notifications`、`GET /notifications/unread` | 可用于服务端站内通知和未读数量。现有通知合同没有每日提醒时间、本地时区或设备定时触发，Journey 的设备提醒仍通过系统通知调度。 [通知合同](../apps/api/src/MemoPal.Application/Features/Notifications/DTOs/NotificationDtos.cs) |

## 接入顺序

1. **接个人词表和房间。** 先让新版打开同一账号在原界面建立的词表和房间。再接入创建和编辑，让同一条记录从两个界面都能读写。验证访客导入、现有权限及重复提交。
2. **接练习、复习和奖励。** 提交到现有练习 API，沿用同一套到期规则、连续学习天数、Momo 亲密度和账号 XP。验收任一界面完成复习后，另一界面的到期队列和账号进度都显示新结果。 [练习提交](../apps/api/src/MemoPal.Application/Features/PracticeAttempts/Commands/CreatePracticeAttemptBatchCommand.cs)
3. **接课节进度和家庭报表。** 把支持的题目接到现有 Guided Session，补齐词卡与房间阶段的续学。家长报表沿用已核验监护关系，验证撤销关系后立即失去访问权。

## 核对范围

- Web 登录后打开既有词表，并在新版导入、选现有房间、放置词汇、完成回忆和保存。薄弱词从后端出现，可再次练习并由后端结算 XP。另用同一账号的第二个 API 会话读取相同词表、落点、练习和排程。
- 集成测试验证两个账号会话共享同一记录、重复提交使用原记录以及其他账号无法读取私有房间和词表。目录发布测试验证房间同步进现有 Palace Library，重新发布后落点 ID 保持稳定。

## 2026-11-29 local API publication recheck

A fresh read-only probe returned HTTP 200 from `/health` and `/v1/journey/catalog`. The publication comparator reports five courses, nine lessons, two removed courses relative to the checked-in baseline, and seven word-image field changes. No V2 bundle differences remain. This confirms the current local publication is still live and requires reconciliation; it does not justify retiring Journey endpoints or modifying production data.
