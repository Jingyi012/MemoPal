# MemoPal 2 implementation progress

## 2026-12-25 · 简化跟读

- 体验课、公开课、自建课和预览共用系统语音识别。移除自托管复核、录音上传入口及相关部署配置。跟读不扣 AI 积分，识别不确定时仍可重试或继续。系统语音服务是否联网取决于设备。
- Admin 跟读设置仅保留语言和高可信度候选容错。支持 15 种语言的 17 个地区选项，未配置的语言可录音回听。移动端通过只读设置接口获取规则。

## 2026-12-25 · 降低跟读压力

- 跟读未匹配或未听清时保留麦克风和示范，直接提供下一步，不进入答错反馈，也不将继续操作判为正确。英文单词可在原页听例句。识别文本不再传给答题页面。
- 在前一轮首选结果规则基础上，仅当第二候选置信度至少为 0.70、落后首选不超过 0.10 且命中完整目标词时也接受。无可靠分数时仍只检查首选。这是练习用阈值，尚未做跨机型校准。
- npm run check:mobile-v2 通过，含 461 项测试。此次交互与候选规则尚未真机复测。

## 2026-12-25 · Android 单词与整句跟读

- 在一加 Ace 6 上使用独立 APK 加载共享跟读组件。四项均以 rhythm 为目标，首轮单词及 The word is rhythm 未匹配任何返回候选，I can feel the rhythm 通过，I like apples 被拒绝。复测结束时前三项均通过，第四项仍被拒绝。结果说明短词识别有波动，不能从单次不匹配推断发音错误。
- 英文单词未匹配后重试或识别为空时显示可播放的例句，判分仍要求首选最终文本含完整目标词。公开、自建和体验课使用同一套组件。例句提示 UI 在本次真人对照后加入，未在真机复测该布局。
- npm run check:mobile-v2 通过，含 460 项测试。独立 APK 已卸载，原包 com.memopal.v2 2.0.0 (4) 保留。正式签名包和其他机型尚未验证。

## 2026-12-24 · Android 跟读排查

- 一加 Ace 6，Android 16，MemoPal 2.0.0 (4)。应用已有麦克风权限。系统列出的助手服务不能证明已选定识别服务。未设置默认引擎时出现错误 5，安装 Google 语音服务后该服务自身缺少麦克风权限时出现错误 9。
- 授权后语音输入开始正常，Google 报告 en-US 语言包缺失（错误 13）。下载完成后仍观察到空识别结果。移动端已分开处理默认引擎、服务权限和应用权限，连续未识别时提供语音包入口。空结果不计为答对。
- 独立应用三组真人对照中，原参数和仅增加离线偏好的两组均返回空结果，精简参数并优先离线的一组识别成功。第一份测试应用已卸载。共享跟读组件取消固定静音时长和逐词元数据，仍仅使用最终结果的首选文本判分。npm run check:mobile-v2 通过，含 459 项测试。

## 2026-12-24 · 后端默认配置部署复核

- GitHub Actions 的 API 验证与部署已通过（50661986210）。Admin 的镜像已构建，远端 SSH 配置步骤失败（50660688477）。
- 本地隔离 Compose 使用独立 PostgreSQL 卷，API、Admin 和宫殿图片均返回 HTTP 200。匿名访问默认配置接口返回 401。将测试订阅月积分设为 627 并软删除奖励设置，重建 API 容器后四条配置的值及删除标记保持不变。

## 2026-12-20 · 邀请好友

- 邀请页复用 MemoPage、MemoHero、Momo、AppButton 和 MemoActionSheet。首屏展示双方实际奖励、邀请码和分享入口。隐藏零值奖励、空里程碑及空统计。兑换和活动规则按需打开，展示回想条件和奖励上限。
- Android 模拟器核对中英文、复制反馈、本人邀请码拦截、规则面板、系统分享预览。未发送消息，未实兑他人邀请码。恢复跟随系统语言。npm run check:mobile-v2 通过，456 项测试通过。


## 2026-12-20 · 双语商品编辑和试用资格

- 本地旧配置没有套餐试用天数，按钮和条款却固定承诺七天。已移除这两处承诺。Admin 改用按商品展开的双语编辑器，支持价格、周期、权益、每月积分、试用、文案及可排序条款。操作见[运营手册](../monetization.md)。
- 浏览器保存三个积分包中文名称与角标，刷新确认。补齐年付、月付、五项权益、六段条款的中文。保持购买关闭，测试年付 7 天并重载，中文预览标明待商店确认。测试结束将年付恢复为 0，重载确认两方案均无试用。保留本地美元价格和每月 1,000 积分，新环境仍使用独立种子配置。
- Android emulator-5554 实测中英文、积分包切换、年付与月付、权益和条款。商店不可用时无试用承诺。修复英文 /year 与 Terms & Conditions 截断后复测通过。语言恢复跟随系统。
- npm run check 通过（Mobile 200、V2 455、Admin 83、部署 4）。API 构建 0 错误，28 条警告含 NU1903。单元测试 411、集成测试 193 全部通过。
- 未接入可交易的商店环境。实际优惠领取、扣款、续订和 iOS 仍需商店沙盒验收。未更改线上商品。
## 2026-12-20 · 积分包和 Premium 方案比较

- 保留两个原有路由，共用 ShopScreen 和 MemoPage。积分包标明一次购买、永久有效、不含会员权益，Premium 展示每月发放量、每批有效期和自动续订。价格、方案顺序、优惠、权益与条款继续来自配置，商店连接后使用实际商品价格。
- 复用 MemoTabs、MemoHero、Momo、MemoActionSheet 和同一组选项卡。权益和条款按需打开。已订阅视图复用会员卡与权益面板，保留管理续订和申请退款。清理旧页面、旧条款面板和重复样式。
- Android 模拟器实测从钱包两个入口进入，选择 250 积分包和月付。发现切换方案会重置选择，改为同一页面内分别保存选择后复测通过。年付、月付可同屏比较。实测 5 项权益、条款、关闭面板、系统返回钱包和商店关闭提示。未发起购买。未使用有效付费会员或真实商店沙盒验证。当前本地 Admin 条款提及 7 天试用，未核实商店资格，上线前需校对。
- npm run check:mobile-v2 通过，含类型检查、Lint、453 项测试和中英文插值断言。git diff --check 通过。

## 2026-12-20 · 移动端 AI 积分钱包简化

- 钱包首页只请求余额，展示可用积分、获取方式、积分包、Premium 和钱包记录。复用 MemoPage、MemoHero、MemoShortcutGroup、MemoActionSheet 和当前等级的 Momo。积分包页共享同一余额卡。
- 余额详情展示奖励、订阅、购买余额以及到期日期和 AI 价格。临近到期（7 天内）时首页同步提醒。获取积分面板展示未完成任务、连续学习进度及邀请入口。
- 钱包记录独立路由，按所选标签加载积分明细或 AI 任务。流水去重并隐藏预留、释放及零扣费，同日同额徽章合并展示，消费和退款逐笔保留。仅改变展示，未更改账本。
- Android 模拟器实测七位数余额、两种面板和返回操作、积分包、Premium、两个记录标签。五次同额徽章显示为一行 +25。中英文文案和账本合并逻辑由自动化测试覆盖。

## 2026-12-20 · 续订对账、退款与新账号积分闭环

- 迁移 StoreSubscriptionReconciliation 在本地执行。加密订阅凭据，记录每笔月度积分的订阅来源和周期。后台每小时核验，会员页重新进入时也会核验。支持取消后保留已付费时段、暂停、恢复、宽限期和撤销。会员页新增向原商店申请退款及返回刷新。退款只回收可归属的未用额度，跨期限制见[运营手册](../monetization.md)。
- Android API 36.1 独立系统用户中实测两个本地新账号。首个账号的体验课回想 3/3，课程和房间保存成功，但未标记引导完成，故只收到 60 分。修复保存流程调用绑定和完成接口。没有直接改写首个账号的账本。
- 第一个账号的真实 AI 请求两次返回原词，预留 3 分后均退回，净扣费 0。优化同语言释义提示、生成超时和重试，引导用户零扣费时重新生成或免费继续。重试生成三条释义并保存，余额 57。调整集成测试的模拟服务，使其识别精简输入中的 entryId。
- 第二个账号完成体验课和注册（两次测试均跳过口语）。引导状态 completed，实际账本为欢迎 50、引导 10、首次回想 5、成就 5。真实 AI 为 River、Forest、mountain 生成英文释义，保存后 70 → 67。临时把本地每词价格设为 20，四个词需 80，页面正确显示还差 13，进入钱包和积分包页，返回后词表保留。免费预览并保存后仍为 67。已恢复原配置，每词 1。修复从钱包返回价格未刷新，复测同一词表从差 13 分刷新为预计 4 分。已切回模拟器原系统用户，保留独立测试环境。
- npm run check 通过，最终移动端复查 452 项通过。Release 构建通过，405 项单元测试及 193 项集成测试通过。订阅自动化测试使用模拟验单数据，覆盖续期、取消、恢复、撤销、重复退款及 Apple 状态解析。尚无商店沙盒凭据、签名样本及 iOS 设备，未真实支付或退款。商店推送和跨周期历史退款对账仍有待补充。


## 2026-12-20 · AI Credits、Premium 与商店接入

- [运营手册](../monetization.md)列出初始值、迁移影响、密钥位置和上线检查。Admin 将奖励、消耗、积分包、订阅和会员钱包放到同一个入口。初始配置只补缺失项，保留本地已有美元价格、100/250/600 积分包和每月 1000 积分。
- 服务器按已有学习记录补发，防止重复入账。新增付费订阅按月结算、商店交易核验、客户端恢复订阅和待付款提示。禁用普通用户直接授予自身订阅的旧路径。移动端区分奖励、购买、订阅额度并显示近期到期提醒。
- 本地浏览器实际把 30 天奖励从 20 改到 21，保存并核对数据库和 Android 钱包，再恢复到 20 并复核。查看成本、积分包、方案和会员钱包。本地测试账号自动补发 105 积分，刷新没有重复发放。未改生产数据。
- API 已重启。Android API 36.1 安装含 expo-iap 的原生 debug 包，验证钱包、切换 250 积分包、比较 Premium、年付切月付及商店不可用提示。未进行真实扣费。缺商店凭据与测试商品，实付、恢复、退款及 iOS 尚未实测。上线前还需完成商店事件对账及 Apple 签名与续订状态校验。
- 全量 npm run check、Release 构建、399 项单元测试及 193 项集成测试通过。恢复入口新增后，移动端样式测试发现固定间距，已换成共享间距。

## 2026-12-20 · 统一学习设置与房间回想实测

- 管理员从 Learning setup（/education）管理课程、练习与房间、成长奖励、权限和个性化。保留从词表创建课程和管理现有课程两个操作。旧合集与分类移到折叠区，班级与家庭单列。教师与监护人沿用角色权限。合并两套布局，删除过期的配置重定向组件和内容导航。旧配置详情链接仍可用。
- 浏览器实测从仪表盘进入学习设置、首页中英文切换、新建课程弹窗、已发布课程列表、练习规则、体验课直达与刷新、房间模板、XP 到等级切换、旧资料库展开。修复侧栏收起后主区域宽度异常，统一页面标题与入口用词。练习表单按题量、选项、拼词与听写节奏分组。
- 本地 Admin 实际保存并刷新，图片、词义与房间回想共用的选项上限从 3 调至 4，听力选项保持 4。为缩短测试临时调整题量和拼写节奏并停用图片、词义匹配。两次实测后已保存并刷新核对所有原值，另在新版表单验证预览和撤销。
- 修复原有公开课程中 5 门因历史测评已归档、课程版本增加而无法补齐课节的问题。仅追加符合已知历史版本、原单元、词卡与课节标识的内容。重启本地 API 后核对 9 门课各 10 个公开课节，旧测评保持非公开，保留已编辑内容和学习记录。未操作生产环境。
- Android 模拟器用独立测试账号学习《我的一天》第 4 单元新增课节「准备晚餐」，另从四词词表创建私人课程。两次均在客厅放置 4 词、回想显示 4 项、答对 4/4，自动结算各 +20 XP 并显示次日复习时间。首次解锁 First recall。口语和部分写词使用跳过，未验证真机麦克风或次日到期。已移除临时 Android 用户，原账号回到 650 XP 首页。开发数据库保留测试账户与学习记录。
- Release 构建通过，393 项单元与 193 项集成测试通过。npm run check 通过（mobile 200、mobile-v2 452、Admin 81、部署 4）。

## 2026-12-20 · 生产课程目录与动态玩法

- 9 门预设课程（英语 5 门、中文 2 门、马来语 2 门），每门 10 组有标题的词汇课节。保留原 30 组，新增 60 组，共 371 张卡。每组 2–10 词，生成 1 个可公开练习的课节，词卡逐一对应评分题。数据按课程拆到 apps/api/src/MemoPal.Api/Security/StarterCourses，命名、标题、重复词、容量和语言在写入前检查。
- 完整首版课程通过结构、词卡、发布状态及稳定 ID 比对后追加新单元，不删除、不重写历史答题记录。隐藏、撤回、已改动的结构和不完整数据不自动补齐。已有进度保留，新增课节可能降低完成百分比。已更新 deploy/README.md。未在生产数据库运行。
- 移除移动包旧有 11 套固定题目及单选评分适配。体验课从配置和房间资源生成，公开词汇课与私人课都使用 personalWordPractice 和 StarterRoomPractice。公开词汇课取消原有最多回想 5 词的限制。课程内容不足时仅显示可用的不同选项。历史 Journey 对比脚本仅审计旧快照。非词汇类服务端历史测评保留原记录和兼容能力。
- dotnet build 通过。单元测试 391、集成测试 193 全部通过，含本地隔离 PostgreSQL 并发播种、完成和恢复进度测试。npm run check 通过，新增回想测试后 mobile-v2 452 通过，Admin 练习配置组件 2 项通过。对全部 90 组验证动态练习、房间容量和打乱后的评分绑定。非默认房间选项与两个入口的实测见上方记录。

## 2026-12-20 · Admin 课节节奏与体验课实测

- 重启开发 API。Admin → Learning & rewards → Lesson practice 分为正式课程和 Onboarding trial。体验课的入门、进阶、挑战各可设置 3–5 个词、英中马来语、英文提示，以及跟读、图片、辨义、拼词、听写。认词、听力和房间回想保留。拼词仅用于合适的英、马来语单词，图片不足时跳过认图。学习中沿用已选课节，离线或旧服务使用内置体验词表。
- learning.trial 沿用系统配置存储。匿名 GET /system-settings/trial-rules 只返回校验后的体验内容。客户端共用 shared/learning/trialRules.ts。管理员可跨难度编辑、按档重置，缺少翻译、重复内容和不完整配置会阻止保存。
- 浏览器实际保存短课规则并刷新。听力 2、跟读 1、听力选项 2、拼词热身 1、间隔听写 2，关闭图片和辨义。模拟器测试账号打开 Everyday Words，10 词显示 13 题。第 3 题跟读，第 4 题拼词，第 5 和第 6 题听写，第 7 题拼词。用相同前四词创建私人课，关闭 AI 补义，草稿试练和正式课均 7 题，核对了拼词和连续听写。未跑至结算。
- 浏览器将入门首词临时切成 dog，关闭可选步骤，模拟器匿名入口出现 dog、狗、anjing，读完后仅 1 道听力。已恢复原词表和正式课参数，重开同一私人课回到 12 题、4 个听力选项。临时 Android 用户已移除，开发库保留独立测试账号及其私人课程。
- 追加 matchingChoices 控制正式课认图、辨义和房间选项数（2–4，旧数据默认 3）。受限账号也读取受保护的玩法接口。最后一次重启后管理会话已回登录页，新增选项数的非默认值由自动化测试覆盖，未在浏览器和设备再次联测。旧固定测评仍保留原脚本，以免打乱已有答题映射。房间素材及支持的语言仍随安装包发布。
- 前端分段复验通过。mobile 200、mobile-v2 453，修正动态校验提示出现后的测试按钮定位后，重新运行 check:admin 和 test:deploy，Admin 77、部署 5。git diff --check 通过。模拟器通过 adb reverse 8090 连接 Metro 并恢复原账号首页。
- Release 构建通过。单元测试并发映射初始化有一次失败，重跑 389 通过。集成测试 185 通过，8 个 PostgreSQL 用例跳过。构建仍报告 Microsoft.Bcl.Cryptography 10.0.2 的 NU1903 警告。

## 2026-12-20 · 注册、口语识别与课节配置

### Android 模拟器实测

- 使用临时 Android 用户和本地 API 全新账号。体验课回想 3/3，注册后保存词语、房间与进度，获得首次回想徽章和 20 XP。点击查看今日计划直接进入首页，目标 1/1，显示下一次复习。
- 系统弹出麦克风权限。初次设备缺少英语语音包且网络识别失败，在支持离线识别的 Android 13+ 设备上增加按需下载入口，实测打开系统下载窗口、安装和再次识别。向 Android 原生识别服务输入两段本地合成语音，目标词 cat 时先识别 dog 并提示重试，再识别 cat 并通过。未替换识别结果，测试音频接入已移除。正常麦克风路径验证了聆听和静音未判对。未验证真人发音、真机安装包或 iOS。
- Everyday Words 十词课节在第 9–18 步依次拼、拼、写、拼、写、拼、写、拼、写、拼，全部提交后进入认图、辨义、十个地标与 5/5 回想，结算累计 40 XP。听力和跟读有使用跳过。发现连续点下一步可能误触下一题的跳过，将听力、跟读和听写跳过统一至右上角。
- 在个人课程提前复习验证底部连点不会跳题、跟读中跳过、两道拼词及跳过听写。结算显示跳过状态，回想 3/3 自动保存，额外 5 XP。跨 UTC 日期后实测首页从 0/1 变成 1/1，过去七天活跃从一天增加到两天，点击进入日历。首页保留原公开课程第二课。模拟器恢复原有账号并移除临时设备用户，本地 API 保留测试账号。

### Admin 与可维护性

- Learning & rewards → Lesson practice 可配置听力题量、跟读题量、听力选项数、热身拼词数、两次拼词之间的听写数、认图和辨义开关。用 2、5、10 词示例即时预览。Admin 与移动端共用 shared/learning/practiceRules.ts 的拼写顺序计算。草稿试练、个人课程和动态生成的公开词汇课共用规则。体验课与已有固定活动脚本保持原有顺序，未开放对全部页面文案或教学脚本的在线编辑。
- 使用已有系统设置存储 learning.practice，新增受保护的读取接口 /system-settings/practice-rules。服务器拒绝越界或字段不完整的写入，普通账号无权修改。旧 API 返回 404 时兼容读取公开设置。打开课程时读取配置，本次学习沿用同一份规则。没有修改开发库的全局配置或重启 Visual Studio 托管的 API。
- Access & limits 按课程权限和房间数量分组。保存时保留旧字段，隐藏当前课程没有执行的旧课程数和词数上限。移除 Number Peg 的 Admin 编辑器、schema 和旧适配逻辑，保留历史数据。系统设置中重复的功能入口重定向到对应管理页。加载失败时禁止用默认值覆盖已有 XP、等级和权限配置。
- npm run check 通过，原移动端 200、V2 452、Admin 76、部署 5。Release 方案构建通过，后端单测 389 项、集成测试 184 项通过，8 项 PostgreSQL 专用测试跳过。Admin 通过组件测试验证编辑、预览、保存和失败重试，独立 API 集成测试覆盖写入和读取。未在浏览器用真实管理员账号跨端发布配置，未测长期留存。

## 2026-12-20 · 新用户每日计划与课程续学

- 首页收拢为一个主要任务。有到期内容优先复习，否则按课节状态与本机阅读位置开始、继续或重练。移除重复的查看课程，保留探索页的课程总览。下次复习时间进入复习页，无到期时可提前练习。自动刷新不再显示下拉动画，底栏只计算一次安全区。
- 邀请朋友移至个人页的一起学习，帮助与反馈从关于页移到设置主层。邀请统计使用 MemoStat，显示配置的双方积分和会员天数。补齐中英文计划、分享及邀请提示，体验课标题包含全部词，保存后前往今日计划。
- 公开与自建课程的复习不再覆盖正常学习位置。探索页和总览共用按题目计算的进度，修复同一门课分别显示 20% 和 40% 的问题。适合拼字的长课节在连续听写中穿插拼词，每个关联词仍只计一次。Momo 展示联想时隐藏不可点地标，调整结算按钮文案，补上沙发和桌子插图。
- Android 隔离环境中新注册本地测试账号，体验课放置 3 词、回想 3/3、首次徽章和 20 XP，目标 1/1。公开课学习 10 词，放入房间、回想 5/5，累计 40 XP。中英切换、无到期复习、XP 展开、探索、制作、我的课程、排行、邀请入口已检查。提前练习进入后确认退出，仍能续学公开课第 2 课第 2 张卡。复测探索和总览均为 40%。临时 Android 用户已移除，原账号已恢复，测试账号留在本地 API。
- npm run check 通过，mobile 200、mobile-v2 451、admin 73、deploy 5。最后调整后重跑 check:mobile-v2 451 项通过，Release 构建与后端单测 389 项通过。注册后保存按钮改动和长课节节奏调整后没有重跑完整注册及十词流程。口语使用跳过，未实际发送邀请、测试 iOS 或验证长期留存。

## 2026-12-19 · 首页每日目标、紧凑页头和分组导航

- 共用页头取消 126 的固定最小高度，随安全区、标题换行与操作按钮自适应。首页、复习、进度和个人页使用同一组白底菜单、线性图标和浅色底。进度页将四项统计合成一行，练习次数读取 sessionsCompleted，避免显示 lessonsCompleted。
- 首页与学习偏好共用服务端 UTC 当日练习数据。优先展示一组到期复习，完成目标后注明可选。沿用复习页的分组和跳转方式。保留第一课预览和无到期时的课程入口，当前复习不再挤掉另一门最近课程。记忆页已有房间时优先展示最近场景，首次使用保留引导。
- Android 模拟器核对五个标签页、学习偏好、直接打开到期复习和确认退出。未提交答案。没有在新账号、无到期和 iOS 上复测，未做留存实验。
- npm run check 通过，最终 mobile-v2 复跑 449 项通过（增加每日练习次数与 UTC 跨日测试）。Debug 文件被运行中的 API 和 Visual Studio 占用，改用 Release 构建及后端单测，389 项通过。

## 2026-12-19 · 自建课程、每周挑战与 Momo 图鉴

- 首页把自建课程与排行榜并排，进度页共用插画入口。榜单按服务端开关显示，未自动加入。周榜突出个人名次、积分、第一名奖励上限和活跃天数，点奖励跳到奖励页签。完成当日全部任务后显示完成状态。排名用服务端结果，截断榜单无法推断领先时不再提示榜首。
- 进度页 Momo 图鉴展示账号已解锁的形态，点选可回看并触发彩带，锁定下个形态。按现有 10 套素材和服务端 XP 规则显示目标，回看不改变等级或发放额外奖励。
- 自建课程超过四门显示本地标题搜索，可清空和下拉刷新。课程与草稿并存时可单独筛选草稿。制作页移除示例横幅，语言与词表放在一起，保留扫描、文件、手动分课及 AI 费用说明。两种制作入口共用紧凑试练按钮，隐藏重复玩法清单。Android 按实测键盘遮挡抬高底部按钮。
- Android 模拟器核对首页、榜单奖励与任务、进度图鉴、搜索清空、制作、两词预览和试练返回。原七词 AI 草稿已从已有结果恢复，未生成新请求或保存测试课程。当前榜单一人，部分排名与分差由测试覆盖。未验证多人同场、实际发奖或 iOS。
- npm run check 通过，最终 mobile-v2 复跑 448 项通过。后端 build 与 389 项单测通过，无后端变动。

## 2026-12-19 · 键盘听写、跳过与 Momo 升级

- 两词都关联评分题的短课共用练习生成器。可拼词时安排一次字母拼词和一次键盘听写，保留原关联。隐藏与答案重复的提示。Android 模拟器发现键盘工具栏遮挡操作、重试全选残留字母，已把跳过移到顶部，检查移到输入框下，重试重置并聚焦输入框。网络待处理的答案仍先处理重试或放弃。
- 自建 Cat · dog、公开 Tea break 各跑两轮到期复习。两边均实测拼词、听写错误提示、改对、识图、房间回想、自动保存、返回复习。另测公开空白跳过、自建输入部分跳过，结算注明跳过，2/2 只指回想。最终输入框改动后在公开课重测重试和提交。本轮跳过前段听力和口语，未重测首次学习、真人麦克风或 iOS。
- 结算共用升级展示，对比前后形态，点击 Momo 击掌可重播庆祝，遵循减少动态效果，重复点击不发 XP。同形态只显示当前等级。未升级时按奖励回执总 XP 和配置显示距下一级所需 XP。
- 仅隔离库调到 690 XP 并提前复习到期时间。首轮 +10 XP 后 7 → 8 级，实测击掌。四轮共增加四条到期复习记录、40 XP。个人页 730 XP，距下一级 70 XP。自建间隔 3 → 7 → 14 天，公开 7 → 14 → 30 天。已删除隔离库，恢复键盘设置和 5080，首页确认原账号 650 XP、7 级，原复习记录未变。
- npm run check 通过（mobile 200、mobile-v2 447、admin 73、deploy 5），最终 mobile-v2 单独复跑通过。dotnet build MemoPal.slnx --no-restore 和 389 项后端单测通过。未变更 API 或持久层。

## 2026-12-19 · 统一 Momo、紧凑花园和复习结算录屏

- Momo 原先未传等级时固定显示 1 级，房间和完成页单独传等级。现在全局使用当前账号的资料与会话等级，完成时优先显示服务端回执等级。访客仍从 1 级开始。分享预览也移除硬编码。Android 核对首页、复习、听力、口语、房间、进度、帮助与关于、结算的 7 级形态。
- Ask for Directions 六词房间复测。词卡紧跟地标，独立编号、图案、词名和地标行。普通字号一屏三列，Android 130% 一屏两列，选中地标自动对齐卡片。过长文本省略，完整内容保留在详情与无障碍标签。首页大字布局改为纵向。
- 房间只给当前选中地标显示植物，统计收进词卡下方的花园面板。每个成长阶段只展示一个图案和数量。支持点 Momo 查看当前词进度、藏词与首字提示。播种者、含苞待放、初绽、满园花开随本组实际成长状态变化，未新增永久徽章或 XP。测试覆盖空组、混合阶段、100 个同阶段词和称号。
- 在隔离测试库提前到期，从复习进入自建 Cat · dog 和公开 Tea break。两者均跑完认词、听力选择、口语、拼词、识图、地标回想、自动保存、展示奖杯与下次复习、返回复习。公开课额外验证词义选择。使用合成语音输入 Android 原生识别器，未替换识别结果。两个样例均未配置独立键盘听写，本轮没有覆盖该题型。未验证真人麦克风、iOS。
- 初次录屏发现公开课关闭弹窗时闪过加载提示，改为在同一页面显示学习与结算，去掉重复底部安全区。复跑公开课验证 Android 返回确认和继续学习，第二次跳过口语，录屏抽帧确认回想后直接展示奖励。公开课进入 30 天间隔，两词满园花开。三轮均 2/2，新增三笔到期奖励共 30 XP。设备在线修改系统字号时曾出现开发环境的重复 linking 提示，冷启动后未再出现。
- 已恢复设备字号、语音输入和本地原 API，清理模拟器临时音频与测试数据库。原账号 7 级、650 XP，原课复习阶段保持 2 和 3。未改后端。
- npm run check 通过，最后调整称号逻辑后再次运行 check:mobile-v2 通过，446 项测试。后端构建 0 错误、19 警告，单元测试 389 项通过。本轮未重跑集成测试。

## 2026-12-19 · 记忆花园五阶段与到期奖杯

- Android 调试版在隔离的本地 PostgreSQL 副本和独立 API 上测试。将自建 Cat · dog、公开 Tea break 各两个词初始化到第 1 阶段，后续仅提前到期时间。在模拟器中两课各完成四轮拼词、识图和房间回想，公开课还包含释义选择。为聚焦复习跳过了听说环节。每轮核对服务端两词均从 1 → 3 → 7 → 14 → 30 天逐步推进。两课最终都显示 2/2 开花。并未实际等待 25 天。
- 服务端记录新增 8 笔按时复习奖励，合计 80 XP。两课都实测奖杯、+10 XP、下次复习和返回房间，公开课额外触发 7 → 8 级。某轮自建课提交后 React Native 开发调试器崩溃，重启模拟器后核验已保存的第 3 阶段，无重复计分。调试器本身未修改。
- 房间和完成页复用同一套植物与成长统计。幼苗、花苞、逐步展开的花瓣和花朵均依据服务端进度展示，已开花的词到期时提示浇水。长列表优先展示已开花的词。Momo 跟随用户等级，藏词时可索取开头提示，切换地标重置提示。实测修正英文提示按钮截断。提示仅用于房间自测，不参与计分。
- 完成页彩带改为单次播放，点 Momo 可再次庆祝，遵循减少动态效果设置。两类课程共用保存后刷新逻辑，完成页不再等待其他页面请求。复习入口按钮使用「完成复习」，避免从房间进入时误导去向。公开课结算时移除短暂露出的课程总览，过渡层补上状态提示。最后的过渡层文案未再提交新一轮复习复测。
- 已切回本地原 API 并关闭测试 API、清理临时库。原账号为 7 级、650 XP，自建课仍为第 2 阶段，公开课仍为第 3 阶段。测试奖励没有写入原库。
- npm run check 通过。最终改动后再次运行 check:mobile-v2，类型、lint 和 446 项测试通过。.NET 构建 0 错误、19 警告，单元测试 389 通过。本轮未修改后端或重跑集成测试，未验证 iOS。

## 2026-12-19 · 口语、到期复习和记忆花园

- 修复拼写判题提前消费复习计划的问题。公开课及自建课在后续有房间回想时，保留判题记录，等提交房间回想才推进计划。未进入此流程的调用保持原行为。集成测试覆盖延后、请求重试、到期列表与旧调用。
- Android 模拟器使用本地已有测试账号和自然到期数据。修复前自建 Cat · dog 完成后待复习从 27 到 25，误计额外练习 +5 XP，未补发。重启 API 后公开 Tea break 和自建 castle · bridge 各回想 2/2，各获按时复习 +10 XP，下次分别为 12 月 26 日和 22 日。待复习 25 → 23 → 21，进度页显示 640 XP、等级 7。未手动改分或修改计划。随后为共用完成页增加到期复习标题、奖杯和缺图首字母占位，未再提交一轮验证奖杯外观。
- 重装 Android 调试包保留数据，重新触发系统麦克风授权，验证监听、静音不放行、重试提示及退出。临时从文件输入合成英语语音给 Android 原生识别器，公开及自建均验证错词被拒、正确词通过。极短单词可能漏识别，英语增加短语提示，测试覆盖完整单词与子串的区别。临时输入和设备测试音频已移除。未验证真人发音、真机发行包和 iOS。
- 房间地标根据服务端复习阶段显示幼苗、花苞、花朵。优先选中到期且需要重学的词。点 Momo 可隐藏图文、词组标题及联想，切换地标后揭晓。仅供自测，不提交成绩。模拟器验证隐藏、切换、揭晓和退出，未模拟跨日开花。
- npm run check 通过，含 mobile-v2 444 项测试。.NET 构建 0 错误、28 警告，单元测试 389 通过，集成测试 183 通过、8 跳过。

## 2026-12-19 · 从体验课到首次升级

- 公开与自建课程地图使用实际继续目标标记下一课，点 Momo 展开单元。多课节显示分段进度，单课节移除重复的 0/1。体验课已保存且尚未开始完整课节时，显示已加入复习的词数，避免 0% 被误解为保存失败。此处修复后以单元测试复核。
- 体验课和正式练习共用 Momo 答对、鼓励、连续回想反馈。放置时将当前词和联想移到房间下方，暂停期间明确提示想象画面。共用 LearningRewards 从服务端回执展示 XP、升级前后等级和新解锁徽章，读取管理员配置的徽章图，未确认的成就不展示为新解锁。进度页计数改为练习次数。
- 在 Android 模拟器隔离的临时用户首次启动，从英文初级体验课开始，验证听力答错重试、图片选择、拼写、键盘输入、放置三个词与 3/3 回想。注册开发测试账号后保留房间与地标，获得 20 XP 和 First recall。Review 提前复习完成后自动保存，增加 5 XP，未改变下次到期时间。继续创建并完成四门短课，第五次练习获得 Finding a rhythm，第六次由 85 到 105 XP，升级至 2 级。进度与成就页显示 6 次练习、7 个词、2/6 徽章。未修改 XP 或解锁配置。
- 公开课 Everyday English 的第一课从第 2 张退出，点继续后回到第 2/10 张。没有在模拟器测试真实发音识别，口语使用跳过，也未等到自然到期或验证 iOS。开发库保留测试账号与练习数据。
- npm run check 通过。最后修改后再次运行 check:mobile-v2，通过类型检查、lint 与 443 项测试。未改后端。

## 2026-12-19 · 徽章实测、课节插图与复习入口

- 重建并独立重启开发 API。在 Admin 浏览器的 Achievements 新建 Rising Star（xp_1000），上传 star.webp，条件为累计获得 1,000 XP。刷新后配置和图像保留。Android 模拟器实测已解锁 5/6，已获得页 5 枚，未解锁页 1 枚，详情显示星星及 615/1,000。保留此开发配置，未更改用户 XP，未模拟跨过门槛。
- 公开、自建、班级课共用 CourseArtwork。课节优先取词图与本地插画，无匹配时轮换场景，完成后角标保留图片。模拟器对照 English Around Town 同单元的两课。学习页优先推荐第一课并说明房间玩法。首页和记忆页场景加载失败时使用各自的功能图标。
- 复习页去除重复数字卡和七日回想统计计时器，保留薄弱词去重。今日总量和本轮分开显示，完整列表移到选课面板。实测 27 个到期词，点开始进入 Cat · dog 第 1/2 词，退出提示正常，未提交答案。
- 预设课使用 QueryNotice、MemoStatus，角色装扮保存复用 AppButton 和 MemoStatus。无查询缓存时测试首页与复习页离线及服务不可用，复习页重试后恢复。恢复正常缓存和端口后复测成就离线保留、复习禁用及重新联网自动启用，禁用行不显示可进入箭头。测试期间未清除账号数据。
- npm run check 通过，.NET 构建 0 错误、28 警告，单元测试 389 通过，集成测试 183 通过、8 跳过。未在新注册账号、iOS、全身角色或所有班级数据组合上逐页实测。

## 2026-12-19 · 词汇、课程地图、房间与成就

- 我的词汇移除两种分页按钮，先显示本地剩余词条，再按需读取自建词表、公开课程与记忆。共用滚动续载逻辑覆盖房间词组选择、资料库、资料夹、原记忆导入、邀请好友和 AI 积分历史，社区列表使用 FlatList 续载。下一页失败时重试该页。登录状态初始化期间的 15 处空白返回改用 LoadingView。
- 个人页右上铃铛直达收件箱。学习提醒仅配置通知偏好，页面 Momo 使用首页角色。进度页集中放置奖励历史与详细统计。学习路径标明公开课进度和建议课节，下方保留最近三门可学习自建课与完整列表入口。
- 公开和自建课程将展开的课节与房间收在单元卡中。我的房间按正在使用、可探索切换，创建入口固定。创建页先选照片或模板，点模板后预览地标和修改名称，底部只放保存或订阅入口。Android 返回键先回模板选择。
- 成就按解锁条件显示不同徽章与进度，全部解锁时显示庆祝状态。Admin 的 Achievements 支持上传图片、恢复自动图案和配置条件。已对本地开发库应用 MilestoneArtwork，仅新增可空的 ImagePath。接口测试覆盖普通用户无权修改、管理员配置和移除图片、学习端列表与详情读取。Visual Studio 先前启动的 Debug API 未中断，需重新启动新版 API 才会读写图片字段。
- Android 模拟器临时关闭查询缓存持久化并冷启动。成就、我的房间、创建房间、学习路径、词汇、通知和公开课总览分别检查断网、接口不可达和恢复。收件箱与词汇页原地重试成功。词汇跨过首批 24 条，房间可切换 2 个已使用与 17 个可探索房间。检查了预览返回、离线禁用保存和恢复，并修复预览图断网消失。未实际保存房间、修改真实成就或在浏览器上传图片。已恢复客户端配置和模拟器网络。
- npm run check 通过，最终移动端 V2 复跑 441 项通过。Release 构建通过，后端单元测试 389 项通过，集成测试 183 项通过、8 项跳过。尚未验证 iOS、真实未解锁徽章及所有长列表的分页场景。

## 2026-12-15 · 课程、班级与家庭详情页

- 班级课程沿用课程摘要、图文课节行与课节预览组件，保留教师说明。课堂答题沿用学习框架、答题反馈和完成页，评分仍由课堂接口决定。修正完成后返回课节预览的问题，现在直接返回对应班级课程并刷新进度。
- 公开课、自建课、课程记忆、家庭报告、作业与课堂列表共用页头、状态和操作组件。受保护的班级、家庭详情等待本次访问校验。进行中的答题遇到临时刷新失败保留输入，访问被拒绝或记录失效时停止显示。不限时作业显示截止日期，限时作业保留计时。
- Android 模拟器使用隔离的本地测试库补齐班级、学习者和作业。临时跳过 React Query 持久化读写并重启进程，保留登录、偏好和图片缓存。逐页测试断网、网络可用但 API 不可达、恢复连接，覆盖公开课总览和预览、自建课、课程记忆、已有学习记录、班级课程总览和预览、课堂答题、作业详情、家庭学习者报告。另检查无效课节和课程记忆空状态。
- 课节预览和作业详情在原页重试成功。课堂答题中断网时保留输入、禁用提交，联网后完成 10 题并返回课程，显示完成 1/5 节、答对 10/25 题。作业保存第一题后断网冷启动，恢复网络后重新读取已保存答案，完成 10 题并提交，显示等待公布成绩。
- 已移除临时数据库、测试端口与客户端测试配置，恢复网络与缓存。原开发环境复查公开课完成页返回对应课程，未对真实班级提交作业。临时刷新异常与访问失效的区分另有单元测试。
- 验证 `npm run check` (mobile-v2 440/440), `dotnet build MemoPal.slnx --artifacts-path <temp>` (47 warnings, 0 errors), MemoPal.UnitTests 388/388, `git diff --check`.

## 2026-12-15 · 无查询缓存时的恢复流程与 Momo 装扮

- 移除头像装扮中的 Outfit 标签和旧衣服图层。保留头像、相框、装饰、照片四项，使用统一页头和保存按钮。保存时原样传回已有服装 ID，避免修改其他选项时丢失原设置。
- 课堂课程、引导学习、练习、最近练习、课程记忆、资料夹、公开记忆详情和课程分类接入 QueryNotice。无数据时显示本地 Momo 插画，错误提示提供重试，保留已有内容与返回入口。
- 修复通知页无数据时因空数组反复创建而触发的循环更新。学习库不再提前显示 0 项，统计和积分页在数据到达前隐藏空面板，积分刷新失败保留已显示的记录。
- Android 采用已登录账号，临时跳过 React Query 持久化读写并重启应用进程，分别测试无网络、网络可用但接口无法连接、恢复接口后的重试。保留账号、本地偏好和图片缓存。新增状态转换测试覆盖无请求、无缓存、加载失败、重试和正常空结果。
- 创建房间、装扮、通知、详细统计、学习库、最近练习、AI 积分和购买积分八个入口均核对了离线、接口不可达和恢复后的画面。创建房间、通知和装扮还实测了原页点击重试。装扮页另用正常 API 地址验证断网启动后停留原页，联网自动显示头像。已恢复缓存配置、API 地址、端口和模拟器网络，未执行购买或修改用户装扮。

## 2026-12-15 · 次级页面离线恢复与图片预览

- 房间模板改用横向大图，选中标记和等级锁放在名称旁。房间、课程和头像共用 PreviewImage，加载时保留图片尺寸，失败后显示替代内容，重新联网时重试。学习库列表和网格复用课程总览的 CourseCover。
- 进度、词汇、建课、房间、通知、账户、会员、积分、家庭与伙伴相关页面复用 QueryNotice。断网时保留可用内容，缺少必要数据时提示联网，恢复后重新请求。作业列表只负责展示，邀请页改用按账户区分的查询，奖励记录根据当前筛选项处理加载和重试。
- Android 模拟器逐页关闭 Wi-Fi 和移动数据，再恢复两种连接并核对画面。发现并修复 Momo 页断网横幅挤压复习按钮的问题。验证以已有登录态和缓存为主，不涉及真实购买或兑换。

## 2026-12-15 · 学习偏好排版、XP 卡片与网络状态

- 学习偏好的每日目标、推荐选项和声音动效采用个人页菜单字号。声音与动效合为一组，自动朗读、答题音效、减少动效分别可调。学习页和个人页复用 XpProgressCard，展开显示本级进度与各项奖励。
- QueryNotice 统一处理同一区域内的首次加载、刷新失败和重试。学习、记忆、复习、进度、个人页、课程目录、我的课程、课程总览和房间页接入。保留已有数据，联网失败时只重试失败的请求。修改或保存没有成功时继续单独提示，防止用户误认为已保存。
- Android 模拟器关闭 Wi-Fi 和移动数据后，实测离线提示、缓存的房间、进度和复习计划。课程偏好可离线修改并在重新进入后保留，已恢复原选择。无网络时不能启动需要联网的复习。
- 模拟器联网时停止本地 API，复习页显示一条重试提示并保留上次的计划。重启 API 后点击重试，提示消失并恢复复习入口。已恢复模拟器网络与本地服务。

## 2026-12-15 · 学习偏好、自动朗读和配置实测

- 学习偏好直接选择语言和阶段，自动保存。课程目录首推与首页共用推荐逻辑，阶段没有匹配时优先保留语言，不隐藏其他课程。Android 选择马来语后首推 Jom ke Pasar，重启保留选择。验证后已改回全部。
- 新增设备上的自动朗读，默认关闭。体验课、公开课和自建课共用播放控制，切换词卡、应用退到后台或启动录音时取消播放。模拟器已开启，实测自建课认词、说、写页面自动进入播放状态。未在真机核听。
- Chrome 实测 Admin 保存并重新读取 XP、等级、Premium 权限、AI 费率。修复 XP 表单在加载保存值后仍显示默认值的问题，修复课程单价清空无法提交的问题。单价 0 和留空均可保存。
- 本地测试账号在 Android 完成一次到期回想，595 XP 升至 610 XP，6 级升至 7 级，复习计划更新。首页和个人页共用奖励配置和等级计算，切回页面刷新。每级 100、101、100 XP 时剩余 XP 依次为 90、97、90。
- Android 实测 11 词拆分为 2 节后限制保存，词图和封面上传受限，课程 AI 会员开关生效。仅有旧 isPremium 标记并不等于拥有有效订阅。单测覆盖有效、取消未到期、到期与失效订阅。未发起真实购买。
- 为保留模拟器已有草稿，通过同账号本地 API 生成一条测试词义，报价和实际扣费均为 2 积分。恢复后移动端及 API 均显示每条 1 积分。XP、等级、会员开关已恢复默认行为，保留本地测试账号的复习和积分流水。

## 2026-12-14 · 个人页、课程地图、XP 与访问配置

- 个人页右上角进入设置。展开等级进度查看本账号的 XP 规则。修改头像和名字在编辑资料，目标、课程偏好及声音动效在学习偏好。通知开启每日提醒才显示时间选择。Android 模拟器验证个人页、语言面板、学习偏好及提醒预览，未保留测试通知更改。
- 预设课程新增 An Outdoor Adventure、我的一天、Jom ke Pasar，每门 3 个单元，每单元 2 节，每节 4 词。共 9 门、30 节、131 张词卡。启动时按稳定 ID 增量导入，保留已删除、隐藏和编辑过的课程。Android 实测马来语课程可展开第二单元、进入第一节并退出后续学。单元使用上传词图、内置词图或封面插图。
- Admin 的 XP rewards 支持试填均衡方案并查看预计奖励，保存才生效。默认新记忆首次回想 20 XP，到期复习 10 XP，提前练习 5 XP，每组每天最多一次提前奖励，按 UTC 日期计。首次或到期回想中整组无提示一次全对可额外奖励，默认关闭，试填方案为 5 XP。每级默认 100 XP，等级设置另存。奖励与复习记录一起写入，客户端使用此次回执。
- Feature Limits 控制新自建课程的多课节、词语照片及上传封面。AI 的 Credits 页分别设置课程生成、手动联想和计量图片任务的会员要求。新开关默认关闭。课程单价留空继承文本费率，填 0 免费，计量按成功项结算。自动房间提示、内置插画和自己上传的照片不扣 AI 积分。此改动不包含支付渠道、商店签名或正式环境发布。
- 已验证本地开发 API、模拟器和构建。后端 384 项单元测试、182 项普通集成测试及另外 8 项独立 PostgreSQL 测试通过。Admin 73 项测试通过。尚未在浏览器实际保存付费配置或使用真实支付账号验证。

## 2026-12-14 · Android 跟读首次授权

- 点击跟读先检查并请求 RECORD_AUDIO，授权界面关闭并回到前台后再启动语音服务。拒绝后可以重试或打开应用设置。
- 已验证开发版首次拒绝后再授权，以及全新安装的独立 Android release 测试包首次授权后进入聆听。测试包使用独立 applicationId、开发签名和 UAT 服务，仅用于测试。没有覆盖原安装包，没有在实体手机上验证。
- npm run check 通过，Mobile V2 434 项通过。

## 2026-12-14 · 登录接续、共用完成页与跟读验证

- 体验课支持已有账号登录，登录或注册后自动保存词语、房间摆放和回想记录，再关联到个人课程。待保存内容只留在本次应用会话。Android 开发账号登录实测 3 个词、3 个位置，按记忆复习可见排期。正式课程进度独立计算。
- 体验课、公开课和个人课使用 LessonComplete。Android 模拟器重练公开课和个人课，末题后自动进入完成页，分别显示 2/2 和 1/1、地点和下次复习。
- 跟读去掉自行确认答对。只按系统最终首选文本匹配目标词，静音、服务失败、回放与跳过都不会触发正确反馈。Android 原生识别使用合成语音验证读对、读错及重试，移除测试输入后用模拟器麦克风验证聆听与静音。未测真机和 iOS。
- npm run check 通过，最后调整识别启动状态后复跑 check:mobile-v2，434 项通过。

## 2026-12-14 · 精简体验结果与课程反馈实测

- 访客完成页底部只保留注册保存，分享使用右上角预览入口，返回键回到欢迎页。再练一次放在词语与地标卡内，回想全对时显示全部摆放，错题时重点回顾错词。
- Android 开发账号在公开课 At the Café 和自建课 Nature 听词题分别选错、重试、答对，连续截图确认 Momo 反馈和正确彩带。末题提交与反馈并行，完成后自动进入课节总结。公开课房间回想 2/2、自建课第 2 课 1/1，均确认复习保存。
- 已退出账号，中文访客入门回想 3/3。分享仅打开预览。check:mobile-v2 通过，430 项测试。

## 2026-12-14 · 体验课进度和答题反馈

- 体验课显示认词、练习、放置、回想四段进度。连续练习按整组题目计数，切换题型时不再从第一题开始计数。
- 体验课和正式课程共用 Momo 反馈卡与答案选项。答对后显示词义，答错后按题型提示。拼词保留位置正确的字母，写词定位首个不同的字符。房间回想同时标示选错的词和正确词，体验结果页列出记错的地标。
- Android 英语入门实测听词选错再答对、看图、拼词 act → cat、写词 car → cat 和回想 2/3。确认结果页列出 cat 与窗户。未使用麦克风、未登录。移动端 v2 430 项测试通过，新增重复字母和书写纠错测试。

## 2026-12-14 · 重练自动提交与新手体验

- 公开课与自建课在房间回想最后一答提交整轮记录，服务器确认后共用完成页。重试沿用原始开始时间和逐题用时。完成页显示服务端安排的下次复习时间。
- Android 已验证自建 Nature 第 2 课 1/1、公开 At the Café 的 Tea break 2/2。公开课从到期列表移出，返回复习页成功。
- 已退出登录。英语和中文入门体验均完成 3/3，马来语挑战档实测首词 kompas。中文体验可进入注册页并返回原结果，未创建账号。未测试真实录音、断网重试和 iOS。
- npm run check 通过，最后的房间图标改动后另跑 check:mobile-v2 通过，428 项测试。三种语言和三个难度的图片、题目、房间容量和词表隔离已加入回归检查。

## 2026-12-14 · 公开课重练保存

- 修复已关联房间的提示文字不同导致回想保存失败。读取与保存复用相同的词语、顺序和地标校验。匹配已有摆放时只提交回想，保留原联想、记忆条目和复习计划。真正变更的地标仍会阻止写入。
- Android 在原失败页面重试成功，保留 2/2 回想结果并进入课节完成。回归测试覆盖提示文字变动、旧记忆 ID 复用和不匹配的房间。

## 2026-12-13 · 自建多课节实测与内置图片整理

- Android 创建并保存了一个单元、两节课的私人测试课程，完成跳过写词、补练、自动联想、房间回想和提前复习。两节课均完成，复习时间由服务端确认。公开课另行核对了重练、读词、听词和判分反馈。
- 修复跳题后继续学习直接进入房间、不同课节共用房间重复展示、单词条回想只有一个答案等问题。公开课和自建课共用进度计算、课节行、房间介绍和回想组件。
- 内置图片集中到 [shared/assets](../../shared/assets/README.md)，保留 63 个 API 图片路径。移动端两套客户端和 API 共减少 84 份重复图片。
- npm run check 通过。后续分项复跑移动端，v2 427 项、原移动端 200 项。Admin 73 项、部署检查 5 项。Release 构建通过，后端单元测试 379 项，集成测试 179 项通过，8 项 PostgreSQL 测试跳过。Expo 三端导出成功。Docker Desktop Linux 引擎不可用，未构建容器，iOS 未实机验证。

## 2026-12-13 · 拼词、跳题、房间联想和多课节

- 答案按题随机排序，点拼词格子可以单独取回字母。写词支持直接跳过和答错后跳过。听词、跟读、拼写使用更醒目的播放控件。作业空状态采用共用 Momo。
- 放词时自动请求免费联想，替代上一轮的手动付费操作。已保存的内容继续使用原有联想。
- 自建课支持在本单元添加课节，预览与课程地图标明课节编号。Android 已核对改编预览、跳题和公开课地图。[交互规则和验证范围](./COURSE-EXPERIENCE.md) 已更新。
- 本轮验证通过 npm run check（原移动端 200 项、v2 424 项、Admin 73 项）、.NET 解决方案构建、379 项单元测试和 174 项集成测试。集成测试另有 8 项跳过。最后一次课节行样式和跳题改动已复跑 v2 检查。

## 2026-12-13 · 课程管理、房间联想与班级家庭

公开课和自建课合并课节操作，原课程支持改名和换封面，编辑副本直达单元，删除入口带确认。房间合并地标导航并提供按需 AI 联想。班级与家庭调整作业、班级、邀请、关联与报告页面。[逐项检查与限制](./COURSE-EXPERIENCE.md) 已记录。

## 2026-12-13 · 复习与进度导航

完成房间提示本地化、未保存 AI 词表恢复、复习首屏及进度四个子页调整。个人资料收起班级与家庭，保留受限学员入口。[Android 验收记录](./COURSE-EXPERIENCE.md) 包含实际检查范围和待验证项。

## 2026-12-12 · 发布与学习联调

[逐页验收和回归记录](./COURSE-EXPERIENCE.md) 已补充本机 Chrome 创建、上传封面、公开 Garden Friends 及 Android 答题、客厅回想、复习重练。修复媒体预览 404、公开声明 400、缺释义房间绑定 409，旧创建链接转到课程入口。

## 2026-12-12 · 课程体验与后台

[逐页进度与验收记录](./COURSE-EXPERIENCE.md) 已更新。覆盖课程图片、创建与重练、房间回顾、复习计划、账号设置和 Admin 词汇发布流程。Android 已完成新课和重练，保留测试课 castle · bridge 供复查。

## 2026-11-30 audit snapshot correction

- Recounted the active Mobile V2 feature screens: six exceed 500 lines (556, 536, 533, 514, 509, and 509 lines). Updated the codebase audit's current large-screen summary and corrected the delivery report's latest Mobile V2 test count from 343 to the verified 345.
- Rechecked Journey API source references. Catalog, progress, checkpoint, Admin catalog, and learning-settings routes are absent; the archived `journey.publication` key remains explicitly protected, while media paths remain for saved Palace references. No deployment or stored-data cleanup was performed.
- `git diff --check` passes. Older dated observations in the audit remain historical records.

## 2026-11-30 full repository validation

- `npm run check` passed: V1 200 tests, Mobile V2 345 tests, Admin 70 tests across 22 files, and deployment comparison 5 tests. V1 lint reports six existing warnings; the Admin build reports the existing large-chunk advisory.
- The default `dotnet build MemoPal.slnx` could not replace output DLLs held by the running Visual Studio/API process. Rebuilding with `--artifacts-path` passed with 0 errors and 37 warnings; API UnitTests passed 358/358; API IntegrationTests passed 154 with 6 PostgreSQL-only cases skipped.
- No API process was stopped. The full screen-by-screen Figma/native-device acceptance and PostgreSQL-backed integration cases remain open.

## 2026-11-30 Number Peg composer progress seam

- Extracted the horizontal scene selector and its active-index auto-scroll into feature-local `NumberPegComposerProgress`. The screen continues to own composer state, scene transitions, persistence, generation, and route behavior.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 345 tests. The composer screen is now 509 lines; remaining large-screen review is recorded in the codebase audit.

## 2026-11-30 guest starter fish fidelity

- Generalized the existing Welcome fish SVG to `MemoFishMascot` and reused it in the guest lesson intro and learner/goal/level headers, where Figma also uses Memo. The evolving Momo portrait remains on activity and result screens. Context-specific accessible labels distinguish the happy Welcome fish from the curious and excited onboarding fish.
- Figma and V2 captures confirmed the intro fish artwork and text composition at mobile width; the V2 run used 390 × 844. The Figma host clips at 720 px, so full vertical comparison is still open. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 345 tests.

## 2026-11-30 word-list screen state readability

- Replaced the nested loading/error/populated/empty JSX branch with explicit named state branches, and moved ready-versus-draft route selection into `openList`. The account gate, copy, API query, and destinations are unchanged.
- The V2 gate passed TypeScript, Expo lint, and all 345 tests. A refreshed browser run rendered the six remaining account lists and opened a ready list at its live course detail. The temporary vertical-slice list was absent after cleanup.

## 2026-11-30 word import vertical-slice runtime check

- Ran the Type Words path in the current V2 browser runtime with a disposable two-word list: import method → paired input → editable preview → mini-lesson organization → room choice → Ready state. The list appeared in the signed-in Learn library after save, confirming the backend-backed create path. No lesson was started.
- Removed the uniquely titled `QA Preview Only` list using the app's confirmed delete flow; the Learn library returned to its prior seven-item count and the test item disappeared. This verifies one complete create/read/delete slice; Figma comparison, other import methods, and broader flow acceptance remain open.

## 2026-11-30 hero target-size regression guard

- Added a design-system test that locks the hero button's visible face plus hit slop to the shared 44 px touch-target token, matching the existing filter-chip target-size guard.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 345 tests. The Word List Import matched-viewport screenshot and broader route-by-route visual acceptance remain open.

## 2026-11-30 Word import hero header sizing

- Matched the Word List Import hero header's visible back-control face to the 32 px reference while keeping a centered 44 px slot and 6 px hit slop. The face and hit slop are named design-system values. The title keeps its two-line layout and the four import actions remain exposed in the accessibility tree.
- `npm run check:mobile-v2` passed typecheck, Expo lint, and all 345 tests. A fresh matched-viewport screenshot was not available in this browser session, so exact pixel parity remains open.

## 2026-11-30 Memory Composer reuse audit

- Consolidated the identical validation-message cards used by Memory Composer and photo scan into feature-local `ComposerMessageCard`. Both screens now share the same themed presentation and typography tokens; behavior and message ownership remain with their existing screens.
- Typography audit confirmed V2 text uses the centralized Nunito family and semantic roles. ESLint and `test/theme.test.mjs` reject literal font family, weight, and size values outside the approved design-system wrappers.
- `npm run check:mobile-v2` passed typecheck, Expo lint, and all 345 tests. The broader Mobile V2 architecture and visual audit remains in progress.

## 2026-11-30 shared retry localization

- Moved the reusable `MemoStatus` retry action from an English literal into the typed shared catalog, with English and Simplified Chinese values. Loading/error/empty state behavior is unchanged; the selected app language now controls this shared action.
- Added locale-parity assertions. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 319 tests.

## 2026-11-30 course footer confirmation

- On Android 16, opened Explore Courses → Everyday English. The course overview displayed the persistent “Continue Learning” action at the bottom with 0% progress. Expanding Unit 1 retained the pinned action while the lesson row appeared. No lesson was started and no progress changed. Android CTA activation was inconclusive because the computer-use click landed above the button.
- In Chrome, activated the CTA and verified navigation to the Everyday Words preview (10 useful words, 12 word games, three questions, Cozy Living Room); Back returned to the overview at 0%. No lesson was started. A subsequent Chrome device-toolbar check confirmed the responsive viewport is 390 × 844 CSS pixels and showed the footer pinned while the overview content scrolls. The docked DevTools panel clips the scaled preview, so this verifies responsive layout and CTA behavior, not full-screen pixel parity. The Figma Make course screen uses different sample course metadata and unit copy; compare structure separately from account-backed content. Full matched-screen comparison remains open.

## 2026-11-30 API solution validation

- `dotnet build MemoPal.slnx` initially collided with locked default outputs held by the running Visual Studio/API process. Rebuilt successfully to isolated output using `-p:BaseOutputPath=.artifacts/full-sln-build/bin/`: 0 errors, 22 warnings. Warnings include known NuGet advisories and existing nullable/xUnit analyzer findings.
- From that isolated build, all 358 API unit tests passed on rerun; the first full run had one transient failure in the parallel Mapster initialization test, which passed alone, on the complete rerun, and in three consecutive repeats. API integration tests passed 154, skipped 6 PostgreSQL-dependent tests because no PostgreSQL test connection is configured, and failed 0.

## 2026-11-30 Palace route hydration gate

- The shared Palace session hook already ignored a restore callback after its route key changed, but the screen gated loading only for scoped sessions. Ordinary memory sessions could render the previous session state for a frame while the new route's snapshot was still loading. Readiness now requires the hydrated key to match the current route key, and the screen waits for hydration before showing or accepting the session. Data loading and unavailable-scene handling now run before the session gate so a missing Memory Set cannot remain on an indefinite restore spinner.
- Added regression coverage for route-key readiness. `npm run check:mobile-v2` passes typecheck, lint, and all 319 tests. Direct hook-render race coverage and native resume QA remain open.

## 2026-11-30 repository gate

- Reran `npm run check` after the current V2 changes. V1 passed with 200 tests, Mobile V2 with 345, Admin production build/lint with 70 tests across 22 files, and deployment comparison with all five tests. The command exited 0.
- Existing advisories: six V1 lint warnings, the Admin bundle has a 1.1 MB minified chunk, and test tooling emits Node type-stripping/module-mode, jsdom pseudo-element, and Ant Design warnings. No gate failed.

## 2026-11-30 course-detail pinned action

- Matched the public course overview against Figma at 390 × 844. Figma keeps “Continue Learning” visible at the viewport bottom; V2 previously placed the course actions after the unit list. Moved the primary action into a safe-area-aware `MemoPage` footer and removed the duplicate in-content actions. The footer uses the subject learning theme and picks the recommended assessment, with Review shown when all assessments are complete.
- Restored the overview's completed-assessment count after removing the old in-content action derivation; progress remains calculated from guided lesson data. `npm run typecheck` passes. Final browser screenshot could not be captured because Chrome is not exposed to the current computer-use session; visual runtime confirmation remains pending.

## 2026-11-30 authenticated UAT backend recheck

- Authenticated to UAT with the supplied test account and confirmed `/auth/me` succeeds. Read-only catalog and Palace requests returned nine public courses, zero `system-v2-*` starter courses, and ten Palace scenes without `palace-guest-living-room`; the guest-scene route and canonical `cozy-living-room.webp` asset both returned 404. Retired Journey catalog/progress/checkpoint/Admin and learning-settings routes returned 404 as expected.
- Source already contains idempotent Education starter seeding and Palace starter bootstrap. The Palace bootstrap runs only when `AdminBootstrap:SeedStarterContent` is enabled. Current UAT response therefore shows an API/config/content mismatch; it does not establish which deployment setting is responsible. No course, Palace, review, or profile mutation was sent. The login established an auth session.
- UAT is not ready for guest starter and V2 course flows until the matching backend build and starter content/media are deployed. Production and its database/client inventories remain unverified.
- A fresh production read-only probe at `/health` and the canonical Palace WebP returned HTTP 502 for both. No authenticated production request or data operation was attempted.

## 2026-11-30 authenticated Android course navigation

- On the connected Android 16 emulator, opened Explore Courses from the signed-in Learn dashboard. The live catalog loaded nine courses. Everyday English showed five units, 25 cards, and 0% progress; expanding Unit 1 revealed the Everyday Words lesson with ten cards.
- Opened the lesson preview and confirmed the 10 useful words, 12 word games, three questions, Cozy Living Room, and Start Lesson action. Used the header Back control and verified the overview returned with Unit 1 expanded and progress still at 0%. Stopped before starting a lesson; no account data changed.
- The native viewport was 1080 × 2400 pixels at 420 dpi (approximately 411 × 914 dp). This closes the Android preview/back navigation check; a matched 390 × 844 Figma comparison and iOS navigation remain open.

## 2026-11-30 UAT starter bootstrap deployment path

- Updated Compose to pass the starter-seeding settings into the API container. The API deploy workflow now forces `AdminBootstrap__SeedStarterContent=true` and `EducationStarterCatalog__Enabled=true` for UAT deployments only; production continues to use its configured values.
- Parsed both YAML files, checked the remote deploy Bash block with Git Bash `-n`, and resolved Docker Compose configuration with false production values and true UAT overrides. The UAT workflow now also checks PostgreSQL after startup for at least seven `system-v2-*` courses, the published guest scene with its canonical image URL, and exactly ten active loci; the separate HTTP check confirms the image is served. No remote deployment was run. The live UAT remains unready until the workflow deploys the matching API and a follow-up authenticated smoke check confirms the seeded content.
- Refreshed the endpoint probes after adding the gate: UAT `/health` is 200, but the canonical image remains 404. Authenticated UAT reads still show nine public courses with no V2 starter IDs and ten Palace scenes without the guest scene; its direct scene route returns 404. Production `/health` and the canonical image both return 502. Program startup awaits migrations and both seeders before `app.Run()`, so the post-health database assertion cannot race the startup seed operations. No business-data mutation was sent; login only established a session.
- Fixed a reseeding edge case discovered while reviewing the UAT gate: soft-deleted system Palace scenes were hidden by the global query filter, so bootstrap tried to insert the existing primary key. The seeder now loads the fixed scene ID including deleted rows, restores system-owned content in place, and reuses a deleted stable-ID locus when restoring a missing position. A regression soft-deletes the guest scene and its tenth locus, reruns bootstrap, then confirms the scene and all ten loci are active. The focused integration test class passes (3/3).
- Reran the full API integration suite using `.artifacts/uat-seed-regression` to avoid the default output files locked by the running Visual Studio/API process. Result: 154 passed, 6 PostgreSQL-dependent tests skipped, 0 failed. Existing NuGet advisories remain.

## 2026-11-30 Android bundle install follow-up

- Built an x86_64-only debug APK (99 MB) after the all-ABI artifact proved too large for a practical emulator install. `adb install -r` completed successfully, and `run-as` confirmed the private Expo Dev Launcher bundle timestamp advanced to 2026-11-30; app data was preserved.
- First launch of the 21 MB bundle was slow and produced Android startup ANRs; after JavaScript initialization completed, the app recovered without clearing data. The signed-in home loaded with live values, and “Review Due Today” opened the Review route. A native 381 × 839 px capture verified the Start Review label renders white on teal. The 36-due count matches the authenticated account shown in previous captures. Review was not started and no account data changed.

## 2026-11-30 Android bundle refresh attempt

- Confirmed the emulator's private Expo Dev Launcher bundle is still dated 2026-11-29, explaining why the Review screenshot retained the previous button label after the source edit. Metro on port 8090 reports `packager-status:running`; the emulator was missing the corresponding ADB reverse mapping, which was added without clearing app data.
- `npm run android --workspace=memopal-v2 -- --no-bundler` reached `:app:packageDebug` but failed in Expo's ABI-filtered packaging path without a useful nested cause. Running `:app:packageDebug --stacktrace` directly succeeded in 40 seconds. Its all-ABI APK was 269 MB; `adb install -r` remained pending for nearly five minutes with the emulator online and the existing app still visible, so the install request was stopped. A follow-up read confirmed the old cached bundle remained unchanged.
- Android Review runtime verification of the white label remains open. No app data was cleared or changed.

## 2026-11-30 Review action label fidelity

- Matched the Review dashboard's primary action in source to the approved Figma white label on the existing teal surface. Reused the shared `AppButton` and its design-system font metrics, with the theme's semantic `onAccent` color scoped to this screen; Dark mode resolves the same role to its dark-theme foreground.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 318 tests. The currently open Android emulator still displayed the previous dark label after the change, so live visual confirmation awaits a reload that serves the edited V2 bundle. Existing dark-label contrast rationale in older Review comparison notes is superseded by this Figma-fidelity correction.

## 2026-11-30 Vocabulary word title comparison

- Compared the Figma and V2 Vocabulary routes at 390 × 844. Both now measure the search at x=22/y=146, 346.4 × 52 px, and the first row at x=22/y=258, 346.4 × 82 px. Added centralized `vocabularyWord` typography (Nunito 900, 14/21 px) and aligned the filter chips with Figma's 34 px height, 12 px radius, 13 px padding, dark selected surface, and 10/14 px Nunito 800 label. A 5 px hit slop retains the 44 px target. Meanings/source captions keep their readable 11/15 px style.
- Matched viewport screenshots and runtime measurements verify the top fold. Lower-fold content is account-backed in V2 (with pagination and registered art) versus ten Figma samples. Filter interaction was verified and All restored with no account data change. `npm run check:mobile-v2` passed typecheck, lint, and all 305 tests.

## 2026-11-30 Weak Words typography correction

- Figma's Weak Words insight banner uses a 12/18 px, 700-weight title; a 9/13 px regular caption; a 30 px icon; and a 63.05 px banner at the matched 390 × 844 frame. V2 previously used larger typography and a 66 px minimum height.
- Added shared `insightTitle` and `insightCaption` roles; the V2 icon and banner height now use the measured reference values. At matching 390 × 844 viewports the banner is 63 px tall and the heading's font family, size, weight and line height match. Live data, semantic contrast colors, and memory groups remain account-backed.
- `npm run check:mobile-v2` passed typecheck, lint, and all 305 tests. Per-word image, translation, and accuracy fields remain absent from the current API, so the prototype's sample word cards are still not used as production data.

## 2026-11-30 Review matched-frame correction

- Reached the Figma Review tab through its existing-account preview without entering credentials. At matching 375.2 px content width and 844 px height, Figma's Start Review action measured x=22, y=312, width=331.2, height=56. V2 initially started at y=306; adding the shared 6 px `heroActionOffset` aligned it to the reference and shifted the summary grid down into alignment.
- Extended `MemoButton` with an optional outer style so the route can apply the spacing without changing button geometry. The measured button dimensions now match. V2 retains the dark action label for its existing AA contrast check, omits the Figma wordmark per instruction, uses live counts and approved Momo art, and keeps real memory queues after the two main cards.
- `npm run check:mobile-v2` passed typecheck, lint, and 305 tests. Browser capture verified the updated 375 × 844 V2 screen. No review was started and no account data changed.

## 2026-11-30 shared typography cleanup

- Found typography settings still encoded as NativeWind classes in ActionSheet, Login, Register, Notifications, Tutorial, Referral, and Terms text. Replaced these with shared `appTextStyles` roles and preserved intended sizing, line-height, and weight; added `buttonLabel` and `relaxedBody` roles for the two distinct needs.
- Added a source regression test that rejects NativeWind font-size, line-height, and weight utilities alongside the existing hardcoded-family guard. A repository scan now finds no such utility classes in V2 source.
- `npm run check:mobile-v2` passed typecheck, lint, and 305 tests. The new shared-typography regression is included.

## 2026-11-30 follow-up verification

- `npm run check` passed the repository frontend/deployment gate: mobile V1 (200 tests), mobile V2 (304 tests, with typecheck and lint), Admin (70 tests across 22 files, lint and production build), and deployment comparison (5 tests). Existing V1 lint warnings and the Admin large-chunk warning remain.
- Earlier in this pass, captured the authenticated V2 Review route alone at 390 × 844. The subsequent comparison reached Figma via the account preview and is documented above.
- The current review API exposes summary counts and activity duration separately, without a per-queue duration mapping. The Figma-only “About 3 minutes” label remains omitted until a defensible estimate rule exists. Keep the no-top-left-wordmark direction.
- The normal solution build initially hit locked API output files held by the running Visual Studio/API process. Rebuilt the complete solution into a unique system-temp output path without changing or stopping that process: 0 errors, 22 warnings. Unit tests using those newly built outputs passed 358/358. Integration tests passed 153, with 6 PostgreSQL-only skips and 0 failures. NuGet vulnerability advisories for `System.Security.Cryptography.Pkcs` and `.Xml` were reported; integration compilation also reported existing nullability and xUnit analyzer warnings.
- The full redesign remains in progress. Matched lower-fold Figma capture, remaining screen/interaction coverage, device QA, and a clean backend verification are open.

## 2026-11-30 shared typography enforcement

- Verified the Figma source specifies Nunito, V2 loads Nunito weights 400–900 from one font asset module, and component styles reference the shared design-system typography tokens.
- Added a regression test scanning all V2 TS, TSX, JS, JSX, and CSS source for hardcoded font-family declarations outside `designSystem.ts`. Future typeface changes can be made centrally without editing screens.
- `npm run check:mobile-v2` passed TypeScript, lint, and 270 tests. The full redesign and final architecture audit remain in progress; Journey publication and deployment reference reconciliation plus device QA are still outstanding.

## 2026-11-30 Review dashboard comparison

- Reopened Figma Make and authenticated V2 Review side by side. Both share the title/eyebrow, due-count hero, primary review action, four summary tiles, and bottom navigation. V2's counts and additional practice-source rows come from the live account; Figma displays sample values.
- Figma's Review includes an “About 3 minutes” caption and top-left MemoPal wordmark. V2 omits the wordmark per the redesign instruction; it also omits the duration caption, whose applicability should be checked against current review queue data before implementation. Both show the approved Momo character artwork.
- The browser phone frames were not aligned to matching dimensions, so this pass records hierarchy and content differences only. Repeat at matched 390 × 844 content frames before visual sign-off. No account data was changed.
- Unified editable Nunito typography remains centralized in the V2 design system; source guard and `npm run check:mobile-v2` evidence are recorded above.

## 2026-11-30 Mobile V2 architecture audit follow-up

- Rechecked the current source inventory: 690 TypeScript/TSX files across 22 feature folders. The feature-first structure and thin Expo Router adapters remain coherent; no duplicate non-route TSX basenames or unreferenced shared component files were found by the source scan.
- Confirmed the shared sheet modules have separate controlled, imperative, menu, and confirmation responsibilities. Kept them as distinct APIs instead of merging based on similar names.
- Fourteen screen files exceed 500 lines. Existing seams already separate several major state/presentation concerns; further decomposition remains targeted to cohesive behavior boundaries rather than line count alone.
- Clarified the single editable Nunito family token and the companion asset-registration update needed to switch font files. App text flows through the shared wrapper and lint/test guards reject local font literals.
- No V2 source restructuring was justified by this inventory. Remaining work: review each large feature screen as its interaction flow changes, complete matched-viewport Figma comparisons and native QA, and continue auditing Journey references before any backend retirement.
- `npm run check:mobile-v2` passed after the inventory update: TypeScript, ESLint, and 276 tests. The test run includes the Nunito family/token guard. Node emitted the existing experimental type-stripping and module-type warnings; no failures occurred.

## 2026-11-30 Review dashboard matched-frame follow-up

- Used Chrome device emulation at 390 × 844 for both local apps. The visible upper fold showed matching header height and hero start position (approximately y=280 and y=300). The desktop host clipped the emulated page below about 344 visible pixels, so the full Review page was not captured in this pass.
- Confirmed the sample-only “About 3 minutes” caption is not in V2; the data contract does not currently provide an estimate. Add one only after defining a defensible duration rule from available review data.
- The Figma Start Review button uses white label text while V2 keeps the shared dark label to meet the semantic theme's AA contrast threshold on teal. Kept this intentional accessibility difference; both use the same primary action placement and dimensions. V2 omits the top-left brand row per instruction.
- Weak Words and the lower Review content still need a full matched-frame capture. No user data or preferences were changed.

## 2026-11-30 live Journey parity recheck

- Re-ran the read-only local publication comparison: five published courses / nine lessons, two removed course IDs (`english-around-town`, `english-in-context`), and seven word-image field differences; V2 bundle differences remain empty.
- Confirmed the existing API process (PID 18976, port 5080) and V2 development server (PID 33224, port 8090) remain active. No API or database writes were made.
- Retain Journey endpoints and assets while those content differences and saved-room/Admin/deployment references remain unresolved.

## 2026-11-30 Palace recovery race fix

- Palace restart and stale-snapshot initialization now await recovery-state removal before enabling session autosave, preventing a slow removal from deleting the newly persisted snapshot. The session-key guard still cancels initialization after a route change.
- `npm run check:mobile-v2` passed TypeScript, lint, and 270 tests. Direct React hook race coverage and native resume testing remain outstanding.

## 2026-11-30 semantic typography token migration

- Migrated achievement gallery, native/web tab labels, and Vocabulary text styles from the light-only compatibility module to shared Figma-derived `memoPalV2TextMetrics`; existing semantic colors and measured layout remain unchanged.
- Current direct imports of `memoPalV2` fell from 18 to 14, all in remaining onboarding, gamification/share, and Education consumers. Retain the compatibility module until those feature boundaries are reviewed.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests.

## 2026-11-30 Guest Memory Room theme migration

- Migrated Guest Memory Room fallback, hotspot markers, label chip, placement token, and association surface from fixed Light colors to active semantic theme roles. Landmark positioning, 44-point hit targets, pulsing motion, and Figma-derived text metrics remain unchanged.
- Removed another direct `memoPalV2` compatibility import. The current source count is 13; Light/Dark runtime capture for this screen remains open.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests.

## 2026-11-29 local API resumed and publication rechecked

- Visual Studio had paused the existing API on its expected `Invalid email or password` exception. Resumed the same debug process without restarting it; `/health`, `/v1/journey/catalog`, and the canonical Palace WebP now return HTTP 200.
- Re-ran `compare-journey-publication.mjs` against the live local API. It reports 5 published courses / 9 lessons versus the 7-course Education bundle / 14 packaged lessons, with two courses removed and seven word-image field differences. `bundleDifferences` is empty; the active legacy publication remains review-required.
- `dotnet build MemoPal.slnx` passed with isolated output and zero errors (37 existing package/analyzer warnings). Unit tests passed 358/358. Integration tests passed 155/155 with seven PostgreSQL-only tests skipped because the test connection is not configured. These checks left the running API binaries untouched.
- The repository gate `npm run check` passed: V1 200 tests, V2 269 tests, Admin 74 tests across 24 files, and publication comparison 5 tests. Existing warnings remain: six V1 lint warnings, the Admin large-chunk warning, and non-failing DOM/runtime warnings in the Admin UI suite.

## 2026-11-29 authenticated Learn viewport QA

- Reopened the V2 web preview in a fresh Incognito session against the resumed local API and confirmed the live authenticated Learn dashboard at a 390 × 844 responsive viewport.
- The first viewport showed the account's 300 XP / Level 4, Chinese lesson continuation, learning-choice cards and fixed bottom tabs; the live account also had 36 due reviews and a room with 10 memories. No horizontal overflow or runtime exception was visible. Existing console warnings concern web platform support, deprecated style props, and an aria-hidden focus edge during login.
- No account data was changed. The 8095 preview process started for this QA pass was stopped afterward; the user's API and V2 development server were left running.

## 2026-11-29 Welcome branding and typography cleanup

- Removed the prohibited top-left page-header brand. The Figma Welcome screen itself has a separate centered wordmark above its mascot; that centered identity was later restored as documented in “Welcome centered identity correction — 2026-11-30.”
- The Welcome screen uses the shared typography token and keeps Momo in the hero. A matched 390 × 844 phone capture and native-device QA remain open.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 269 tests.

## 2026-11-29 repository verification

- `npm run check` completed across all workspaces: V1 200 tests; V2 typecheck, lint and 262 tests; Admin production build, lint, and 74 tests across 24 files; deployment publication comparison 5 tests. No tests failed.
- Existing advisories remain: six V1 lint warnings and the Admin build's large-chunk warning. API build and test gates were not rerun because this batch changed only V2 frontend code.

## 2026-11-29 Word Import theme consistency

- Replaced light-only compatibility colors across the import, edit, organize and saved steps with semantic theme roles, while preserving parsing, validation, and save behavior.
- `npm run check:mobile-v2` passed TypeScript, lint and all 258 tests. Live visual verification across the multi-step flow and native-device QA remain open.

## 2026-11-29 Palace Room Creator theme consistency

- Migrated the Room Creator's template guidance, selected-landmark note and room-name field to active Light/Dark theme roles. Room selection, preview, and save behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, lint and all 258 tests. Live visual verification and native-device QA remain open.

## 2026-11-29 profile preference theme consistency

- Migrated Learning Preferences and Reminder Settings surfaces, captions and inputs to active semantic theme roles. Preference saving, reminder scheduling and permission behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, lint and all 258 tests. Live visual verification and native-device QA remain open.

## 2026-11-29 Settings theme consistency

- Migrated the main Settings, About and Privacy views to semantic theme colors, including menu accents and information cards. Settings navigation, sheets, and privacy loading/error states remain unchanged.
- `npm run check:mobile-v2` passed TypeScript, lint and all 258 tests. Live visual verification and native-device QA remain open.

## 2026-11-29 Light-mode Settings presentation review

- Captured Settings, Learning Preferences, Reminder Settings, Help & About, and Privacy in the local web app at 390 × 844. Light-mode theme accents, goal/form surfaces, About content, and Privacy cards rendered with readable text. The tab started and ended on Explore Courses; no account data or preferences were changed.
- Dark-mode verification for these screens, current Figma side-by-side capture, and native-device QA remain open.

## 2026-11-29 recall player canvas theme fix

- Palace and Number Peg recall pages already used theme-aware styles for their controls and cards but still sourced the full-page recall canvas from the Light-only compatibility palette. Both now use the active semantic canvas color.
- TypeScript and all 258 V2 tests passed. Lint passed without warnings after removing an unused hook value. Visual verification of the recall pages in Dark mode remains open.

## 2026-11-29 Achievements theme consistency

- Migrated achievement cards, labels, detail content, progress track and reward-history accent to active semantic theme roles. Milestone data, filtering, progress calculations and sheet interactions are unchanged.
- `npm run check:mobile-v2` passed TypeScript, lint without warnings and all 258 tests. Live visual verification in both themes and native-device QA remain open.

## 2026-11-29 public course theme consistency

- Replaced the public course screen's fixed Light bookmark, overflow and starter-modal canvas colors with active semantic theme roles. Course save, menu, modal and lesson behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, lint and all 258 tests. Dark-mode runtime capture remains open.

## 2026-11-29 guest starter shared frame theme

- Migrated the shared Guest Starter frame, activity heading and answer feedback to active semantic theme roles. The onboarding chooser now also uses semantic surfaces and text colors; subject card color ownership moved from curriculum metadata to the screen's theme mapping. Navigation and scoring are unchanged.
- `npm run check:mobile-v2` passed TypeScript, lint and all 258 tests. Live visual theme review remains open; the authenticated browser redirected the guest route to Learn without changing session state.

## 2026-11-29 Palace detail text theme

- Updated Room Detail and Technique Detail labels and body copy to use their existing active theme styles. Room associations, walkthrough controls, and technique navigation are unchanged.
- `npm run check:mobile-v2` passed TypeScript, lint and all 258 tests. Live Dark-mode and native-device visual checks remain open.

## 2026-11-29 Word lists theme consistency

- Updated My Own Words' empty state and list-row accent to use semantic theme roles instead of light-only colors.
- `npm run check:mobile-v2` passed TypeScript, lint and all 258 tests. Live visual verification and native-device QA remain open.

## 2026-11-29 Course Catalog theme consistency

- Replaced static light-only colors in the course search, category chips, featured course, progress indicator and subject cards with semantic theme roles. Subject tones now map to shared palette colors.
- `npm run check:mobile-v2` passed TypeScript, lint and all 258 tests. Live visual verification in both themes and native-device QA remain open.

## 2026-11-29 Vocabulary theme consistency

- Migrated the Vocabulary search field, filter chips, word rows, labels and audio/favorite controls from light-only compatibility colors to the active semantic theme.
- Verified populated Vocabulary in Light and Dark in the local web app. The test account's Light appearance was restored afterward.
- `npm run check:mobile-v2` passed TypeScript, lint and all 258 tests.

## 2026-11-29 Learn dashboard theme consistency

- A local authenticated browser check showed the tab bar switching to Dark while the Learn dashboard stayed light. Updated the dashboard to use the active semantic colors for the page, content cards, text, lesson gradient and status bar.
- Verified the Learn dashboard in both Light and Dark on the local web app. The tab bar and dashboard now change together. Restored the test account's original Light appearance afterward.
- `npm run check:mobile-v2` passed TypeScript and all 258 tests. It surfaced one unused binding in the section-title helper; that binding was removed and a follow-up `npm run lint --workspace=memopal-v2` passed without warnings.

## 2026-11-29 semantic tab bar colors

- Updated native and web tab bars to use the active light/dark semantic theme for surfaces, separators, active and inactive colors. Their typography and layout remain shared. This closes a light-only palette leak found during the design-token audit.
- Local browser checks verified light and dark appearances. `npm run check:mobile-v2` passed TypeScript, lint, and all 258 tests. Native-device visual verification remains open.

## 2026-11-29 checkout and placeholder-action audit

- Kept AI credit and Premium checkout unavailable until a native store flow and server receipt verification exist. The existing billing subscribe endpoint manually grants entitlement and cannot serve as payment verification.
- Scanned V2 feature screens for placeholder text and empty callbacks. The remaining empty education `onMemory` callbacks are not exposed as actions because those course payloads currently set `recommendedMemorySet` to `null`; memory practice rows render only when a set is present. Revisit the handlers if those payloads begin returning a recommended set.
- No other visible success-only placeholder action was found in the scanned feature screens. The broad redesign, native/device QA, live Journey reconciliation, and remaining high-complexity screen review remain open.

## 2026-11-29 Premium checkout guard

- Disabled the Premium purchase control even when editable display configuration marks it enabled. The only client action previously showed an unavailable toast; the existing `billing/subscribe` API directly grants a manual entitlement and does not verify an app-store receipt. The screen now explains that store checkout is not connected. Existing entitlement refresh and cancellation remain wired to the current billing API.
- This keeps plan copy/configuration and cancellation available without presenting a client-side entitlement grant as a purchase. Store products and server-verified receipts remain required for a real subscription flow.

## 2026-11-29 AI credit checkout state

- Removed the always-placeholder checkout alert from the AI credit purchase screen. The current mobile API exposes balance, history, generations and image generation, but no store purchase or receipt-verification operation. The checkout control is now explicitly disabled and the screen explains whether purchases are administratively disabled or the native checkout integration is missing.
- Pack selection and price previews remain available. A real purchase flow still requires store products and server-side receipt verification; no payment dependency or backend endpoint was invented in this change.

## 2026-11-29 Library action reuse

- Extracted duplicate, archive, delete, and visibility mutation handling shared by Library and Folder Detail into `features/library/hooks/useMemorySetLibraryActions`. The hook owns shared API mutation feedback and reminder resync; each screen retains its own sheet dismissal, confirmation state, and folder behavior. `LibraryScreen` dropped from 620 to 590 lines and `MemoryFolderDetailScreen` from 233 to 217.
- `npm run check:mobile-v2` passed TypeScript, lint without ESLint warnings, and all 258 tests. `git diff --check` reported no whitespace errors (only existing line-ending notices elsewhere in the worktree).

## 2026-11-29 Welcome footer parity

- Matched the Figma Welcome screen's pinned action behavior. The primary and sign-in actions now remain inside the 390 × 844 initial viewport, and both remain visible at 320 × 740. Narrow viewport captures preserve the two-line headline and responsive 17 px gutter.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 258 tests. `git diff --check` passed for the screen change.

## Independent app

- `apps/mobile-v2` is a separate Expo Router workspace using the V1 stack. It has its own package, slug, native ID, deep-link scheme, and development port. Run `npm run web:mobile-v2` or `npm run dev:mobile-v2` from the root.
- Existing Momo portraits, reaction sprites, and icon are bundled from within the V2 workspace. The approved layout and reference component hierarchy still inform V2.
- Original `apps/mobile` has only its two pre-existing auth changes. V2 references its own source, common root `shared/` contracts, and the existing backend. The Figma export and existing Journey prototype are preserved.

## Latest verification (2026-11-29)

- Moved the shared Number Peg composer style factory from `screens/` into `features/number-peg/styles/`, removing a component-to-screen-layer dependency. The Memory Rooms heading now uses active theme and shared typography tokens. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 252 tests.
- Converted the Memory Academy root and its feature tiles to active theme colors and shared typography roles, including hero, room preview, category tiles, and captions. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 252 tests.
- Extracted the Number Peg story editing, generated-story status/actions, image editor, and preview into `features/number-peg/components/NumberPegComposerStoryCard.tsx`; moved its English and Chinese copy into a feature-local module. `NumberPegComposerScreen.tsx` dropped from 877 to 671 lines and retains draft ownership, mutations, and navigation. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 252 tests.
- Migrated Learning Calendar and Rewards History to active theme roles for selected/active dates, cards, charts, labels, and reward icons. Added `skyDeep` as a shared semantic color for activity markers. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 252 tests.
- Moved both Palace association generation flows into `features/palace-scenes/hooks/usePalaceAssociationGeneration.ts`, including request shaping, localized locus context, stale success/error protection, API errors, and result messaging. `PalaceMemoryComposerScreen.tsx` dropped from 829 to 733 lines and retains item/scene editing and save validation. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 252 tests.
- Migrated Profile, Edit Profile, Profile Avatar, Review Dashboard, Weak Words, Progress, and Detailed Statistics from fixed light palette values to active `createThemedStyles` roles. Added shared eyebrow, progress-number, and review-number typography tokens; gradients, cards, chart colors, and tinted menu rows now use the same light/dark palette. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 252 tests; visual dark-mode capture remains pending.
- Extracted Number Peg session hydration, snapshot restore, autosave, and round reset into `features/number-peg/hooks/useNumberPegSessionState.ts`. `NumberPegSessionScreen.tsx` dropped from 850 to 677 lines and now keeps answer interaction and presentation. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 252 tests; route-switch race behavior still lacks a direct automated hook test.
- Moved `MemoryLearningCard` out of app-wide `components` into `features/memory-hub/components`; its only two call sites are Memory Hub screens and it composes a feature-owned Education card. This keeps the shared layer free of a one-feature adapter. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 252 tests.
- Number Peg recovery now validates the full persisted snapshot before restoration, including session identity, tab/feedback states, timestamps, queue IDs, and response fields. Invalid snapshots are cleared and treated as a fresh session. Added focused malformed-state coverage; `node --experimental-strip-types --test test/numberPegSessionRestore.test.mjs` passed all 7 tests and `npm run typecheck` passed. Browser/device verification remains open.
- Architecture audit: `apps/mobile-v2/src` is organized by feature with route adapters under `app`, shared primitives in `components`, and cross-feature infrastructure in `core`. The Number Peg composer’s scene initializer used `any` for a translation callback despite the existing `TranslationKey<'numberPeg'>` type; the callback now uses that contract and adapts dynamic scene keys explicitly. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 251 tests. The wider screen decomposition and visual audit remain in progress.
- Number Peg composer draft hydration is now scoped to the active storage key. A route change resets the local composition to that route's initial values, ignores stale reads, and shows a loader until the new key settles; autosave waits until that exact key has loaded. Parsing and shared-lesson item matching are isolated in the draft utility and covered for valid, mismatched, malformed, and missing storage values. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 251 tests. Route-switch races are not simulated by the current automated suite. Browser runtime verification remains pending: the fresh browser session redirected the composer route to Welcome and its profile/lesson requests returned 401.
- Tightened Number Peg studio draft scene provenance from an arbitrary string to the five states the composer understands (`ai`, `curated`, `manual`, `mixed`, `template`). Persisted drafts with unknown provenance are now rejected by the existing validator, with regression coverage. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 250 tests. A fresh side-by-side Figma comparison was not completed in this pass; the visual checklist remains authoritative for pending comparisons.
- Number Peg composer draft hydration now ignores reads after its key changes or the screen unmounts, and marks loading complete if storage rejects so the composer does not stay blocked. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 250 tests. The remaining composer state and interaction review is still open.
- Applied the session-recovery stale-read guard to both Number Peg and Palace. Each screen keys hydration by memory version, session scope, and entry mode, applies storage results only while the effect is current, and marks hydration complete after the read settles. A new read resets scoped recovery failure state. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 250 tests; the suite does not directly simulate these route-switch races.
- Number Peg studio draft creation now uses one typed `buildNumberPegStudioDraft` factory for autosave and onboarding save-retry recovery, keeping the schema metadata and saved-memory link consistent. Added validation coverage for the retry draft. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 250 tests.
- Number Peg composer request shaping now lives in `features/number-peg/utils/buildNumberPegMemorySetRequests.ts`. It owns capacity-based splitting, title suffixes, item numbering, and peg-binding mapping; the screen still owns mutation order, onboarding linking, retries, and navigation. Added coverage for split associations, edit versions, spelling prompts, and empty input. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 249 tests.
- Number Peg session recovery now resolves missing, outdated, and interrupted-round snapshots through `features/number-peg/utils/resolveNumberPegSessionRestore.ts`; storage IO and screen state remain in their existing owners. The screen no longer contains the snapshot-validity and restored-feedback decision tree. Added focused coverage for stale snapshots, restored correct feedback, and guided recall entry. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 246 tests.

- `npx expo export --platform web --output-dir dist-web` completed and bundled 4,396 modules. Served that export locally: the root welcome screen rendered at 390 × 844 and “Let’s Start” advanced to guest learner selection. A direct `/guest-lesson` request returned 404 from Python's generic static server because it does not provide an SPA route fallback; the repository's current Nginx deployment serves API and Admin hosts, not the V2 web export. Direct-route web deployment remains unverified; native Android/iOS are the intended app targets.
- Final repository checks: V1 mobile passed typecheck, lint, and 200 tests; V2 passed typecheck, lint, and 235 tests at the repository check, then passed all 236 tests after the draft-guard change; Admin build and lint passed, and all 74 Admin tests passed with one Vitest worker; deployment comparison tests passed 4/4. The first parallel `npm run check` attempt ran the Admin suite with enough workers to trigger 26 test timeouts, so the Admin suite was rerun serially and passed. The isolated-output `dotnet build MemoPal.slnx` succeeded with 0 errors; API unit tests passed 358/358; API integration tests passed 154 with 7 PostgreSQL-specific tests skipped because MEMOPAL_CREDIT_TEST_CONNECTION was not configured. Existing NuGet vulnerability advisories and Admin bundle-size warnings remain.
- Re-ran `npm run check:mobile-v2`: TypeScript, Expo lint, and all 235 tests passed. Node emitted existing experimental type-stripping and module-type warnings; there were no check failures.
- The Number Peg studio draft schema and validator now live in a feature utility, separate from the screen. Invalid persisted nested scenes are rejected without throwing, including null scenes, non-string story text, and missing anchor snapshots. V2 typecheck and lint passed, and the full V2 suite passed 236/236 after this change.
- Moved the Number Peg composer theme-style factory into an adjacent feature screen module without changing its styles. This reduced `NumberPegComposerScreen.tsx` from 1,205 to 959 lines and left style definitions in a focused 248-line module. V2 tests passed 236/236; typecheck, lint, and `git diff --check` passed. The screen's state and interaction logic still need a separate decomposition review.
- Extracted Number Peg story generation lifecycle from the composer into `useNumberPegComposerGeneration`, which owns cancellation, stale-response guards, and partial/failed generation feedback. Story result mapping lives in a focused utility with tests for partial responses and preview metadata. `NumberPegComposerScreen.tsx` is now 863 lines and keeps draft, save, and navigation ownership. `npm run check:mobile-v2` passed typecheck, lint, and all 238 tests; further decomposition of the screen remains open.
- Fixed guest onboarding scroll retention: the shared frame now keys its onboarding ScrollView by step, so choosing a goal after scrolling no longer opens the level chooser with its heading clipped. Chromium at 390 × 844 reproduced the old offset and verified the level heading and all choices start at the top after the fix. Updated the visual checklist with the completed ten-word Memory Skills placement and 5/5 browser recall; account save and reopen for this exact curriculum remain open. `npm run check:mobile-v2` passed typecheck, lint, and all 238 tests.
- Added an API integration round-trip for the ten-word Memory Skills save: it seeds the canonical starter scene, creates a private set with all ten answers and locus bindings, reloads it, and verifies the saved scene and bindings. The filtered integration test passed. The normal test build was blocked by the running Visual Studio/API process holding shared output DLLs, so validation used `--no-restore -p:BuildProjectReferences=false`; existing package vulnerability warnings remain.
- Consolidated duplicate recall keyboard measurement, delayed scroll, and listener cleanup from Palace and Number Peg sessions into `features/practice-attempts/hooks/useRecallKeyboardLayout`. Each session still controls its own recall state and supplies the active layout revision. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 239 tests. The code-quality review remains open for the other high-complexity screens.
- Extracted the custom Palace editor's draggable locus marker into `features/palace-scenes/components/DraggablePalaceLocusMarker.tsx`, keeping its pan gesture, accessibility state, and marker styling together. The editor screen dropped from 881 to 811 lines without changing the marker's callbacks or appearance. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 239 tests.
- Moved Palace locus state and canvas interactions into `features/palace-scenes/hooks/useCustomPalaceLocusEditor.ts`. It owns selection, placement, removal, drag bounds, marker-scroll coordination, and localized default names. The editor screen is now 727 lines and keeps draft persistence, image selection/upload, save validation, and navigation. `npm run check:mobile-v2` passed TypeScript, clean Expo lint, and all 241 tests.
- Moved Achievements milestone counter mapping, percentage calculation, and ordering into `features/gamification/shared/utils/milestoneProgress.ts`. Added coverage for every server condition type, achieved ordering, bounded percentages, and input immutability. The screen is now 701 lines (down from 754). `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 241 tests.
- Replaced four `any` refs in `ProfileScreen` with the `BottomSheetModal` ref contract already exposed by each sheet. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 241 tests.
- Added `CreateInAppNotificationInput` as the shared service and mutation contract, removing `any` from notification creation. Notification navigation now uses Expo Router's `Href` type instead of `any`. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 241 tests.
- Replaced `any[]` in the shared `cn` helper with `clsx`'s exported `ClassValue[]` input type. Call sites retain the full class-value forms supported by `clsx`. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 241 tests.
- Replaced the `any` casts in Expo localhost host detection with guarded reads from `unknown` manifest values, preserving the existing candidate order while ignoring unexpected non-string fields. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 241 tests.
- Removed the arbitrary `any` index signature from `GeneralResponse<T>` after checking all V2 consumers; they use only the declared envelope fields, with pagination declared by `PagedResponse<T>`. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 241 tests.
- A fresh side-by-side welcome comparison at 390 × 844 caught a three-line V2 headline and missing “10 words” subtitle detail. Adjusted the welcome title width/size and subtitle. The final capture matched the reference's two-line title and vertical grouping while retaining the approved Momo substitute. `npm run check:mobile-v2` passed typecheck, lint, and all 236 tests.
- 2026-11-28 Chromium guest browser run at an emulated 390 × 844 completed the Memory Skills activity: Place → Cushion, Link → Bookshelf, Recall → Window, followed by 3/3 recall and the success screen. The canonical Palace WebP returned HTTP 200 and rendered. Save My Memory and save-and-reopen were not attempted in this run. Fresh side-by-side Figma comparison remains pending. See `VISUAL-REGRESSION-CHECKLIST.md`.
- Figma comparison found the guest Memory Skills starter had three words while the reference teaches ten techniques. The bundled guest curriculum now has the ten Figma terms and descriptions, a listening activity for every word, and matching vector artwork. A separate lesson ID preserves the previous three-card content and games for published study sessions. The 390 × 844 Chromium run opened the updated guest lesson, viewed all ten discovery cards in order, and entered the ten-listening, three-speaking, four word-play activity sequence. Follow-up completed placement of all ten words, answered all five recall prompts correctly, and reached the completion screen reporting 10 words explored and 5/5 recalled. Guest save and reopen remain pending. `npm run check:mobile-v2` passed typecheck, lint, and all 236 tests before this browser run.
- 2026-11-28 follow-up: the first browser Save Image attempt failed because the export reused the room image already cached by the preview without CORS mode. The web exporter now adds a unique query to its canonical API WebP URL. The retry opened a Save As dialog; Chrome reported the downloaded PNG as complete at 1,158 KB. Opening it showed the existing Momo, canonical Cozy Living Room image, and 3/3 recall. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 236 tests after this change. Fresh side-by-side Figma comparison remains pending.
- The V2 workspace has 22 feature directories and retains Expo SDK 54, React Native 0.81, Expo Router, TypeScript, NativeWind, Axios, and TanStack Query. The required architectural review and the existing cleanup are recorded above; the remaining native, production Journey cutover, and visual-parity work below still prevent acceptance.
- Follow-up correction: the starter and saved-room boards now use the Palace API's existing Cozy Living Room image and exact server loci. The share preview and Web PNG export also use that API image. The Figma-specific room SVG and duplicate scene seeding were removed. The V2 check and focused API integration test passed; native checks and share export comparison remain pending; browser room rendering is now confirmed, while a full Figma side-by-side comparison remains pending.
- Guest save/reopen follow-up: reviewed `MemoGuestStarterSaveScreen` and `buildGuestMemoryRequest`. The route resumes after authentication, revalidates the canonical Palace scene, creates a private Memory Set, invalidates the list, and opens the created memory. `GuestStarterPalaceEndpointsTests.TenWordMemorySkillsSetSavesPrivatelyAndReloadsAllPalaceBindings` covers the API round-trip. The ten-word in-app save/reopen flow remains unverified: local browser access was unavailable in this session, and no account data was created through the UI.
- Shared recall scoring cleanup: Palace and Number Peg now use `features/practice-attempts/utils/countFirstAttemptRecalls.ts`, which counts unique items recalled correctly on the first try without hints. This also resolves the previous difference where Palace counted response rows but Number Peg counted unique items. Added regression coverage for duplicate rows, retries, hints, and incorrect answers. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 243 tests.
- Palace session screen decomposition: moved the room map canvas, landmark hit targets, route progress, accessible labels, and map-specific styles into `features/palace-scenes/components/PalaceSessionMap.tsx`. The screen now passes the scene, placements, active index, and callbacks while retaining ownership of session state and navigation. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 243 tests. Native layout comparison remains part of platform QA.
- Web smoke check after the Palace map split caught literal newline markers left in the screen's JSX insertion. Corrected the source, reran `npm run check:mobile-v2` successfully (243 tests), and reloaded the running 390 × 844 Chromium app to verify the guest route rendered again. This verified bundle smoke check does not replace the pending Palace map visual and interaction comparison. Course overview contract review found no course description field in the API, so the Figma's editorial hero tagline cannot be copied from server content without extending the course model.

## Implemented in V2

- Shared screen chrome uses one app-wide `CommonHeader`. `MemoPage` and education pages use it directly; the education-only header wrapper and duplicated gradient header markup are removed. The shared header no longer displays the Momo icon or MemoPal wordmark. The Learn tab now renders `MemoLearnScreen`; the unreferenced legacy `HomeScreen` and its feature-only component tree have been removed.
- Removed the unreferenced `LearningDashboardScreen`, obsolete `EducationHomeLearningCard`, unused Home header fragments, and empty `HeaderLayout.tsx`. Removed the no-op `eyebrow` prop from `CommonHeader` and stale callsite props. `MemoButton` now delegates to shared `AppButton`, while feature callers retain the established API. A TypeScript dependency audit found 658 of 661 mobile-v2 source modules reachable from route roots; the remaining three are global declarations, a web-platform implementation, and a test-only date helper. Confirmed unused legacy UI modules were removed after checking imports and route adapters.
- Education `LearningButton` and text-only `LearningTextAction` both delegate to `AppButton`; the education adapter keeps only its subject palette, compact sizing, and feature-specific label colors. Removed an unused `theme` prop from `LearningButton`.
- The shared bottom sheet backdrop renderer now uses the `@gorhom/bottom-sheet` backdrop prop type instead of `any`. `npm run check:mobile-v2` passed TypeScript, lint, and all 235 tests after the change.
- Guest placement and saved V2 room details reuse the existing Palace scene, its API-provided `/assets/palace-scenes/cozy-living-room.webp` image, and the exact ten existing locus names and coordinates. The V2-only duplicate room, SVG renderer, and unused illustrated-room PNG were removed; guest and saved rooms use the canonical Palace API WebP.
- After the room update, `npm run check:mobile-v2` passed typecheck, lint, and all 235 tests. The focused `GuestStarterPalaceEndpointsTests` integration test passed with isolated build artifacts; it verifies the canonical scene's existing WebP path and all ten server loci. A fresh rendered V2 side-by-side screenshot remains unverified.
- Shared `MemoPage`, menu, status, and stat elements now read the active MemoPal theme and common spacing, radius, and type tokens. Their previous fixed light-only styling is removed, so the reusable feature chrome follows dark mode consistently.
- The legacy Tailwind color palette had only one consumer. Toast feedback now uses the current light or dark MemoPal theme and semantic success, error, and information colors; the unused palette file and empty constants directory have been removed.
- The Number Peg composer now keeps its item-entry presentation in `features/number-peg/components/NumberPegItemsStep.tsx`; the route screen owns draft state and orchestration. The repeated memory-capacity notice is shared between item entry and story editing. Both controls use the existing `AppButton` and the V2 theme tokens.
- A screen-size audit found stale scroll-position state in `NumberPegSessionScreen`: it recorded every recall scroll event but never read the value. Removed the ref and its per-frame scroll listener. The larger composer remains an orchestration module for draft recovery, story generation/editing, and persistence; its item-entry presentation already has a feature-local module, so no additional wrapper was introduced without a clear seam.
- The OCR scan review's success panel was the remaining light-only palette in that route. Added shared light/dark success surface, tint, line, and text tokens and replaced its fixed colors. The light tokens retain the existing Figma-aligned values; the dark panel now uses the active dark palette. Theme tests cover AA contrast for success text on the new success tint.
- The signed-in course result previously used static light colors for its hero halo, gold/sky stat cards, room-save confirmation and reinforcement notice. Added shared hero-halo and gold-stat tokens and switched the result surfaces, labels and icons to the active theme while preserving the approved light colors. The contrast suite now checks text on the gold stat surface.
- Course overview and lesson preview also had fixed light-only gradients, text and detail surfaces. They now use the existing active learning palette for dark mode while preserving both Figma light gradients. Added contrast coverage for both gradient endpoints in light and dark themes.
- The custom photo Palace editor's steps, inputs, landmark list, and feedback surfaces used fixed light colors. They now follow the shared theme while keeping the Figma light palette and photo/drag interactions intact. The standalone editor still needs a dark-mode visual capture.
- Welcome now uses the active theme for its gradient, mascot halo, decorative bubbles, copy and status-bar icons. The light palette retains the Figma colors; the dark palette uses matching surfaces and readable text. Theme tests cover welcome copy contrast on both gradient endpoints.
- After the theme change, the 390 × 844 Expo Web Welcome page reloaded in Chromium and rendered its headline, guest start and login action without the stale hot-reload error. Chromium at 390 × 844 also verified the themed Welcome screen with DevTools dark-mode emulation.
- The shared light theme now feeds the V2 teal, canvas, surface, ink, and border aliases. Supporting copy and action teal use darker accessible shades where the Figma sample values did not meet the existing contrast checks. The dark palette remains supported. `npm run check:mobile-v2` passes TypeScript, lint, and all 235 tests.
- The shared primary action now matches the Figma welcome button's teal face, 56 px height, 18 px radius, raised edge and soft shadow. Its dark label passes the existing contrast check at 4.67:1, and the button styling is centralized in the V2 design tokens.

- Welcome and real login/registration entry, Learn, Memory Academy, Review, Progress, Profile, Explore Courses, Learning Path, Monthly Calendar, and recall statistics.
- Welcome opens a guest starter with learner, goal and level choices. V2 ships the first lessons and artwork from the checked-in starter edition, including distinct English lessons for all three levels. The starter offers discovery, listening, speaking, word play, room placement and recall. Speaking can record and replay audio on the device. Choosing to save passes the arrangement through authentication for confirmation and private Palace creation. Choosing custom words opens the existing import after authentication.
- The public course overview, lesson preview, study-card discovery, and completed lesson use V2 layouts. Course units and lesson status come from the Education catalog and guided progress. Discovery uses vocabulary illustrations from the reference where the word matches and the existing diagram renderer for subject content. The existing player grades and saves the questions.
- The public lesson preview uses the same publication check as the signed-in word games. A matching starter lesson shows its real game count and room before starting. Resumed and completed lessons link back to their graded practice and show the action available for that state.
- After a signed-in starter room round, the graded completion page shows the round's word and recall counts alongside the saved quiz result and account XP. A confirmed Palace save adds a link to the specific room and memory. An assessment-start error leaves the room result and its save confirmation in place for retry. This handoff is scoped to the current account, session and assessment version and lasts in the running app. An app restart shows the persisted Education result, and the saved memory remains available in Memory Rooms.
- My Own Words imports, previews, edits, and saves private word lists as mini-lessons of up to ten words. Learners can choose a room, open the existing room creator, or save without selecting a room. Single-language word units use the V2 discovery cards, listening, speaking and spelling where applicable. Picture and meaning prompts use available artwork and distinct saved meanings. Learners with a selected room see its actual landmarks before opening the Palace composer. Every unit can still continue to the existing assessment or next unit. The selected room is remembered with recent learning activity on this device. Saved Palace associations remain private and are available from Memory Rooms. `expo-document-picker` is limited to V2 for user-selected CSV/TXT. Existing Expo FileSystem reads native files and the browser supplies the web `File`.
- Existing server-owned practice selection, idempotent submission, XP, and scheduling. Review has an entry for due rounds and server-marked relearning. Palace and Number Peg share the V2 recall header and completion layout. The Number Peg player uses a numeric cue, typed answers, and the three saved-story hint levels.
- Existing profile edits, preferences, inbox, companion and assignments are accessible through the V2 workspace. Child Profiles, Parent Dashboard and Child Progress use the server's verified family links and assignment reports. A parent can request an existing learner link with a MemoPal account ID. Learner consent and administrator verification are required before a report opens. Family query data stays out of the persisted client cache.
- Settings follows the reference's Privacy, Account, Accessibility and Help & About entries. Learning Preferences opens the established course recommendations and daily practice goal, and saves feedback sound and reduced motion. Notification preferences provide native review scheduling and a daily encouragement time via the existing scheduler. The Web page saves the time and links to the real inbox. Clearing guest progress requires confirmation and removes only a pending guest lesson.
- Memory Rooms has a gallery of saved rooms and published templates. The room detail shows actual landmarks, linked memories, and an interactive walkthrough. It opens the signed-in recall player and can update individual associations. Room creation previews a published template and saves through the existing Palace API when the account has permission. The three-step photo editor shares the V2 room header and controls, supports local drafts, and saves editable landmark positions against the same photo proportions used in Room Detail and Recall.
- Palace recall and Daily Review use the new full-room cue, answer grid, inline feedback, and Momo result. The answer grid draws from the learner's own memory set. Typed answers remain available and are used for spelling or where viable choices are unavailable. The review result uses server XP, the next review date, and the stage intervals for the reviewed items.
- My Vocabulary brings together saved memory answers, ready personal word lists, and published vocabulary cards from public-course objectives with recorded practice. A row can show several meanings and sources. Search covers the word, meaning and source. Strong uses the server's remaining recall stages, and Favorites stores identifiers for the current account on this device. Row audio plays a saved pronunciation or uses existing text to speech.
- Memory Techniques has seven distinct guides and actions. The Palace tutorial uses a published room preview and opens the learner's latest linked room or the room gallery. The other guides open the relevant composer, word import, Number Peg or Review.
- Guest recall, saved Palace recall and completed public lessons open a share-card preview. The card contains aggregate results, the existing Momo and the API Palace image. The Web export draws a 1080 × 1350 PNG. Native capture uses the existing share sheet or Android's folder picker.
- Progress opens a two-column achievement gallery with the reference badge shape. The server's milestone catalog and earned dates drive the cards. Details show the matching account counter when available. Reward History presents awarded badges and the most recent 30 days of server XP events, with separate filters. More detailed account progress remains accessible from the gallery.

The guest starter and save screens are under `apps/mobile-v2/src/features/onboarding/`. The course slice is implemented in `EducationPublicCourseScreen.tsx`, `MemoCourseContent.tsx`, and `MemoLessonDiscovery.tsx`. `EducationGuidedLearningPlayer.tsx` and `EducationGuidedLearningSummary.tsx` handle the saved result and the return to the updated Learning Path. All course files are under `apps/mobile-v2/src/features/education/`.

## Backend and data

V2 uses the existing API. The branch's account-scoped practice activity read supplies the calendar. The Education vocabulary endpoint reads published cards from practiced objectives. Palace bootstrap retains the canonical guest Palace scene and its existing artwork; it does not seed a duplicate V2 room. The worktree adds no database migration. The legacy prototype and its Admin catalog editor still use the Journey endpoints on compatible hosts. See the [backend change audit](BACKEND-CHANGE-AUDIT.md) for retirement checks and the [delivery report](DELIVERY-REPORT.md) for the worktree inventory and acceptance status.

## Verification

- `npm run check:mobile-v2` passed typechecking, lint, and all 233 tests after the design-token and Number Peg cleanup, including guest curriculum references, vocabulary filtering, share-card privacy, room preferences, and the account counters used for milestone progress.
- `dotnet build MemoPal.slnx` passed using an isolated artifacts directory. All 358 .NET unit tests passed. With isolated local PostgreSQL enabled, the integration suite passed all 161 tests with zero skips, including starter seeding and compatibility. The solution build reported existing package-audit and analyzer warnings.
- V2 Expo configuration reported Android and iOS ID `com.memopal.v2`, URL scheme `memopal-v2`, and no EAS project association. Android prebuild and `assembleDebug` passed.
- Expo's production web export passed. Chromium at 390 × 844 registered a disposable account against the local PostgreSQL-backed API, opened all five tabs and the calendar, browsed the catalog, pasted a word list, saved it, reloaded it in the collection, and opened its mini-lesson.
- A second browser run opened a published math course, viewed its lesson preview, read all three study cards, and submitted the single-choice, matching, and numeric questions. The third response confirmed completion. The V2 result showed three solved and three first-try answers. Its recommendation action opened the Learning Path with the finished lesson marked Complete and the next lesson marked Ready to learn.
- Chromium opened the published guest catalog without an access token, finished the ten-word English starter, retried a missed listening question, recorded and replayed with a simulated microphone, placed every word, and finished recall 5/5. After local registration, the Memory Sets API returned a private memory containing all ten words and Palace bindings. Repeating the save returned the same memory ID. A separate Malay starter verified the four published words and the registration return to the real word-import screen.
- After the bundled-content cutover, Chromium completed the English beginner lesson with backend requests blocked. It recorded and replayed with a simulated microphone, placed all ten words and recalled 5/5. After registration against a fresh local PostgreSQL API with no Journey publication, the Palace and Memory Sets APIs saved ten private bindings against the V2 starter template. A repeat save returned the same memory ID. Malay still reached word import after authentication. Browser requests never used a Journey route.
- A missed recall seeded through the local API appeared in Weak Words. Chromium launched the Palace recall, answered correctly, verified one first-attempt correct result in the persisted batch response, and returned to Review.
- Chromium completed Daily Review against an isolated local PostgreSQL API. Only the two server-due items entered the round. The third saved word appeared as a distractor but did not enter the queue. The round used both a choice and typed answer, revisited the missed item, and saved two correct answers with one correct on the first try. When the first response was lost after commit, retry reused the same attempt ID and returned the same result. The screen showed the server's interval strip and next date. Sharing copied only the aggregate score. A separate Weak Words run covered the typed-only fallback. Expo Web and Android exports passed.
- On the Android 16 development client, Daily Review opened an isolated PostgreSQL fixture with two due words and one future word in the same room. The future word could appear as a distractor. A wrong choice, a typed answer and a reinforcement visit yielded 1/2 on the first try and 2/2 overall. The saved attempt contained exactly the two due item IDs. The displayed next date matched the API, and Back to Review showed the empty due queue. The shared recall header uses dark status-bar indicators when focused. A second emulator round confirmed the corrected contrast and saved the remaining fixture word.
- Chromium verified Number Peg standalone and daily recall, including staged hints, masked story text, session recovery, due filtering, reinforcement, server totals, aggregate sharing, and an idempotent retry after the server committed. A Palace replay verified the shared result component after the change. Android emulator verification covered sign-in, keyboard entry, answering, advancing, and a saved 2/2 result with the next review date.
- Chromium verified photo room creation and editing against the isolated PostgreSQL API. A photo and dragged landmarks survived a page reload in the draft. A lost create response reused the saved room and uploaded the photo once. The room reopened with the saved photo and supported renaming and removing landmarks. The Android emulator selected and cropped a fixture through the system picker, placed and dragged a landmark, and saved the image and updated landmark coordinates in PostgreSQL.
- Chromium compared the connected learning path with Figma at 390 × 844 and verified the path at 320 pixels. A published course opened its path and numbered previews, and Back returned to the path. Single choice, matching and numeric entry reached a saved 3/3 lesson result. The path then showed the completed node and the new server recommendation. Opening the path without a course parameter recovered the active course from server progress or prompted a new account to choose a course. An unavailable course showed a retry action.
- The packaged curriculum now seeds seven Education courses with thirteen guided lessons, 63 published study cards, and 34 meaning and spelling questions. With an empty Journey publication, Chromium discovered all seven courses, opened Everyday English, studied ten cards, saved 3/3, saw the next lesson recommendation and opened the imported words in My Vocabulary. The browser recorded zero Journey requests during the flow. The PostgreSQL test verifies concurrent seeding and authored lesson order.
- The thirteen packaged lessons use the same V2 listening, speaking, letter-tile, picture and meaning activities for signed-in study. The current assessment version and study cards must match the packaged edition. Chromium completed the games, including incorrect listening feedback and retry, text-to-speech invocation, recording and playback with its test microphone, and then saved 3/3 using Education. The browser verified that a single graded session starts after the games and that no Journey requests were made. Native media interaction for signed-in lessons remains to be checked.
- Packaged signed-in lessons now share the guest room intro, placement, recall and result. Chromium placed ten words at distinct hotspots, replayed a 4/5 recall to 5/5, and saved one private memory after recovering a deliberately lost response. The database-backed read returned all ten bindings. Continuing opened the existing Education assessment and saved 3/3.
- Chromium imported eleven custom words into two private mini-lessons, reloaded the list, completed all five word games and opened the selected room's preview. Palace saved ten unique bindings with the original meanings and returned the same memory after a simulated lost response. A separate CSV import completed games without a room and opened the existing graded practice session.
- Fresh V2-only deployments can omit the nine legacy Journey endpoints. PostgreSQL verified the read-only inventory for both a fresh database and one with active publication, checkpoint, legacy attempt and Palace bindings. The disabled host returned 404 on all nine routes and continued serving the original room artwork, private memory and native Education endpoints. The enabled host read the same publication and checkpoint from the same database.
- Live host recheck on 2026-11-29: UAT health returned 200; `/v1/journey/catalog`, `/v1/journey/progress`, `/v1/journey/checkpoint`, `/admin/journey/catalog`, `/users/learning-settings`, and `/v1/users/learning-settings` returned 404; unauthenticated `/v1/education/courses` returned 401. The canonical Cozy Living Room WebP returned 404, while `/assets/palace-scenes/03-living-room-core.png` returned 200. These route results show Journey actions are absent on this host, but do not prove publication, checkpoint, saved-reference, or client inventories; the canonical V2 artwork is also not deployed, so UAT is not ready for V2 guest Palace flows. Production returned 502 for health and all probed paths, so production state could not be inspected. The local Docker daemon is unavailable and the configured API database is non-loopback; deployment database and active-client evidence remain pending.
- V2 has a dedicated CI workflow for type checks, lint, tests, packaged catalog comparison and Expo exports for all three platforms. Store signing and distribution are pending.
- Chromium compared My Vocabulary and the Memory Techniques list and Palace tutorial with Figma at 390 × 844. A disposable account progressed from an empty vocabulary to words from both real APIs. Browser checks covered merged sources, bilingual meaning search, Strong and Learning, a recorded audio response, the speech fallback call, and favorite persistence and removal across reload. The seven technique details opened, and links to a room, Number Pegs, word import and Review were exercised.
- Chromium answered a published English lesson against PostgreSQL and verified its objective cards in My Vocabulary, including the Load More Sources action across two server pages. Starting a lesson alone left the list empty. An untouched objective and a second account contributed no words. A favorite survived merging the same word from a private memory and reloading, and the course vocabulary response stayed out of persistent browser storage. Endpoint tests cover pagination, permission, classic practice history and removal after unpublishing.
- Chromium opened achievement previews after an anonymous ten-word starter, a saved Weak Words recall, and a completed public math lesson. Guest and saved recall downloaded PNGs and returned to their respective result views. The saved recall export was checked against the 390 × 844 Figma comparison and verified as 1080 × 1350. The clipboard fallback showed the server's first-try count and attempt XP. The guest card showed actual recall and omitted XP. Web and Android Expo exports passed. The Android release preview also opened the native guest image share sheet, saved a 1080 × 1350 PNG through the folder picker, and returned to the guest result. iOS sharing remains unverified.
- Chromium compared word-list organization, the room picker and the saved summary with Figma at 390 × 844. Eleven pasted words were saved in two units with all words in order. After reopening the saved course, the first unit opened the selected Cozy Living Room and saved ten distinct landmark bindings and meanings in a private memory. Losing the response after commit and retrying returned the same memory. A separate CSV import kept its draft when returning from the room creator and reached the ordinary lesson after saving without a room. Expo Web, Android, and iOS exports passed. Saving a newly created room from this picker remains unverified on a device.
- On the Android 16 development client, My Own Words opened the system photo picker, cropped a fixture and recognised three word–meaning pairs on-device. Canceling with Android Back returned to the source menu. Accepting the recognised text returned to the V2 importer, where an edited meaning was saved in a private three-card mini-lesson without a room. Reopening the course and its study card showed the edited meaning. The emulator also exercised camera permission denial and retry, canceling the system camera, capturing and cropping a photo, and returning to the scan review. The emulator scene yielded no clear words, so the app kept the empty scan in review. Retaking reopened the camera and canceling preserved the first scan for review. Recognition from a physical camera and iOS OCR remain unverified.
- The Android 16 system document picker accepted native TXT and CSV files from Downloads. The CSV uses Android's `text/comma-separated-values` MIME type. Reopened private mini-lessons preserved tab-separated meanings in TXT and a quoted comma and a Chinese meaning in CSV with a UTF-8 BOM. Canceling the picker returned to the source menu, and a file one byte over 256 KiB showed the size error there. iOS document selection remains unverified.
- Chromium compared all three family screens with Figma at 390 × 844 against an isolated PostgreSQL-backed API. A guardian submitted and canceled requests, a learner confirmed in Assignments, and the existing admin endpoint verified two links. The dashboard switched between the learners. Child Progress hid a submitted score until its publication and showed the published score afterward. A direct URL for an unlinked learner made no report request, and a revoked link no longer opened the report. The browser cache excluded family data. The existing assignment and family API integration test passed. Native family interactions remain unverified.
- Chromium compared all three settings screens with the reference at 390 × 844. A local account opened the privacy policy, support and account tools and fetched its authenticated inbox. Feedback sound, reduced motion, the daily practice goal and notification time persisted. An invalid notification time was blocked. Holding a settings row after enabling reduced motion left it at the same scale. Web, iOS and Android Expo exports passed. No device was connected for permission, time-picker gesture or scheduled-delivery verification.
- Chromium compared the badge gallery with Figma at 390 × 844. A disposable account showed a locked First recall badge and 0/1 progress. A real recall submission earned XP and unlocked the badge on the server. The gallery put it first and preserved the earned state after reload. Reward History showed the award and the matching XP event and filtered them independently. Web, iOS and Android Expo exports passed. The native badge sheet and history remain unverified on a device.
- Chromium at 390 × 844 compared the three Palace screens with Figma. Against an isolated local PostgreSQL API, the free account could preview a template and saw its plan limit. An eligible test account created a room with 12 landmarks and the same request returned the same room ID on retry. The room walkthrough opened two saved cards. An association edit preserved both item IDs and the other association. The subsequent room recall saved two first-attempt correct answers. Expo Web and Android exports passed. This slice has not been exercised in the native device UI.
- The production Web export was used to compare the refreshed vocabulary lesson preview with Figma at 390 × 844 and check the art layout at 320 × 740. Chromium verified previews for a new starter lesson, the same lesson after completion, and a separate ordinary course. The new starter ran through word games, Palace save retry, and the persisted 3/3 graded result.
- A signed release-mode Android preview with the bundled JS and 25 native libraries for each of ARM64 and x86-64 installed as `com.memopal.v2` alongside `com.memopal.app` and the earlier Journey app. In airplane mode, the x86-64 emulator completed the bundled Memory Skills starter through discovery, listening correction, speaking and playback, spelling, meaning, three distinct landmark placements, and 3/3 recall. The emulator also verified that the offline banner clears the system status bar and the speaking card shows one word when artwork is unavailable. The manual Android UAT workflow uses the preview certificate for internal distribution. ARM64 and iOS device verification remain pending.
- Signed-in V2 on the Android emulator completed Picture and Recall against the isolated PostgreSQL-backed API. Android Back moves to the previous game or room introduction and retains previously placed words. The learner saved one private Palace memory with three distinct bindings, then completed the official Education assessment with 3/3 and reopened the saved room. A second learner received HTTP 404 for that memory. Android verified the signed-in flow on the development client through the local API.
- The separate iOS Simulator workflow uses the V2 bundle and URL identifiers and verifies the embedded JS bundle before installing and launching the simulator app. Local Expo introspection verified native identifiers, the optional Google callback and camera, photo and microphone purpose strings. Xcode build and simulator execution remain pending on macOS.
- On the Android 16 x86-64 emulator, the V2 development client completed Picture and Recall with three saved landmarks, 3/3 recall and a persisted 3/3 quiz. Android Back initially stayed on the room and course catalog. With predictive back enabled in the V2 manifest, a fresh run opened the saved room from the completion page and used the system Back key to restore that result. The edge gesture also returned from the room to the gallery, and the catalog returned to Learn. Light Memo page headers now use dark system indicators. Bundled room images resolve through the same base URL as the API, including when the development client uses the default URL.
- The signed local release preview `memopal-v2-android-preview-r3.apk` embeds the UAT bundle and the current predictive-back setting. APK verification found 25 native libraries for each of ARM64 and x86-64. The x86-64 emulator installed it over V2 alongside V1, started with airplane mode enabled and Wi-Fi and mobile data disabled, and completed the bundled Memory Skills starter through 3/3 recall. It exercised Back within listening, wrong-answer correction, recording and playback, spelling, and three distinct landmarks. Physical ARM64 and the deployed sign-in and save flow remain unverified.
- On the Android 16 development client, a guest completed Picture and Recall with 3/3 and registered through Save My Memory. The confirmation page retained the three placements. Before explicit confirmation the new account had zero memories. Saving created one private memory in Cozy Living Room with the intended Armchair, Bookshelf and Window bindings. The API returned 404 to a second account. After restarting the app, the owner reopened the room and all three words. Explicit sign-out now returns to Welcome, and Android started a new guest lesson immediately from that page.
- The repository-wide `npm run check` passed both mobile workspaces, Admin, and the deployment comparison tests, including all 74 Admin tests.
- On the Android 16 emulator at 320 dp and 160% system text, Learn stacked its four cards and the five bottom-tab labels fit on one line. The course catalog, My Own Words, and Review opened. A typed daily recall saved a 1/1 result and refreshed the due queue to zero. At the restored default font and display size, the learning cards appeared side by side. iOS text scaling and screen-reader navigation remain unverified.
- Explore Courses now follows the Figma catalog's featured gradient, selected filter, progress percentage, and subject colors. On Android 16, the local Education API supplied Everyday English and its 0% progress. Selecting Chinese opened Chinese Essentials, and a search with no matches showed the empty state. Course cards switched from two columns to one at 320 dp and 160% system text, with the progress percentage still visible.
- Lesson previews opened from the course overview now have their own navigation entry. Android 16 verified that the system Back key and header Back both returned from Everyday Words to the expanded course unit. Opening At Home from Learning Path started Discovery, and Back returned through the preview and Learning Path to the same scrolled course overview. At 320 dp and 160% system text, the course heading fit below the toolbar, the progress tile reflowed beneath the other statistics, and the preview exposed Start Lesson. The restored default layout used three statistic columns with the actions alongside the heading. iOS back gestures remain unverified for this change.
- A production web export connected to the local PostgreSQL-backed API verified Chromium Back and Forward through the course overview and Learning Path. After Forward reopened a preview, header Back returned to the same overview entry and retained its expanded unit. Changing the unit replaced the current entry. Direct preview links and legacy query-string links opened the correct lesson. A direct link also returned to its expanded course when the browser Navigation API was disabled in the test. Android verified both preview entry points after the route change.
- Android 16 imported a three-word CSV through the system picker, returned from edit to the populated input, and returned from room selection to lesson organization. After saving the private mini-lesson, it completed Discovery, listening with wrong-answer retry, speaking with native recording and playback, spelling, picture match, and meaning match. The selected Cozy Living Room opened the placement flow. System Back returned from placement to room selection and preserved an edited association. After saving and restarting the app, the room reopened the three saved bindings and walked through each association. Chromium verified that the import header Back retains text and that browser Back exits from the source menu. iOS navigation and media remain unverified.
- Android 16 verified notification permission denial with feedback and no scheduled alarms. Granting permission registered the daily reminder and three future reviews. The native picker now supports each minute and exposes individually labeled adjustable hour and minute controls. Saving 13:08 kept both switches and the exact minute after a cold start, with the alarm restored. The system posted the daily reminder while MemoPal was in the background, and tapping it opened Learn. Turning both switches off removed all MemoPal alarms. The Android test restored the fixture's original time and permission. iOS reminders remain unverified.
- With TalkBack active on Android 16, platform accessibility actions increased and decreased both time wheels. Opening focused the picker heading and excluded the dimmed settings and backdrop from accessibility navigation. Cancel and Save Time both restored focus to Preferred Time with the correct value. With TalkBack off, touch controls worked and Android Back dismissed the open picker. The emulator's previous accessibility settings were restored. This test covered the reminder picker. VoiceOver and other screen-reader flows remain unverified.
- The minified standalone Android build initially failed to schedule review reminders with a `JSONObject` serialization error. V2's Expo configuration now preserves `NotificationContent` serialization methods during code shrinking. A corrected signed release build with both native ABIs connected to the local PostgreSQL-backed API. Android delivered the scheduled review while the app was closed. With the app process absent before the tap, the notification opened the correct due item and the learner saved a 1/1 recall. The server rescheduled that item, and a later ordinary cold launch opened Learn without replaying the handled notification. The emulator's notification settings were restored. The test ran on x86-64. iOS and physical ARM64 notification delivery remain unverified.
- The guest completion screen now uses the reference gradient, larger celebration heading, result strip, and sixteen animated confetti pieces with the existing Momo. Chromium ran the ten-word English lesson with API calls blocked. On the Android 16 x86-64 development client at 320 dp, all ten placement markers were selectable, including Armchair and Cushion. Both platforms preserved the initial 4/5, continued at question 6, displayed 9/10 in the share preview, and started a fresh ten-question round on retry. The three-word Memory Skills round showed 3/3 without confetti or a continuation action when system reduced motion was enabled on each platform. Android screenshots confirmed the motion difference, and the original emulator display and motion settings were restored. Web and Android exports passed.
- Signed-in published starter lessons now open the first word game from the last Discovery card. The card follows the reference illustration panel, uppercase word, and mint Listen control. The course loads the device's saved card position before opening Discovery. Chromium at 390 × 844 and 320 × 740 verified the direct transition, previous-card navigation, and reload recovery at card ten. It completed the games, saved ten Palace bindings after a lost response, and persisted a 3/3 Education quiz. The private word-list import, room recovery, word games and save also passed. The Android 16 x86-64 development client verified the transition and cold-start recovery at 320 dp. One System Back attempt after audio playback returned to the preview. Subsequent runs with and without audio returned to the final Discovery card. Web and Android exports and `npm run check` passed.
- Review now uses the reference's gold hero and four summary tiles. Needs Practice counts server-scheduled items in relearning. Recently Recalled counts scheduled items whose latest recall succeeded within seven days. Weak Words opens a dedicated route and reads the actual words, clues, and optional saved audio for the selected memory. Chromium checked the empty state, 1 due, 3 upcoming, 2 in relearning and 3 recently recalled across two memories. It opened the correct weak group, played a word, recovered from an upcoming-query failure, and saved a 1/1 due review. On return the due count was zero and the upcoming count was four. The Android 16 x86-64 development client displayed the four metrics at 320 dp for an empty account and used System Back to return from Weak Words. Web and Android exports passed.
- Learning Calendar and Detailed Statistics have their own Progress routes. The calendar distinguishes completed lessons, scheduled reviews and ordinary practice on local dates. The statistics page shows actual first-attempt recall and seven days of scheduled review counts. Chromium verified a day with one lesson and one review, a separate practice date, 50% recall, empty and retry states, browser Back, and 44-pixel date controls at a 320-pixel viewport. Android 16 x86-64 verified month and date controls, 44 dp date targets, both screens at 320 dp and 160% text, and System Back to Progress. The activity API now accepts `includeLessons=true` and classifies reviews from their saved due state. Endpoint tests verified incomplete lessons and other learners' activity are excluded and older requests keep their practice-attempt collection. Web and Android exports, 510 workspace tests, and the 358 unit and 161 integration tests passed.
- Profile now uses the reference gradient identity card and a separate editor with an avatar preview. The editor saves the photo and display name through the existing Auth endpoints, keeps the account email read-only, and opens the existing learning preferences for study-stage choices. Chromium verified blank-name validation, preview and discard, a failed profile save that reused the completed upload on retry, unchanged email, the saved image after reload, and a second photo through the companion closet. Android 16 x86-64 verified native selection and crop, a saved name and photo after cold start, and System Back at 320 dp and 160% text. The profile edit reuses authenticated-user state and updates the signed-in profile immediately after saving.

## 2026-11-28 guest starter browser check

- At 390 × 844, Chromium selected Adult → Chinese → Just starting and opened the four-word lesson. All four discovery cards (苹果, 猫, 书, 星星) were advanced in sequence. The four-item Listen stage accepted all four answers and displayed “You got it!” each time. Next advanced to the first of three Speak prompts for 苹果. DevTools showed zero console errors after decorative SVGs switched from the unsupported `accessible={false}` prop to `aria-hidden`; six existing web/platform and deprecation warnings remained.
- This run verifies discovery and Listen plus the transition into Speak, not the rest of the lesson. Save/reopen and a fresh side-by-side Figma comparison remain unverified.

## 2026-11-29 Palace theme cleanup

- Migrated the room detail landmark strip, selection border, association surface, and edit field to active light/dark theme roles. Association-save feedback now uses the semantic success color. The technique guide now uses semantic theme roles for its technique accents, preview, and step cards. The `check:mobile-v2` gate passed (typecheck, Expo lint, and 252 tests).
- Migrated the Education Learning Path nodes, connector, recommended lesson accent, and text colors to active light/dark theme roles.
- Migrated family assignment report cards to active theme surfaces and readable semantic text colors.
- Migrated family profiles and progress screens to active theme colors for privacy, request entry, and navigation actions; guardian request cards already used the shared education theme.

## 2026-11-29 Palace composer request mapping

- Moved Memory Set request shaping for Palace authoring into `palaceMemorySetRequest.ts`, keeping private visibility, item positions and hints, version metadata, and locus associations in one typed feature utility. Added a focused payload test alongside the existing Palace authoring tests. The V2 gate passed with 253 tests.
- Moved Palace composer keyboard tracking, focused-input scrolling, and input refs into `usePalaceComposerKeyboard`; the screen retains step-specific scroll reset and layout composition. Typecheck, lint, and all 253 V2 tests pass. Native keyboard behavior still needs the device QA listed below.

## 2026-11-29 Welcome responsive fidelity

- Side-by-side Chromium captures at 390 × 844 exposed a small title-size mismatch. V2 now follows the source's responsive `clamp(34px, 10vw, 43px)` font size, 1.08 line height, −0.035em tracking, 11 px action gap, and 17 px page gutter below 370 px. At 390 px, title top is within 2 px and the two action bounds match the reference; at 320 px, both titles remain two lines. Added responsive token tests; `check:mobile-v2` passed with 255 tests. The Android debug build succeeded. The existing emulator initially had only 82 MB free. A later isolated emulator launch failed; diagnostics showed its `-wipe-data` attempt targeted the selected AVD's writable image, and that image is now absent. Whether the earlier emulator state survived is unverified. Device work is paused pending user-side emulator recovery; no further emulator commands were run.

## 2026-11-29 repository validation

- `dotnet build MemoPal.slnx` first failed because the running Visual Studio `MemoPal.Api` process held output DLLs open. Re-running with an isolated temporary `BaseOutputPath` succeeded with 0 errors (37 warnings, including existing package vulnerability and analyzer warnings). API unit tests passed: 358/358. API integration tests passed: 155/162, with 7 PostgreSQL-dependent tests skipped because `MEMOPAL_CREDIT_TEST_CONNECTION` was unset.
- The latest V1/V2 client gates passed (200 and 258 tests). Admin build and lint passed; the first full Admin run had two 5-second timeouts under load, both affected files passed in isolation, and the complete Admin suite passed on rerun with four workers and a 15-second timeout (74 tests). `npm run test:deploy` passed all 5 tests. Existing warnings include six V1 lint warnings, the Admin large-chunk advisory, and NuGet vulnerability/analyzer warnings.
- The 13 Education lessons and 14 bundled lessons remain an intentional boundary: `memory-methods` is guest onboarding only, and the signed-in course begins at `memory-intro`.

## 2026-11-29 Number Peg composer maintainability

- Extracted draft loading, schema validation, restoration, autosave, and onboarding memory ID recovery from `NumberPegComposerScreen` into the feature hook `useNumberPegComposerDraft`. The screen dropped from 671 to 616 lines and retains route orchestration, validation, mutations, and presentation. `npm run check:mobile-v2` passed typecheck, lint, and 255 tests after the extraction. Continue the code-quality review across remaining large composer and session screens.

## 2026-11-29 Palace composer scene picker

- Extracted the room search, capacity-aware scene cards, loading state, empty state, and refresh action from `PalaceMemoryComposerScreen` into `PalaceComposerScenePicker`. The screen retains filtering, required-room selection, associations, and save behavior. The picker uses the existing themed tokens and preserves the predefined-lesson lock while its required room is loading. `npm run check:mobile-v2` passed typecheck, lint, and 255 tests.
- The follow-up full `npm run check` also passed on this state: V1 200, V2 255, Admin 74 across 24 files, and deployment 4. The Palace memory composer is now 609 lines (down from 674).
- Extracted the photo canvas, empty state, draggable markers, and canvas layout handling from `CustomPalaceEditorScreen` into `CustomPalaceLocusCanvas`. The editor retains locus state, coordinate conversion, selection, and save behavior. The screen dropped from 750 to 718 lines. After this change, `npm run check:mobile-v2` passed typecheck, lint, and 255 tests; the full repository gate was run before this final component extraction.

## Remaining

1. Finish guest starter visual fidelity. English beginner has ten words and the other levels have separate lessons. Chinese, Malay and Memory Skills use their actual word counts and activities. Guest recall scores stay in the trial. Account progress and scheduling come from the ordinary signed-in practice flow.
2. Finish course and lesson visual parity. Family progress is limited to assignment data supplied by the existing verified report contract.
3. Complete platform-level QA, including recognition from a physical camera and iOS OCR, remaining signed-in mutations, iOS custom word games and Palace placement, permissions, screen reader navigation, and motion on native devices.
4. Complete the Journey cutover. The live localhost publication still has 5 courses/9 lessons and 7 changed word-image fields; the two removed course IDs now exist in Education as seeded public courses (2 objectives and 2 public assessments each). The read-only local database inventory found 7 legacy template scenes with `/assets/journey/` media; 2 scenes back 19 saved plans and 79 bindings, while 5 have no saved plans or bindings. Four learning-settings rows remain, plus one empty checkpoint row. Preserve those saved-room references and media until a verified replacement mapping and active-client/Admin audit exist. Production remains unreachable.
5. Continue the mobile-v2 code-quality review on the remaining high-complexity screens, especially Palace authoring/composer and session screens. Number Peg draft loading, request shaping, generation, and session-restore decisions now have feature-local owners; fresh route sessions clear prior interaction state. Direct hook-level route-race and Palace answer-race coverage remain open.

The [gap analysis](IMPLEMENTATION-GAP-ANALYSIS.md) records screen-level decisions. The [visual checklist](VISUAL-REGRESSION-CHECKLIST.md) tracks actual comparisons and pending visual verification.

## 2026-11-29 guest Memory Skills intro parity

- Compared the V2 guest starter and Figma prototype at 390 × 844. Added the reference check-ring artwork and word colors for the ten Memory Skills cards, restored the “About 7 minutes” note, matched the fish size and card positions, and aligned intro-only footer spacing. A screenshot recheck confirmed all orbit cards remain inside the viewport and the footer note sits above the bottom inset.
- `npm run check:mobile-v2` passes with 255 tests. Lint reports one existing unused `appRadii` warning in `apps/mobile-v2/src/features/education/screens/CourseLessonScreen.tsx`; zero lint errors. Other platform/API/UAT gaps remain listed above.

## 2026-11-29 mobile-v2 codebase audit and Palace recovery

- Recorded the initial V2 structure, current high-complexity screens, Progress route consolidation, and design-token consumers in [the codebase audit](MOBILE-V2-CODEBASE-AUDIT.md). `/progress` now matches the Progress tab; calendar and statistics retain activity reporting, achievements remain on the badge gallery, and result sharing remains on result flows.
- Palace session recovery now validates parsed persisted data before restoration and clears malformed snapshots. Added focused regression coverage for invalid values and optional legacy fields. Removed the unused `appRadii` import reported by lint.
- `npm run check:mobile-v2` passed typecheck, lint with no ESLint warnings, and all 257 tests. Screen decomposition, route consolidation, visual comparisons, remaining platform QA, and Journey publication/UAT review remain open.
- The follow-up repository gate `npm run check` completed through every workspace: V1 200 tests, V2 257 tests, Admin build plus 74 tests across 24 files, and deployment comparison 4 tests. No test failures were reported. Existing V1 lint produced six warnings; the Admin build retained its large-chunk advisory.

## 2026-11-29 Palace session lifecycle extraction

- Extracted Palace session hydration, restore decisions, autosave, restoration notice timing, and fresh recall initialization into `features/palace-scenes/hooks/usePalaceMemorySessionState.ts` and `utils/resolvePalaceSessionRestore.ts`. `PalaceMemorySessionScreen.tsx` dropped from 705 to 536 lines. The screen retains scene composition, answer checking, reinforcement ordering, haptics/sounds, and practice-attempt orchestration.
- Added resolver tests for saved recall position/order and response restoration, legacy browse-to-walk mapping, guided recall entry, stale memory versions, and invalid queue positions. `npm run check:mobile-v2` passed typecheck, lint, and 261 tests. Hook-level route-switch race testing and native Palace resume behavior remain open.

## 2026-11-29 Palace hinted-recall correction

- Fixed a recall-policy mismatch: Palace answer continuation had told the shared reinforcement queue that no hint was used, even when the saved response contained hint usage. Palace now derives the revisit decision from the persisted response, preserving the behavior after a saved session resumes. A correct hinted answer gets one additional recall; an unhinted correct answer does not.
- Added regression coverage alongside the Palace restore tests. `npm run check:mobile-v2` passed typecheck, lint, and all 262 tests.

## 2026-11-29 Number Peg fresh-session reset

- Fixed route reuse leaking prior session interaction state into a fresh Number Peg session. Missing, stale, restart, and browse-only restores now reset progress, answer/feedback, hint count, responses, attempt identity/timing, and pending mutation state before exposing the new session. Valid snapshots also clear transient completion/payload state and reset answer-advance guards.
- `npm run check:mobile-v2` passed typecheck, lint, and all 262 tests. No declared React Native hook-rendering test dependency is available, so direct hook-level route-race coverage remains open. Native resume, visual QA, and broader redesign/UAT work remain pending.

## 2026-11-29 Progress route consolidation

- Profile's “Your Progress” and “Learning history and reports” destinations, plus the badge gallery's “Detailed Learning Progress” action, now render the same `MemoProgressScreen` as the Progress tab. This aligns route behavior with Figma and removes the second cloned progress layout.
- Removed the unreferenced legacy progress screen and its exclusive level header, weekly footprint card, progress share button/message utility, and milestone progress utility. Learning Calendar and Detailed Statistics continue to provide activity detail; badge gallery and result sharing retain their dedicated flows. Kept tests for the active milestone display and calendar utilities while removing tests for retired-only helpers.
- `npm run check:mobile-v2` passed typecheck and lint, with all 258 tests passing. Native deep-link behavior and visual comparison remain part of the final route QA.

## 2026-11-29 progress and curriculum parity follow-up

- The deployment publication comparison now recognizes `memory-methods` as the one guest-onboarding-only lesson excluded from signed-in Education outline parity. Other unclassified course-outline differences still report as drift. The implementation and backend audit now explain why the local curriculum has 14 lessons while the published Education catalog has 13.
- The follow-up `npm run check` passed: V1 200 tests; V2 typecheck, lint, and 258 tests; Admin build/lint and 74 tests across 24 files; deployment comparison 5 tests. V1 lint retains six warnings and the Admin bundle retains its size advisory. Native route QA, visual regression, platform checks, and deployment/UAT inventory remain open.

## 2026-11-29 Palace editor keyboard reuse

- Extracted scene hydration, signed-in draft recovery/autosave, and stable create identity into `useCustomPalaceEditorState`. The screen now composes this feature state with upload/save orchestration and presentation.
- Extracted shared Palace keyboard focus, inset tracking, and focused-input scrolling into `usePalaceKeyboardFocus`. The custom editor and memory composer share the behavior while the composer retains its title and item refs.
- `CustomPalaceEditorScreen.tsx` dropped from 718 to 605 lines. `npm run check:mobile-v2` passed typecheck, lint, and all 258 tests with no ESLint warnings. The post-refactor `npm run check` also passed: V1 200, V2 258, Admin 74 across 24 files, and deployment comparison 5. V1 lint retains six warnings and the Admin build retains its large-chunk advisory. Native keyboard and photo editor interactions still need device verification.

## 2026-11-29 OCR scan session extraction

- Moved photo permissions/picker, OCR execution and error mapping, quick-versus-item review synchronization, editable item operations, and review-item collection into `useMemoryPhotoScan`. `ScanMemoryScreen` keeps source-draft merging, destination routing, and page presentation.
- The screen dropped from 712 to 571 lines. `npm run check:mobile-v2` passed typecheck, lint, and all 258 tests. Native camera/OCR behavior and iOS OCR remain in platform QA.

## 2026-11-29 post-OCR repository gate

- The full `npm run check` passed after the OCR scan state extraction: V1 200 tests, mobile-v2 typecheck/lint and 258 tests, Admin build/lint and 74 tests across 24 files, and deployment comparison 5 tests. No tests failed. Existing V1 lint reports six warnings; the Admin build retains its large-chunk advisory. This does not cover device-only camera/OCR and native interaction checks.

## 2026-11-29 account route and legacy profile cleanup

- Replaced `/profile-account`'s 709-line V1-style screen with a V2 account page showing the signed-in identity, profile edit entry, and confirmed sign-out action. Kept the existing profile editor as the single edit flow.
- Moved the old profile-only language and theme sheets into redesigned Settings. Preserved referral, starter replay, guided tour, support, and about content in their reachable V2 destinations. Removed the now-unreferenced V2 `ProfileScreen`, `EditProfileSheet`, `HelpSheet`, and `AboutSheet` after checking imports and routes.
- `npm run check:mobile-v2` passed typecheck, lint, and all 258 tests. Native account-route/back behavior and sign-out still need device/UAT verification.

## 2026-11-29 backend validation and cutover recheck

- Rechecked UAT with status-only public GETs. The Journey, checkpoint, Admin, and learning-settings routes remain 404; health is 200; Education catalog is 401 without authentication. The previous Palace PNG is available, but the canonical Cozy Living Room WebP is still 404. Production health and route probes remain 502.
- `dotnet build MemoPal.slnx --no-restore -c Release` passed with 0 errors and 22 existing warnings. The default Debug build could not overwrite assemblies held by the running Visual Studio API process; it was left running and the Release build used separate outputs. Restore reported advisories for `System.Security.Cryptography.Pkcs` and `System.Security.Cryptography.Xml` 10.0.11.
- API unit tests passed (358/358). API integration tests passed (155), with 7 PostgreSQL-specific tests skipped because `MEMOPAL_CREDIT_TEST_CONNECTION` is unset. The Docker daemon is unavailable, so the read-only deployment SQL audit could not be run locally. No deployment database was modified.

## 2026-11-29 unauthenticated Guest Starter visual recheck

- Ran a second local Expo web instance on port 8091 so Guest Starter could be checked without signing out of or changing the authenticated browser session. At 390 × 844, captured the Welcome screen, learner selection, learning path, level selection, and “Your first 10 words!” intro in Light mode. The expected illustrations, typography, cards, progress indicator, and primary actions rendered.
- Stopped before launching the lesson or entering custom words. No account or backend data was changed. This closes the unauthenticated entry-flow visual gap; game feedback and room flow remain pending for a future guest run.

## 2026-11-29 shared recall theme migration

- Updated `MemoRecallHeader` and `MemoRecallResult`, shared by Palace and Number Peg, to use the active semantic theme for text, surfaces, progress, status badges, review intervals, schedule cards, and errors. Recall header status-bar contrast now follows the selected appearance. Kept the Figma Light-mode typography and palette.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 258 tests. A local app route loaded, but the account had no saved Number Peg memory to open a recall session; component-level runtime visual verification remains pending. The complete repository gate was not rerun for this focused change.

## 2026-11-29 Number Peg recall presentation seam

- Extracted the keyboard-aware recall `ScrollView` and its result-versus-question presentation into `features/number-peg/components/NumberPegRecallStage.tsx`. Its discriminated content type prevents result and question props from being mixed. `NumberPegSessionScreen` still owns session state, answer policy, mutations, retry, and reminder scheduling.
- The focused `npm run check:mobile-v2` gate passed TypeScript, lint with no ESLint warnings, and all 258 tests. No API contract or behavior changed. The app-level recall screenshot remains pending because the local account has no saved Number Peg memory.
- The follow-up reference scan found nine leftover scene styles in `NumberPegSessionScreen`; the active `NumberPegRehearsalCard` already owns those visuals. Removed the unreferenced style declarations. The screen is now 612 lines (down from the pre-cleanup 677), and the V2 gate passed again with all 258 tests and clean lint.

## 2026-11-29 remaining recall theme consumers

- Migrated the Number Peg recall question and staged hints plus the Palace recall question from fixed `memoPalV2` colors to active semantic theme roles. Updated wrong-answer, daily badge, progress, and hint-step accents to adapt with the selected palette. The shared recall header/result migration is recorded above.
- Wrong-answer surfaces use the theme's peach tint/line roles, following the Figma feedback color family; contrast tests cover accent labels on mint and peach surfaces in both themes.
- Added a contrast assertion for the accent label on the mint surface in both themes. `npm run check:mobile-v2` passed TypeScript, lint with no warnings, and all 258 tests. A runtime dark-mode recall capture remains pending because no saved local Number Peg memory was available.

## 2026-11-29 shared Palace room theme migration

- Migrated `MemoRoomBoard` and `MemoRoomCard`, shared by Palace gallery/detail/creation and the Education word-room picker, from fixed Light colors to active semantic roles. The placeholder uses a new `roomArtTint` token whose Light value matches the Figma room art surface; selected cards now use the teal outline without the extra fill the source does not specify.
- Added a palette contrast assertion for the room placeholder icon. `npm run check:mobile-v2` passed TypeScript, lint with no warnings, and all 258 tests. Chromium rendered the Palace room gallery at 390 × 844 in Light mode. The local API process is listening, but its `/health` request times out; detail and creator previews remain in loading states, so the board itself was not visually verified and no data was changed.

## 2026-11-29 Memory composer keyboard focus seam

- Moved focused-input visibility and keyboard inset tracking into `features/memory-composer/hooks/useComposerKeyboardFocus.ts` to give the reusable keyboard coordination a focused owner.
- The V2 gate passed TypeScript, lint, and 258 tests. Device-only keyboard behavior remains unverified.


## 2026-11-29 guest room hotspot hit target

- The guest room’s decorative spot labels could intercept presses on adjacent hotspot buttons. Made each label ignore pointer events while preserving the labeled buttons for accessibility and interaction.
- A clean-origin 390 × 844 browser run verified all ten placements and the five-question recall result. All ten words were explored, three speech steps used the explicit skip control without requesting microphone permission, and the recall score was 5/5. The run stopped before Save My Memory or Share result; no account or backend data changed.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 258 tests. Native guest flow and a fresh side-by-side Figma comparison remain open.

## 2026-11-29 V2 unused UI reference audit

- Ran a TypeScript AST import-graph scan across all 681 V2 source files. It follows relative and `@/` imports, accounts for Expo platform-specific source files, and excludes Expo Router file routes from dead-module candidates.
- Confirmed `HighlightCard.tsx` had no callers and removed it. The achievement share implementation is still used: its extensionless import resolves to `.web.ts` on web and the generic implementation on native.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 258 tests after removal.

## 2026-11-29 full V2 source reachability triage

The extended AST scan covered 681 source files plus 54 test scripts, including relative and `@/` imports. After removing `HighlightCard`, remaining no-inbound candidates were reviewed: the generic achievement-share implementation is the native platform fallback for an extensionless import, and the two Rive `.mjs` files are documented manual asset-generation commands. No further runtime modules were deleted.

## 2026-11-29 guest recall progress handoff

- The authenticated guest-save handoff previously created the private Memory Set but discarded the guest recall answers. The guest recall now retains only word IDs, correctness, response duration, and session timing through the existing sign-up return path.
- After the idempotent Memory Set create, the save flow submits a recall attempt through the existing `POST /v1/practice-attempts/batch` mutation. It reuses the server’s XP and review-schedule rules and keeps a stable attempt ID for retries; no backend contract or new persistence layer was added.
- Added regression coverage for ordered answer-to-item mapping, retry identity, and incomplete or invalid results. `npm run check:mobile-v2` passed TypeScript, clean lint, and all 260 tests.
- A live localhost browser run completed the Memory Skills guest lesson (10 discoveries, optional listening/speaking skips, four word games, ten placements, five correct recalls), then continued through sign-in and saved the private Palace memory. Server progress changed by the expected first-recall award (20 XP) and five answered items appeared in Upcoming reviews.
- The save path exposed an Expo Notifications native API exception on web after the server mutation had succeeded. Push-notification service calls now no-op on web, and the observer does not register native listeners there. A fresh reload completed without that exception.
- The same run surfaced React forwarding `accessibilityElementsHidden` from the decorative Palace route SVG to the DOM. Moved the a11y flag to its React Native wrapper; a fresh Palace reload produced no browser console errors and restored the saved session.
- The authenticated save added one test memory and recall attempt to the localhost development database only; production was not contacted or changed. Failure/retry scenarios, native-device QA, side-by-side Figma comparison, and Journey publication reconciliation remain open.
- After these fixes, `npm run check:mobile-v2` passed TypeScript, lint with no warnings, and all 260 tests.

## 2026-11-29 guest save retry coverage

- Extended the guest Palace integration scenario to retry the same private memory-set create request and the same first-recall attempt. It asserts the retries return the original memory and attempt IDs and the original XP award, protecting the client’s safe progress-save retry path.
- `dotnet test apps/api/tests/MemoPal.IntegrationTests/MemoPal.IntegrationTests.csproj -c Release --filter FullyQualifiedName~GuestStarterPalaceEndpointsTests` passed (2/2). Release output avoided the Debug assembly lock from the running local API. Restore still reports existing `System.Security.Cryptography.Pkcs` and `System.Security.Cryptography.Xml` advisories; unrelated integration-test compiler/analyzer warnings remain.

## 2026-11-29 guest speaking recognition parity

- Compared the Figma `speak` handler with V2. The reference recognizes speech in browsers, reports the transcript or mismatch, and falls back to self-practice when recognition is unavailable. V2 previously only recorded and replayed a local clip.
- Guest speaking now uses speech recognition with course-language selection for English, Chinese, and Malay and Figma-style heard/mismatch feedback. It initially used the browser Web Speech API with local recording fallback elsewhere.
- Follow-up stack review found a direct Expo module compatible with SDK 54 that supports web, iOS, and Android. Added `expo-speech-recognition` with scoped OS permission copy, permission requested only on mic tap, foreground interruption cleanup, and audio-session restoration; recording/playback remains the fallback when no recognition service is available. This dependency closes the platform API gap without changing backend contracts.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 261 tests after the cross-platform module replacement. `npx expo config --type prebuild --json` resolved the module, platform permission strings, and native package query configuration. A config regression test covers the permission copy and Android speech service query. Permission grant/denial, transcript and mismatch outcomes, and native device behavior still need interactive verification.
- The web export succeeded and included the speech module bundle. Android prebuild resolved `RECORD_AUDIO` and the configured speech-service package query; `app:assembleDebug` passed and compiled `expo-speech-recognition`. No Android emulator is connected and iOS builds require macOS, so on-device permission, transcript, mismatch, interruption, and audio behavior remain open. The Settings privacy view now explains that the recognition provider may process audio off-device and that MemoPal does not retain the clip or transcript in the learner account.

## 2026-11-29 Figma typography weight correction

- The Figma source sets Nunito globally and uses Nunito 800/900 for emphasized labels and display headings. The V2 root, font assets, and `AppText` already used the same Nunito family, but `bodyExtraBold` and `displayExtraBold` compatibility aliases both pointed to the 700 asset.
- Updated the aliases to Nunito 800 and 900 respectively. Added a theme regression test asserting that every shared family uses Nunito and that extra-bold roles resolve to the correct font assets and weight values. No new font or dependency was added.
- The Figma source declares `Nunito` globally. The active V2 Memory Techniques and Palace tutorial screens resolve their text to bundled Nunito faces, and subsequent same-screen captures confirmed the title and menu metrics at a matching 375 × 844 frame.
- `npm run check` passed after the correction: V2 262 tests, Admin 74 tests, and deployment comparison 5 tests; V1 lint retains six warnings and the Admin build retains its large-chunk advisory. API build and integration gates were not repeated because this correction changed only V2 frontend and docs. Native type rendering remains pending.

## 2026-11-29 shared header and editable typography tokens

- Consolidated the Figma gradient header into the shared `CommonHeader` hero variant. `MemoPage` and the standalone photo editor now use `CommonHeader`; its standard variant remains the default for existing screens. The hero keeps the Figma eyebrow-before-title order and has no top-left MemoPal icon or wordmark.
- Removed the unused `@expo-google-fonts/baloo-2` V2 dependency. All UI text styles now reference the shared `fontFamilies` map, and guest flow weight overrides use `appFontWeightValues`. ESLint now prevents literal font-family, font-weight, and font-size declarations in screens.
- A same-route browser capture verified Memory Academy's 126 px gradient shell, 22 px gutter, and brand-free top-left. No backend or V1 code changed in this pass.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 262 tests. The final `npm run check` passed: V1 200, V2 262, Admin 74 across 24 files, and deployment comparison 5. Existing V1 lint warnings and the Admin bundle-size advisory remain. Android/iOS header rendering is not yet verified.

## 2026-11-29 Memory Techniques Figma comparison

- A same-screen Figma/V2 comparison at a matching 375 × 844 phone frame exposed differences in the shared page header and menu rows. The techniques page now uses the reference gradient header, round back action, header title/eyebrow metrics, content gutter and top inset. Shared menu rows now use the measured 78 px height, 52 px icon tile, 14 px Nunito 900 title, 10 px subtitle and card shadow.
- Number Shapes now uses the reference bar-chart icon; Chunking has a dedicated lavender surface and icon color. The lavender semantic surface was tuned slightly lighter than the source to keep muted copy at or above 4.5:1 contrast.
- Re-capture aligned the header at 126 px and the first card at x=22/y=146 with a 331 px width and 78 px height. The Palace tutorial follow-up matched the 225 px preview bounds, three 72 px step cards, teal number tiles, 13 px/900 step headings, and CTA position at y=638. It keeps the published Palace room image and AA-contrast dark CTA label, which differ from the Figma sample illustration and white label. The V2 gate passed TypeScript, lint and all 262 tests. Other `MemoPage` screens still require their own visual comparison. Native rendering and dark-mode header capture remain pending.

## 2026-11-29 signed-in Home visual comparison

- Compared the authenticated V2 Home with Figma at a matching 375 × 844 content frame. The fixed dock begins at y=763 and measures 81 px in V2 (82 px in Figma); learning-choice cards are 153 × 163 px at x=22 and 185.
- The Continue card begins at y=240 as in Figma, while the real Chinese lesson title wraps and expands the card; the action sits at y=349 and learning choices begin at y=484, 19 px below the Figma sample. This is driven by live content length. Keep the full lesson title and verify short/long title behavior before changing constraints.
- No account data was changed. Sample XP, lesson and review totals differ because the screen reads the signed-in account.

## 2026-11-29 Memory Rooms gallery fidelity

- Compared the Figma Make `rooms` screen with the signed-in V2 gallery. V2 had placed template artwork photos where the reference uses colored room-icon tiles, and split the room grid under extra section headings. The gallery now presents active rooms and templates together, prioritizes rooms with due reviews, and follows the reference tile treatment. Uploaded custom-room photos remain visible; other `MemoRoomCard` callers keep their previous layouts.
- Added editable Nunito title and caption metrics to `designSystem.ts`; gallery colors use the existing semantic theme roles. No backend/API contract changed and no account data was written.
- The live local screen confirmed the mixed grid, due-room ordering, and icon layering. That browser capture used the default desktop viewport, so matched 390 × 844 geometry and native rendering remain open.
- `npm run check:mobile-v2` passed TypeScript, lint without warnings, and all 262 tests.

## 2026-11-29 Memory Set create retry safety

- Audited all V2 `createMemorySet.mutateAsync` callers: Number Peg and Palace. Both now attach stable `clientCreateId` values supported by the existing backend. Number Peg stores the ID and SHA-256 request fingerprint alongside its recoverable draft, and derives a distinct key per split chunk; unchanged retries reuse keys, while edited requests receive new keys. Palace uses the shared Memory Set identity helper for the same unchanged-payload behavior during the active composer session.
- Added an in-flight guard to Palace save so rapid taps cannot race while request fingerprints are calculated. The local preview Memory Set implementation also returns the existing record for a repeated key.
- Added tests for identity parsing/reuse/rotation and stable per-chunk keys. No API contract, backend file, or database changed.
- `npm run check:mobile-v2` passed TypeScript, lint without warnings, and all 266 tests.

## 2026-11-29 refreshed repository gates

- `npm run check` passed the V1, mobile-v2, Admin, and deployment publication comparison gates. V2 passed TypeScript, lint, and 266 tests; Admin passed build, lint, and 74 tests; publication comparison passed 5 tests. Existing V1 lint warnings and the Admin bundle-size advisory remain.
- `dotnet build MemoPal.slnx -c Release` passed. The requested Debug build first collided with the running Visual Studio/API process locking Debug assemblies; Release output completed successfully. Restore reports existing moderate/high advisories for `System.Security.Cryptography.Pkcs` and `System.Security.Cryptography.Xml`.
- `dotnet test apps/api/tests/MemoPal.UnitTests/MemoPal.UnitTests.csproj -c Release --no-build` passed 358/358. `dotnet test apps/api/tests/MemoPal.IntegrationTests/MemoPal.IntegrationTests.csproj -c Release --no-build` passed 155/155 executed; 7 PostgreSQL-dependent tests were skipped because `MEMOPAL_CREDIT_TEST_CONNECTION` was not configured.
- These gates validate the current worktree but do not close matched-screen Figma comparison, device-only iOS checks, production Journey publication reconciliation, or the remaining V2 architecture review.

## 2026-11-29 Memory Rooms phone-grid sizing

- The 390 × 844 runtime capture showed Chromium's reserved ScrollView scrollbar reducing content width, leaving a wider right gutter and narrower gallery cards than the Figma phone frame. `MemoPage` now hides the vertical indicator while keeping the ScrollView scrollable. Gallery cards grow to use the row width after the existing gap.
- Re-capture measured the first card at x=22/y=146, the second at x=200.2, each card at 168.2 × 170.2 px, and the row ending at x=368.4. The Figma source uses a 22 px screen gutter, 11 px grid gap and equal columns of about 167.5 px. The heading resolves to bundled Nunito 900.
- `npm run check:mobile-v2` passed TypeScript, lint and all 266 tests. This is web runtime evidence; native gallery rendering and the Room Detail marker board remain outstanding.

## 2026-11-29 Palace session transition safety

- When a Palace memory hydration key changes, the session hook now clears answer/advance locks, finishing state, feedback, stale payload, and prior response state before reading the new session. Delayed completion from a previous save is ignored if the active session key has changed.
- Restored recall sessions now restore the active question's used-hint count from saved responses, preserving the maximum-hints rule after resume.
- Added focused tests for stale completion policy and hint-count restoration. `npm run check:mobile-v2` passed TypeScript, lint and all 268 tests. Direct hook-render route-transition coverage and native resume QA remain open.

## 2026-11-29 Palace feature design-token migration

- Removed compatibility theme imports from the Palace Scenes feature. Room Detail and Room Creator now read shared Nunito metrics from `designSystem.ts` and pair them with the active semantic theme. The custom editor and recall session use the shared `memoPalV2Layout` gutter token directly.
- The repository-wide `memoPalV2` compatibility import count fell from 40 to 36. Remaining consumers still need feature-by-feature migration before that compatibility layer can be removed.
- `npm run check:mobile-v2` passed TypeScript, lint and all 268 tests after the migration.

## 2026-11-29 local Journey cutover inventory

- Read-only probes confirmed the local API is healthy and still serves the Journey publication. The release comparator reports 5 published courses/9 lessons versus the checked-in 7-course/14-lesson curriculum, two removed Journey course IDs, and seven changed word-image references; its V2 bundle comparison reports no missing bundled assets.
- Both removed course IDs are in the V2 curriculum and `EducationV2StarterCatalog`. The local database has their public Education entries, each with 1 unit, 2 objectives, and 2 public assessments. V2 source contains no calls to the Journey catalog, progress, checkpoint, or Journey learning-settings endpoints.
- The read-only SQL inventory rolled back cleanly. It found 7 legacy Palace template rows still using Journey media; 2 are referenced by 19 saved plans and 79 bindings. The remaining 5 have no saved plans/bindings. No predefined lesson references a legacy scene. The database contains 4 private learning-settings rows and 1 empty checkpoint row, with no nonempty or unrecognized checkpoint payloads.
- This is local development evidence only. Active-client/Admin traffic and production publication/database state remain unverified; do not retire the compatibility implementation on this evidence alone.
- Follow-up asset and locus comparison: the old `memory-room.webp` and V2 `cozy-living-room.webp` show the same artwork. On the local database, all ten Cozy Living Room loci match the canonical V2 scene by position, name, and X/Y coordinates; all ten positions have saved bindings (67 across eight plans). This gives a deterministic binding remap for this room, subject to an additive, rollbackable production migration and consumer verification.
- The old `bedroom.webp` is a different illustration from V2's photo-based `08-bedroom.png`; its ten loci have different names and coordinates from V2's current Bedroom-titled scene. Do not remap Bedroom bindings by position. Preserve its current scene identity and rehost its artwork before considering Journey media retirement.
- Typography source audit: the only direct React Native `Text` import in V2 is inside the shared `AppText` wrapper. V2 ESLint rejects literal font family, weight, and size values in feature styles; the Nunito family map and semantic roles are centralized in `theme/designSystem.ts`. The current V2 gate passed typecheck, lint, and all 268 tests.

## 2026-11-29 local guest Memory Skills save/reopen UAT

- At 390 × 844, ran the Adult → Memory Skills → Just starting flow through all ten discovery words, ten room placements, and five recall questions. Answered the first listening prompt and all four word-play prompts correctly; used visible skip actions for the other listening prompts and all three speech prompts, so browser microphone recognition remains unverified.
- Signed in with the supplied localhost test account and saved the guest result through the existing Memory Set, Palace, and practice-attempt flows. The ten-locus memory reopened after a page reload and appeared in All Palace Memories with 5/10 recalled.
- This added a test memory and recall record to the local development database only; production was not contacted. The temporary Expo web server and browser tab were closed. Share export, save failure/retry behavior, microphone recognition, and native device checks remain open.

## 2026-11-29 Memory Academy Figma alignment

- Compared the V2 Memory Academy with the read-only Figma screen. Updated the hero copy to the shared larger Nunito roles, increased the hero and tile row minimum heights to the reference measurements (171px and 137px), moved tile copy to the lower edge, and replaced the placeholder room count with a live count of active rooms and memory words.
- Kept the V2 Momo illustration and omitted the legacy MemoPal wordmark from the top-left, consistent with the redesign constraints. The browser recheck confirmed the updated copy, dynamic counts, and proportions; its viewport rendered at desktop width, so this is not a mobile pixel sign-off.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 268 tests. The Figma source was only viewed; no changes were made to it.

## 2026-11-29 Memory Academy mobile viewport review

- Reopened the V2 Academy at a controlled 390 × 844 viewport. The hero wraps to two lines as intended, the two tile rows remain balanced, the room and word counts render from saved local data, and the recent room section and tab bar remain visible in the expected scroll layout.
- The Figma preview server had been stopped after the prior comparison, so this was a V2 mobile layout review against the already-recorded Figma measurements rather than a new live side-by-side capture. No overlap or clipping was visible. The direct mobile side-by-side remains desirable for final sign-off.

## 2026-11-29 Learn dashboard responsive review

- Reviewed the authenticated Learn dashboard at 390 × 844 and 320 × 740. The welcome header, level card, continuing-lesson card, action tiles, and bottom tabs stayed inside the viewport; long lesson text wrapped within its card, with no visible horizontal overflow or clipping at either size.
- This was a responsive V2 review, not a Figma comparison. Direct matching against the Figma Learn screen and native-device checks remain open.

## 2026-11-29 Learn dashboard Figma alignment

- Directly compared the Learn dashboard with the read-only Figma reference at the 390 px content width. The continuing-learning card was 171 px high and pushed the next section down. It now uses the course title as the headline and moves the localized lesson number into the eyebrow, preserving the selected course and lesson while removing duplicate copy. Header height, content top gutter, and first section spacing now align more closely with the reference; the Learn collection section retains its prior spacing.
- The final browser capture reached loading placeholders because the local API became unavailable during the review. A preceding authenticated capture showed the updated card at 135 px, in the same position as the Figma card. Local API-backed counts and data were not available in the final capture.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 268 tests after the Learn layout and copy updates.

## 2026-11-29 Learn dashboard localization

- Moved the redesigned Learn dashboard's headings, lesson status and action labels, entry-point cards, room and review summaries, empty/error/loading messages, and accessibility label into the shared `home` translation namespace in English and Chinese. The course and lesson remain data-driven; the lesson number follows the user's selected language.
- Added a regression test that checks every `dashboard*` key exists in both locales and verifies lesson/count interpolation. `npm run check:mobile-v2` passed TypeScript, lint, and all 269 tests.
- The shared `home` catalog owns Learn tab copy. Education-specific assignment, authoring, and assessment copy remains in its feature-local catalog; it is not merged into Home merely because both are education-related.
- Follow-up loopback diagnostics confirm the pre-existing API executable still listens on port 5080, but `curl --max-time 2 http://127.0.0.1:5080/health` receives no response. The process was left running; no API or database state was changed.

## 2026-11-29 Welcome CTA Figma alignment

- Updated only the V2 Welcome primary CTA to match the approved Figma treatment: 59 px minimum height, brighter teal fill, and white label. Used the shared `AppButton` with Welcome-local overrides so other screens keep their existing button styling.
- Reviewed the 390 × 844 browser render after the change; the CTA proportions and contrast now match the reference treatment. `npm run check:mobile-v2` passed typecheck, lint, and all 269 tests.
- The mascot illustration remains the accepted V2 Momo substitution. Native iOS/Android visual verification remains open.

## 2026-11-29 Welcome theme token follow-up

- Moved the Welcome CTA fill and pressed-depth colors into the shared light/dark semantic theme. The screen now uses named theme roles instead of local color literals; Nunito typography remains controlled by the shared type system.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 269 tests after the token change. The Welcome runtime review was completed at 390 × 844 immediately before centralizing the same color values; rerun a dark-theme visual capture during the remaining theme QA.

## 2026-11-29 profile preference theme cleanup

- Migrated profile text roles to direct shared design-system typography metrics and made preference switch surfaces and labels theme-aware. This also removes the `memoPalV2` compatibility dependency from the Profile feature.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 269 tests. Dark-theme browser or native visual QA for the updated switches remains open.

## Profile preferences dark-theme runtime check

- Reviewed the updated Feedback Sounds and Reduced Visual Motion rows in the authenticated V2 browser at 430 × 844 with Dark appearance selected. Row surfaces, labels, captions, and on/off switch tracks remained legible; no clipping or overlap was visible.
- Restored the test account's original Light appearance before closing the browser tab. This check is browser evidence only; native platform QA remains outstanding.

## 2026-11-29 full repository and backend verification

- `npm run check` passed: V1 200 tests; mobile-v2 typecheck/lint and 269 tests; Admin build/lint and 74 tests across 24 files; deployment comparator 5 tests. Existing V1 lint warnings, the Admin bundle-size advisory, and non-failing test-runner environment warnings remain.
- `dotnet build MemoPal.slnx` initially failed when the already-running Visual Studio/API processes locked the shared `bin` assemblies. Rebuilt successfully with `BaseOutputPath` isolated under the OS temp directory; no pre-existing process was stopped.
- .NET unit tests passed: 358/358. Integration tests passed: 155, skipped 7. PostgreSQL-only tests were skipped because `MEMOPAL_CREDIT_TEST_CONNECTION` is not configured.
- Local API health now responds HTTP 200. The read-only `/v1/journey/catalog` comparison still reports five published courses and nine lessons, two courses absent from the checked-in publication baseline, and seven word-image field changes. The V2 bundle comparison reports no remaining differences. Keep Journey retirement gated on content reconciliation and confirmed client/deployment references.

## 2026-11-29 Progress dashboard Figma alignment

- Recompared the Figma `progress-dashboard` and V2 `/achievements` at a matched mobile content frame. V2 now uses the reference's stat labels (Lessons, Words, Recall, Rooms), 82 px tile height, 14 px padding, 24 px values, uppercase 9 px labels, and the 16 px space around the stat group. These are shared design-system tokens and a `MemoStat` variant; existing review/completion stat layouts keep their prior styling.
- V2 retains real account data and the approved Momo art substitution; it omits the Figma top-left wordmark per the user's explicit requirement. Hero and bottom dock placement align, and the post-change capture confirms the stat group and destination rows follow the reference spacing.
- `npm run check:mobile-v2` passed typecheck, lint, and all 269 tests. Native visual verification remains open.

## 2026-11-29 Android native startup check

- Booted the `Medium_Phone_API_36.1` emulator, installed the existing V2 debug APK, and loaded the current JavaScript from a separate Metro server on port 8091. Metro bundled successfully; the native Welcome and sign-in screens rendered.
- Native login could not proceed: the app logged a network error for `http://127.0.0.1:5080/auth/login`. The emulator had an `adb reverse` mapping for 5080, but a host `/health` request also timed out while the pre-existing API process remained bound to the port. No API process or data was changed.
- Progress-screen native QA remains unverified because sign-in depends on the unavailable local API response. Browser QA remains the current evidence for the Progress layout. No code was changed and no test suite was rerun.

## 2026-11-29 Education typography token follow-up

- Migrated `MemoCourseCatalogScreen` and `MemoWordListsScreen` from the light-only `memoPalV2` compatibility styles to the same shared Figma-derived Nunito metrics in `designSystem.ts`. Active Light/Dark text colors remain supplied by each screen's existing theme factory.
- The V2 compatibility module now has 30 direct source importers, down from 32 at the start of this pass. No API or navigation behavior changed.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 269 tests. Broader feature-by-feature token migration and native visual QA remain open.

## 2026-11-29 Education shared typography follow-up

- Migrated the family report card, learning path, guided-learning summary, and course overview/preview to the shared Figma-derived Nunito metrics in `designSystem.ts`. Theme-dependent text colors continue to come from each active screen palette; the guided completion caption now follows the selected appearance too.
- Removed the light-only `memoPalV2` compatibility import from these four Education consumers. Direct repository importers fell from 30 to 26. Other Education references remain alongside onboarding, gamification, and tab-navigation consumers; palette-dependent flows still require separate review.
- `npm run check:mobile-v2` passed TypeScript and all 269 tests. A duplicate-import lint warning found during that run was fixed; the final `npm run lint --workspace=memopal-v2` passed with no warnings.

## 2026-11-29 Theme-aware Education screen tokens

- Migrated the Learn dashboard, Word Import flow, and Family Reports screens from the light-only typography compatibility styles to shared Figma-derived Nunito metrics in `designSystem.ts`. Existing Light/Dark semantic colors and highlighted control states remain in their active theme factories.
- Direct V2 source imports of `memoPalV2` fell from 26 to 23. Palette-dependent Education activity components and other feature groups still need their own review.
- `npm run check:mobile-v2` passed TypeScript and all 269 tests. After consolidating a duplicate token import, final V2 lint passed with no warnings.

## 2026-11-29 Theme-aware Education activity components

- Migrated `MemoLessonDiscovery`, `LearningIconButton`, `LearningQuizLayout`, and `EducationGuidedLearningPlayer` to active semantic Light/Dark colors for the activity canvas, text, controls, progress, and feedback. Typography and shared layout metrics now come directly from `designSystem.ts`; learning and navigation behavior is unchanged.
- Direct V2 source imports of `memoPalV2` fell from 23 to 19. Remaining consumers still need feature-by-feature review before the compatibility module can be removed.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 269 tests. Live Light/Dark activity capture and native-device QA remain open.

## 2026-11-29 Number Peg composer save boundary

- Extracted the composer save transaction into `useNumberPegComposerSave`; the hook owns create/update mutations, persisted client-create retry identity, onboarding linking, draft cleanup, routing, and save errors. The screen continues to own form validation and presentation.
- Reduced `NumberPegComposerScreen` from 636 to 562 lines while preserving its existing multi-step UI. No API contract or request shape changed; existing request-builder and idempotency tests continue to cover those contracts.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 269 tests. Native save/retry and onboarding route QA remain open.

## 2026-11-29 Fresh local-preview Learn QA

- Opened a new Expo web runtime on port 8092 with the existing `EXPO_PUBLIC_LOCAL_DEV_MODE=true` preview path and inspected the Learn dashboard at a 390 × 844 viewport. The current Light layout, bottom tabs and local Palace room fixture render; a retryable lesson error appears after the unavailable API request retries finish. The course catalog also transitions to its retryable error state.
- The preview tab reported no JavaScript errors. The local API health endpoint timed out, so this pass verifies layout and offline error presentation only; it does not verify live API integration. The existing 8090 V2 server and its authenticated tab were left untouched.

## 2026-11-30 Word room picker semantic theme

- Migrated the lesson word-room picker note from the light-only `memoPalV2` palette to the active semantic theme, while retaining its existing typography metrics, selection behavior, and save actions.
- Direct source imports of `memoPalV2` fell from 13 to 12. `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests.
- The guest room Light/Dark visual capture remains pending. Existing Chrome was pointed at the stopped 8095 preview; CUA could inspect that window but could not select its browser-control surface or navigate. The V2 listener on 8090 remains running and returned HTTP 200 to a read-only route request.

## 2026-11-30 Education summary theme migration

- Migrated `MemoFamilyProgressLayout` child rows, family report hero, avatar, insight surface, status tints, and typography to shared design metrics plus active semantic Light/Dark roles. Report selection, counts, and navigation are unchanged.
- The word-room picker note was migrated in the same pass. Direct `memoPalV2` imports now total 11 across V2; only the Education question-input style module remains in that feature.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests. Guest Memory Room Light/Dark runtime capture is still pending due to the existing browser window pointing to stopped port 8095; the running V2 route at 8090 returned HTTP 200.

## 2026-11-30 repository validation after theme cleanup

- `git diff --check` passed; Git printed only line-ending normalization notices for existing modified files.
- `npm run check` passed: V1 200 tests, mobile-v2 270 tests, Admin 74 tests across 24 files, and deployment comparator 5 tests. V1 lint retains six warnings; Admin build retains the existing large-chunk advisory and its UI tests emit jsdom/Ant Design environment notices.
- This validates the current repository checks, not the open native-device or per-screen Figma visual sign-off. Journey publication parity is still review-required and no backend/database changes were made in this pass.

## 2026-11-30 Education public lesson palette cleanup

- Removed the last Education import of the light-only `memoPalV2` compatibility palette. Public guided lesson question inputs now build their existing Memo-style answer controls from the active Light/Dark learning palette; standard lesson styles remain unchanged.
- Direct compatibility imports now total 10 across onboarding and gamification/share components. The module remains while those consumers are reviewed.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests. Device rendering and guest room side-by-side Figma capture remain open.

## 2026-11-30 onboarding theme cleanup and compatibility removal

- Migrated the onboarding frame, setup choices, save screen, starter illustrations, listening/spelling controls, speaking feedback, room recall, and result confetti from the light-only compatibility palette to shared Nunito metrics and active semantic theme roles.
- Migrated the achievement share preview's app chrome to the active theme. The exported card retains its intentional Light-card treatment through feature-local share tokens; removed the top-left MemoPal wordmark from both the preview card and web export.
- Source import scan found no remaining consumers of `src/theme/memoPalV2.ts`; removed the compatibility module. `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests.
- Direct Figma comparison for the guest room and native iOS/Android QA remain outstanding.

## 2026-11-30 full repository gate after onboarding cleanup

- `npm run check` passed after the palette migration and compatibility module removal: V1 200 tests, mobile-v2 270 tests, Admin 74 tests across 24 files, and deployment comparator 5 tests.
- Existing diagnostics remain: six V1 lint warnings, the Admin large-chunk advisory, and jsdom/Ant Design component-test notices. `git diff --check` passed with only repository line-ending normalization notices.
- No .NET/API changes were part of this pass. Journey publication mismatch, fresh side-by-side guest room comparison, and final native/device QA are still unresolved, so the redesign is not complete.

## 2026-11-30 guest lesson fresh-origin runtime check

- Opened the running V2 guest lesson flow in an isolated Incognito tab at `127.0.0.1:8090` to avoid the authenticated `localhost` origin. Progressed through learner type, path, starting level, lesson intro, and vocabulary cards without signing in or changing account/backend data.
- The first vocabulary cards rendered with the lesson progress indicator and navigation controls. The earlier `v2Text is not defined` toast did not recur on this fresh-origin run; `rg -n "v2Text" apps/mobile-v2/src` also found no source references. Treat that toast as unconfirmed/stale until reproduced.
- Captured the room UI, but another Chrome sign-in window overlapped the target window in the native desktop capture. This prevents a reliable full-frame Figma comparison in this pass. Light/Dark side-by-side comparison and native device review remain open.

## 2026-11-30 Number Peg reminder workflow boundary

- Moved onboarding review-reminder choice state and the permission, preference persistence, and notification-sync transaction from `NumberPegSessionScreen` into `useNumberPegReminderChoice` under the Number Peg feature. The screen supplies localized copy and composes the prompt; the hook now prevents overlapping saves, handles persistence/sync failures, and explicitly cancels scheduled review notifications when reminders are declined. Attempt save/retry behavior is unchanged.
- Added English and Chinese error copy for a failed preference update. `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests. Native notification permission and reminder scheduling still require platform QA.

## 2026-11-30 Palace composer item editor boundary

- Extracted item entry, the item count/input, room-location labels, and item removal controls from `PalaceMemoryComposerScreen` into the feature-local `PalaceComposerItemEditor`. The screen remains the owner of item mutations, association alignment, selection state, and capacity rules.
- Kept the editor mounted while the placement step is active so an unfinished input draft survives step changes; moving to placement dismisses the keyboard. Removed the now-unused item-editor styles from the screen. The screen is 596 lines, down from 627.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 270 tests. Native keyboard and step-transition QA remain open.

## 2026-11-30 custom Palace save boundary

- Moved custom room image upload, typed create/update request construction, mutation execution, and successful draft cleanup from `CustomPalaceEditorScreen` into `useCustomPalaceSave`. The screen retains form validation and navigation; API contracts and retry identity are unchanged.
- The hook returns the uploaded image URL to screen state immediately, so a later mutation failure can be retried without uploading the same image again. The screen is 609 lines, down from 625.
- Added focused tests for create retry identity, text trimming, and edit expected-version request shape. `npm run check:mobile-v2` passed TypeScript, lint, and all 272 tests. Native photo-picker, upload, and save behavior still require device QA.

## 2026-11-30 Progress calendar and statistics localization

- Added English and Chinese copy for the Learning Calendar and Detailed Statistics screens, including month controls, activity labels, loading/error/empty states, chart accessibility summaries, and locale-aware month/day names.
- Kept Progress values connected to the real practice-stats and activity endpoints. The Figma Recognition, Spelling, and Speaking practice percentages are prototype fixtures; the backend does not record those outcome categories, so V2 does not present invented percentages.
- Added a locale-key regression test. `npm run check:mobile-v2` passed TypeScript, lint, and all 273 tests. Native screen-reader and visual QA remain open.

## 2026-11-30 Progress landing page localization

- Localized the Progress dashboard title, XP/level labels, four server-backed stats, retry state, and calendar/achievement/statistics destinations using the same English/Chinese achievement catalog as its child pages.
- Navigation and data sources are unchanged. The V2 gate passed TypeScript, lint, and all 273 tests; native visual QA remains open.

## 2026-11-30 Shared typography catalog

- Merged the separate Figma-measured and general text-style exports into one `appTextStyles` catalog. Screens, shared UI, and navigation now reference the same editable Nunito families and centralized text roles; Figma-specific role names preserve their measured metrics where they differ from general semantic roles.
- The V2 lint rule continues to reject literal font families, font sizes, and weights outside the design-system token file. The V2 gate passed TypeScript, lint, and all 273 tests, including the typography assertions. Native, script-fallback, and cross-screen visual typography review remain open.
## 2026-11-30 Native and browser runtime follow-up

- The initial Android 16 sign-in attempt failed with `Login failed — Network Error` against `127.0.0.1:5080/auth/login`, despite the host API responding 200 at `/health`. The emulator host-mapping fix and retest are recorded below; authenticated native route QA remains unconfirmed.
- The browser showed a transient `useAuth must be used within AuthProvider` overlay during dev reload. A full page reload cleared it and rendered the guest learner-selection screen; the source root layout correctly wraps `AppLayout` in `AuthProvider`. No persistent provider defect was reproduced.
## 2026-11-30 Android emulator API host mapping

- Fixed local API URL resolution when Expo reports a loopback Metro host: Android emulator requests now use `10.0.2.2`, while a reachable non-loopback Metro host is preserved. Web, iOS, and production behavior retain their prior mapping.
- Added focused regression coverage for loopback, LAN-host, web, iOS, and production cases. `npm run check:mobile-v2` passed TypeScript, lint, and all 276 tests.
- After entering the exact supplied local credentials, the emulator returned to the idle sign-in form without a network-error toast but did not visibly navigate to the authenticated home. Treat native authentication and route QA as unconfirmed; no authenticated account changes were observed.
- A dev-menu reload then left the emulator on a blank white screen. The live Metro `/status` endpoint and API `/health` endpoint both responded, but the emulator's requested `/node_modules/expo/AppEntry.bundle` returned 500 because `expo/AppEntry.js` tried to import a missing repository-root `App`. The V2 Android Gradle config points at `expo-router/entry`; this suggests a stale or mismatched native launch entry, but its source is not confirmed. Do not count Android reload or authenticated native QA as passing until the emulator is relaunched against the V2 entry and renders successfully.
- Started a second V2 Metro server on port 8081 and selected its LAN preset (`192.168.1.28:8081`) in the Android dev-client bundle dialog. The Expo Router entry bundle compiles (1,339 modules) and returns HTTP 200 through the LAN address. After a dev-menu reload, the emulator remains blank; the server session showed no new bundle request during that reload, so successful device reconnection is unverified. The 8081 server is left running for continued native diagnosis; the existing 8090 V2 server and API were left untouched.
- Updated the root route, root font-loading gate, and signed-in tab layout to use the existing shared `LoadingView` during initialization instead of rendering `null`. The V2 gate passed TypeScript, lint, and all 276 tests. The emulator still displays blank, so this code path has not yet been observed natively. Attempted an ADB reverse-port mapping to the active 8081 server, but the command stalled among thousands of pre-existing `dumpsys package com.google.android.gms` ADB processes; canceled that specific command and made no port mapping change.
- Full repository validation passed: `npm run check` (V1 200, V2 276, Admin 74 across 24 files, deployment 5). `dotnet build MemoPal.slnx --artifacts-path .artifacts/validation` passed with 0 errors and 37 package/analyzer warnings; the normal output path was locked by the running API and Visual Studio. Isolated API tests passed 358 unit and 155 integration tests; 7 PostgreSQL-dependent integration tests were skipped.

## 2026-11-30 clean browser reload and live Learn dashboard

- Opened a fresh in-app browser tab to the local V2 web export and reloaded it. The initial loading spinner transitioned to the authenticated Learn dashboard with populated progress, continuing lesson, course choices, collection, and bottom navigation. This confirms the route renders after a clean page load; it is not a fresh login or a complete API journey.
- The prior Chrome tab's dev overlay and duplicate-declaration/missing-symbol messages did not reproduce in the clean tab after reload. Treat those diagnostics as stale-session/HMR output unless they recur from a clean session. A reliable Figma screenshot comparison was not performed: the clean V2 tab was authenticated at Learn, while the available Figma frame was Welcome, and the browser viewport did not match the 390 × 844 regression viewport.
- Remaining: compare the Welcome screen and each in-scope screen at matched dimensions, then complete Android reload/auth and iOS device checks. No source code change was made in this verification pass.

## 2026-11-30 current V2 architecture snapshot

- Reconciled the codebase audit to the current tree: 690 TypeScript/TSX source files, 22 feature folders, and largest active screen at 589 lines. The custom Palace editor already delegates upload and persistence operations to its feature hook; further splits should follow actual state or presentation seams.
- Confirmed the `memoPalV2` compatibility palette has no source module or consumers. Shared typography and layout live in `designSystem.ts`, semantic appearance roles in `memopalTheme.ts`, and `AppText` is the only direct React Native `Text` import. V2 lint guards shared text primitives and centralized font family, weight, and size declarations.
- Updated the audit's current snapshot and remaining-work list; preserved dated historical notes as historical evidence. No implementation code changed.

## 2026-11-30 Learn dashboard Figma copy correction

- Compared the live V2 Learn dashboard with the Figma Make reference. The XP card was using `Level {level}` where the design uses “Great start to your journey.” Changed the visible subtitle to the Figma copy and added a Chinese equivalent; the real XP amount, progress bar, level-progress value, and accessible label are unchanged.
- Verified the live HMR update in the browser: the XP card now displays the reference subtitle and the progressbar remains present. Added exact locale assertions to the existing dashboard translation test.
- Full matched-size screenshot comparison and remaining screen review are still open.

## 2026-11-30 course catalog and overview comparison

- Compared Figma Make and the live V2 course catalog and overview. The overview hierarchy and course map are close, but the Figma hero uses an authored course description while V2 repeated the course title and publisher.
- Added a nullable 500-character description to Education courses, an owned authoring endpoint and Admin course-settings editor, and public summary/detail fields. The V2 starter seeder imports the already-approved description from the checked-in starter catalog and fills it only when an active system-owned seeded course has no description. V2 catalog and overview heroes show the description when present and keep the publisher fallback for other courses.
- Added the additive `AddEducationCourseDescription` migration. The focused integration test passed ownership, trimming, length rejection, catalog/detail output, and clearing (1/1). The starter seeder tests passed (4/4), including source copy and blank-value backfill. `dotnet ef migrations has-pending-model-changes` confirmed the snapshot matches the model.
- `npm run check:mobile-v2` passed typecheck, lint, and all 276 tests. `npm run check:admin` passed the production build, lint, and all 74 tests. API build passed with 0 errors. Existing NuGet vulnerability advisories and Admin chunk-size warning remain. The running local API/browser was not restarted, so post-migration live rendering of the new description remains pending.

## 2026-11-30 live Journey and Android startup recheck

- Re-ran the local read-only Journey publication comparator: HTTP 200, five courses/nine lessons versus the seven-course baseline, nine deployment changes (two missing courses and seven word-image field changes), and zero differences between the baseline and bundled V2 curriculum. The active publication still needs reconciliation before its routes or media can be retired.
- Inspected the connected Android 16 emulator. The V2 surface remains blank white even though the package and Gradle entry both resolve to `expo-router/entry`, and Metro/API listeners are present. ADB activity/log inspection stalled and was canceled without changing device or account state. Native Android startup and authenticated route verification remain open.

## 2026-11-30 matched Review capture and ADB recovery attempt

- Captured Figma Make and authenticated V2 Review at identical 390 × 844 CSS viewports. The shared page hierarchy is close; live account review rows/counts differ from Figma sample data, the Figma duration estimate has no supported V2 rule yet, and the V2 top-left wordmark remains intentionally omitted. Full scroll-content and Weak Words comparison are still open.
- The Android emulator continues to show a blank surface. Found 1,157 orphaned or stalled ADB clients issuing the same Google Play Services package dump, terminated only those matching clients, and left the emulator, ADB server, API, and Metro servers running. New matching requests reappeared, and a lightweight `getprop` call hung; canceled that call. Metro status on ports 8081 and 8090 returned HTTP 200. Native startup remains unverified pending identification of the request source.

## 2026-11-30 Weak Words comparison and API field check

- Compared the Figma and V2 focused-practice pages at a matched 390 × 844 viewport. The high-level title/summary/list/audio/practice hierarchy is aligned. Figma shows sample translation and accuracy fields; the existing practice review contract exposes review count and last correctness only, and Memory Set items have no image or translation contract. V2 therefore keeps live account words and avoids fabricated metrics; supported local vocabulary art is reused and unknown words keep the book icon.
- Updated the visual checklist and gap analysis evidence. No code or backend contract changed. Native comparison, below-fold capture, and practice-button behavior remain unverified in this pass.

## 2026-11-30 Android Metro entry diagnosis follow-up

- Read the refreshed goal objective and pasted requirements before continuing. The requirements keep the V2 architecture/code quality audit, centralized editable Nunito typography, removal of the top-left MemoPal wordmark, Figma comparison, and real API data as acceptance criteria.
- Confirmed V2 owns `apps/mobile-v2/index.js` (`expo-router/entry`), `main: expo-router/entry`, and a workspace-local Metro config. Port 8081 had previously been running a mis-rooted project and returned `UnableToResolveError` for `./index` at the repository root.
- Started the V2 Expo CLI explicitly from `apps/mobile-v2`; its startup reported that workspace as project root and `src/app` as Router root, but a bundle probe still returned the repository-root entry resolution error. Stopped this diagnostic process. Existing Metro on 8090 and the API were left running; no source, account, or database data changed.
- Android remains unverified. Next: inspect the development-client launch URL and Metro request logs on the already-running 8090 instance, then resolve the native entry mismatch before another device launch. Do not treat `ReactNativeJS: Running "main"` alone as successful rendering.

## 2026-11-30 authenticated Android V2 runtime verification

- Recovered the stalled ADB transport by restarting only the ADB server. Emulator `emulator-5554` returned `device` and `sys.boot_completed=1`; API on 5080 and the established V2 Metro on 8090 remained running.
- Reopened the installed V2 dev client against Metro 8090. A native screenshot confirms the authenticated Learn dashboard rendered real account data (300 XP, current Chinese lesson, 36 review memories due) and a Palace scene image loaded from `http://10.0.2.2:5080`. No fresh JS fatal error was present in the captured logcat window.
- Opened Review and its first recall card. The native screen displayed 36 due words and live practice groups; the recall card displayed its prompt, answer field, hint ladder, and disabled submit action. Stopped before answering, so no review progress was mutated.
- Captures: `.artifacts/memopal-v2-android-authenticated-2026-11-30.png`, `.artifacts/memopal-v2-android-review-2026-11-30.png`, and `.artifacts/memopal-v2-android-review-session-2026-11-30.png`. The Android Gboard floating toolbar appeared over the dashboard/review overview captures; the review-card capture is unobstructed. Native Figma pixel comparison and remaining routes/interactions are still pending.
- Typography audit found V2 text roles centralized in `src/theme/designSystem.ts` and loaded through `src/theme/typography.ts`; the mobile ESLint rule rejects literal screen font declarations. Canvas sharing uses the same token and a generic browser fallback only. This check did not replace cross-screen visual verification.

## 2026-11-30 theme-aware native status bar

- Added the app-level Expo `StatusBar` in `src/app/_layout.tsx`, using the resolved app theme: dark icons in Light mode and light icons in Dark mode. Screen-specific overlays can still override it when required.
- On the running Android dev client in Light mode, returned from a recall card to Review after Fast Refresh. The pale Review header now has dark status icons; the previous capture had white icons with insufficient contrast. The screen rendered without a JS bundle or fatal runtime error.
- `npm run check:mobile-v2` passed: TypeScript, Expo lint, and all 276 tests. The test runner continues to print pre-existing experimental type-stripping and module-type warnings.
- Updated native capture: `.artifacts/memopal-v2-android-review-statusbar-2026-11-30.png`. Dark-mode native visual confirmation remains open.

## 2026-11-30 dark-theme status bar verification

- Used Settings → Theme on Android to switch the local test account preference to Dark. The Settings and Review screens both rendered dark theme surfaces with white status icons. Captured `.artifacts/memopal-v2-android-dark-settings-2026-11-30.png` and `.artifacts/memopal-v2-android-review-dark-2026-11-30.png`.
- Restored the preference to Light through the same UI and confirmed Settings displays Light with dark status icons. Capture: `.artifacts/memopal-v2-android-light-restored-2026-11-30.png`. No server-side profile or review progress was changed during this appearance check.
- Together with the prior Light-mode Review capture, the app-wide status bar behavior is now device-verified in both themes. Figma matched-size comparisons for Dark mode remain outstanding.

## 2026-11-30 Android Weak Words route and practice entry

- From the authenticated Review tab, opened Weak Words on the native Android client. The route loaded 14 real words needing practice, grouped by saved memory, with word prompt labels and pronunciation controls. The first visible spelling group had four words to revisit; other groups remained account-backed.
- Tapped “Practice These Words”. The existing review route opened its saved story sequence, showing “4 memories to practice again,” the first locus and its stored word/association. Stopped before completing recall; no answer, review result, or schedule mutation was submitted.
- Captures: `.artifacts/memopal-v2-android-weak-words-screen-2026-11-30.png` and `.artifacts/memopal-v2-android-weak-review-2026-11-30.png`. This adds native route/entry evidence; matched native Figma comparison, audio playback, recall completion/error behavior, and remaining routes still require verification.

## 2026-11-30 Android Memory Academy and Palace Recall routes

- Opened the native Memory tab. Its live summary showed three saved rooms and 67 words, plus the latest room and the server-backed Palace scene image. Opened the recent room detail; ten memories/loci rendered as markers, the scene art loaded, and the screen exposed recall, walkthrough, and association-edit actions.
- Opened Practice Recall and verified the first recall question rendered with the room image, locus label, choice controls, hint affordance, and “I cannot recall it” action. Stopped before choosing or submitting an answer. No memory, answer, or review schedule was changed; saved association text is intentionally not copied into the audit log.
- Capture of the first recall prompt: `.artifacts/memopal-v2-android-palace-recall-2026-11-30.png`. Route rendering is verified; outcome/mutation behavior, walkthrough/edit interactions, other room states, and matched native Figma comparison remain open.

## 2026-11-30 Figma Review native-window capture attempt

- The existing Chrome Figma window's accessibility tree is on Review at 390 × 844 DevTools device dimensions. It exposes the sample Review count, estimated duration, four totals, Weak Words and My Vocabulary actions, and five-tab navigation. The top-left wordmark appears in this reference, while the approved V2 intentionally omits it per the explicit product requirement.
- Attempted a native window screenshot through the documented CUA capture API. Although the selected window and accessibility tree were Chrome/Figma, the returned image showed the Codex window, so it is not valid visual evidence. A fresh isolated Figma tab starts at Welcome and requires the full guest lesson flow to reach Review; that temporary tab was closed without modifying source files.
- The native-window screenshot was invalid evidence and was not used for pixel comparison. A later follow-up reached the same Review frame in an isolated browser tab, captured it successfully, and compared it with V2 on Android; see “Figma Review hierarchy correction” below.

## 2026-11-30 subscription status typing audit

- Removed unsafe `any` casts when syncing API subscription entitlements into local state. The local persisted status now accepts provider-specific strings, matching the API contract instead of narrowing valid server data.
- Replaced PremiumScreen catch variables typed as `any` with `unknown` and a guarded message extractor, preserving useful error copy for `Error` and message-shaped API failures.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 276 tests. The existing experimental type-stripping/module-type warnings remain.

## 2026-11-30 Figma Review hierarchy correction

- Reached the Review frame in an isolated browser through the Figma guest flow and compared it with the authenticated Android V2 Review screen at 390 × 844. The valid Figma screenshot showed the hero, four metrics, Weak Words, My Vocabulary, and five-tab navigation. The V2 native capture showed real account counts and memory-set shortcuts taking the slots before the two Figma entry cards.
- Reordered V2's shared menu rows so Weak Words and My Vocabulary follow the stats. Kept the due-by-memory shortcuts below them under “Review by memory,” preserving access to every due group without displacing the reference hierarchy.
- Fast Refresh on Android verified the cards now appear immediately after the stats, with “Review by memory” below. No review answer or schedule was changed.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 276 tests. Full-page and below-fold Review comparison remains open.

## 2026-11-30 V2 typed error and translation interfaces

- Added a shared API error-message reader that narrows Axios payloads and ordinary `Error` values. Auth, referral, subscription and API refresh handlers now accept caught values as `unknown` and preserve useful server copy without unguarded property access.
- Added namespace-specific translation function/key types. Community goal labels now use an exhaustive map, Number Peg starter labels use an explicit typed catalog, and library helpers no longer use `any` for translation callbacks.
- Replaced the avatar multipart upload's `any` cast with a narrowly typed React Native `FormData` adapter for the native `{ uri, name, type }` file descriptor. The remaining photo-room and scan screens were audited; their state, persistence, keyboard and canvas concerns already have feature-local hook/component boundaries, so no mechanical file split was needed.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 276 tests. Existing Node type-stripping/module-type notices remain.

## 2026-11-30 Android Vocabulary route verification

- From the authenticated Review overview, opened My Vocabulary on the Android V2 client. After the initial loading state, the screen populated with the signed-in account's current vocabulary count and saved/public words, confirming the route is connected to live API data rather than the Figma sample list.
- The visible screen included search, All/Learning/Strong/Favorites filters, pronunciation controls, and per-word favorite controls. I did not toggle favorites or alter account data. Search/filter behavior and audio playback were not verified in this pass.
- No source or backend change was needed. iOS and native Figma matched-size comparison remain open.

## 2026-11-30 Android Vocabulary stage filter

- On the same native route, selecting Strong displayed the expected explanatory empty state for the current account. Returning to All restored the word list. This verifies the stage-filter selection and its empty state without changing server or favorite data.
- Search text entry and pronunciation playback were not confirmed through the emulator input path; keep those interactions open for a browser or device check.
- The existing `memoVocabulary` unit tests cover source aggregation/deduplication, alias favorites, accent-insensitive meaning search, stage filtering, and unknown progress. No implementation change was needed after the native check.

## 2026-11-30 Vocabulary localization

- Auditing the live Vocabulary screen found English-only labels, empty/loading/error copy and accessibility names even though V2 supports English and Simplified Chinese. Added a feature-local `vocabulary` translation namespace and routed every screen string through the shared `useTranslation` hook.
- Added a catalog completeness and word-count interpolation test for both supported languages. `npm run check:mobile-v2` passed TypeScript, lint, and all 277 tests. Existing Node experimental type-stripping/module-type notices remain.

## 2026-11-30 Weak Words localization

- The adjacent Weak Words screen also used English-only headings, review states, group counts, audio labels, and actions. Moved its user-facing copy into the shared English/Simplified Chinese translation catalogs and retained account-specific words and counts.
- Added translation completeness and count interpolation coverage. `npm run check:mobile-v2` passed TypeScript, lint, and all 278 tests. Existing Node experimental type-stripping/module-type notices remain; localized native rendering has not yet been inspected on-device.
- After Fast Refresh, the Android Weak Words route rendered its updated English catalog copy with live review data and audio/practice controls. I did not start another recall round. Chinese-language rendering remains unverified on-device.

## 2026-11-30 Android Weak Words locale recheck

- Reopened the existing Android Weak Words route. It rendered the account-backed list and localized source name without a crash; the app is currently in English, so screen chrome and actions appeared in English. The English/Simplified Chinese catalog completeness test remains the evidence for Chinese strings; native Simplified Chinese rendering is still unverified.
- Did not change the saved language preference, play audio, or start a review round. No account data or schedule changed.

## 2026-11-30 Android Profile and Preferences navigation

- On the authenticated Android app, opened Profile, entered Edit Profile, and verified the profile fields and disabled Save Changes state before editing. Android Back returned to Profile. Opened Learning Preferences and confirmed the route renders its goal, sound, motion, and save controls.
- No profile, language, daily goal, sound, or motion preference was changed. These route checks do not replace the remaining matched Figma comparison or mutation/error-state QA.

## 2026-11-30 Tutorial localization and theme tokens

- Completed the Tutorial screen's English/Simplified Chinese catalog coverage for the Previous/Next/Get Started footer actions, visualization tips, and forgetting-curve callout. Removed duplicate unused English copy from the step visual definitions and replaced dynamic key assertions with an explicit typed translation-key map.
- Moved tutorial accent colors into semantic theme roles and made the step gradients and tip copy follow the active Light/Dark palette.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 281 tests, including translation completeness and Light/Dark contrast checks. Native Chinese rendering and matched Figma comparison remain open.

## 2026-11-30 Room creator localization

- Moved the Palace room creator's template headings, page eyebrow, room-name label, and own-photo action into the English/Simplified Chinese Palace catalog.
- Added a bilingual catalog completeness test. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 282 tests. Native Chinese rendering and matched Figma comparison remain open.

## 2026-11-30 Room detail localization

- Moved room detail loading/error states, memory list labels and counts, recall and walkthrough actions, room locks, and association editing/success copy into the English/Simplified Chinese Palace catalog. Kept room names, saved memory titles, associations, and API data dynamic.
- Added catalog completeness and bilingual eyebrow interpolation coverage. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 283 tests. Native Chinese rendering and matched Figma comparison remain open.

## 2026-11-30 Word import localization

- Routed the complete word-list import flow through a dedicated English/Simplified Chinese catalog: entry methods, CSV/TXT errors, input guidance, validation, editing/accessibility labels, lesson grouping, room selection and saved completion actions. Import limits, data parsing and API mutations remain unchanged.
- Made the title field limit an explicit prop instead of branching on its visible label, so localization does not affect input constraints.
- Added catalog completeness and interpolation coverage. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 284 tests. Source scan found no remaining hardcoded English screen labels in this flow; native Chinese rendering and matched Figma comparison remain open.

## 2026-11-30 Room creator localization follow-up

- Completed English/Simplified Chinese copy coverage for room preview, landmark counts, template loading and empty/error states, premium and level locks, save feedback, and template expansion actions.
- Expanded the catalog test to cover the full room creator key group and both interpolation paths. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 284 tests. Source scan found no remaining hardcoded English labels in the room creator; native Chinese rendering and matched Figma comparison remain open.

## 2026-11-30 Word list library localization

- Added a dedicated English/Simplified Chinese catalog for the word-list library's title, loading/error states, list status/counts, empty state, and create action. Account list data and existing routes remain unchanged.
- Added catalog completeness and count interpolation coverage. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 285 tests. Source scan found no remaining hardcoded English labels in the library screen; native Chinese rendering and matched Figma comparison remain open.

## 2026-11-30 Cross-workspace and backend validation

- `npm run check` passed across the monorepo: mobile V1 checks, mobile V2 typecheck/lint/285 tests, Admin build/lint/70 tests, and five Journey publication comparator tests. Admin's existing Vite large-chunk advisory and jsdom pseudo-element notices were non-failing warnings.
- The normal `dotnet build MemoPal.slnx` could not copy assemblies held open by the running API and Visual Studio. Rebuilt successfully with isolated .NET artifacts output (`UseArtifactsOutput=true`, `ArtifactsPath=.artifacts/dotnet-build`): 0 errors, 37 warnings.
- API unit tests passed: 358/358. API integration tests passed: 153, with 6 PostgreSQL-connection tests skipped. A read-only health probe after validation confirmed localhost API port 5080 remained reachable.

## 2026-11-30 Memory Academy localization

- Routed the Memory tab's Academy hero, room/technique/challenge/create tiles, recent memory, loading/error/empty states, and library action through an English/Simplified Chinese catalog. Room summaries and due-review counts are interpolated from real API data; recent room names now use the existing Palace locale resolver.
- Added catalog completeness and interpolation coverage. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 286 tests. Source scan found no hardcoded English labels in the Academy screen. Native Chinese rendering and same-route Figma comparison remain open.

## 2026-11-30 Memory Academy showcase alignment

- Compared Figma's read-only `memory-academy` component/CSS with the existing Android Memory-tab capture. The hero and four-tile hierarchy aligned; the recent-room section did not: it showed a raw photo and a different caption instead of the Figma hotspot map, landmark/review overlay, and separate Open action.
- Updated the V2 section to reuse `MemoRoomBoard` as a compact 165 px room showcase. Its markers reflect saved bindings, route into the selected memory, and the caption reads live landmark count and due-review state. Added the bilingual catalog strings. Figma source remains untouched.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 286 tests. A fresh same-route native/browser capture remains pending.
- Follow-up browser runtime capture at 390 × 844 verified the updated `/memory` screen, ten hotspot buttons, `10 landmarks · Ready to recall` caption, separate Open action, and Memory Library on the live V2 bundle. The route returned no console errors. The showcase is 346.4 × 165 px at a 22 px gutter; the Figma desktop preview's reserved scrollbar yields 331.2 × 165 px inside its effective 375 px frame.
- Android emulator re-capture at 381 × 846 showed all ten saved-room hotspots, the live `10 landmarks · Ready to recall` overlay, separate Open action, Memory Library, and bottom navigation after scrolling. No hotspot or review action was triggered; native device QA outside the emulator remains pending.

## 2026-11-30 Weak-word recall entry alignment

- Figma Make routes both Review “Start Review” and Weak Words “Practice These Words” directly into the recall question. V2 due reviews already did this, but weak scope opened the story walkthrough first. Added `shouldStartReviewInRecall` so due and weak scopes begin in recall while learn and browse retain their walkthrough/list entry states.
- Compared the live prototype and authenticated V2 routes. V2 opened a server-backed Number Peg recall question for the selected account memory. Stopped before answering; no review mutation occurred. The account's technique and real item data differ from Figma's fixed Palace sample.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 287 tests. Matched 390 × 844 weak-word practice comparison and native confirmation remain open. The Review screen also retains extra account-backed “Review by memory” rows below the two Figma entry cards; a matched lower-fold comparison remains open.

## 2026-11-30 Custom Palace editor seam review

- Rechecked the 609-line `CustomPalaceEditorScreen`. The screen composes one three-step workflow; persistence/draft hydration, locus geometry/drag state, save/upload, keyboard focus, canvas rendering, and draggable markers already live in focused feature-local hooks or components. No duplicate API client or parallel editor UI was found in this flow.
- Kept the step panels composed in the screen because extracting them would add one-off components with broad state/callback props and no second caller. This is a deliberate no-restructure decision, not a completed audit of every V2 feature. Continue checking large screens when their interaction flow changes.

## 2026-11-30 Progress native comparison

- Compared the live Android Progress route with Figma's `progress-dashboard` screen at a 381 × 846 emulator viewport. The XP hero, four statistic tiles, three destination rows, and bottom tabs align. V2's 300 XP, Level 4, 30 lessons, 49 words, 69% recall, and three rooms are account data; Figma's smaller values are prototype samples. V2 retains the approved Momo art and omits the top-left wordmark per instruction.
- Opened Learning Calendar from Progress and used Back to return. No data or preferences changed. Native emulator verification is complete for the Progress overview; iOS and the detail destinations' native interactions remain open.

## 2026-11-30 Detailed Statistics data comparison

- Inspected the authenticated V2 `/detailed-statistics` route in the live browser. It reports 33 completed practice sessions, 49 memories practiced, 69% first-attempt recall, and seven dated review counts (zero for this account during the displayed period).
- The captured page shows the two result tiles, recall progress track, seven-day chart, and explicit zero-review message. The capture used the wide default browser viewport, so it does not close the matched phone-frame comparison. An Android tap on the Achievements page's Detailed Progress row left the route unchanged; no native statistics claim is made from that attempt.
- Figma's Practice mix chart shows Recognition, Spelling, and Speaking percentages that are prototype-only and are not available from the current backend contract. Kept the server-backed recall and review history metrics; activity-specific breakdowns remain a backend/product gap. Updated the visual checklist and gap analysis. No account data changed; the subsequent matched Android comparison is recorded below.

## 2026-11-30 Detailed Statistics matched comparison

- Compared Figma at a 390 × 844 responsive viewport with the authenticated Android route at 381 × 846. The gradient heading, two-card hierarchy, first-attempt recall track, and seven-day chart all render; real zero counts produce baseline bars instead of the prototype's sample activity.
- Figma's activity interpretation note was missing from V2. Added localized copy beneath the history card; Android Fast Refresh shows it fully visible without clipping. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 287 tests. iOS and full dark-theme comparison remain open.

## 2026-11-30 Notifications inbox localization

- Localized the notification inbox's selection hints/counts, select-all and remove controls, empty state, undo banner, and partial/failure messages through the existing English/Simplified Chinese notifications catalog. Added the localized label for the header's mark-all-read icon action.
- Made relative notification timestamps use date-fns' English or Simplified Chinese locale according to the selected app language.
- Extended catalog coverage for every notifications key and interpolation examples. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 288 tests. No notification records or account state were changed; live native inbox and Simplified Chinese rendering remain unverified.

## 2026-11-30 Review dashboard lower-fold follow-up

- Tried to resume the open matched lower-fold Review comparison. The available 8090 browser session was at `/login`; a second local V2 preview showed “Unable to connect.” The Review route could not be inspected in this session.
- Did not open a review session or change account data. Keep the lower-fold comparison open until the authenticated local runtime is available again.

## 2026-11-30 Workspace validation follow-up

- The root check initially timed out 17 of 70 Admin UI tests at Vitest's default five-second test deadline; one content-library query also exceeded Testing Library's default one-second async query window under the full run. The affected tests passed in isolation or after extending the wait. Set the Admin test deadline to 30 seconds and shared async query wait to five seconds; the subsequent Admin build, lint, and all 70 tests passed.
- The top-level `npm run check` passed end to end after the Admin test-wait adjustment: V1 typecheck/lint and 200 tests, V2 typecheck/lint and 288 tests, Admin build/lint and 70 tests, and all 5 deploy tests. `npm run audit:assets --workspace=apps/mobile-v2` found 69 image files, no unused images, and no missing references.
- `dotnet build MemoPal.slnx` first failed when the running Visual Studio API process locked its Debug output DLLs. Retried with `BaseOutputPath=bin\\goal-validation\\`; solution build succeeded with 37 existing package/analyzer warnings. API unit tests passed 358/358 and integration tests passed 153, with 6 optional PostgreSQL tests skipped because `MEMOPAL_CREDIT_TEST_CONNECTION` was not configured.
- The review route comparison is still blocked on an authenticated browser session. Admin bundle output also reports one ~1.1 MB JavaScript chunk; review code splitting separately if it becomes a performance issue.

## 2026-11-30 API runtime verification follow-up

- Reopened the authenticated V2 `/detailed-statistics` route in the local browser and Android emulator. The page shell rendered, but live practice results and review history displayed their explicit load-error states.
- Visual Studio is running the existing API process (PID 18976) under the debugger and repeatedly pauses on `System.OperationCanceledException` in `AccountRestrictions.IsRestrictedAsync` for thread-pool requests. Resuming once immediately paused on another canceled request; the API health call still times out.
- Account data remained unchanged. This observation was superseded by the runtime recovery recorded below.

## 2026-11-30 API runtime recovery and live screen comparison

- The local API had paused on user-unhandled `TaskCanceledException` during ordinary request cancellation. Disabled that exception's user-unhandled break in the active Visual Studio session and resumed the existing process; no source code or account state changed.
- `/health` and `/swagger/v1/swagger.json` returned HTTP 200. Authenticated browser and Android emulator retries both loaded Detailed Statistics: 33 completed sessions, 49 memories practiced, 69% first-attempt recall, and seven days with zero scheduled reviews. Both show the zero-period message and the activity interpretation note.
- Compared Figma Make's Detailed Statistics route with the live screen. Figma's Recognition/Spelling/Speaking percentages and nonzero sample bars are prototype data absent from the current API contract; V2 retains account-backed recall and review metrics. The app and prototype captures were not at matched 390 × 844 viewports, so matched-frame sign-off remains open. No review was started and no data was changed.
- Rechecked Review in the authenticated browser. The Figma route ends after Weak Words and My Vocabulary; V2 adds live “Review by memory” shortcuts under those cards. Kept these scoped review actions because they are backed by distinct account queues. The lower-fold content is verified, but the current captures use different viewport dimensions; repeat at matched 390 × 844 before visual sign-off.

## 2026-11-30 Review queue compactness and localization

- Kept Weak Words and My Vocabulary as the two primary cards from the Figma hierarchy, then collapsed the additional account-backed memory queues under an expandable “Review by memory” row. Expanding it exposes all existing per-memory routes and live due counts; no review was started and no account state changed.
- Localized Review's headings, due labels, actions, statistics, loading/offline/error/empty states, and queue labels in English and Simplified Chinese. Reused the existing menu row's expanded accessibility state and added a visible expanded chevron. Added translation catalog/interpolation coverage.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 289 tests. The authenticated browser showed the compact hierarchy and expanded seven-memory list. Its captured viewport was shorter than the 390 × 844 Figma comparison; matched lower-fold visual sign-off remains open.

## 2026-11-30 V2 typography consistency audit

- Audited all 233 TSX files that render text or inputs. Screens use the shared `AppText` and `AppTextInput` wrappers; the V2 ESLint config rejects direct React Native `Text`/`TextInput` imports outside those wrappers and rejects literal `fontFamily`, `fontSize`, and `fontWeight` style values in feature code.
- Removed two duplicated raw weight strings from the central family-to-weight mapping. Nunito family aliases and weights now resolve through the named `fontFamilies` and `appFontWeightValues` tokens in `src/theme/designSystem.ts`; screen styles remain adjustable centrally.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 289 tests. This confirms the typography enforcement and mappings; screen-by-screen visual fidelity and native iOS font rendering remain part of the open QA scope.

## 2026-11-30 Custom Palace editor localization cleanup

- Moved the editor's remaining inline English/Chinese photo-picker error, invalid-locus warning, draft warning, create title, and step progress into the shared Palace translation namespace. The screen now obtains all of this visible copy through `useTranslation`, with an interpolation check for the active step in both supported languages.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 290 tests. This source/catalog change was not visually rendered on device in both languages; continue the matched-screen QA.

## 2026-11-30 Scan Memory localization follow-up

- Moved the study-course and word-list scan titles/descriptions from inline language conditionals into the existing `memoryComposer` translation namespace. Standard memory scan copy and its OCR flow remain unchanged.
- Added completeness coverage for all scan-prefixed strings in English and Simplified Chinese. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 291 tests. Native variants and their user journeys remain part of open device QA.

## 2026-11-30 Library entry labels localization

- Replaced the Library screen's inline bilingual title, memory-method help, and filter labels with entries in its existing `library` namespace. Route behavior and filter values are unchanged.
- Added English/Simplified Chinese catalog checks. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 292 tests. Visual and native Library QA remain open.

## 2026-11-30 Memory Composer help localization

- Moved the inline bilingual “How this works” action and three instructional steps into the existing `memoryComposer` namespace. No composer flow or help-sheet behavior changed.
- Added English/Simplified Chinese translation coverage. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 293 tests. `MemoryComposerScreen` no longer selects UI copy with inline language conditionals; other feature-level conditionals remain under review.

## 2026-11-30 Predefined lesson collection localization

- Moved the add-to-library button's pending/idle labels and download error toast into the existing `practice` namespace. The screen still selects lesson titles and descriptions using the requested content language; that data selection is not UI copy and remains unchanged.
- Added English/Simplified Chinese translation checks. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 294 tests. Native collection download flow and visual comparison remain open.

## 2026-11-30 Lesson collection source label reuse

- Reused the existing `practice.courseCollection` translation for the collection card source label in the lesson library, removing its inline English/Chinese copy. Authored collection and lesson title/description selection remains data-driven by language.
- Extended the collection translation coverage check. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 294 tests. Native and matched Figma visual verification remain open.

## 2026-11-30 Native Review live comparison follow-up

- Reauthenticated the local V2 web session and checked the Android 16 emulator. The API-backed Review screen finished loading with 36 due, 10 upcoming, 14 needing practice, and 10 recently recalled. The collapsed “Review by memory” row appears after Weak Words and My Vocabulary. No review session was started and no account state changed.
- Compared the Figma Review device frame with Android at close dimensions (Figma 390 × 844 CSS; Android capture 381 × 846 px). The V2 hierarchy places both reference entry cards before the additional account-backed queue. The Figma accessibility tree lists its title and eyebrow, but the current screenshot frame omits that header area, while Android shows its header; therefore the capture is not sufficient for a complete top-fold visual sign-off. Keep exact frame positioning and matched lower-fold comparison open.

## 2026-11-30 Figma Review preview scroll correction

- Resolved the missing-header discrepancy from the prior Review comparison. Figma's desktop `.phone-frame` is a vertically scrollable 390 × 844 container; the previous screenshot was captured after scrolling that frame down. Scrolling the frame back to the top restored the `KEEP MEMORIES FRESH` eyebrow and `Review` heading, both confirmed in the updated screenshot and accessibility tree.
- At the top position, V2 displays the matching eyebrow and `Review` heading, with its requested omission of the Figma MemoPal brand row. Figma's brand row remains part of its reference; it is not a V2 regression under the accepted redesign instruction.
- Header/top-fold comparison is now visually verified. Lower-fold comparison at a truly matched viewport remains open because the host/browser window clips the scaled phone frame; no account state was changed.

## 2026-11-30 Journey dependency recheck

- Re-ran `curl.exe --fail --silent --show-error http://localhost:5080/v1/journey/catalog | node deploy/compare-journey-publication.mjs -`. Localhost currently publishes five courses and nine lessons. The comparator reports nine publication entries requiring review: seven word-image field changes and two removed courses. It reports no difference between the installed V2 bundle and the checked-in starter edition.
- This is current evidence to retain Journey publication and compatibility routes until the removed content and saved Palace references are reconciled. The endpoint comparison is read-only; no backend or account data was changed.

## 2026-11-30 Native Review queue expansion

- On the Android emulator, expanded the Review-by-memory disclosure and observed all seven additional memory-specific queue entries in the scrollable Review content. The user-provided account's queue remained API-backed; no review entry was opened and no recall or schedule mutation occurred.
- This verifies native expand/collapse affordance rendering and the extra queue content beyond the initial fold. Full matched lower-fold comparison with Figma remains open.

## 2026-11-30 V2 top-left branding audit

- Searched V2 feature and shared-component display strings for MemoPal logo/wordmark use. No top-left brand row remains. The only visible product-name labels found are on Help & About (centered identity) and as the Help & About settings-row subtitle; neither is a page-header brand row.
- The Android Review header capture shows its eyebrow/title aligned at the page gutter with no additional MemoPal mark.

## 2026-11-30 Journey route/source audit and full checks

- Confirmed the current API source no longer registers the legacy Journey catalog, progress, checkpoint, Admin publishing, or account learning-settings routes. `RetiredJourneyRoutesTests` passed, verifying 404 for all nine legacy actions. A Visual Studio API process on localhost:5080 still serves the old catalog from its loaded build; do not use that response as source behavior.
- Removed the orphan `shared/journey/catalog.ts`: repository search found no imports/callers, it had no package manifest, and the monorepo workspaces do not include `shared/*`. Kept the starter catalog, archived settings, and Journey media because the seed uses the catalog and persisted Palace scenes still reference those assets.
- Corrected deployment and backend status docs to distinguish source route removal from external rollout, and to keep the legacy catalog/media data until backup/reference migration evidence exists. Production traffic and database inventory remain unverified.
- `npm run check` passed: V1 200 tests, V2 294 tests, Admin 70 tests across 22 files, and 5 deployment comparator tests. `dotnet build MemoPal.slnx --artifacts-path .artifacts/validation` passed; 358 unit tests passed; 153 integration tests passed and 6 PostgreSQL-only tests were skipped because the test connection is not configured. The normal .NET output path was locked by the running Visual Studio/API process, so validation used isolated artifacts.
- Existing warnings remain: NuGet security advisories for `System.Security.Cryptography.Pkcs` and `System.Security.Cryptography.Xml`, V1 lint warnings, and an Admin large-chunk advisory. No production or account data was changed.

## 2026-11-30 Course description fallback correction

- The course hero now trims the authored public course description and renders that text only when non-empty. It no longer substitutes the author display name into the description slot, matching the Figma course-detail content hierarchy.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 294 tests. API integration coverage already verifies descriptions in public course list/detail and owned-course responses.
- Live authenticated course-detail rendering and native interaction QA remain open: the public course endpoint requires authentication, and no fresh signed-in visual capture was obtained in this pass.

## 2026-11-30 Authenticated public course detail

- Opened `/community/education/system-v2-everyday-english` in the signed-in local V2 browser. The live route rendered the API-backed Everyday English title, authored description, five course units, 25 study cards, zero-percent account progress, and course actions. No practice or save action was triggered.
- The course description fix is now confirmed against a populated authenticated response. This is content/render evidence only: the Android emulator obscured the browser and prevented unit interaction and matched-frame screenshot verification. Keep those QA items open.

## 2026-11-30 Android course overview and unit expansion

- On the authenticated Android 16 emulator, opened Discover → Everyday English. The native overview rendered the live description, five units, 25 study cards, account progress, Momo hero, and bottom tabs. Expanding Unit 1 revealed the Everyday Words lesson with three questions and the 10-card unit summary.
- Stopped before opening the lesson. No course save, assessment, review, or account mutation occurred. This verifies native overview and disclosure interaction; matched native Figma comparison and the remaining course/lesson states are still open.

## 2026-11-30 Memory Library stale style cleanup

- Re-audited the 556-line Library screen as a representative large feature module. Its cards, sheets, folder editing, and mutations already sit behind feature-local components and hooks, so no extra module split was justified. Removed ten private style definitions left behind by the replaced filter/view layout; a source scan now finds every remaining StyleSheet key referenced.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 294 tests. `git diff --check` passed. No library behavior or data flow changed.

## 2026-11-30 Discover and Premium stale style cleanup

- Removed the unused hero and quick-link style block from Discover Memory Sets, including the retired open-action/separator styles, plus the unused selected-plan text style from Premium. The current screens use feature components and the newer card/control styling; no rendered references depended on the removed definitions.
- A source scan found no unreferenced StyleSheet keys in either reviewed screen. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 294 tests. These changes affect no screen behavior or checkout availability.

## 2026-11-30 Number Peg stale style cleanup

- Removed five unused filter-chip styles from Number Peg Memories after confirming the screen now uses the shared `LearningChoiceMenu`, and removed the obsolete hero emoji/eyebrow styles from Number Peg Home after the story hero moved into `NumberPegStoryHero`. Kept the typography import still used by the Memories subtitle.
- A source scan found no unreferenced styles in either screen. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 294 tests. No user-facing behavior changed.

## 2026-11-30 Additional dead-style cleanup

- Removed the unused score-reward card styles left in Community Leaderboard after that presentation was replaced, the unused saved-note style on public course detail, and unused copy/share action spacing styles on public memory detail. Kept the dynamic status variants used by assignment cards.
- Focused V2 checks passed: TypeScript, Expo lint, and all 294 tests. `git diff --check` passed. No rendered behavior changed.

## 2026-11-30 Memory Composer stale style cleanup

- Removed nine unreferenced card, label, hint, description, and “Best for” styles left from the previous composer layout. Current selectable goals, input controls, recommendations, and technique cards keep their existing feature-local styles.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 294 tests. `git diff --check` passed. No behavior or server flow changed.

## 2026-11-30 Android route navigation follow-up

- The emulator was on the untouched Create a Room template screen. Android Back returned to Memory Academy without saving or changing room data. A tap intended for Learn did not navigate, and the emulator accessibility tree exposed only emulator controls, not app elements. Stopped without editing the room or opening an assessment. Native lesson preview/back verification remains open; prior course overview and unit disclosure observations remain the available device evidence.

## 2026-11-30 Codebase audit and asset validation follow-up

- Reconciled the codebase audit's stale LibraryScreen line count against the current tree (569 lines; still among 12 screens above 500 lines). The V2 asset audit found 69 images totaling 12,339,639 bytes, with no unused files or missing references.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 294 tests, including the Nunito typography token and no-hardcoded-family guards. This adds current validation evidence; native lesson preview/back and the broader matched-screen visual audit remain open.

## 2026-11-30 Full repository validation

- `npm run check` passed V1 typecheck/lint and 200 tests, V2 typecheck/lint and 294 tests, Admin production build/lint and 70 tests, plus all 5 deploy tests. Existing warnings remain: six V1 ESLint warnings, Admin's large-chunk notice, and non-failing jsdom pseudo-element diagnostics.
- `dotnet build MemoPal.slnx` initially could not copy outputs because the running Visual Studio/API process held the default API binaries. Rebuilt the full solution with `BaseOutputPath` under the system temp directory; build passed with 0 errors and 22 warnings. Warnings include existing NuGet advisories for System.Security.Cryptography.Pkcs/Xml and analyzer/nullability diagnostics.
- API tests against that isolated build passed 358 unit tests and 153 integration tests; 6 PostgreSQL-dependent integration tests were skipped because their database precondition was unavailable. The user-facing dev API was not stopped or replaced.
- The full redesign remains incomplete: native course lesson preview/back, iOS, matched-screen visual review, and production Journey client/Admin/reference reconciliation are still open.

## 2026-11-30 Journey client dependency audit

- Searched the current V2 and API source for Journey catalog/progress HTTP route usage after the server endpoints were retired. No V2 client calls remain. The Palace “journey” screen and cards are presentation over Memory Set and Memory Review APIs, so they do not depend on the removed Journey backend contracts and remain valid product UI.
- The production client/Admin traffic and saved Palace references remain unverified; preserve catalog/checkpoint data and Journey media until that external cutover audit is complete.

## 2026-11-30 Native course lesson preview follow-up

- Re-entered the signed-in Android course overview using screenshot-mapped UI taps. It rendered the Everyday English course, 5 units, 25 study cards, zero account progress, and an expanded unit with a 3-question lesson summary.
- Source review confirms the lesson row is pressable and routes to the existing read-only `MemoLessonPreview`; its Start Lesson button is separate. Repeated native taps landed on a unit row and collapsed or changed the expanded unit instead of opening the preview, so the lesson preview/back behavior remains unverified on device. No practice, answer, save, or account mutation occurred.

## 2026-11-30 Authenticated browser lesson preview and Back

- Reloaded the authenticated `/community/education/system-v2-everyday-english` page in Chrome. The earlier `typography is not defined` toast did not recur; current source imports the shared Education typography alias, and a source scan found no `typography.` use without an import. Treat the toast as stale-session output unless reproduced after a clean reload.
- Expanded Unit 1 and opened its Everyday Words row. The read-only preview rendered the 10 useful words, 12 word games, 3 questions, Cozy Living Room, and a distinct Start Lesson button. Used Back and confirmed return to the course overview with Unit 1 still expanded and progress unchanged at 0%. Did not start practice or change account data.
- Browser preview/back is now verified. Native preview/back and a matched 390 × 844 Figma comparison remain open; this browser window was clipped by the overlaid emulator and is not visual regression evidence.

## 2026-11-30 Memory Rooms localization and dependency audit

- Replaced hardcoded English page, loading/error/empty, room-count/lock, due-review, create-room, and all-memories copy in `MemoRoomsScreen` with the existing typed Palace namespace. Added English and Chinese entries plus interpolation coverage for singular/plural memory counts.
- A package/source/config scan confirmed `@rive-app/canvas` is used by `features/profile/companion/rive/export-portraits.mjs` to render bundled Momo portraits. Retained the V2 development dependency; it is not dead weight.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 295 tests. `git diff --check` passed with existing line-ending warnings.

## 2026-11-30 Profile overview localization

- Replaced the Profile overview's hard-coded English titles, navigation labels, loading/error status, level and XP/badge summary with typed `profile` translations in English and Chinese.
- Added bilingual interpolation coverage for level and badge counts. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 296 V2 tests.


## 2026-11-30 Profile editor localization

- Replaced the Profile editor's hard-coded headings, field labels, photo actions, save states, and companion link with typed English/Chinese profile-catalog entries. Account loading and editor feedback follow the same catalog.
- Added bilingual key coverage and verified save-button copy in the localization test; `npm run check:mobile-v2` passed TypeScript, Expo lint (0 errors; an unused catch binding was removed and the check rerun), and all 296 V2 tests.


## 2026-11-30 Course catalog localization

- Localized the V2 course catalog's title, search accessibility label, category chips, loading/error/empty states, lesson count, featured-course action and progress accessibility label, filters link, and leaderboard link in English and Chinese. Course audience metadata now follows the selected app language.
- Added translation and interpolation assertions for both locales. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 297 V2 tests.


## 2026-11-30 Assignments disclosure copy

- Moved the bilingual Invitations & account disclosure heading into the existing education copy catalog and removed the last inline language switch from the assignments overview.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 297 V2 tests.


## 2026-11-30 Memory Techniques localization

- Moved the seven Memory Techniques titles, summaries, 21 instructional steps, action labels, page headings and unavailable state into the shared Memory Academy translation catalog. The selected app language now controls both the list and detail pages.
- Added completeness assertions across all technique keys in English and Chinese. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 298 V2 tests.



## 2026-11-30 Achievements screen copy consolidation

- Moved the Achievements page headings, load/error/empty states, earned/locked labels, and links to reward history and detailed progress into the existing English/Chinese achievements catalog. The pre-grid auth loading state now uses the same selected-language copy.
- Extended bilingual catalog assertions. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 298 V2 tests.


## 2026-11-30 Guest starter save recovery

- The guest save flow previously discarded its cached draft when leaving after a failed transaction. This could lose the recall result after the Memory Set create succeeded but the practice-attempt request failed. Leaving now keeps the draft after an error, so the learner can return and retry; the action is labeled Retry Save.
- Extracted the two-step guest save transaction into `saveGuestStarterDraft` and added a regression that fails the recall submission after memory creation, retries, and verifies both requests retain identical idempotency identities and payloads. Focused `guestStarter.test.mjs` passed all 9 tests. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 299 V2 tests.


## 2026-11-30 Shared page-gutter token consolidation

- Moved the shared 22-point page gutter from the version-named `memoPalV2Layout` export into `appLayout.pageGutter` and migrated its app-wide and feature callers. The numeric reference measurement is unchanged; the theme API now exposes it alongside the other shared layout tokens.
- Updated the theme token regression and corrected the codebase audit: the compatibility module has no source importers and is no longer present. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 299 V2 tests.


## 2026-11-30 Repository-wide validation follow-up

- `npm run check` passed: V1 200 tests, V2 299 tests, Admin production build/lint and 70 tests across 22 files, and all 5 deployment comparator tests.
- Existing warnings remain: six V1 lint warnings, the Admin bundle-size advisory and test-environment Ant Design/JSDOM notices. V2 typecheck/lint/tests completed without a failure. No backend sources changed in this validation pass.

## 2026-11-30 Shared header theme cleanup

- Removed redundant light-theme color defaults from `CommonHeader`; its solid background, title, and description already use the active theme. This keeps the component's styling source clear and avoids stale fixed-color defaults.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 299 tests. `git diff --check` passed; Git reported existing line-ending conversion warnings in unrelated dirty files.

## 2026-11-30 Level-up modal semantic theme

- The level-up dialog surface, supporting copy, and reward badge used fixed light-palette colors even though V2 supports a selected dark theme. They now use the active theme's surface, secondary text, and success roles. The dark celebration hero and its decorative accent colors remain intentional fixed artwork styling.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 299 tests. `git diff --check` passed; Git reported existing line-ending conversion warnings in unrelated dirty files.

## 2026-11-30 Remove unused XP progress component

- A caller scan found no use of the shared `LevelXpProgressBar`; the Learn screen imported only its XP calculation helper. Moved that helper into `features/gamification/shared/utils/levelProgress.ts`, added input and boundary tests, updated Learn's import, and removed the unused component file and its presentation-only dependencies.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 301 tests. `git diff --check` passed; Git reported existing line-ending conversion warnings in unrelated dirty files.

## 2026-11-30 Shared sheet style cleanup

- Removed static Light-theme defaults and unused state styles from `CustomBottomSheetModal` and `PreferenceSelectionSheet`. Their rendered sheet surfaces, indicators, text, options, and selection states already receive the active theme, so the static defaults obscured the actual styling source.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 301 tests.

## 2026-11-30 AppImage fallback cleanup

- Removed the unused `fallbackSource` prop (it had no implementation or callers) and the fixed gray backing from `AppImage`. Transparent artwork now reveals its parent surface as the component's explicit `placeholder={null}` behavior describes; default blurhash loading remains unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 301 tests. `git diff --check` passed; Git reported existing line-ending conversion warnings in unrelated dirty files.

## 2026-11-30 Course draft confirmation copy

- Moved the bilingual unit-delete and unsaved-exit confirmation strings from `EducationCreateCourseScreen` into the existing Education copy catalog. The destructive actions and navigation behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 301 tests.

## 2026-11-30 Profile settings localization

- Moved the settings menu, guest-progress confirmation, and privacy disclosures/states out of inline English/Chinese ternaries and into the typed Profile translation namespace. Added a regression that checks all added settings keys exist in both English and Simplified Chinese. Server-authored privacy-policy sections and settings behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 302 tests.

## 2026-11-30 Reminder settings localization

- Moved the Reminder Settings screen's device/web guidance, review and daily reminder labels, time-field guidance, permission state, save state/action, and inbox link into the Profile catalog. Existing notification scheduling, permissions, rollback, and accessibility behavior are unchanged. A source scan confirms this screen no longer uses inline `zh ?` copy.
- The added catalog key checks and `npm run check:mobile-v2` passed TypeScript, lint, and all 302 tests. A combined follow-up shell command returned 1 only because its final `rg` correctly found no inline locale ternaries in this screen.

## 2026-11-30 Shared Education UI copy

- Moved the reusable Learning UI labels and interpolation helpers from `LearningUi`'s inline English/Chinese ternaries into the existing typed Education catalog. `useLearningCopy` remains the presentation-facing adapter, so consuming components and their behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 302 tests. TypeScript checks the adapter against both locale objects because the catalog lookup returns their shared key surface.

## 2026-11-30 Personal Courses localization

- Moved the Personal Courses screen's bilingual headers, filters, search labels, counts, empty/error states, accessibility labels, and removal confirmations into the typed Education catalog. Source behavior and account-backed content are unchanged; the screen has no remaining inline `zh ?` branches.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 302 tests.

## 2026-11-30 Personal Course detail localization

- Moved the Personal Course detail screen's practice/read status, navigation actions, memory-room action, course progress labels, and loading/draft/error copy into the typed Education catalog. The screen has no remaining inline locale branches; course and progress behavior is unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 302 tests.

## 2026-11-30 Course authoring copy consolidation

- Moved the course editor's user-facing validation, draft/recovery states, AI price/generation messages, suggestion review labels, step labels, save states, and actions into the typed Education catalog. The remaining locale branches select the authored course/meaning language, and save-error formatting remains in its existing utility. Hook dependencies were updated with the catalog functions.
- `npm run check:mobile-v2` passed TypeScript, lint without warnings, and all 302 tests. The screen now has no inline bilingual display-copy branches.

## 2026-11-30 Course authoring Basics localization

- Moved the Basics step's prompts, input accessibility label, advanced content-type and difficulty options, and manual/paste/photo entry mode labels into the typed Education catalog. Content-language choices retain their language names; authoring behavior is unchanged. The component has no remaining inline locale branches.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 302 tests.

## 2026-11-30 Course authoring Units localization

- Moved unit naming, entry editing, bulk paste/scan actions, dynamic content-type labels, accessibility copy, placeholders, and authoring guidance into the typed Education catalog. The Units component no longer has inline locale branches; unit editing and import behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 302 tests.

## 2026-11-30 Shared icon theme default

- Updated the centralized icon renderer to use the active semantic theme's ink color when callers do not supply an explicit color. Explicit icon colors and fills remain supported; defaults now respond to Light/Dark changes. Added a regression assertion that the shared default is theme-driven.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 303 tests.

## 2026-11-30 Community Explore localization

- Moved the Community Explore hero and its Courses/Leaderboard shortcut labels and descriptions into the existing Library namespace. The header now consumes typed translation keys rather than selecting UI copy inline; navigation and artwork are unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 304 tests.

## 2026-11-30 Account screen localization

- Moved the Account screen's identity-mode labels, heading, loading state, profile action and sign-out description into the existing Profile catalog. Removed its inline locale branches; authentication, profile navigation and sign-out confirmation behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 304 tests.

## 2026-11-30 Native Vocabulary data and search capture

- Reached My Vocabulary from the Review dashboard on the Android emulator and observed 71 live account-backed words with search, stage filters, and listen controls rendered. Native text entry changed the search query and reduced the list to the no-match state, confirming the query updates results; exact-word matching remains unverified. The initially missed audio taps were due to emulator window coordinates; with the corrected offset, activating `book` changed its listen control to the stop icon, confirming the Android speaking state. Audible output remains unverified. No favorites or account data were changed.

## 2026-11-30 Number Peg composer copy consolidation

- Moved the remaining bilingual start, batch-generation, and generation-wait labels from the composer and story card into their existing typed feature copy catalog. Removed the now-unneeded language prop from the story card; generation and save behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 305 tests. `git diff --check` passed; Git reported existing line-ending conversion warnings in unrelated dirty files.

## 2026-11-30 Repository handoff validation

- `npm run check` passed across V1 mobile, Mobile V2, Admin, and Journey deployment comparison tests. V1 lint reported six existing warnings; Admin tests reported expected jsdom/Ant Design warnings.
- `dotnet build MemoPal.slnx` passed with isolated `--artifacts-path` output so Visual Studio could keep serving the existing API build. API unit tests passed (358/358); integration tests passed (153) with six PostgreSQL-only cases skipped because a PostgreSQL test service was unavailable. The solution restore/build reports known NuGet vulnerability advisories for `System.Security.Cryptography.Pkcs` and `System.Security.Cryptography.Xml` 10.0.11, plus existing nullability/xUnit analyzer warnings.
- An initial concurrent .NET build/test attempt collided on the shared default build output while Visual Studio held the API DLLs; that attempt was discarded and the isolated sequential checks above passed.

## 2026-11-30 Central typography enforcement

- A source scan confirmed that literal font families, numeric font sizes, and literal weights are confined to the shared design-system module. Added a theme regression that rejects screen-local numeric font sizes and literal font weights, alongside the existing family and NativeWind typography checks. Figma text metrics and rendering remain unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 306 tests. `git diff --check` passed; Git reported line-ending conversion warnings in unrelated dirty files.

## 2026-11-30 Vocabulary search regression

- Added focused coverage that Vocabulary search matches a whitespace-trimmed, case-insensitive exact word and a meaning, and yields no rows for an unrelated query. This complements the Android observation that native input changes the displayed results. Audibly hearing native TTS remains unverified.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 307 tests. `git diff --check` passed; Git reported line-ending conversion warnings in unrelated dirty files.

## 2026-11-30 Education assignment copy catalog

- Consolidated the assignment workspace hero, filters, and empty-state bilingual UI copy into the existing Education catalog. Removed locale branching from `EducationAssignmentsList`; assignment filtering and loading behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 307 tests.

## 2026-11-30 Learning preferences copy catalog

- Moved the Learning Preferences screen title, accessibility descriptions, save action, and save/error states into the shared profile translation catalog. Removed its inline locale branches without changing preference persistence or save behavior.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 307 tests.

## 2026-11-30 Companion learning copy catalog

- Moved shared Companion learning presence messages, interaction labels, and answer feedback into the existing companion translation namespace. The component now selects messages by typed state key; animation, haptic, and navigation behavior are unchanged.
- Added English/Simplified Chinese catalog coverage for the new Companion learning strings.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 308 tests.

## 2026-11-30 Learning preferences card localization

- Moved the shared Education learning-preferences card's inline, compact, loading, error, and modal copy into the existing Education catalog. Added English/Simplified Chinese source coverage. Query, recommendation, and save behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 309 tests.

## 2026-11-30 Premium screen copy consolidation

- Moved Premium cycle, entitlement, renewal, credit, cancellation, and unavailable-checkout copy into the existing subscription catalog. Account-synced dates now follow the selected app language. Store checkout remains disabled; entitlement and cancellation operations are unchanged.
- Added both-locale key coverage and interpolation checks. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 310 tests.

## 2026-11-30 Course overview and lesson preview copy

- Moved the course overview and lesson preview labels, progress summaries, detail counts, empty state, and actions into the Education catalog. Kept language selection for course-audience content and all authored course/lesson titles and descriptions unchanged.
- Added English/Simplified Chinese catalog-definition coverage. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 311 tests.

## 2026-11-30 AI Credits screen copy

- Moved wallet labels, generation and transaction states, empty/error states, and top-up guidance into the existing Number Peg catalog. Credit dates now follow the selected app language. Server balances, costs, generation history, and checkout availability remain authoritative.
- Added both-locale catalog and interpolation coverage. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 312 tests.

## 2026-11-30 Draft practice preview copy

- Moved the draft preview headings, selection/undo actions, question-type labels, answer controls, and empty states into the Education catalog. Generated question prompts, choices, explanations, and answers remain content data; include/remove and undo behavior are unchanged.
- Added English/Simplified Chinese catalog-definition coverage. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 313 tests.

## 2026-11-30 Guest word activity localization

- Moved guest discovery, listening, speaking, spelling, recognition feedback, audio fallback, and accessibility labels into the existing English/Simplified Chinese onboarding catalog. Activity sequencing, speech recognition, recording, and answer behavior are unchanged.
- Added bilingual catalog and interpolation checks. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 314 tests. Native speech behavior remains unverified because the guest lesson could not be opened from the current emulator screen; microphone permission is still awaiting user confirmation.

## 2026-11-30 Guest starter and room flow localization

- Moved the guest learner, goal, and level setup, lesson preview, room placement, recall prompts, progress labels, feedback, and result actions into the typed English/Simplified Chinese onboarding catalog. Authored lesson and room names and associations remain content; navigation and recall behavior are unchanged.
- Extended both-locale catalog and interpolation coverage. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 314 tests. Native rendering and speech interaction remain pending emulator route access and microphone approval.

## 2026-11-30 Guest starter save and completion localization

- Moved completion actions and the signed-in guest save screen’s headings, description, pending/retry states, empty state, and navigation labels into the typed English/Simplified Chinese onboarding catalog. Interpolated room names remain authored content. Save, retry, idempotency, and navigation behavior are unchanged.
- Added bilingual catalog and description interpolation coverage. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 314 tests; `git diff --check` passed. Native route and speech interaction remain unverified.

## 2026-11-30 Android lesson route diagnosis correction

- Source inspection confirmed `/guest-lesson` redirects authenticated users to `/`, so the Review screen after the deep link is expected auth-guard behavior. Signed-in packaged lessons use `StarterPracticeGame` from `EducationPublicCourseScreen` and are the appropriate native speech-verification route.
- A fresh Android screenshot showed the Learn tab, but CUA taps at the displayed tab target did not change routes. Native lesson/speech verification remains open; microphone access has not been granted.

## 2026-11-30 Public course lesson copy consolidation

- Moved the public course screen's fallback header, preview/lesson/overview labels, loading and unavailable states, room save feedback/actions, and study/game progression labels into the existing Education catalog. The screen has no remaining inline `ui.zh` copy branches; lesson navigation and API behavior are unchanged.
- `npm run check:mobile-v2` passed TypeScript, lint, and all 314 tests. `git diff --check` passed. Authenticated native lesson/speech verification is still open.

## 2026-11-30 AI credit purchase copy consolidation

- Moved the AI credit purchase screen's bilingual headers, custom amount/range labels, pack units, store-unavailable messages, premium description, retry state, and footnote into the existing Number Peg catalog. Credit counts and currency use the selected app locale. No purchase behavior was added; checkout remains disabled without store and receipt verification.
- Added bilingual catalog and interpolation coverage. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 315 tests; `git diff --check` passed.

## 2026-11-30 Palace recall answer concurrency coverage

- Named and tested the Palace recall answer-check and advance guards, and connected the session screen to those guards. The checks prevent empty submissions, duplicate in-flight answer checks, advancing before a response is stored, duplicate advances, and changes while the attempt is finishing.
- No test dependency was added. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 317 tests; `git diff --check` passed. Direct hook route-switch rendering and native keyboard/resume QA remain open.

## 2026-11-30 Native speech permission configuration audit

- Verified `app.config.ts` registers `expo-speech-recognition` with explicit microphone and speech-recognition permission messages and the Android Google speech service query. The generated `apps/mobile-v2/android/app/src/main/AndroidManifest.xml` contains `android.permission.RECORD_AUDIO`; the existing `buildConfig.test.mjs` checks the plugin configuration.
- The emulator currently reports the runtime microphone permission as denied. No manifest/configuration defect was found. Live recognition still requires the user to authorize microphone access and the authenticated packaged-lesson route to be opened on-device.

## 2026-11-30 Vocabulary empty-state readability

- Moved the Vocabulary screen's no-results message selection out of nested JSX conditionals into named sequential conditions. Search and filter priority, localized messages, and rendering conditions are unchanged.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 317 tests. Native screen behavior was not changed or re-tested.

## 2026-11-30 Shared translation catalog organization

- Split the 33 shared English/Chinese namespaces into typed modules under `src/core/i18n/catalogs/`. The aggregator now defines the same `translations` shape used by `useTranslation`, notifications, and existing screens; feature namespaces and translation keys remain unchanged.
- Added a regression that compares namespace and key sets across both locales. It found three Library keys present only in Chinese; added English labels so the two locale contracts match and English memory details do not display raw translation keys.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 318 tests after the parity fix; `git diff --check` passed with only existing line-ending warnings in unrelated files.

## 2026-11-30 Repository-wide frontend validation

- `npm run check` passed V1 typecheck/lint and 200 tests; Mobile V2 typecheck/lint and 318 tests; Admin production build/lint and 70 tests; and all 5 Journey publication comparison tests.
- Existing warnings remain: six V1 lint warnings, the Admin bundle-size advisory and jsdom/Ant Design notices. At that validation point, the architecture audit counted 723 source files, 22 features, 82 feature screens, and 33 shared locale namespace modules; the subsequent shared retry catalog brings these to 724 source files and 34 locale namespaces.

## 2026-11-30 Current worktree API validation

- `dotnet build MemoPal.slnx --artifacts-path .artifacts/current-goal-validation` passed with zero errors. The build reported 37 existing package/compiler/analyzer warnings, including NuGet vulnerability advisories for `System.Security.Cryptography.Pkcs` and `System.Security.Cryptography.Xml` 10.0.11.
- Unit tests passed 358/358. Integration tests passed 153/153 with six PostgreSQL-only cases skipped because the test connection is unavailable. All output stayed under the isolated artifacts path, leaving the running API binaries untouched.

## 2026-11-30 Course header and action menu follow-up

- Matched the Figma course header by moving Save/Remove into the existing overflow action sheet. The 28 px “Everyday English” title now fits beside Back at 390 px; save, share, and report remain available. Browser visual review confirmed the full title and all three menu actions. No course progress or saved state was changed.
- Opening the menu also reproduced a React 19 `element.ref` deprecation error in the browser console. Source tracing identifies `react-native-gesture-handler@2.28.0` `src/web/utils.ts:isRNSVGNode`, which reads `node.ref` during `GestureDetector` rendering; Bottom Sheet invokes that web gesture path. The app sheet wrapper and menu icon do not introduce the read. Keep this as an upstream compatibility issue; retest after an Expo-compatible Gesture Handler update. The menu remained functional after the warning.
- The browser preview was clipped by docked DevTools, so this verifies title fit and menu contents rather than full-frame pixel parity. V2 typecheck, lint, and all 319 tests passed in the preceding check run; `git diff --check` passed.

## 2026-11-30 Education shared button seam cleanup

- The `LearningAppButton` module only re-exported `components/ui/AppButton` without adding Education behavior or presentation. Three Education callers now import the shared button directly, and the alias module was removed. Existing Education `AppButton` consumers already used the shared component, so visual variants, accessibility props, and behavior remain centralized.
- `npm run typecheck`, `npm run lint`, and `npm run test` passed from `apps/mobile-v2`; all 319 tests passed. `rg` found no remaining `LearningAppButton` references and `git diff --check` passed.

## 2026-11-30 Deployment preflight hardening

- The local `deploy/.env` omits `MEMOPAL_PRIVATE_UPLOADS_PATH`, which made `docker compose config` fail on its private attachment mount. Added this key to the deploy workflow's required-variable check, absolute-path validation, and directory creation so a missing value fails before pulls, container replacement, or seeding. Existing `deploy/.env.example` and setup docs already specify the path.
- Validated workflow YAML syntax, the embedded remote Bash block with Git Bash `bash -n`, and Compose configuration with the required private path supplied. The local `.env` remains unchanged; its missing value does not establish the remote UAT server's configuration.

## 2026-11-30 Scan flow presentation seam

- Moved the scan choose, processing, review, and inline-message views plus their screen-specific styles into `features/memory-composer/components/ScanMemoryStateViews.tsx`. `ScanMemoryScreen.tsx` now composes these views and owns only route selection, back handling, draft consumption/creation, and the transition callbacks. OCR/photo state remains in `useMemoryPhotoScan`; draggable-row behavior remains in `DraggableMemoryItemRow`.
- The screen dropped from 593 to 174 lines; the state-view module is 429 lines and keeps the related phases and their shared visual language together. No new persistence, navigation, or OCR logic was introduced.
- `npm run check:mobile-v2` passed typecheck, lint, and all 319 tests. `git diff --check` passed.

## 2026-11-30 Education seed manifest ownership

- Moved the active V2 Education seed JSON from `Assets/Journey` to `Security/EducationV2Starter.v1.json`, where the existing seeder owns it. Removed the Journey-era embedded resource alias and unnecessary publish-copy rule; updated the guest parity test and publication comparator to read the canonical manifest.
- Kept `Assets/Journey/Media` and its static path because saved Palace scenes still reference these images. No persisted rows or media files were modified.
- `npm run check:mobile-v2` passed typecheck, lint, and all 319 tests. The Education public-learning and guest-Palace API integration slice passed 14/14; the publication comparator passed 5/5. API NuGet vulnerability and existing analyzer warnings remain.

## 2026-11-30 Welcome centered identity correction

- Source inspection found Figma renders its logo in a centered `.welcome-top` row on Welcome. The no-brand instruction applies to top-left page headers; removing the separate centered Welcome identity was an over-broad interpretation. Restored the centered fish mark and “MemoPal” wordmark with the shared Nunito `welcomeBrand` role; no other page header changed.
- The refreshed V2 browser preview shows the wordmark above Momo, with the headline, supporting text, and both actions still present. The screenshot dimensions did not match Figma (430 × 844 vs 1280 × 720), so this is structural and composition verification only; matched-frame and native checks remain open.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 319 tests; `git diff --check` passed.

## 2026-11-30 Welcome viewport emulation follow-up

- Checked Chrome DevTools responsive mode after setting the requested 390 × 844 dimensions. The page reported a 390 px width but only 502 px `innerHeight` while DevTools was docked; undocking changed the device height to “full” instead of preserving 844 px. This is not valid matched-size visual evidence.
- Updated the visual regression checklist with the specific capture limitation. The Welcome composition is visible, but vertical spacing and full-frame parity remain open. No UI code changed in this follow-up.

## 2026-11-30 Mobile V2 typography lookup audit

- Confirmed font-family names and text-size/weight styles are centralized in `src/theme/designSystem.ts`; a source-level regression already rejects font-family literals outside that token file and uncentralized component typography.
- Removed unsound font-family key casts from the shared `AppText` and `AppTextInput` primitives. They now use a design-system type guard before applying a registered font's fallback weight; unknown families keep their own style without indexing the token map.
- Added coverage for registered, unknown, and prototype-key font names. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 320 tests. Native rendering and font fallback were not re-tested on device in this slice.

## 2026-11-30 Premium localization and native QA follow-up

- Replaced the Premium screen's hardcoded best-value badge and retry hint with the existing typed Subscription catalog. Added English and Simplified Chinese catalog assertions; purchase remains intentionally unavailable until store checkout and server receipt verification exist.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 320 tests.
- Attempted to inspect the running Android emulator; its window is minimized and the documented UI control did not restore it. No emulator permission or app data changed. Full ten-word guest flow, native speech, and retry remain unverified.

## 2026-11-30 Premium configuration ownership and live-data follow-up

- Replaced `PremiumScreen`'s duplicate system-settings request and local loading/error state with the existing `usePremiumSubscriptionConfig` TanStack Query hook already used by AI Credits.
- Removed bundled sample offers from normalization: missing plans, prices, monthly credits, feature claims, recurring billing copy, and legal terms are no longer substituted for server configuration. Inactive or incomplete server plans are filtered; an empty offer list now uses the localized unavailable state. The AI Credits page reports a missing Premium allowance instead of showing a bundled sample amount.
- Query failures use the shared API error formatter with localized English/Simplified Chinese fallback copy.
- Added pure normalization tests for absent configuration and valid/inactive/incomplete server entries. `npm run check:mobile-v2` passed TypeScript, lint without warnings, and all 322 tests. Store checkout/receipt verification and native subscription display remain open.
- The repository-wide `npm run check` also passed: V1 typecheck/lint and 200 tests; V2 typecheck/lint and 322 tests; Admin production build/lint and 70 tests; and all five Journey publication comparison tests. Existing V1 lint warnings and the Admin bundle-size advisory remain.

## 2026-11-30 Unused localization entry cleanup

- Source-wide call-site search found the Library catalog entry `leaderboardComingSoon` in English and Simplified Chinese with no caller. Removed both translations; the Companion closet's visible “more categories” status remains because that call is active.
- Removed its stale assertion from the leaderboard catalog completeness test. `node --experimental-strip-types --test test/i18nInterpolation.test.mjs` passed all 36 tests, including English/Chinese namespace-key parity.

## 2026-11-30 AI credit amount validation

- Extracted the custom AI credit amount rule from the large purchase screen into a small feature-local utility. It safely validates amount text and server-provided min/max/step values without non-null assertions.
- Added eight passing boundary assertions across two focused tests. `npm run check:mobile-v2` passed typecheck, lint, and all 324 tests.

## 2026-11-30 Shared spacing tokens

- Made the common 10 px and 14 px spacing values reusable as `appSpacing.compact` and `appSpacing.comfortable`, and migrated their shared component callers. Updated the centralized token assertion.
- `npm run check:mobile-v2` passed typecheck, lint, and all 324 tests. Feature-local spacing cleanup remains a separate audit item.

## 2026-11-30 Feature spacing token migration

- Reused the shared compact and comfortable spacing values in Memory Hub, AI Credits, Number Peg composer, and Premium screens/components. This keeps repeated Figma spacing adjustable from `theme/designSystem.ts`.
- `npm run check:mobile-v2` passed typecheck, lint, and all 324 tests. Further feature-level spacing review remains open.

## 2026-11-30 Shared spacing migration completion

- Replaced the remaining common 10 px and 14 px spacing values across V2 TS/TSX with the shared compact and comfortable tokens, including Education, Profile, Palace, Leaderboard, Library, and onboarding areas. This supersedes the previous intermediate note about remaining literals.
- Added a theme regression that scans the source for direct common spacing values. The source scan is clean and `npm run check:mobile-v2` passes typecheck, lint, and all 325 tests.

## 2026-11-30 Existing spacing scale migration

- Applied the existing `xs` through `xl` spacing tokens to direct 4/8/12/16/20 px values across V2, complementing the 10/14 px token pass. The theme test now guards all seven common scale values.
- `npm run check:mobile-v2` passed typecheck, lint, and all 325 tests.

## 2026-11-30 Extended spacing scale

- Added shared intermediate spacing tokens for repeated 5/6/7/9/11/13/15/18/22 px values and applied them across V2. Generic tokens replaced the older hero offset, stats inset, and filter-chip padding names.
- The theme regression covers the common spacing-scale values; `npm run check:mobile-v2` passed typecheck, lint, and all 325 tests.

## 2026-11-30 Micro and measured spacing tokens

- Centralized repeated 2/3 px micro spacing and the recurring 17 px measured spacing in the shared design system. Expanded the source regression guard to include them.
- `npm run check:mobile-v2` passed typecheck, lint, and all 325 tests.

## 2026-11-30 One-pixel spacing token

- Centralized recurring 1 px spacing and alignment values as `appSpacing.microTight`; kept zero-valued reset styles explicit. The spacing regression now guards 1 px as well.
- `npm run check:mobile-v2` passed typecheck, lint, and all 325 tests.

## 2026-11-30 Common radius token pass

- Added compact 10 px and large-control 16 px radii and migrated common literal 8/10/12/14/16/18/20/24/999 radii to shared appRadii tokens. Values are unchanged; only ownership moved to the design system.
- Added a source regression for those common radii. `npm run check:mobile-v2` passed typecheck, lint, and all 326 tests. The broader nonstandard radius inventory remains under review.

## 2026-11-30 Extended radius token pass

- Added value-keyed shared tokens for repeated measured radius values and migrated their direct use, preserving the exact rendered sizes. Expanded the radius regression to guard common values.
- `npm run check:mobile-v2` passed typecheck, lint, and all 326 tests.

### Circular radius token follow-up — 2026-11-30

- Reused `appRadii.pill` for six circular stages and targets that used a literal 100 px radius; their dimensions keep the same round appearance. Expanded the radius regression to catch 100 px literals.
- `npm run check:mobile-v2` passed typecheck, lint, and all 326 tests.

## 2026-11-30 Repeated shadow tokens

- Added four shared shadows for exact patterns used by more than one screen/component and migrated their callers. Unique interactive and decorative shadows remain feature-owned.
- Added regression coverage; `npm run check:mobile-v2` passed typecheck, lint, and all 327 tests.

## 2026-11-30 Functional icon size tokens

- Centralized repeated functional icon sizes in `appIconSizes`, updated 355 JSX size props, and switched the `core/icons` default to the shared 24 px display token. Added regression coverage.
- `npm run check:mobile-v2` passed typecheck, lint, and all 328 tests. Direct Lucide/Expo vector imports remain under visual-system review.

## 2026-11-30 Shared menu chevron renderer

- Routed `MemoMenuRow`'s trailing chevron through the existing `core/icons` export, preserving the Ionicons glyph already used by that shared renderer. Kept the row's feature icon prop typed as Lucide because active callers pass Lucide components; changing that public prop type caused incompatibilities across Education and Profile screens.
- The V2 source scan still finds direct icon-package imports across 86 files (48 Lucide and 38 Expo vector consumers). Broad migration needs per-icon visual review; many distinct Lucide outlines cannot be swapped to the current Ionicons compatibility map without changing the Figma-driven icon language.
- `npm run check:mobile-v2` passed typecheck, lint, and all 328 tests after the focused shared-component change.

## 2026-11-30 Lucide import boundary

- Added `src/core/icons/lucide.ts` as the single package boundary and routed all 48 Lucide consumer modules through it without changing glyphs or component props. Added a source regression that rejects feature-level package imports.
- This improves auditability while retaining the established Lucide outline look; it does not yet consolidate rendering. Direct Expo vector imports remain in 38 source modules for a separate icon API and visual review.
- `npm run check:mobile-v2` passed typecheck, lint, and all 329 tests.

## 2026-11-30 Expo vector icon boundary

- Routed all 37 direct Ionicons consumer modules through `core/icons/ionicons.ts` and made `core/icons/index.tsx` use that same boundary. The icon source regression now rejects direct Lucide or Expo vector imports outside the two compatibility entries.
- This centralizes library access while preserving the established renderer and all current glyphs. Lucide and Ionicons still form two visual families; Figma comparison is required before attempting to replace or normalize individual icons.
- `npm run check:mobile-v2` passed typecheck, lint, and all 329 tests.

## 2026-11-30 Figma-aligned shared icon renderer

- Replaced the shared `core/icons` alias renderer's Ionicons mappings with matching Lucide glyphs. The Figma Make source draws rounded outline paths with a 2 px stroke and uses the Lucide dependency; shared aliases now follow that visual language while retaining theme defaults, tokenized default size, fill, stroke width, and the existing export names.
- Updated the shared icon type to accept both wrapped aliases and Lucide components. Thirty-seven feature modules still render Ionicons directly through the compatibility boundary; their Figma parity remains open for screen-by-screen review.
- Added a regression for the shared Lucide renderer. `npm run check:mobile-v2` passed typecheck, lint, and all 330 tests.

## 2026-11-30 Guest discovery back-arrow comparison

- Compared Figma Make and the V2 guest Discover Word screen. Replaced the chevron with the Figma-style left arrow in `CommonHeader` and `GuestStarterFrame`; set the back glyph to the 18 px token and 2 px stroke. The refreshed app capture showed a closer match in shape and scale.
- Recorded the viewport mismatch and observed remaining screen gaps in `VISUAL-REGRESSION-CHECKLIST.md`: the V2 header omits XP 40, the Figma hint below the card is missing, and the page/action layout still differs. The captures are not pixel-registered, so full frame parity remains unverified.
- `npm run check:mobile-v2` passed typecheck, lint, and all 330 tests.

## 2026-11-30 Guest discovery navigation parity

- Added the Figma exploration hint and persistent Previous arrow to the discovery footer. Previous clamps at the first word, Next advances the word, and Previous returns to the prior word. Added English and Simplified Chinese hint copy.
- Verified in the live V2 web flow at 390 × 844: Previous on Apple stayed on Apple; Next displayed Cat and 2 of 10; Previous returned to Apple and 1 of 10. The test did not alter account data.
- Kept the Figma's `XP 40` label out of V2 because the guest session has no corresponding XP state; fabricating a starting score would violate the real-data requirement. The V2 gate passes typecheck, lint, and all 330 tests. Full screenshot registration remains open because the Figma preview returned a shorter viewport.

## 2026-11-30 Signed-in starter discovery parity

- Android inspection showed that the authenticated packaged course uses the separate `MemoLessonDiscovery` component, so the guest-flow navigation update did not cover it. Added the localized exploration hint and persistent Previous control for starter lessons; Previous clamps at the first word and reports its disabled accessibility state.
- Verified the hint and first-word behavior in the Android packaged lesson preview. Exited before advancing or answering; no answer was submitted and no lesson was completed. `npm run check:mobile-v2` passed TypeScript, lint, and all 330 tests. Native Figma comparison and speech input remain open.

## 2026-11-30 Discovery Previous accessibility state

- Both guest and signed-in starter discovery kept the Previous arrow visible on the first card, but only the signed-in version exposed an accessibility disabled state, and neither passed the native `disabled` prop. Both now disable the actual press target on the first word while retaining the visible reference affordance. This prevents an inactive arrow from producing press feedback.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 330 tests. Android screen-reader verification remains pending.

## 2026-11-30 Education localization ownership

- Moved the Education UI dictionary out of the feature hook into five domain catalogs—authoring, classroom, courses, study, and practice—behind the shared `core/i18n/catalogs/education.ts` aggregator. The registry exposes one English/Chinese `education` namespace, and `useEducationCopy()` remains the adapter for existing screens.
- Repointed bilingual-source checks and added runtime registry/interpolation assertions. `npm run check:mobile-v2` passes TypeScript, Expo lint, and all 332 tests.

## 2026-11-30 Repository-wide validation after localization refactor

- `npm run check` passed: V1 TypeScript/lint and 200 tests; Mobile V2 TypeScript/lint and 331 tests; Admin build/lint and 70 tests; and five deployment comparison tests.
- Existing notices: six V1 lint warnings, the Admin minified bundle exceeds 500 KB (about 1.1 MB entry chunk), and test tooling reports Node module-mode/type-stripping and jsdom pseudo-element limitations. No check failed.

## 2026-11-30 Android starter discovery navigation recheck

- Reopened the authenticated packaged lesson on Android. Next advanced Apple (1 of 10) to Cat (2 of 10); Previous returned to Apple (1 of 10); Previous on Apple left the card unchanged. Exited to the course preview without entering a word game or submitting an answer, so no lesson progress was recorded.
- The emulator's accessibility surface exposes the emulator controls rather than the app's native accessibility tree. TalkBack announcements remain unverified; the source and Mobile V2 gate confirm the first-card `disabled` prop and accessibility state.

## 2026-11-30 Signed-in discovery hint placement

- Figma Make renders the exploration hint below and outside the vocabulary card, with an 18 px gap. Moved the signed-in starter hint out of the card and matched that spacing using shared layout tokens. The Android Fast Refresh capture now shows the card ending above the hint, matching the reference structure.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 331 tests. Exact pixel registration and TalkBack announcement verification remain open.

## 2026-11-30 Learning study-session copy ownership

- Moved all 27 inline English/Chinese branches in `LearningStudySession` into the shared Education study catalog. Replaced nested summary/action label ternaries with named selection helpers; local reading navigation and completion actions keep their existing behavior.
- Added bilingual and interpolation assertions. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 332 tests. The source scan now finds no inline locale branches in this component.

## 2026-11-30 Guided learning summary copy ownership

- Moved lesson result labels and interpolated summary messages into the shared Education study catalog. The summary component no longer selects copy inline by locale; scoring, navigation, and memory actions are unchanged.
- Added English and Simplified Chinese interpolation assertions for lesson titles and quiz scores. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 332 tests.

## 2026-11-30 Learning library card copy ownership

- Moved personal and saved course card labels, counts, statuses, actions, and management accessibility text into the shared Education courses catalog. Reused existing personal course actions; language-name display remains locale-aware.
- Added English and Simplified Chinese interpolation checks. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 333 tests. The source scan now finds 269 inline `zh ?` branches across 46 files, down from 289.

## 2026-11-30 Memory library card copy ownership

- Moved technique, visibility, state, review-date, count, and action labels into the existing Library catalog. The memory card now uses its feature’s shared translation namespace and keeps English/Mandarin date formatting.
- Added bilingual catalog checks. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 334 tests. The `zh ?` scan now finds 253 branches across 45 files, down from 269.

## 2026-11-30 Learning Path copy and status readability

- Moved Learning Path screen copy into the Education courses catalog and replaced the nested lesson-status ternary with explicit completed, started, and unstarted branches.
- Added bilingual interpolation assertions. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 335 tests. The source scan now finds 240 inline `zh ?` branches across 44 files, down from 253.

## 2026-11-30 Shared discovery copy ownership

- Moved the shared guest and signed-in lesson discovery progress, action, summary, hint, and accessibility labels into the Education study catalog. Lesson sequencing and reading-position updates are unchanged.
- Added bilingual assertions. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 336 tests. The inline locale scan now finds 227 branches across 43 files, down from 240.

## 2026-11-30 Interactive study illustration copy

- Moved the fraction and shape explorer labels, feedback, and accessibility copy into the shared Education study catalog without changing their local selection state or geometry.
- Added bilingual interpolation checks. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 337 tests. The `zh ?` source scan now finds 214 branches across 42 files, down from 227.

## 2026-11-30 Draft word sheet copy ownership

- Moved content-type-specific authoring labels, edit/accessibility text, unit controls, and save/delete actions into the Education authoring catalog.
- Added bilingual assertions across content types and interpolation. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 338 tests. The `zh ?` scan now finds 200 branches across 41 files, down from 214.

## 2026-11-30 AI Credit Purchase style ownership

- Moved the themed styles for the AI Credit Purchase screen into a feature-local styles module. Purchase selection, price derivation, refresh state, and screen composition remain owned by the screen.
- The screen is now 258 lines and the style module is 263 lines. The active screen inventory now has ten screens above 500 lines, down from eleven.

## 2026-11-30 Library action transition state

- Replaced the Memory Library sheet's independent pending delete, visibility, and move refs with a discriminated action union. Sheet dismissal now advances one selected action to its corresponding confirmation or move picker.
- Mutation ownership and modal UI remain unchanged. `npm run check:mobile-v2` passed typecheck, lint, and all 338 tests.

## 2026-11-30 Repeated radius token follow-up

- Added exact shared tokens for repeated 13, 17, and 27 px radii and migrated nine usages across six features. Extended the theme regression to prevent those direct values from returning.
- The direct numeric radius scan now finds 55 usages across 34 files, down from 64 in the prior scan. `npm run check:mobile-v2` passed typecheck, lint, and all 338 tests.

### Small radius-scale follow-up — 2026-11-30

- Added shared value tokens for 2/3/5/6/7 px radii and migrated 30 direct uses across feature screens and components, including the statistics chart corners. The theme regression now guards these values.
- The direct `borderRadius` scan now finds 29 numeric values across 22 files, down from 55 across 34 files. `npm run check:mobile-v2` passed typecheck, lint, and all 338 tests.

## 2026-11-30 Achievement sharing copy ownership

- Moved achievement share preview and export copy into the existing bilingual Achievements catalog. The shared UI resolves its own locale, and native/web image exports use the same localized card summary and footer.
- Removed the redundant locale prop from share-button callers and added bilingual share-copy assertions. The `zh ?` source scan fell from 168 branches across 41 files to 148 across 38 files. `npm run check:mobile-v2` passed typecheck, lint, and all 338 tests.

## 2026-11-30 Recall result copy ownership

- Moved recall/review result headings and review-interval accessibility/display units into the existing Palace and Review catalogs. Locale-sensitive date formatting and review behavior remain in place.
- Added bilingual translation assertions, including singular/plural interval labels. The `zh ?` source scan fell by five branches to 143 across 38 files. `npm run check:mobile-v2` passed typecheck, lint, and all 339 tests.

## 2026-11-30 Number Peg image editor copy ownership

- Moved Number Peg image-generation actions, errors, preview text, and job status copy into its existing bilingual catalog. The generate action interpolates the current credit cost; credit and job behavior are unchanged.
- Added bilingual catalog and interpolation assertions. The inline `zh ?` scan fell from 143 branches across 38 files to 135 across 37 files. `npm run check:mobile-v2` passed typecheck, lint, and all 340 tests.

## 2026-11-30 Education family study preparation copy ownership

- Moved family study preparation card, loading/error/retry text, modal title, and finish actions into the existing Education classroom catalog. Localized the learning-point count with English singular/plural handling.
- Added bilingual assertions. The inline `zh ?` scan fell from 135 branches across 37 files to 127 across 36 files. `npm run check:mobile-v2` passed typecheck, lint, and all 341 tests.

## 2026-11-30 Education course unit copy ownership

- Reused the shared Education copy hook and moved course-unit labels, counts, combined-practice copy, and solved-question summaries into the bilingual courses catalog.
- Added catalog and pluralization assertions. The inline `zh ?` scan fell from 127 branches across 36 files to 119 across 35 files. `npm run check:mobile-v2` passed typecheck, lint, and all 342 tests.

## 2026-11-30 Number Peg reminder presentation seam

- Extracted reminder prompt UI and themed styles into the feature-local `NumberPegReminderChoice` component. The screen decides when to show it; the established reminder hook continues to own permission, preference saving, and notification rescheduling.
- Reduced `NumberPegSessionScreen` from 584 to 536 lines. V2 typecheck, lint, all 342 tests, and `git diff --check` pass.

## 2026-11-30 Palace session mode rail seam

- Extracted the rehearsal/recall mode rail into `PalaceSessionModeControls`. The screen retains mode-transition behavior while the component owns tab copy, accessibility state, and themed presentation. The directory return action stays in the session panel.
- Reduced `PalaceMemorySessionScreen` from 540 to 476 lines. V2 typecheck, lint, all 342 tests, and `git diff --check` pass. The active screen inventory now has nine modules above 500 lines.

## 2026-11-30 Palace composer authored-association copy

- In V2, moved the predefined lesson's missing-authored-association error into the bilingual Palace catalog. Validation and save behavior are unchanged. V2 typecheck, lint, and all 342 tests pass.

## 2026-11-30 Custom Palace editor readability

- Replaced nested inline conditionals for canvas guidance and the save action label with named functions while preserving their existing precedence and copy. V2 typecheck, lint, and all 342 tests pass.

## 2026-11-30 Learn dashboard card typography

- Compared Figma and V2 Learn at 390 × 844. The V2 inline chevron squeezed card text and 11 px detail copy was larger than Figma's 9 px. Moved the regular-layout chevron to the card edge and reused the existing 9 px detail token; a fresh local capture confirms the course choice title and detail each fit on one line. V2 typecheck, lint, and all 342 tests pass.

## 2026-11-30 Number Peg onboarding retry copy

- Moved the retry message shown when onboarding completion fails into the bilingual Number Peg catalog. Kept the existing retry path and save-result conditions unchanged. Added English and Chinese assertions. The V2 gate passes with 343 tests; removed the locale binding made unused by the change.

## 2026-11-30 Review dashboard stat-card fidelity

- Compared the Review top fold with Figma. Switched its four shared `MemoStat` cards to the existing `progress` variant, matching the reference's 82 px cards, 24 px values, and 9 px extra-bold uppercase labels. Live counts remain server-backed; the comparison does not treat sample-data differences as UI defects. The lower-fold and native-device review remain open.


## 2026-11-30 Number Peg composer update handlers

- Named the scene update operations passed to `NumberPegComposerStoryCard`, replacing repeated inline immutable array transformations, and gave the primary action label a named resolver instead of nested inline conditionals. The composer screen remains the state owner; existing generation and persistence hooks are unchanged.
- Validation: `npm run check:mobile-v2` passed typecheck, Expo lint, and all 343 tests.

## 2026-11-30 Fresh V2 web export and preview diagnosis

- `npx expo export --platform web --output-dir ..\..\.artifacts\mobile-v2-web-check` passed from `apps/mobile-v2`; Metro bundled 4,996 modules and emitted five web bundles. The output remains as local untracked build output under `.artifacts`; do not include it in a source commit.
- Chrome DevTools on the existing port 8090 app showed unresolved-import messages, but its Metro process was created on November 28 and the referenced modules exist in current source. The fresh export resolved and bundled the current source. A clean dev preview was attempted on port 8092; browser navigation timed out, then the existing port 8091 preview was verified in the following section. Do not use the accumulated 8090 console transcript as proof of current source behavior.

## 2026-11-30 Welcome route runtime recheck

- The Figma Make preview at `127.0.0.1:5175/` and the current V2 preview at `127.0.0.1:8091/` both rendered the Welcome content and actions. V2 at `localhost:8091/` continued to render authenticated Learn content; the alternate loopback host used an isolated local browser origin and opened Welcome.
- Opened `/guest-lesson` from that isolated origin. The learner-selection state rendered Kid, Teen, and Adult choices with their supporting copy. No choice was submitted, and no account state changed.
- The bridge exposed accessible page structure but not matched screenshots or interaction controls. This verifies route/content rendering only; Welcome pixel parity and CTA behavior remain open.

## 2026-11-30 Education catalog content fidelity

- Reused the existing bilingual `lessonOne`/`lessonMany` catalog keys in compact course cards, removing their hard-coded English singular/plural labels. The featured course card now renders only a trimmed, non-empty authored description; author display names are no longer presented as descriptions when that server field is absent.
- The authenticated V2 preview loaded 16 courses from the server. The featured course had no description, and the current page correctly left that paragraph out while retaining its lesson count, progress, and course action. `npm run check:mobile-v2` passed typecheck, lint, and all 343 tests.

## 2026-11-30 AI credit wallet copy ownership

- Moved the wallet card and header coin button labels, expiring badge, availability unit, and accessibility label into the existing bilingual `numberPeg` catalog. Story and image labels reuse the existing catalog keys; balance formatting and navigation are unchanged.
- Added bilingual catalog and interpolation assertions. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 343 tests.

## 2026-11-30 Education draft unit copy ownership

- Moved draft-unit edit, reorder, card-count, and completed-meaning labels into the existing Education authoring catalog. The component continues to use the shared education catalog hook and keeps drag and edit behavior unchanged.
- Added bilingual catalog assertions, including the filled-meaning count. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 343 tests.

## 2026-11-30 Custom Palace editor details step seam

- Extracted the name/description step into the feature-local `CustomPalaceDetailsStep`. It owns its input presentation and design-token styles; the screen remains responsible for step navigation, draft state, image picking, locus editing, and save orchestration.
- The V2 gate passed typecheck, Expo lint, and all 343 tests. The editor step’s native visual behavior still requires device review.

## 2026-11-30 Number Peg composer scene initialization seam

- Moved initial Number Peg scene derivation from the screen into `numberPegComposerScenes`. The existing Number Peg scene-candidate utility remains the source for ordinary suggestions; the new function applies authored predefined-lesson associations and retains the required empty state when a curated association is missing.
- Added focused coverage for ordinary suggestions, authored association captions, and missing curated associations. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 344 tests. The screen continues to own route state, navigation, and orchestration.

## 2026-11-30 Memory Library presentation seam

- Extracted the folder and memory-set section rendering into `MemoryLibraryExplorer`. The screen retains filtering, server queries, mutation orchestration, confirmations, and navigation; the feature component composes the existing folder and memory-set cards for grid/list layouts.
- Moved the library-specific section/grid styles and filter definitions with the presentation. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 344 tests.

## 2026-11-30 Palace composer capacity copy consistency

- Scene selection now uses the same capacity-guidance resolver as disabled-scene hints, avoiding duplicate interpolation logic and keeping the capacity and required-item counts consistent. V2 typecheck, Expo lint, and all 344 tests pass.
- Typography audit: V2 screen components use the shared Nunito family and `appTextStyles` tokens. Existing `theme.test.mjs` checks reject hardcoded font families, numeric font sizes/weights, and NativeWind typography classes. `AppText` and `AppTextInput` provide the shared defaults. The shared `CommonHeader` contains no MemoPal brand mark or wordmark; the separate centered Welcome mark remains intentional.

## 2026-11-30 Disabled action accessibility

- Disabled AI-credit pricing states no longer pass empty press handlers. `AppButton` and `LearningButton` now allow an omitted handler only when disabled, while retaining handler requirements for active buttons.
- Course creation keeps its back control visible during save/generation and exposes it as disabled to assistive technology instead of wiring an empty action. `npm run check:mobile-v2` passes typecheck, Expo lint, and all 344 tests.

## 2026-11-30 Palace memory save boundary

- Extracted the Palace composer’s Memory Sets create/update transaction into `usePalaceMemoryComposerSave`, following the feature-local save-hook pattern already used by Number Peg. The hook owns the in-flight guard, create-request fingerprint and stable retry identity, mutation state, and mutation reset; the screen retains input validation, request composition, error presentation, and route navigation.
- `PalaceMemoryComposerScreen` decreased from 579 to 556 lines. `npm run check:mobile-v2` passes typecheck, Expo lint, and all 344 tests. Manual create/edit/retry behavior and native UI remain part of the broader open verification.

## 2026-11-30 Welcome mascot fidelity correction

- Compared fresh Figma Make and V2 preview screenshots. V2 had been showing the level-based companion portrait in the Welcome hero; Figma uses a distinct flat fish illustration. Added a feature-local SVG mascot from the Figma fish geometry and left the companion artwork unchanged elsewhere. An accessibility label names the fish.
- Fast Refresh showed the new mascot in the V2 preview, and the accessibility tree exposed it. Added a source regression asserting Welcome uses the Figma fish component. The viewport sizes differed, so full-screen spacing and pixel comparison remain open.

## 2026-11-30 Guest lesson intro and discovery comparison

- Compared the guest intro and word-discovery screens in fresh Figma Make and V2 previews. The current Figma intro includes “Let’s learn together.”; restored the shared heading subtitle with bilingual catalog entries. The responsive illustration cluster compresses more at short heights to retain room for the subtitle and pinned actions.
- Discovery interactions were checked in both previews: Next advanced Apple → Cat → Book and updated the 1-of-10 to 3-of-10 count. The V2 discovery artwork, word labels, translations, and exploration hint align with the Figma screen. V2 continues to omit the sample “XP 40” because no guest XP state exists. The captures used different viewport frames; exact 390 × 844 and native-device comparisons remain open.

## 2026-11-30 Custom Palace editor presentation boundary

- Continued the V2 screen-size audit. `CustomPalaceEditorScreen` was 545 lines and owned all three editor steps; the locus setup step rendered the photo canvas, marker controls, editable names, and removal actions inline. Moved that cohesive step presentation into feature-local `CustomPalaceLocusStep`, reusing `CustomPalaceLocusCanvas`, `AppTextInput`, `AnimatedPressable`, and shared design tokens.
- The screen remains the owner of editor and draft state, keyboard focus coordination, validation, photo selection, save mutations, and route navigation. It is now 437 lines. `npm run check:mobile-v2` passed typecheck, lint, and all 345 tests. Native editor interaction and visual verification remain open.

## 2026-11-30 Memory Composer technique step boundary

- Continued the V2 size audit. Moved the technique recommendation banner, Number Peg and Palace cards, and change-content action from `MemoryComposerScreen` into feature-local `MemoryTechniqueStep`. It reuses the existing animated pressable, text primitive, icon set, translation catalog, technique recommendation utility, and design tokens.
- The screen retains all content, item, keyboard, OCR draft, recommendation, and routing state. `npm run check:mobile-v2` passed typecheck and all 345 tests. The follow-up Expo lint passed after removing one unused icon-size import exposed by the extraction. Visual/device comparison of both composer steps remains open.

## 2026-11-30 Mobile V2 gate and screen-seam review

- Re-ran `npm run check:mobile-v2`: TypeScript and Expo lint passed; all 345 tests passed. The full repository gate and backend test results remain recorded in the delivery report and are unchanged by this documentation-only pass.
- Reviewed `CompanionHubScreen` at 509 lines. Its remaining state drives one cohesive interactive habitat; the data, animation, environment artwork, help, swimmer, and progress ring already have feature-local owners. No further extraction has a clear reuse or ownership benefit.
- Attempted to open `/guest-lesson` in the existing DevTools-attached browser, but the app stayed on the authenticated route while the address field changed. The stale console also contains old Metro resolution errors, so this session is not accepted as current guest-route or visual evidence. Next visual pass needs a fresh runtime at matched Figma viewport; full screen-by-screen and native review remain open.

## 2026-11-30 Guest goal picker copy correction

- Compared the Figma and V2 goal-picker screens and matched the Chinese and Malay descriptive labels to “日常中文” and “Bahasa harian.” Added exact-string assertions for the English-interface catalog values.
- Fast Refresh confirmed both labels in the V2 browser tree and screenshot. `npm run check:mobile-v2` passed typecheck, Expo lint, and all 345 tests. The screenshots used different frame sizes; matched viewport and native review remain open.

## 2026-11-30 Fresh guest-route visual pass

- Opened clean in-app browser tabs for the current V2 preview and Figma Make. Followed Welcome → Adult → English → Just starting → lesson intro → word discovery in both; verified the same intro content and Apple → Cat progress transition. This establishes route and interaction behavior for the guest intro/discovery slice.
- Recorded the remaining visual gaps in `VISUAL-REGRESSION-CHECKLIST.md`: captures use different frame sizes and the Figma speaker control has a padded mint tile while V2 renders a compact icon. The prototype XP sample remains omitted because guest XP has no real data source. Exact matched-frame comparison and the rest of screen-by-screen/native QA remain open.

## 2026-11-30 Guest discovery audio fidelity fix

- Traced the Figma audio-tile gap to `GuestDiscovery` calling the shared `LearningReadAloud` without its Memo variant. Passed the variant on the guest route and added the Figma light-theme surface (`#DFF5F1`) and icon (`#138F85`) to the Education theme tokens; dark mode uses its existing semantic mint/success colors.
- At a 390 × 844 viewport, the refreshed guest discovery screen renders the padded mint tile. DOM inspection confirmed 50 × 49 px dimensions, 16 px radius, and `rgb(223, 245, 241)` surface. `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 345 tests. Exact Figma frame registration, native verification, and remaining screen coverage are still open.

## 2026-11-30 Guest lesson intro typography match

- Read rendered Figma and V2 text metrics rather than relying on token names. The first guest lesson intro was using 9/13 eyebrow, 28/31 heading, and 13/18 semibold subtitle against Figma's 11/16, 34/36.72, and 16/24 regular.
- Added shared design-system text roles and a hero variant scoped only to this intro. Fast Refresh DOM verification now reports matching font size, line height, and weight; each text element's top position is within 2.4 px of the Figma reference.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 345 tests. Figma's internal frame is 390 × 700 while the V2 page remains 390 × 844, so action/footer placement and complete pixel registration remain outstanding.

## 2026-11-30 Notification inbox row ownership

- Extracted the feature-specific notification row from `NotificationScreen` into `NotificationListItem`. The screen still owns unread grouping, selection state, route navigation, mark-read/dismiss/restore mutations, and the undo window.
- Replaced the row's NativeWind layout/color utilities and literal light-only colors with existing design tokens and semantic theme roles. The row retains its established spacing and hit geometry. The screen decreased from 533 to 427 lines.
- `npm run check:mobile-v2` passed TypeScript, Expo lint, and all 345 tests; `git diff --check` passes. Native and rendered visual comparison is still pending; the Android emulator window was minimized during this verification.

## 2026-11-30 Journey route retirement verification

- Re-scanned the API, V2 client, and Admin source for the retired Journey catalog, progress, checkpoint, Admin catalog, and `/users/learning-settings` routes. No active route or V2 client call remains; the legacy endpoint strings occur in the regression test only. Palace “journeys” remain presentation labels over Memory Set and Palace APIs.
- Re-ran `RetiredJourneyRoutesTests` from isolated artifacts to avoid touching the binaries held by the running API/Visual Studio processes. The test passed and verified all nine old routes return 404. No API process was stopped and no data/media was deleted.
- The old catalog/checkpoint rows and Journey media remain preserved. External clients, Admin traffic, and production database/media references remain unverified, so deployment and data/media retirement are still open.

## 2026-11-30 Premium member mode ownership

- Moved the existing premium-member branch out of `PremiumScreen` into `features/subscription/components/PremiumMemberView`. This component owns member-state display, entitlement summary, live AI credit summary, and cancellation confirmation. The screen retains entitlement/config queries, refresh coordination, subscription cancellation request/state synchronization, and the non-member purchase-plan view.
- `PremiumScreen` decreased from 514 to 393 lines. The full Mobile V2 gate passed TypeScript, Expo lint, and all 345 tests immediately after extraction. Removing the now-unused type and toast imports left standalone typecheck and lint clean.
- This was a source-ownership change only. Visual confirmation of premium and member modes remains part of the broader matched-screen and native review.


## 2026-11-30 Local validation output ignore

- The root `.artifacts` directory contained 6,677 generated files from isolated .NET builds/tests, Expo web exports, and visual QA. These are local evidence and build output, not source deliverables; the directory was unignored and appeared as untracked in Git.
- Added the root-anchored `/.artifacts/` rule to `.gitignore`. Confirmed the .NET verification and visual QA directories match the rule and `git status --short .artifacts` is empty. Files remain on disk; no validation evidence was deleted.

### Notification inbox semantic color follow-up — 2026-11-30

- Replaced the inbox screen's remaining literal icon, destructive button, disabled button, and undo banner colors with existing Light/Dark theme roles. The selection actions and layout are unchanged.
- `npm run typecheck --workspace=memopal-v2`, `npm run lint --workspace=memopal-v2`, and `git diff --check` pass. A fresh source scan also confirms that `AppText` is the only direct React Native `Text` wrapper, with no literal font family or feature-level numeric font-size declarations; Figma screen metrics still need matched rendered review.
- The current line-count scan has three active modules above 500 lines: `PalaceMemoryComposerScreen` (527), `NumberPegSessionScreen` (519), and `NumberPegComposerScreen` (507). Each already has feature components/hooks for its independent editing or session units; their remaining state coordinates cohesive screen flows. Figma matched-frame and native verification remain open.

### Remaining measured corner radius cleanup — 2026-11-30

- Added `appRadii.r26` for the repeated 26 px Education card corners and replaced measured circle/ellipse half-diameter values with the existing `appRadii.pill` token across V2. This preserves the round geometry and removes 26 scattered numeric radii.
- Updated the theme source regression to guard direct 26 px radius literals. The current scan leaves only the 0 reset, 32 px ActionSheet corner, and 29 px large avatar corner as direct numeric values. `npm run check:mobile-v2` passes TypeScript, lint, and all 345 tests; `git diff --check` passes.

### Bottom-dock spacing token follow-through — 2026-11-30

- Applied the shared 126 px dock-content inset to the Palace composer and Custom Palace editor, and added a source regression against reintroducing direct 126 px spacing values.
- Verified the spacing and layout tokens are consumed, including values forwarded through the Education `learningLayout` alias. Removed one unused radius alias while preserving the existing 24 px hero radius role.
- `npm run check:mobile-v2` passes typecheck, Expo lint, and all 345 tests; `git diff --check` passes. Matched-screen/native QA remains open across the broader app.

### Subscription terms sheet theme consolidation — 2026-11-30

- Rebuilt the terms sheet presentation styles on shared design-system spacing/radius tokens and semantic Light/Dark colors, removing its screen-local Tailwind color values. Terms content, snap point, and close behavior remain server-configured and unchanged.
- V2 typecheck, Expo lint, and all 345 tests pass. The attempted live visual capture was obstructed by the always-on-top Android emulator, so this change has source/test evidence only; rendered and native visual comparison remains open.

### Leaderboard placement color consolidation — 2026-11-30

- Consolidated repeated placement text colors in the existing feature palette and applied them consistently to podium and standings rows. No rank data, ordering, or artwork behavior changed.
- V2 typecheck, Expo lint, and all 345 tests pass; `git diff --check` passes. The remaining broad route-by-route visual comparison is still open.

### Current worktree full validation rerun — 2026-11-30

- The repository `npm run check` gate passed: V1 mobile 200, V2 mobile 345, Admin 70, and deploy 5 tests. The Admin build and both mobile typecheck/lint steps also passed. V1 has six existing lint warnings; Admin reports the existing large-chunk advisory.
- The isolated Release solution build passed with 0 errors; API unit tests passed 358/358; integration tests passed 154 with six PostgreSQL-dependent tests skipped because the test connection is not configured.
- Visual route coverage, iOS-native verification, UAT starter-content rollout/readiness, and external Journey consumer reconciliation remain incomplete. No deployment or production request was made.

### Welcome CTA matched capture — 2026-11-30

- At the Figma Make preview's host-limited 430 × 678 viewport, the Figma primary CTA measured y=539.4 px, h=56 px, with fill `#20B8A7`. The matching V2 capture measured y=539.4 px, h=56 px, with fill `#20B8A7`; the heading y-position was within 2 px. The button now uses the shared primary `AppButton` sizing and color instead of a feature-local height/fill override.
- The Figma preview cannot be set to the requested 390 × 844 through its host viewport; this is a matched comparison against its actual 430 × 678 rendered area. Screenshot confirms visual CTA color, white label, and shared layout. This closes the Welcome CTA style check only; route-wide and native visual QA remain open.

### Typography and navigation-brand audit — 2026-11-30

- Rechecked Mobile V2 text ownership: visible text is routed through the shared `AppText` / `AppTextInput` primitives, which apply the shared Nunito defaults and theme colors. ESLint rejects importing native `Text` / `TextInput` in feature code and rejects literal `fontFamily`, `fontWeight`, and `fontSize` declarations; the design-system regression tests verify the Nunito mapping and shared text roles. This keeps font choices adjustable in `src/theme/designSystem.ts` and the loaded face map in `src/theme/typography.ts`.
- Rechecked app branding against the no-top-left-wordmark requirement. `CommonHeader` composes navigation, the page title, and actions without a fixed MemoPal logo. The welcome brand is centered in its Figma layout; the other visible MemoPal title is confined to the Settings About view. No top-left MemoPal wordmark was found in the shared navigation header.
- These findings verify source-level typography and header constraints. They do not close route-wide visual review or platform-native font rendering checks.

### Shared Library action-row presentation — 2026-11-30

- Consolidated duplicate memory and folder action rows into feature-local `MemoryActionRow`, preserving each sheet's icon, label, destructive tint, disabled state, and callback. Both now expose button semantics consistently.
- `npm run check:mobile-v2` passes TypeScript, Expo lint, and all 345 tests. The refreshed V2 inventory contains 749 TypeScript/TSX source files, 82 feature screens, and three screens above 500 lines. The private draft-preview card now has a role-specific name, and the current component-function name scan reports no repeated names.

### Guest lesson intro CTA color — 2026-12-01

- Set the Memory Skills guest lesson CTA label through the semantic `theme.onAccent` role to match the Figma white label in light mode while adapting in dark mode. The matched 430 × 678 V2 browser capture confirms a white text color, 56 px height and `#20B8A7` fill.
- The Figma host-limited frame places its headline across the fixed CTA; V2 retains clear heading/subtitle visibility. A taller reference frame is still needed to settle vertical registration. `npm run check:mobile-v2` passed typecheck, Expo lint and all 345 tests.

### Guest Memory Room visual comparison — 2026-12-01

- Completed the fresh guest flow in Figma Make and V2 through the initial Memory Room. Captured the two states at the 430 × 678 V2 viewport; no word was placed and no progress or account data was saved.
- Confirmed a material Figma/V2 difference: Figma's isometric room illustration and landmark set do not match the detailed canonical Palace image and API-owned loci used in V2. The ten landmark labels and positions differ. This is an open visual-fidelity gap with backend save/recall implications, recorded in `VISUAL-REGRESSION-CHECKLIST.md`; no asset or coordinate change was made without a valid mapping.

### V2 legacy-flow cleanup — 2026-12-01

- Room detail now opens word-list creation with the room preselected. Personal word-list placement uses the guest room interaction, saves through the existing Palace memory contract, and opens recall; it no longer embeds the old Palace composer. Added an undo action, protected against repeated placement taps and account changes during save.
- The learning workspace now offers word-list creation directly. Visual association and story-linking actions also open that flow instead of the legacy content composer. Other legacy routes, including Library folder creation and existing-memory editing, still require a data-preserving replacement.
- `npm run check:mobile-v2` passed typecheck, lint and 345 existing tests. The new room placement and save flow has not yet been exercised end to end on a device or against an API; existing tests do not establish that runtime behavior. Figma room artwork and route-wide layout comparison remain open.

- Follow-up: preserve a room selected before photo scanning, and return from template or photo room creation to the in-progress word list with the new room selected. Standalone photo room creation now opens the room rather than the legacy content composer. V2 typecheck, lint and 347 tests pass; these navigation paths still require a device-level interaction check.

- Personal word-list practice now creates up to five listening questions across the lesson, matching the Figma starter's five-question length for ten words, while retaining three speaking prompts and available word games. Short lists remain bounded by their word count. V2 typecheck, lint and 348 tests pass; native audio and full gameplay remain to be checked interactively.

- The Memory Library's general create action now opens word-list import, with copy explaining that a room memory appears after placement. Folder-specific creation still opens the legacy composer because folder ownership must be carried through the new learning flow. V2 typecheck, lint and 348 tests pass. A signed-in browser showed the Library and opened its create sheet, but its sheet contents were absent from the browser accessibility tree, so the new action was not verified interactively in that preview.

- The legacy Practice screen's general creation action now opens word-list import and describes the listening, speaking and word games. Its guided onboarding replay remains separate. Folder-specific creation remains open: the selected folder belongs to the eventual Memory Set and needs a durable association across the intervening word-list lesson. V2 typecheck, lint and 348 tests pass; the changed Practice entry has not yet been checked on a device.

- After a personal word-list game, the alternate completion action now advances to the next group or returns to the course instead of automatically starting the older guided assessment. Non-word learning and explicitly selected course assessments retain their existing server-backed flow. V2 typecheck, lint and 348 tests pass; interactive end-to-end verification and server-recorded completion semantics remain open.

- Removed the Library's promotional links to legacy Palace/Number Peg entry screens and old templates, and removed their unused component. A signed-in browser check confirms Library now starts with its filters and existing collections/memories, including previously saved Number Peg sets. `npm run check:mobile-v2` passed typecheck, lint and 348 tests. Existing legacy memory playback remains available and still needs a replacement before it can be retired safely.

- Personal word-list room placement now shows a short localized word/place association after each choice, pauses further selection during feedback, supports undo, and sends the displayed associations with the selected locus IDs to the existing save contract. The request mapping test checks association text as well as landmark order. V2 typecheck, lint and 348 tests passed; a final heading-state adjustment also passed typecheck. Live placement/save/reopen and native interaction verification remain open.

- Aligned room canvas proportions across personal-word placement, room details, recent-room preview and recall: the starter living room uses its 3:2 coordinate canvas and other rooms retain the 4:3 canvas used to author custom landmarks. Previously the recall screen and fixed-height recent preview cropped the starter image differently from placement. V2 typecheck, lint and 349 tests pass; device screenshots for these states remain open.

- Signed-in browser verification at 390 × 844: opened the existing Cozy Living Room, started recall without answering, and observed the Armchair marker over the armchair in the 3:2 image. Returned to the room and followed Add a Memory through a temporary two-word input and preview; the room picker showed Cozy Living Room selected. No word list or recall answer was submitted. This verifies one landmark and the preselection path, not all coordinates, native layout or save/reopen. Existing memory recall presented 1 of 10, while the Figma starter's initial recall uses up to five questions; reconcile this with server-owned review semantics before claiming flow parity.

- New personal word-list memories now enter a separate initial recall session containing up to five items in lesson order. Ordinary memory recall and due-review queues remain unchanged. The existing API validates submitted item ownership and schedules only submitted responses; untested items are not silently credited or scheduled. The initial session uses its own recovery scope and can open the full room from its result. V2 typecheck, lint and 350 tests pass. Live save, initial recall, partial scheduling and recovery still need end-to-end verification against a disposable development account.

- An isolated API integration test now saves a ten-word Palace memory, submits and retries a five-item recall, and verifies that only those five items receive review dates and the retry does not add a recall session. The full Release integration suite passed (154 passed, 6 skipped). The live client flow and recovery still require end-to-end verification.

- Settings replay and the Practice guide now open the Figma-style guest lesson for signed-in users instead of the older Number Peg onboarding; authenticated users can use the existing starter-memory save screen when a supported room is available. Restricted learners can replay without a save action. The old onboarding screen's own-content link now opens word-list creation. Existing saved Number Peg sessions remain available. Replay navigation and saving still need an interactive device check, and folder-specific creation still needs a durable folder association before its old composer can be replaced.

- The learning workspace's Methods action now opens the V2 techniques page; companion review and leaderboard recall actions open the V2 review dashboard. The Number Shapes tutorial no longer links into old Number Peg creation, while existing Number Peg memories remain accessible for data continuity. Legacy deep links, folder creation and existing-memory editing are still present and require further cleanup; these changed navigation paths have not yet been device-tested.

- Folder creation now starts the word-list import and carries the folder through scanning and room creation. The private imported course persists its destination folder on the server; Palace memory creation reads it from the course and uses the existing `memoryFolderId` contract. The server validates folder ownership, includes the folder in import retry identity, and clears the course association when its folder is deleted. This required the additive `AddPersonalStudyMemoryFolder` migration and a personal-course response field; the migration has not been applied to the running development database. Release API tests passed (358 unit; 155 integration, 6 skipped), as did V2 typecheck, lint and 349 tests. The client path has not yet been exercised end to end; room selection itself is still stored per device, so resuming on a second device needs a room-selection path.

- Personal word lessons now offer Palace placement even when the current device has no saved room: after the word games, learners can select an eligible room or create one, then proceed to placement. If a previously selected room is unavailable or too small, placement offers another room selection. The picker now describes the current lesson rather than always saying Lesson 1 and includes Chinese copy. V2 typecheck, lint and 349 tests pass. Room selection still uses a device-local cursor and the complete cross-device, creation-return and save flow has not yet been tested interactively.

- Extended the isolated API flow test to create a folder and ten-word personal list, reload the course and its folder, save the words and selected landmarks in that folder, retry the save, submit and retry a five-word recall, and reload all ten bindings. This verifies the server contracts across the complete path, not mobile navigation or device audio. The legacy Palace map's create action now opens word-list import with its selected room, and the old Journey list's empty action opens the room gallery. V2 typecheck, lint and 349 tests passed.

- The room gallery now explains that a room associates words with landmarks and can contain multiple memories. Compact room cards, including the template chooser in room creation, now display available room imagery rather than only an icon; locked and selected indicators remain visible over the image. V2 typecheck, lint and 349 tests pass; compact-card rendering still needs a device check.

- Personal word lessons now add up to two keyboard-entry exercises for words that cannot use the existing Latin letter tiles, including Chinese words and longer phrases. Learners can listen, type with their input method, check or skip; comparisons normalize width, case and spacing. This is typed practice, not handwriting recognition. V2 typecheck, lint and 350 tests pass; native keyboard and audio behavior still require device testing.

- Typed word exercises now request iOS keyboard avoidance, allow submission from the keyboard, dismiss it when checking or skipping, and preserve the bottom safe area. Android retains the existing resize mode. V2 typecheck, lint and 350 tests pass; `adb devices` reported no attached devices, so native keyboard and audio interaction remain unverified.

- New word-list initial recall now keeps its selected five-question maximum after wrong answers or hints, matching the starter lesson's fixed round; ordinary review retains its existing reinforcement queue. Previously saved initial sessions retain their existing queue to avoid discarding interrupted work. Wrong-answer feedback still shows the association, and missed responses are submitted to the existing review scheduler. Native and live client-flow verification remain open.

- When the initial five-question check covers only part of a longer word list, its result explains how many words remain and offers a full-list recall instead of only repeating the first five. The isolated Palace integration flow verifies that the first round schedules only its five responses and a subsequent full round schedules all ten. V2 typecheck, lint and 351 tests pass; live navigation and save/recovery still require device verification.

- Removed the unused legacy Palace home, Journey list and Journey card; old `/palaces/journeys` links now lead to the V2 room gallery. Removed the legacy Practice dashboard; old `/memory-tools` links lead to the V2 techniques screen and `/practice` or session returns lead to Review. Existing memory-set and review routes remain for previously saved content. V2 typecheck, lint and 351 tests pass. Redirects and old saved-memory return paths need interactive verification.

- Personal courses composed entirely of supported word lessons no longer display old guided-assessment links or their unrelated question-progress counters. They open the new word-game lesson instead; non-word and mixed courses retain guided assessments. The word-game results themselves are not yet persisted as server assessment progress. V2 typecheck, lint and 351 tests pass. Legacy saved drafts still require a data-preserving editor replacement before their old composer can be removed.

- Word-list room selection no longer silently substitutes the first available room when the requested room is unavailable, locked, archived or too small. It explains the issue and requires an explicit replacement; account-loading failures now have a retry rather than looking like an empty room list. V2 typecheck, lint and 352 tests pass, including the stale-selection case. Interactive device verification remains open.

- Localized the personal word-game completion and placement loading/error states. Placement save failures now distinguish connectivity, authorization and changed or missing room/folder cases without exposing server payloads, and offer a refresh while retaining the current placements. Word-list import now passes the actual UI language to its save-error copy. V2 typecheck, lint and 353 tests pass; retry behavior and Chinese rendering remain unverified on device. Predefined lessons can contain authored associations and non-word material, so their old route remains until those semantics have a safe V2 replacement.

- Placement now captures the displayed room version and word contents when the first word is placed. If a refresh changes those values, it pauses placement and saving and offers an explicit restart, rather than attaching old associations to changed content. V2 typecheck, lint and 354 tests pass, including changed room and word cases. This protects changes observed by the client; it does not add server-side concurrency validation for edits made after submission.

- While a word-room memory save is in flight, navigation removal is prevented, including native back gestures. After the save completes and the screen is focused, navigation proceeds to initial recall only for the same account. V2 typecheck, lint and 354 tests pass. Unsaved placements still have no persistent draft, and native back/background behavior needs device verification.

- Word-room placements now use the existing device-side recoverable-draft approach, scoped by account, course, unit and room. Restored drafts are checked for shape, placement order, valid landmarks and the current content revision. A saved request identity and fingerprint let an interrupted save retry the same request without creating a duplicate; changing the request receives a new identity. Draft writes are serialized and successful saves clear the draft. If device storage fails, the user is warned and can still save, but recovery and cross-restart idempotency cannot be guaranteed. V2 typecheck, lint and 355 tests pass, including draft validation; native interruption/recovery and real storage failure still need interactive testing.

- Rechecked draft and save concurrency: a placement screen that unmounts or changes account while preparing a save no longer sends its request afterward. The per-draft write queue now has tests for write/clear ordering, independent keys and recovery after a failed write. Preparation failures surface an actionable retry message. V2 typecheck, lint and 356 tests pass; real device interruption and storage behavior remain unverified.

- Read-only browser check against the existing signed-in local preview: Memory Academy showed separate hero and tile rows; the room gallery showed images and the new explanation; the room creator showed thumbnail images. `/palaces/journeys` redirected to the gallery, `/memory-tools` redirected to the techniques screen, and signed-in starter replay reached the new word-list import from “I have my own words.” No content was saved. The room creator still showed two indistinguishable “Cozy Living Room” templates with the same thumbnail and landmark count; their underlying records and active references need inspection before merging or hiding either one. Browser results do not verify native layout, audio, save, or recovery.

- Compared the two visible Cozy Living Room templates in read-only previews: their ten landmark names match, but the rendered marker positions and image URLs differ. Both remain available. Same-name templates now receive a Starter or numbered-template qualifier, and the selected template's description is shown when available. Browser verification confirmed the qualifiers at the local preview viewport; no room was saved. V2 typecheck, lint and 356 tests pass. The template data and existing references were not modified.

- Browser check using an existing test word list: the course displayed its study path without the old assessment, proceeded through three word cards, listening and speaking screens, and accepted two letter-order answers. With no saved room on this browser, the lesson offered room selection; selecting a room opened placement. Placed one test word, reloaded the page, observed the placement restored, then undid it. This changed the test account's device-local learning cursor and room selection but did not save a memory or submit recall. Browser testing does not establish native audio/keyboard behavior, server-side game progress, cross-device synchronization, or the save/retry path.

- Personal word lessons now persist an account-scoped device-local game cursor alongside the existing reading cursor. Changing units resets the previous unit's cursor; resuming returns to the saved game step, and the course shows “In progress” rather than “Start here.” Browser verification with the existing test list advanced to listening question 2, reloaded, and resumed at question 2; this updated only the test account's device cursor. No game answers, scores, completion or XP are claimed or sent to the server. V2 typecheck, lint and 357 tests pass. A server-authoritative game-progress contract and cross-device synchronization remain open.

- A saved game cursor now carries a revision derived from item IDs, content versions and generated question structure, without saving word text or answers in that revision. If the content or question sequence changes, the learner returns to the study summary instead of landing at an unrelated question. V2 typecheck, lint and 358 tests pass. Existing cursors without a revision restart their games; native and cross-device verification remain open. Existing guided sessions represent assessment questions, so they are not reused to imply that skipped or self-reported word games were scored.

- Empty legacy creation links now open the word-list import, carrying the selected room, folder and scan handoff where present. Existing memory drafts, predefined lessons and in-flight legacy content retain the old editor so their data is not discarded. Scanned item text and titles are retained when handed to the word-list importer. V2 typecheck, lint and 358 tests pass; these particular redirects still need an interactive device check.

- Accounts left in the old in-progress onboarding state now enter V2 home instead of being forced into the old number-peg starter; the old onboarding link opens the V2 guest lesson. This does not mutate the server onboarding status or delete saved memories. Legacy editor scan handoffs retain the existing draft identity, version, collection, scene and lesson context in memory. The word-list parser now keeps quoted scanned items containing commas or tabs intact. V2 typecheck, lint and 359 tests pass; interactive scanning and onboarding redirects still need device verification.

- Returning from the word-list preview now carries edited entries back to the input step, including removals and meanings. A later scan appends items to existing input instead of replacing it. Tests cover quoted punctuation and these round trips; V2 typecheck, lint and 361 tests pass. Native scan and navigation behavior still needs interactive verification. Legacy lesson notification links still resolve through the older predefined-lesson screens and need an explicit content-preserving migration to the new learning flow.

- A later device-local room choice now takes precedence over the room in the initial course link, including an explicit cleared selection. The word-list save waits for its local room-choice write before offering the next step and reports a failed write without implying the server-backed list failed. V2 typecheck, lint and 362 tests pass. Room choice remains device-local until an actual room memory is saved; cross-device room selection and the real storage-failure path need verification.

- Speaking feedback now compares whole recognized words or phrases instead of accepting a target embedded in a different word; Chinese and Japanese target text also tolerates spaces introduced by recognition. The feedback is still based on device speech recognition rather than pronunciation grading, and speaking can be skipped. V2 typecheck, lint and 363 tests pass; microphone and speech-recognition behavior still require native-device testing.

- Selecting a predefined lesson from the legacy catalog now opens the V2 word-list importer with its ordered localized items, title, language and applicable Palace scene. It creates an editable copy only after the learner saves it; the screen explains that authored associations are not imported as meanings, and original lesson data is retained. The legacy category screen also resolves individual lesson identifiers as well as category identifiers, so existing lesson links can reach the intended item. V2 typecheck, lint and 364 tests pass. This is an item-copy path, not a migration of the old association content or existing progress; native navigation still needs verification.

- Room detail now requests memory sets filtered by scene on the server before pagination, instead of filtering only the first global page. The filter remains scoped to the authenticated owner and has deterministic tie ordering. Unit tests cover 25 matching sets across pages and another user's data; an endpoint test verifies matching, empty and other-user results. V2 checks pass (364 tests), Release solution build passes, and API tests pass (359 unit; 155 integration, 6 PostgreSQL-dependent tests skipped). API and client must be deployed together for this filter; the room gallery summary still uses the existing first-50 memory-set query and can undercount.

- The room gallery and Memory Academy now use server-side per-room counts and latest-memory metadata rather than the first 50 sets. Due/upcoming review responses include room identity and memory status, allowing the gallery to mark active rooms without counting archived memories. A 55-memory unit test covers ownership and deleted/archived records; endpoint tests cover room summaries and review association. PostgreSQL query translation is checked without a connection, but real PostgreSQL execution is not yet verified. Both mobile checks and Release build pass; API tests pass (361 unit; 155 integration, 6 PostgreSQL-dependent tests skipped). Existing NuGet dependency advisories remain, and the API and V2 changes must be deployed together.

- The room-summary query has now also passed against an isolated local PostgreSQL 17 database with 55 memories, deleted items, archived memories and a second owner. The test creates and drops its own test database; the temporary PostgreSQL server was stopped afterward. Automatic approval rejected removal of the temporary server data directory, so that directory remains outside the repository.

- Room cards in the gallery and word-list room picker now label user-created rooms and templates, and same-name templates have stable starter/number qualifiers even before memories are placed. The room creator uses the same qualifier logic. V2 checks pass (365 tests); the final picker candidate adjustment also passed typecheck. These labels need native visual verification at larger text sizes.

- After a word-list memory's first recall, its result screen now offers a direct return to the room with that memory selected. Room detail also shows other loaded memories when the selected memory came from a later page, and follows a changed memory identifier in the route. V2 typecheck, lint and 365 tests pass; the navigation path still needs interactive device verification.

- The Learn dashboard and Palace tutorial now select their recent room from the complete server summary instead of the first 50 memory sets. The Learn dashboard requests a separate summary excluding drafts, while the room gallery and Academy retain draft visibility. Tests cover the draft filter and recent-room selection; V2 checks pass (366 tests), Release build passes, and API tests pass (361 unit; 155 integration, 7 PostgreSQL-dependent tests skipped in the regular run). The updated filter also passed its isolated PostgreSQL integration test. API and V2 changes must be deployed together.

- Retired the unused Number Peg home, map, familiarity and dedicated memories screens and their exclusive components. Their old links now lead to the V2 technique explanation or library; exiting an existing Number Peg session returns to the library. Existing saved sets, review sessions and draft recovery remain supported. V2 typecheck, lint and 366 tests pass; redirects still need a native navigation check.

- Removed the unreachable legacy onboarding picker and its unused lesson-selection helper; the old Palace map link now redirects to the V2 room gallery and its obsolete screen has been removed. Existing saved onboarding-session links remain supported. V2 typecheck, lint and 364 tests pass; two tests for the removed picker helper were retired. Native redirect verification remains open.

- Memory Academy tiles and room cards now switch to a single column on narrow screens or at larger system text sizes; the hero also stacks instead of squeezing its text against the mascot. The room gallery no longer stretches a lone final card across the row. V2 typecheck, lint and 364 tests pass. An interactive visual check remains open: multiple existing preview windows had identical titles and could not be identified safely, and native large-text rendering has not been verified.

- A separate local browser preview at 320×720 showed the Academy hero and tiles stacked and the room gallery in one column, with no obvious text overlap in the visible area. The preview reported a room-loading error while showing cached room cards, so it did not verify live room data or the new server summary. The temporary viewport was reset; native large-text rendering remains unverified.

- Investigated the preview room-loading error: the browser targets the local API on port 5080 and reports network errors for rooms, room summaries and reviews. The existing API process listens on that port, but unauthenticated Swagger and CORS preflight requests both timed out, so the failure occurs before authentication and is not evidence of a room-query failure. The existing debug process was not stopped or restarted. Simultaneous room and summary failures now display one retry control; browser verification confirmed that presentation while the API remained unresponsive. V2 typecheck, lint and 364 tests pass. Live data verification remains open until the existing API responds.

- Read-only inspection of the existing Visual Studio session showed the API paused in the debugger on a `NotFoundAppException` from a memory-set lookup. The running Debug DLL predates the new room-summary route, so continuing the old process alone will not load that new endpoint; an updated build is needed. The debugger was left untouched. An attempt to start a separate fixture-only preview was rejected by automatic policy review, so no isolated preview process was started.

- Room-detail requests now exclude archived memory sets on the server before pagination, so archived records cannot hide active memories on the first page. The optional filter defaults off to preserve existing archive access. Unit coverage includes 25 active and 25 archived records and owner isolation; an endpoint test verifies archive visibility with and without the filter. V2 checks pass (364 tests), Release build passes, and API tests pass (361 unit; 155 integration, 7 PostgreSQL-only cases skipped). The API and V2 update must be deployed together; device validation remains open.

- The word-list room picker now waits for the device-local room-choice write. On failure it offers a retry or an explicit one-time continuation, and prevents navigation while the write is pending. Placement hotspots are clamped to keep their 44-point touch targets inside the room image, with labels above bottom-edge spots. V2 typecheck, lint and 365 tests pass, including edge-position cases. Actual device storage failure, navigation and touch behavior remain unverified.

- Room placement now offers an expandable, accessible landmark list alongside image hotspots, so overlapping markers remain selectable. Used landmarks are labeled and disabled, and all choices are disabled while placement feedback is displayed. In the local guest preview, listening and speaking were skipped, spelling, picture matching and meaning questions were completed, and a landmark was placed through the list; the used state appeared correctly. No memory was saved. Root npm run check passed, including 365 V2 tests. Native touch, larger text and live API verification remain open.

- The predefined lesson collection and category screens now use one card column on narrow screens or with larger system text, matching the Memory Academy and room-gallery breakpoint. Regular-width screens retain two columns. V2 typecheck, lint and 365 tests pass; populated-state visual verification and native large-text checks remain open while the local API is paused.

- Predefined lessons opened through the new word-list flow now include each item's other-language content as its editable meaning when it is present and differs from the selected term. Memory associations are still not treated as meanings. Both interface languages, missing/identical translations, and quoted comma-containing terms are covered; V2 typecheck, lint and 367 tests pass. Live import/save and native checks remain open while the local API is paused.

- Word-list CSV/text parsing now keeps line breaks inside quoted fields together, including predefined entries serialized into the editable import. Literal quotes in unquoted text remain ordinary text; incomplete quotes fall back to line-by-line parsing. Focused round-trip tests and V2 typecheck, lint and 368 tests pass. Live import/save and native keyboard checks remain open.

- Personal word-game choices now exclude duplicate normalized visible labels for listening, picture and meaning questions; if no distinct distractor remains, that question is omitted. This protects older or externally authored lists with duplicate labels, including full-width equivalents. Affected saved game cursors are invalidated by the existing activity revision when the generated sequence changes. V2 typecheck, lint and 369 tests pass; live and native gameplay verification remain open.

- Opening a specific room memory no longer silently displays the first loaded memory while the requested one is loading, missing, archived or belongs to another room. The screen shows loading or unavailable feedback, provides retry on request failure and lets the user return to the room or select another listed memory. Selection logic has regression coverage; V2 typecheck, lint and 370 tests pass. Live API and native navigation checks remain open.

- The due-review endpoint was checked and returns the complete due list without a page cap. Room gallery now reports a review-status request failure and retries failed room, summary and review requests together, instead of silently presenting missing review data as no reviews due. A room detail route change also resets the selected-memory view immediately to avoid flashing the previous selection. V2 typecheck, lint and 370 tests pass; live failure-state and native navigation checks remain open.

- Room details now include an expandable landmark list alongside the image, including empty places and the word at each occupied place. It gives overlapping markers an individually accessible selection target and disables choices during association saves. V2 typecheck, lint and 370 tests pass; live populated-room and native accessibility/touch verification remain open.

- Room association editing now prevents landmark/memory switching and route removal until the learner saves or explicitly cancels, with an on-screen explanation; a pending save retains the same protection. This prevents an ordinary tap from silently discarding the draft. V2 typecheck and 370 tests pass, and lint passes after correcting a warning. Native back gestures, browser unload and live save/failure interactions remain unverified.

- While a word-list room choice is being saved, room cards and the create-room control are now disabled and expose that state to accessibility tools. The one-time continuation after a storage failure is guarded against a concurrent retry and repeated navigation. V2 typecheck, lint and 370 tests pass; injected device-storage failure and native accessibility verification remain open.

- Unstarted public lessons now use the existing word-game generator for compatible language study items when an exact packaged starter is unavailable. Each eligible objective is discovered and played before moving to the next objective; the existing server-scored assessment remains the final step. Exact packaged starters retain their authored activities and room practice. Already-started assessments continue through the existing resume path, and game outcomes are not represented as server scores. Sequence coverage and V2 typecheck, lint and 371 tests pass. Live public-course and native gameplay verification remain open while the API is paused.

- Public word-game position now uses the existing account-scoped device learning cursor. An unstarted assessment resumes its game only when assessment version, objective content and generated activity structure match; changing lesson or objective clears the old cursor. Packaged room placement itself is not restored: reopening resumes its last game. No game answer, score or XP is stored in this cursor, and it does not synchronize across devices. V2 typecheck, lint and 373 tests pass, including invalid and changed-revision cases; live and native restart verification remain open.

- Public lesson discovery and games now surface device learning-position read/write failures inside the lesson, with retry for the failed operation and an explanation that learning can continue. Read retry does not subsequently write a stale captured position. V2 typecheck, lint and 373 tests pass; injected storage failures and narrow/native layout of the warning remain unverified.

- Room detail, creation preview and compact room boards now position edge markers using the measured image dimensions and the same 44-point target boundary as the guest placement screen. The existing coordinate tests cover edge positions; V2 typecheck, lint and 373 tests pass. Native touch and visual verification remain open. The local API on 127.0.0.1:5080 is currently not listening, so live integration was not checked.

- Room association editing now retains the room and selected memory snapshot while the editor is open, so a background refresh, changed first-page order or archived detail cannot unmount the editor and strand navigation. Save still submits the original expected version to the server; cancellation returns to current data. Selection tests cover snapshot precedence and V2 typecheck, lint and 373 tests pass. Live concurrent-edit and native navigation verification remain open.

- Memory Academy labels the due-review count as individual items, matching the API rather than implying each item is a separate memory. A failed due-review request now shows an unavailable status and retry instead of an indefinite checking message. English and Chinese copy checks and V2 typecheck, lint and 373 tests pass. Live failure-state and native layout verification remain open.

- Reopening a completed public lesson now offers discovery and compatible word games again before the existing scored assessment; an unfinished assessment still resumes its server session. An in-progress replay retains its device cursor until the assessment opens, while a new replay starts at the first objective. V2 typecheck, lint and 375 tests pass. The old scored assessment still follows word games and is not yet replaced by server-scored listening, speaking and spelling; live replay/resume verification remains open.

- Public guided single-choice questions now use centered option labels without the legacy letter badges when the MemoPal V2 style is active. Their server question and option IDs, selection accessibility, checking and resume behavior are unchanged; classroom/default styling is unchanged. V2 typecheck, lint and 375 tests pass. Matched Figma/device comparison and live answer submission remain open, and other scored question types still use their existing players.

- Audited the packaged starter assessment mapping: its published questions are generated only from spelling and meaning activities; guided checks grade a published question/option ID and retain first-attempt correctness. The local guest-style games also include listening, speaking and picture activities and permit retry, so treating their eventual success as a first correct server attempt would misstate progress. The public lesson preview and transition now explicitly identify the separate scored quiz. This is a disclosure, not removal of the old assessment: unifying these flows still requires a server-authoritative contract for the actual game attempts and existing sessions. V2 typecheck, lint and 375 tests pass; live submission remains unverified.

- Room cards and room boards now distinguish a missing image from an image that failed to load, while keeping room and landmark interactions available. The failure indicator resets when the source changes or loads successfully; image URLs are not included in diagnostics. V2 typecheck, lint and 375 tests pass. Real failed-image rendering, retry behavior and native accessibility remain unverified; reopening the view is currently needed to retry the image.

- The room gallery now separates personal rooms and templates already holding the learner's memories from unused room templates. Used shared templates stay in the personal section because their memories belong to the learner; the card still identifies the underlying template. While summaries are unavailable, the gallery avoids assigning rooms to misleading groups. Grouping coverage and V2 typecheck, lint and 376 tests pass; populated live-data and native layout verification remain open.

- Rechecked the existing browser preview at 320×720. With the local API not listening, Memory Rooms showed the explanatory text, a room-loading error with retry, and the Create a Room action without obvious overlap. The temporary viewport was reset. This does not verify populated room grouping or image states; those still require live or authorized isolated data and native checks.

- A failed room-board image now offers an accessible retry in place, remounting the image request without leaving the room or changing its landmarks. A room with no image still shows a distinct message. V2 typecheck, lint and 376 tests pass; real network recovery, image-cache behavior and native touch accessibility remain unverified.

- Continuing an existing Palace or Number Peg memory draft now opens a V2 list editor instead of the old Add your content screen. It keeps the existing technique and draft identity/version, supports editing, adding, removing and reordering items, and continues through the established draft setup/save. Returning from Palace setup now carries draft ID, expected version, description and predefined-lesson identity back to the editor rather than accidentally dropping them. V2 typecheck, lint and 377 tests pass, including draft-context routing. Legacy in-flight creation without a memory-set ID and OCR handoffs still use the old composer for recovery; live draft update, route return and native keyboard checks remain open.

- The V2 editor for existing memory drafts now warns before discarding title, item or ordering changes through app navigation, and retains edits while moving into the existing setup screen. Rapid add taps receive distinct row IDs. V2 typecheck, lint and 378 tests pass, including change detection. Native gestures, browser unload and the complete save/return path remain unverified; old OCR recovery is still routed through the legacy composer.

- Existing Palace/Number Peg drafts can now scan a photo from the V2 list editor and return to it with their draft identity, expected version and technique. OCR merging keeps existing entries, including duplicates and order; newly scanned duplicates are skipped and an over-limit merge is rejected instead of silently truncating. Missing in-memory scan handoffs are reported. V2 typecheck, lint and 380 tests pass, including merge and destination checks; native OCR, draft-save and navigation recovery remain unverified. Legacy creation without an existing memory-set ID still uses the old composer when resuming in-flight content.

- Browser testing with a temporary, unsaved example draft exposed a missing dirty-state warning after returning from Palace setup. The editor now carries a non-content dirty flag through setup and OCR recovery; changes made within setup also set it. Repeated browser verification confirmed item reordering, return with the same draft ID/version, and the discard warning after the round trip. No memory was saved. V2 typecheck, lint and 380 tests pass. Native and real-backend save verification remain open.

- Removed the unused legacy Add your content screen and its exclusive technique-selection, import-action and keyboard-focus components. Existing in-flight legacy links and scanner handoffs now open the V2 list editor; when no method was previously selected, a compact method choice preserves access to the existing legacy setup. Browser testing with temporary unsaved example content verified the link, method selection, Palace setup, return to the list, and discard warning; a focus issue discovered during testing was fixed and retested. No memory was saved. V2 typecheck, lint and 380 tests pass. Native OCR, large lists and real draft-save flows remain open; the new editor does not yet reproduce the old bulk-paste control.

- The V2 legacy-content editor now supports pasting one item per line. It preserves duplicates, rejects additions beyond 100 items without truncating, and blocks Continue/scan while pasted text has not been added or cleared; unsaved text participates in the leave warning. Browser verification with temporary example content confirmed the pending-text warning, disabled Continue, and successful addition of two items without saving. V2 typecheck, lint and 381 tests pass. Native keyboard and long-list checks remain open.

- The legacy-content V2 editor again lets learners choose the memory goal, including names, and includes goal changes in its unsaved-state protection. Browser verification with a temporary example confirmed the selected radio state is exposed on web and the changed goal, draft ID and version reach Palace setup; no memory was saved. V2 typecheck, lint and 381 tests pass. Native accessibility and actual save/update remain unverified.

- Browser verification using a temporary unsaved Number Peg draft confirmed that reordered items, draft ID and expected version reach the existing setup; returning retains the edited order, and leaving shows the unsaved-changes confirmation. No memory or association was saved. Actual backend updates, native navigation and storage behavior remain unverified.

- Verified the starter room asset is 1088×816 (4:3) while its built-in display uses a 3:2 center crop and copied custom rooms use 4:3. New copies now transform vertical landmark coordinates from the cropped preview to the full image, keeping the same depicted locations. Existing rooms and other templates are unchanged. A coordinate regression test and V2 typecheck, lint and 382 tests pass; live create and native visual comparison remain open.

- Room selection and landmark controls now expose selected/pressed or expanded state to web accessibility APIs alongside existing native state. In the guest flow, browser verification confirmed that the landmark-list button reports collapsed and expanded correctly; no memory was saved. V2 typecheck, lint and 382 tests pass. Signed-in room controls and native screen-reader behavior remain unverified.

- Word-list creation now guards submissions immediately, including while the local room choice is being recorded, so rapid repeated taps cannot launch competing saves. The server already identifies retries by the submitted content and promotes an existing draft when learning starts. V2 typecheck, lint and 382 tests pass; all 15 study-course draft integration tests pass. An interrupted-network retry and native rapid-tap behavior remain unverified.

- The personal word-lesson room preview now shows a retryable error when its room request fails instead of silently leaving the preview blank. V2 typecheck, lint and 382 tests pass; the failure state has not been checked against a running API or native device. Public word games still lead to a separate server-scored assessment, while personal word-game cursors remain device-local; these flows still require a unified server-authoritative game-attempt contract.

- Prepared a strict mapping from packaged starter spelling and meaning games to their existing guided-learning questions. It verifies assessment version, generated question IDs, prompts and options even when the session returns a shuffled order, and converts the actual chosen option or entered letters without replacing incorrect answers. Tests cover all 13 seeded lessons, changed content, shuffled questions and whitespace in spelling; V2 typecheck, lint and 384 tests pass. This helper is not yet connected to game submission: durable retries, session resumption and first-attempt scoring must be integrated before the separate assessment can be removed.

- Connected compatible published starter spelling and meaning games to guided-session checks. A failed request retains its request ID for retry, conflicts refresh the session, and saved device game cursors reopen a started starter lesson; completed game questions now lead to the existing results rather than asking the same questions again. Incompatible or revised questions retain the existing assessment fallback. Starter preview and result-action copy reflect the integrated path. Guest and other personal games remain local; listening and speaking are practice rather than server-scored. A focused integration test verifies a wrong first spelling, idempotent replay, correction and completion against the seeded server; V2 typecheck, lint and 384 tests pass. Full UI-to-live-API behavior, network interruption, cross-device game cursor, native audio and accessibility remain unverified.

- When a compatible starter lesson was started on another device and no local game cursor exists, the app now reads the owned guided session and resumes at the game mapped to its next server question. Invalid or changed content falls back to the existing guided session; a failed read can be retried from the lesson. Tests cover all seeded mappings and reject completed or unknown questions. This restores scored-question position, not a full cross-device cursor for unscored listening, speaking or room steps; real multi-device verification remains open.

- Validation after that change: `npm run check` passed, including both mobile workspaces, admin and deployment tests; Release solution build passed with existing NuGet vulnerability warnings; all 361 Release unit tests and the focused starter-game integration test passed. The broader check also emitted existing mobile lint and admin test-environment/build warnings.

- Refined the Memory Academy tiles with more readable captions, spacing between labels and details, consistent icon padding and a 44-point recent-room action. Removed duplicate padding in the no-image recent-memory fallback. Browser inspection at the available mobile-sized viewport confirmed the updated tile layout; the API was unavailable, so populated counts and the recent-room state were not visually verified. V2 typecheck, lint and 384 tests pass; native and large-text checks remain open.

- Personal/local spelling games with neither a usable meaning nor an illustration now offer a skip action, so unavailable audio cannot trap a learner on an otherwise clue-free word. Server-scored starter questions do not offer this skip. V2 typecheck, lint and 384 tests pass; this state still needs native audio-failure and screen-reader verification. Personal word-game completion remains device-local because existing imported assessments can omit words without meanings and cannot represent every game activity.

- Personal word-list reads and removal now reject unsuccessful or missing API responses instead of treating them as an empty list or successful removal. Existing screen error and retry handling can therefore represent those failures. V2 typecheck, lint and 384 tests pass; failure responses have not been exercised through a live backend UI. Existing guided sessions remain unsuitable as a complete personal-game progress record because their generated questions omit some words and activity types.

- Added an owner-scoped, versioned server cursor for personal word-list reading/game position, separate from answer scoring or completion. The server fingerprints item identities and content versions, reports a stale cursor after edits, rejects invalid positions and conflicting writes, and supports safe replay of an identical write. Added typed mobile API calls, but the learning screen is **not yet connected**, so personal-game resume remains device-local. Migration `20261206075335_AddPersonalWordLearningCursor` was generated but not applied to the local database; deploy it with the API before using the endpoint. A focused integration test covers ownership, retry, conflict, validation, content invalidation and deletion. Release solution build, 361 unit tests, and the integration suite (157 passed, 7 PostgreSQL tests skipped) passed; V2 typecheck, lint and 384 tests passed. PostgreSQL migration/concurrency and real multi-device behavior remain unverified; existing NuGet vulnerability warnings remain.

- Connected personal word lessons to the server cursor: compatible server positions take precedence on opening, local positions remain available while offline, writes are serialized and coalesced, uncertain writes retry with the original version, and conflicts stop further writes. Saves now include item IDs, positions and content versions so a stale screen cannot save against changed content. V2 typecheck, lint and 386 tests pass; writer tests cover uncertain retries and conflicts, and the backend integration suite passed 157 tests with 7 PostgreSQL tests skipped. The API migration is still unapplied locally, so real UI-to-API, multi-device and native verification remain open. Pending writes are not durable across app exit; an offline position can be superseded by an older server position on reopening, and the UI warns about this limitation. This cursor is navigation state, not a server-scored learning result.

- Unsent personal positions now retain a pending marker in the existing device activity store and are protected from normal recent-history eviction. On reopening, an identical server position clears the marker; a differing or stale server position requires an explicit device/server choice before syncing. Positions from changed word content restart rather than reusing an incompatible game step. V2 typecheck, lint and 387 tests pass, including local retention and conflict-decision cases. The exact in-flight request is not persisted, and the full interaction still needs live API, process-termination and multi-device verification after the unapplied migration is installed.

- Fixed a conflict-detection regression: while a normal write was in flight, the newer local cursor could be mistaken for a different device and interrupt the lesson. Reconciliation is now decided once after the initial local/server load and remains fixed during that visit; genuine later write conflicts still stop syncing. A regression test covers subsequent local changes and account changes. V2 typecheck, lint and 387 tests pass. Live UI and multi-device verification remain open.

- Room gallery cards now use more readable title and caption sizes and expose a gallery-level retry when a room image fails. Retrying remounts image requests while ignoring callbacks from an older attempt; rooms without an image retain their separate missing-image message. V2 typecheck, lint and 387 tests pass. The local API was unavailable, so populated gallery, real image failure/recovery and native layout remain unverified.

- Restricted client-only preview mode to development builds even if its environment flag is accidentally enabled for release. Memory, room and practice fixture paths now require the preview account rather than merely the flag, so a real signed-in account uses the API. Preview and live query caches use different busters, and a cached preview identity is rejected when restoring a token-bearing session. V2 typecheck, lint and 388 tests pass, including the mode/account guard. Release packaging and live account-switch behavior have not been exercised on a device.

- A word list created from a Memory collection now appears under a separate Study lists section in that collection, alongside its saved memories. The personal-course summary now includes the existing folder ID, and folder deletion still clears the association. Folder counts are labeled as memories rather than lists, and the empty action names word-list creation. The isolated integration test checks owner scoping and folder removal; V2 typecheck, lint and 388 tests passed, and the API integration suite passed 157 tests with 7 PostgreSQL skips. An initial `--no-build` unit run failed; after rebuilding, all 361 unit tests passed. This additive API response change requires client and API deployment together; populated folder layout and create/reopen remain unverified against a live API or device.

- Word-to-room saving now persists the stable create identity and placement draft before issuing the create request. A storage failure leaves the placements visible and blocks the network request, so a later retry cannot accidentally create a second memory after an uncertain response; switching accounts during the local write also prevents submission. V2 typecheck, lint and 389 tests pass, including simulated storage failure, account switch and retry. Actual device storage failure and process interruption remain unverified.

Packaged public lessons now refresh the guided session when restoring a saved local game position. A stale cursor advances past consecutive server-solved games when a later activity exists, while retaining unscored activities and incompatible-assessment safeguards. Mobile V2 typecheck, lint, and 389 tests pass. The final activity and complete cross-device runtime flow still require further reconciliation and verification.

Packaged lesson restoration now also handles a server-solved final game: it opens the room activity or guided results, including when another device has already completed the session. Explicit lesson repeats retain their own local position. Mobile V2 typecheck, lint, and 389 tests pass; cross-device and native runtime verification remain open.

Public starter-room saves now persist a content fingerprint and create identity before submission, scoped by account and lesson. Retrying the same placements after an interrupted response reuses the identity; changed placements receive a new one. Storage failure prevents submission. Mobile V2 checks passed 390 tests; actual process-interruption and cross-device placement recovery remain unverified, and placements are not persisted by this change.

Memory Academy now combines simultaneous room and memory-query failures into one retry action; review failure remains separately identifiable. A 390 × 844 browser preview with the local API unavailable showed one room error and no visible overlap in the upper page. Mobile V2 typecheck, lint, and 390 tests pass. Populated rooms and native layout remain unverified.

Personal course details now return owner-scoped links from words to existing text questions only when prompt, answer and grading rules match unambiguously. An integration test covers shared clues, account isolation and a changed answer. Mobile V2 checks pass 391 tests; Release build and API tests pass (361 unit, 158 integration, 7 PostgreSQL cases skipped). The game does not yet consume these links or submit answers, and no personal game scoring is claimed.

Legacy memory migration work (2026-12-11): Memory, Review and Menu remain on the tab bar. Memory displays saved rooms and original items and routes learners to linked courses or language-selected import; linked course screens reuse the original room and review display. Imported item IDs map to original review schedules. Legacy Number Peg, Palace recall, review, technique and composer route adapters now redirect to Memory or the saved memory detail, while course room creation remains available. Review notification links also route to Review. Production starter configuration now seeds the V2 vocabulary catalogue; historical data and old test fixtures remain intact. The local schema has the four memory-course migrations applied. `npm run check` passed (including 405 V2 tests); solution build passed, as did 365 API unit tests and 163 integration tests, with 7 PostgreSQL tests skipped. The emulator previously displayed the six tabs and an original room with review dates, but the latest route redirects and a complete import-to-course-to-review run still need device verification after ADB responsiveness is restored.

Recovery update (2026-12-11): a memory linked to a deleted or unavailable course can be imported again. The existing item links are repointed to the replacement course, and the source memory, Palace bindings, schedules, and old course rows remain in place. Owner isolation and retry behavior are covered by an API integration test; an additional PostgreSQL test exercises the actual foreign keys inside a rolled-back transaction. Removed the unreferenced legacy Number Peg and Palace session/composer screens, their old recall question views, and the old memory-review screen. On the restarted Android emulator, an existing English memory was imported and opened in the shared lesson preview and first study card; Review also routed an unlinked memory to course import. This device check created an Everyday Words course from an existing memory and did not complete a lesson.

Remaining migration limitations: importing an unlinked memory is currently initiated per memory and requires its content language; no bulk migration has been performed. Empty drafts cannot yet become playable courses. Some old room management and support code remains; historical database rows have not been destructively deleted. Prior progress attached to an unavailable course is retained in the database but has not been reconciled with a replacement course. A complete answer-and-review cycle still needs device verification. Do not describe the migration as complete until these cases and actual user data are verified.

Reading-position recovery: when re-importing an unavailable private course, the old server cursor is copied to the replacement only if its revision is current and the original linked words, order and language exactly match the memory. New question progress is not fabricated, and the old cursor remains intact; game position is not carried across regenerated activities. Unit tests cover matching and changed content, and a rollback-only PostgreSQL test verifies the new cursor against the real database. This applies during re-import and does not retroactively identify courses already recovered before this change. Scored answer history remains attached to the original course; bulk memory import and a full native answer/review run remain outstanding.

Android verification: practiced an existing one-question course through answer checking and Lesson Complete. The course used a legacy sentence-ordering assessment, demonstrating that old authored question types remain reachable and still require safe conversion to the unified word practice. The preserved Review page and its route to import were checked separately; an end-to-end answer that advances a migrated memory's review schedule was not completed on device. Solution build, 367 unit tests and 164 integration tests passed (8 PostgreSQL tests skipped in the normal run); the cursor recovery PostgreSQL test passed separately against the local database in a rolled-back transaction.

Answer-history recovery: on re-import of an unavailable private course, an existing guided session is copied to the replacement course only when exactly one same-version old assessment has the same complete set of generated fill-in questions, prompts, answer keys, grading rules and explanations. JSON is compared structurally because PostgreSQL normalizes its representation. The original assessment, session and receipts remain untouched, and mismatched or ambiguous questions are not claimed as solved. API integration and PostgreSQL rollback tests cover successful recovery; a unit test covers a different question. This currently acts during re-import and does not reconcile previously recovered courses. Old authored non-word question types, automatic handling of mixed-language unlinked memories, and the full device review cycle remain open.

Previously recovered courses now attempt an idempotent answer-history backfill when opened for word practice. The predecessor must match the deterministic recovery identity and be unavailable; the complete generated assessment must match, and an existing new-course session is never replaced. Integration and rollback-only PostgreSQL tests cover backfill and retry. On Android, an existing five-item due memory (Spelling Safari) was imported into a course, the word rhythm was answered correctly, and its Review entry changed from five due to four due. This verification created the Spelling Safari course and advanced that original review schedule. Reading cursor backfill for courses recovered before cursor migration, automatic mixed-language import, and old authored non-word question conversion remain unfinished.

Reading cursor backfill now also runs for previously recovered courses. It requires a unique deterministic predecessor, matching language, current old revision, identical stable source identities and content, and no cursor on the new course; it never transfers a game step. Course preparation finishes before the mobile client fetches and reconciles the cursor. Matching, changed-content and no-overwrite cases passed unit and rollback-only PostgreSQL tests. On Android, reopening the Spelling Safari review reached the lesson preview and showed its saved solved count. Full automatic mixed-language migration, conversion of legacy non-word assessments, and completion of every activity in a device lesson remain unfinished.

Memory now offers a selectable batch import for memories sharing a language; failures remain selected for retry, and account changes stop subsequent requests. On Android, one existing Malay memory was imported through this entry. For personal language and verbatim-text courses, incompatible legacy assessments remain stored but preparation generates and selects a separate fill-in word assessment; compatible existing assessments continue to be reused. The overview shows prior solved history separately from the current assessment. The Android sentence example previously using ordering was exercised through reading, skipped speaking, written answer, room invitation and the course overview, with both current and previous progress visible. Native speech input, remaining non-language legacy assessments, invalid or empty memories, and fully automatic mixed-language classification are not yet verified or migrated.

Personal courses with textual non-language study items use the same word-activity components as word courses. A private course missing a fallback language can set one without overwriting explicit item languages; ownership violations and replacement of an existing course language are rejected. Empty memories and memories missing answers can be completed before import using the existing versioned update API, preserving item positions and room bindings. Unit tests cover repair payload construction and API integration tests cover completing and importing an empty room-bound draft. The Android concept course reached its reading card and shared speaking activity; Chinese keyboard entry and speech recognition were not exercised. Unavailable room assets and malformed historic bindings can still require manual resolution; public legacy course conversion and automatic migration of every account are not complete. Historical content and database rows remain preserved.

Memory home now follows the Figma Academy composition: hero, four tiles, and a recent-room showcase. The obsolete techniques tile is replaced by My Courses in line with the requested course-only learning flow. Full memory browsing and the conditional legacy-import action moved to My Rooms; the independent Menu tab was removed, with settings retained under Profile. The Android emulator showed the five tabs and the new home, and My Rooms opened the saved-memory collection. For mixed-language private courses, word activities now carry each item's explicit language through speech and scoring; a chosen course language is used only for items without one. API tests exercise mixed-language scoring and preservation of explicit item language. Damaged room bindings and old public non-word assessments still need a safe recovery/conversion flow; no destructive data cleanup was performed. The first full backend unit run had a concurrent mapping-initialization failure; the subsequent full rerun passed 370 unit and 171 integration tests, with eight skipped. Mobile V2 passed 407 tests; the PostgreSQL recovery test passed separately.

[课程体验与逐页改版记录](COURSE-EXPERIENCE.md)

2026-12-12 · [记忆房间与每周挑战](COURSE-EXPERIENCE.md#2026-12-12-记忆房间与每周挑战) 已完成 Android 操作验证，涵盖记忆首页、房间内切换、进度页、排行榜和复习入口。

2026-12-12 · [导航与卡片层次](COURSE-EXPERIENCE.md#2026-12-12-导航与卡片层次) 已统一主要页面返回键、按钮和课程卡片，完成 Android 学习路径抽查。

2026-12-12 · [按钮与分区排版](COURSE-EXPERIENCE.md#2026-12-12-按钮与分区排版) 已更新共用按钮、分区标题、菜单和统计卡，并验证 Android 主要入口。

2026-12-13 · [课程入口和房间学习模式](COURSE-EXPERIENCE.md#2026-12-13-课程入口和房间学习模式) 已完成公开课、自建课的概览与重练入口调整，拆分学习和管理操作。

2026-12-13 · [课后回想与返回](COURSE-EXPERIENCE.md#课后回想与返回) 已在 Android 跑通提前复习、房间回想和保存后回到 Review。

2026-12-13 · [创建课程与继续学习](COURSE-EXPERIENCE.md#2026-12-13-创建课程与继续学习) 完成三步创建、课程管理菜单、公开课阅读续学和退出答题调整。Android 已验证公开课和自建课退出、续学、重练及房间回想保存。

2026-12-13 · [房间、练习退出和课节结算](COURSE-EXPERIENCE.md#2026-12-13-房间练习退出和课节结算) 完成房间就地编辑、地标选择、同房间多套摆法归组、按选中词组复习、退出确认及结算操作收整，已在 Android 验证。

2026-12-13 · [区分重练和房间并验证词表生成](COURSE-EXPERIENCE.md#2026-12-13-区分重练和房间并验证词表生成) 完成课程操作层级和地标面板改版，实测两个入口的 AI 整理与私人课程练习、回想及保存。

2026-12-13 · [词表试练与首页课程卡片](COURSE-EXPERIENCE.md#2026-12-13-词表试练与首页课程卡片) 两个创建入口共用正式播放器，AI 仅补缺失词义，移除旧题预览。Android 已验证首页与试练回到词表。

2026-12-13 · [制作课程与模拟器验证](COURSE-EXPERIENCE.md#2026-12-13-制作课程与模拟器验证) 完成自动补词义、词图上传与读取、扫描和单元切换。已用真实 AI 在 Android 完成一门课程并保存房间回忆。

2026-12-13 · [课程配图与改编预览](COURSE-EXPERIENCE.md#2026-12-13-课程配图与改编预览) 新增 493 张可复用插画，制作时预览配图，改编可直选单元、换图和快速预览。Android 已验证。
