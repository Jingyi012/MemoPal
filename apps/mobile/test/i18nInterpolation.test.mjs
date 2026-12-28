import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { interpolateTranslation, translations } from '../src/core/i18n/i18n.ts';

function educationCatalogSource() {
  return ['educationAuthoring.ts', 'educationClassroom.ts', 'educationCourses.ts', 'educationStudy.ts', 'educationPractice.ts']
    .map((file) => readFileSync(new URL(`../src/core/i18n/catalogs/${file}`, import.meta.url), 'utf8'))
    .join('\n');
}

test('shared translation catalogs keep English and Chinese namespaces in sync', () => {
  assert.deepEqual(Object.keys(translations.zh).sort(), Object.keys(translations.en).sort());

  for (const namespace of Object.keys(translations.en)) {
    const english = translations.en[namespace];
    const chinese = translations.zh[namespace];
    assert.deepEqual(Object.keys(chinese).sort(), Object.keys(english).sort(), `${namespace} keys match`);
  }

  assert.equal(translations.en.library.recallLocus, 'Recall locus');
  assert.equal(translations.en.library.recallItem, 'Recall item');
  assert.equal(translations.en.library.spellItem, 'Spell item');
  assert.equal(translations.en.common.retry, 'Retry');
  assert.equal(translations.zh.common.retry, '重试');
});

test('recall and review results use bilingual headings and accessible interval labels', () => {
  assert.equal(translations.en.palace.recallResultTitle, 'You Did It!');
  assert.equal(translations.zh.palace.recallResultTitle, '你做到了！');
  assert.equal(translations.en.review.reviewResultTitle, 'Great review!');
  assert.equal(translations.zh.review.reviewResultTitle, '复习做得好！');
  assert.equal(interpolateTranslation(translations.en.review.reviewIntervalAccessibilitySingular, { days: 1 }), '1 day');
  assert.equal(interpolateTranslation(translations.en.review.reviewIntervalAccessibilityPlural, { days: 3 }), '3 days');
  assert.equal(translations.zh.review.reviewIntervalDayUnitSingular, '天');
  assert.equal(translations.zh.review.reviewIntervalDayUnitPlural, '天');
});

test('Number Peg image editor copy stays bilingual and interpolates current credit cost', () => {
  assert.equal(translations.en.numberPeg.pegImageStoryChanged, 'The story changed. Keep this illustration or generate a new one.');
  assert.equal(translations.zh.numberPeg.pegImageStoryChanged, '故事已更改，图片可能不匹配。可保留或重新生成。');
  assert.equal(interpolateTranslation(translations.en.numberPeg.pegImageGenerateAction, { credits: 4 }), 'Generate image · 4 credits');
  assert.equal(interpolateTranslation(translations.zh.numberPeg.pegImageGenerateAction, { credits: 4 }), '生成联想图片 · 4 点数');
});

test('Number Peg onboarding retry copy stays bilingual', () => {
  assert.equal(translations.en.numberPeg.onboardingCompletionRetry, 'Retry to finish onboarding.');
  assert.equal(translations.zh.numberPeg.onboardingCompletionRetry, '请重试完成新手引导。');
});

test('family study preparation copy stays bilingual and pluralizes learning points', () => {
  assert.equal(translations.en.education.familyStudyOpenTitle, 'Explore before you begin');
  assert.equal(translations.zh.education.familyStudyOpenTitle, '先学一学');
  assert.equal(translations.en.education.familyStudyCardCount(1), '1 learning point · Explore the cards before trying the task.');
  assert.equal(translations.en.education.familyStudyCardCount(2), '2 learning points · Explore the cards before trying the task.');
  assert.equal(translations.zh.education.familyStudyCardCount(2), '2 个知识点 · 看卡片、听朗读，再自己试一试。');
});

test('course unit copy stays bilingual and formats counts through catalog helpers', () => {
  assert.equal(translations.en.education.courseUnitLabel(2), 'UNIT 2');
  assert.equal(translations.zh.education.courseUnitLabel(2), '单元 2');
  assert.equal(translations.en.education.courseUnitCardCount(1), '1 card');
  assert.equal(translations.en.education.courseUnitCardCount(3), '3 cards');
  assert.equal(translations.zh.education.courseUnitStudyPointCount(2), '2 个知识点 · 一步步探索');
  assert.equal(translations.en.education.learningPathSolved(2, 5), '2/5 solved');
});

test('Education feature copy is registered in the shared bilingual catalog', () => {
  assert.equal(translations.en.education.learningUiExploreWords, 'Listen and repeat. Tap the speaker to hear it again.');
  assert.equal(translations.zh.education.learningUiExploreWords, '听一听，再跟读。点喇叭可以重听。');
  assert.equal(translations.en.profile.autoPlayWords, 'Play words automatically');
  assert.equal(translations.zh.profile.autoPlayWords, '自动朗读单词');
  assert.equal(translations.en.education.draftUnitsUnitName(2), 'Unit 2 name');
  assert.equal(translations.zh.education.draftUnitsUnitName(2), '单元 2 名称');
});

test('learning study and summary copy stays bilingual and interpolates values', () => {
  assert.equal(translations.en.education.learningStudyComplete, 'Study · Complete');
  assert.equal(translations.zh.education.learningStudyComplete, '学习 · 已完成');
  assert.equal(translations.en.education.learningStudyPracticeCount(3), 'Practice · 3 questions');
  assert.equal(translations.zh.education.learningStudyPracticeCount(3), '练习 · 3 题');
  assert.equal(translations.en.education.learningStudyDurationChip(3), 'About 3 min');
  assert.equal(translations.zh.education.learningStudyDurationChip(3), '约 3 分钟');
  assert.equal(translations.en.education.learningSummaryExplored('Unit 1'), 'Unit 1 explored!');
  assert.equal(translations.zh.education.learningSummaryExplored('第一单元'), '已探索「第一单元」！');
});

test('learning path statuses stay bilingual and interpolate lesson progress', () => {
  assert.equal(translations.en.education.learningPathCompleted(3, 5), 'Complete · 3/5 solved');
  assert.equal(translations.zh.education.learningPathCompleted(3, 5), '已完成 · 3/5 道题');
  assert.equal(translations.en.education.learningPathSolved(2, 5), '2/5 solved');
  assert.equal(translations.zh.education.learningPathSolved(2, 5), '已答对 2/5 道题');
  assert.equal(translations.en.education.learningPathLessonNumber(2), 'LESSON 2');
  assert.equal(translations.zh.education.learningPathLessonNumber(2), '第 2 课');
});

test('lesson discovery copy stays bilingual and interpolates card progress', () => {
  assert.equal(translations.en.education.learningDiscoveryProgress(2, 10), '2 of 10');
  assert.equal(translations.zh.education.learningDiscoveryProgress(2, 10), '第 2 张，共 10 张');
  assert.equal(translations.en.education.learningDiscoveryStartPractice, 'Start Practice');
  assert.equal(translations.zh.education.learningDiscoveryStartPractice, '开始练习');
  assert.equal(translations.en.education.learningDiscoveryNextIdea, 'Next Idea');
  assert.equal(translations.zh.education.learningDiscoveryNextIdea, '下一个知识点');
});

test('interactive study illustration instructions stay bilingual and interpolate progress', () => {
  assert.equal(translations.en.education.learningIllustrationFractionDescription(4), 'One whole, split into 4 equal parts. Tap to change the shading.');
  assert.equal(translations.zh.education.learningIllustrationFractionDescription(4), '这一个整体分成 4 个同样大的部分。点一点，改变涂色。');
  assert.equal(translations.en.education.learningIllustrationFractionShaded(2, 4), 'You shaded 2/4: 2 of 4 equal parts.');
  assert.equal(translations.zh.education.learningIllustrationFractionShaded(2, 4), '你涂了 2/4：4 等份中的 2 份。');
  assert.equal(translations.en.education.learningIllustrationCorner(3, true), 'Corner 3, found');
  assert.equal(translations.zh.education.learningIllustrationCorner(3, true), '角 3，已找到');
});

test('draft word editing labels stay bilingual across content types', () => {
  assert.equal(translations.en.education.draftWordConcept, 'Concept');
  assert.equal(translations.zh.education.draftWordConcept, '知识点');
  assert.equal(translations.en.education.draftWordSentenceNote, 'Clue / source note (optional)');
  assert.equal(translations.zh.education.draftWordSentenceNote, '提示 / 来源说明（选填）');
  assert.equal(translations.en.education.draftWordUnitName(2), 'Unit 2');
  assert.equal(translations.zh.education.draftWordUnitName(2), '单元 2');
  assert.equal(translations.en.education.draftWordDeleteEntry('Sentence'), 'Delete sentence');
  assert.equal(translations.zh.education.draftWordDeleteEntry('短句'), '删除这个短句');
});

test('learning library labels stay bilingual and interpolate course details', () => {
  assert.equal(translations.en.education.learningLibraryCardCount(4), '4 cards');
  assert.equal(translations.zh.education.learningLibraryCardCount(4), '4 张卡片');
  assert.equal(translations.en.education.learningLibrarySavedSource('MemoPal'), 'Saved · MemoPal');
  assert.equal(translations.zh.education.learningLibrarySavedSource('MemoPal'), '已收藏 · MemoPal');
  assert.equal(translations.en.education.learningLibraryManageTitle('Biology'), 'Manage Biology');
  assert.equal(translations.zh.education.learningLibraryManageTitle('生物'), '管理 生物');
});

test('memory library card copy stays bilingual and formats review dates', () => {
  assert.equal(translations.en.library.memoryCardReviewDate, 'Review {date}');
  assert.equal(translations.zh.library.memoryCardReviewDate, '{date} 复习');
  assert.equal(translations.en.library.memoryCardOpenPractice, 'Open practice');
  assert.equal(translations.zh.library.memoryCardOpenPractice, '打开练习');
});

test('leaderboard center and challenge copy is translated in English and Chinese', () => {
  const keys = [
    'communityLeaderboardShortcutTitle',
    'communityLeaderboardShortcutBody',
    'leaderboardTitle',
    'leaderboardDescription',
    'leaderboardMenuHint',
    'leaderboardThisWeek',
    'leaderboardDetailTitle',
    'leaderboardJoinBody',
    'leaderboardMoreBoards',
    'leaderboardStreakBoard',
    'leaderboardFriendsBoard',
    'leaderboardPreviewTitle',
    'leaderboardPreviewSubtitle',
    'leaderboardPreviewBadge',
    'leaderboardPodiumOpenSlot',
    'leaderboardScoreHelp',
    'leaderboardCloseScoreHelp',
    'leaderboardJoinedStandingsTitle',
    'leaderboardJoinedStandingsSubtitle',
    'leaderboardSoloRankHint',
    'leaderboardSoloRankBadge',
    'leaderboardJoinedStandingsNote',
    'leaderboardPreviewRank',
    'leaderboardPreviewPlayer',
    'leaderboardPreviewPoints',
    'leaderboardPreviewYou',
    'leaderboardPreviewJoinHint',
    'leaderboardPreviewJoinedHint',
    'leaderboardPreviewDisclaimer',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.library[key], `${key} is translated`);
      assert.notEqual(locale.library[key], key, `${key} does not fall back to its key`);
    }
    assert.ok(locale.home.leaderboardProgressTitle, 'leaderboardProgressTitle is translated');
    assert.notEqual(locale.home.leaderboardProgressTitle, 'leaderboardProgressTitle');
  }
});

test('Community Explore header copy is translated in English and Chinese', () => {
  const keys = [
    'communityExploreEyebrow', 'communityExploreTitle', 'communityExploreBody',
    'communityExploreCourses', 'communityExploreCoursesBody',
    'communityExploreLeaderboard', 'communityExploreLeaderboardBody',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.library[key], `${key} is translated`);
      assert.notEqual(locale.library[key], key, `${key} does not fall back to its key`);
    }
  }
});

test('profile settings and privacy copy is complete in English and Chinese', () => {
  const keys = [
    'settingsPrivacy', 'settingsPrivacyBody', 'settingsAccount', 'settingsAccountBody',
    'settingsAccessibility', 'settingsAccessibilityBody', 'settingsInvite', 'settingsInviteBody',
    'settingsReplayStarter', 'settingsReplayStarterBody', 'settingsAppTour', 'settingsAppTourBody',
    'settingsHelpAbout', 'settingsPrivacyNoticeGuest', 'settingsPrivacyNoticeSpeech',
    'accountTitle', 'accountEyebrow', 'accountLoading', 'accountManagedLearner', 'accountStandard',
    'accountEditProfile', 'accountEditProfileBody', 'accountSignOutBody',
    'settingsPrivacyLoading', 'settingsPrivacyError', 'settingsClearGuest', 'settingsGuestCleared',
    'settingsClearGuestTitle', 'settingsClearGuestDescription', 'settingsClearGuestConfirm',
    'remindersEyebrow', 'remindersDeviceNote', 'remindersWebNote', 'remindersReviewDetail',
    'remindersPreferredTime', 'remindersTimeFormat', 'remindersDailyLabel', 'remindersDailyDetail',
    'remindersPermissionDenied', 'remindersSaved', 'remindersSavePreferences', 'remindersInbox',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.profile[key], `${key} is translated`);
      assert.notEqual(locale.profile[key], key, `${key} does not fall back to its key`);
    }
  }
});

test('guest listening, speaking, and spelling activity copy is translated in both languages', () => {
  const keys = [
    'guestNext', 'guestStepOf', 'guestPreviousWord', 'guestStartGame', 'guestNextWord', 'guestDiscoverWord',
    'guestListenFind', 'guestSayWord', 'guestBuildWord', 'guestMatchPicture', 'guestChooseMeaning', 'guestListen',
    'guestSpeak', 'guestWordPlay', 'guestTapToHear', 'guestTapLetters', 'guestRepeatAloud', 'guestPlayWord',
    'guestAudioUnavailable', 'guestSpeechChecking', 'guestSpeechNetwork', 'guestSpeechUnavailable', 'guestLoginAndSave', 'guestSkipSpeaking', 'guestCheckWord', 'guestTryAgain',
    'guestSkipListening', 'guestRemoveTile', 'guestSkipWriting', 'guestStartSpeaking', 'guestStopRecording', 'guestPauseRecording',
    'guestPlayRecording', 'guestListening', 'guestCouldNotHear', 'guestHeardWord', 'guestHeardTryAgain', 'guestSpeechPhraseHint',
    'guestMicrophoneOff', 'guestRecordingUnavailable', 'guestListeningHint', 'guestSpeakHint',
    'guestBack', 'guestOnboardingStep', 'guestCorrect', 'guestIncorrect',
    'guestKid', 'guestKidDescription', 'guestTeen', 'guestTeenDescription', 'guestAdult', 'guestAdultDescription',
    'guestBeginner', 'guestBeginnerDescription', 'guestSome', 'guestSomeDescription', 'guestConfident', 'guestConfidentDescription',
    'guestGreeting', 'guestWhoLearning', 'guestPickPath', 'guestWhatLearn', 'guestAlmostReady', 'guestHowMuchKnow', 'guestNoWrongAnswer',
    'guestGoalEnglish', 'guestGoalEnglishDescription', 'guestGoalChinese', 'guestGoalChineseDescription',
    'guestGoalMalay', 'guestGoalMalayDescription', 'guestGoalMemory', 'guestGoalMemoryDescription',
    'guestFirstAdventure', 'guestFirstWords', 'guestLessonUnavailable', 'guestLetsPlay', 'guestOwnWords', 'guestMinutes',
    'guestMemoryRoom', 'guestRoomHint', 'guestEnterRoom', 'guestChoosePlace', 'guestChooseMemorablePlace', 'guestRoomReady',
    'guestTapGlowingSpot', 'guestEveryWordHome', 'guestTestMemory', 'guestPlacedCount', 'guestRecallStep', 'guestMemoryCheck',
    'guestLookAround', 'guestRecallPrompt', 'guestHighlightedSpot', 'guestSeeResult', 'guestNextPlace', 'guestResultLabel',
    'guestYouDidIt', 'guestWordsExplored', 'guestWordsRecalled', 'guestRecall', 'guestTryAllWords', 'guestTryRecallAgain',
    'guestMeetRoom', 'guestLessonComplete', 'guestSaveMemory', 'guestCreateAccount', 'guestShareResult', 'guestBackWelcome',
    'guestSaveTitle', 'guestFirstMemoryEyebrow', 'guestSaveDescription', 'guestSaving', 'guestRetrySave', 'guestSaveAction',
    'guestNoStarterSave', 'guestBackHome',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.onboarding[key], `${key} is translated`);
      assert.notEqual(locale.onboarding[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(translations.en.onboarding.guestGoalChineseDescription, '日常中文');
  assert.equal(translations.en.onboarding.guestGoalMalayDescription, 'Bahasa harian');
  assert.equal(interpolateTranslation(translations.en.onboarding.guestHeardWord, { word: 'book' }), 'Nice! I heard “book”.');
  assert.equal(interpolateTranslation(translations.zh.onboarding.guestSayWord, { word: '书' }), '轮到你了！说出 书！');
  assert.equal(interpolateTranslation(translations.zh.onboarding.guestPlacedCount, { count: 3, total: 10 }), '已放置 3/10 项');
  assert.equal(interpolateTranslation(translations.en.onboarding.guestSaveDescription, { room: 'Cozy Living Room' }), 'Save your words and their places as a private memory in Cozy Living Room, and add your first recall to your review schedule.');
});

test('Premium plan and account copy is complete and interpolated in both languages', () => {
  const keys = [
    'billingCycleTitle', 'billingCycleBody', 'secureCheckout', 'monthlyCreditsAllowance',
    'shop', 'once', 'recurring', 'packTitle', 'packBody', 'monthly', 'planBody', 'validDays', 'balance',
    'planChoice', 'packChoice', 'storeOff', 'noPacks', 'planOnly', 'connecting', 'packAction', 'subAction',
    'monthlyCreditsAllowanceBody', 'selectionLabel', 'premiumPlanFallback', 'statusTrial',
    'statusPaymentDue', 'statusCancelled', 'statusActive', 'renewalAuto', 'renewalEndOfPeriod',
    'syncedFromAccount', 'memberActiveTitle', 'memberActiveBody', 'currentPlanLabel',
    'renewalLabel', 'periodEndsLabel', 'creditsEachMonth', 'creditsAvailableNow', 'premiumBenefits',
    'monthlyCreditsBenefit', 'monthlyCreditsBenefitBody', 'cancellationSyncNote',
    'cancelRenewalTitle', 'cancelRenewalBody', 'storeCheckoutUnavailable',
    'premiumLoadFailed', 'premiumNoPlansConfigured', 'termsAndConditions', 'bestValueBadge', 'closePremiumPage',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.subscription[key], `${key} is translated`);
      assert.notEqual(locale.subscription[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.zh.subscription.validDays, { days: 60 }), '每批积分有效期 60 天。');
  assert.equal(interpolateTranslation(translations.en.subscription.monthly, { count: '1,000' }), '1,000 credits a month');
  assert.equal(interpolateTranslation(translations.en.subscription.monthlyCreditsAllowance, { count: '8,000' }), '8,000 AI credits / month');
  assert.equal(interpolateTranslation(translations.zh.subscription.cancelRenewalBody, { date: '12/31/2026' }), '取消后你仍可使用 Premium 至 12/31/2026。之后不会再次扣款。');
});

test('AI Credits screen copy is complete and interpolated in both languages', () => {
  const keys = [
    'walletBadgeReward', 'walletDetails', 'walletPacks', 'walletActivity', 'walletAdjustment', 'aiCreditsRefund',
    'aiCreditsTitle', 'aiCreditsHeroBadge', 'aiCreditsAvailable', 'aiCreditsStory', 'aiCreditsImage',
    'aiCreditsOpenWallet', 'aiCreditsExpiring', 'aiCreditsAvailableShort', 'aiCreditsWalletAccessibility',
    'aiCreditsPerCreation', 'aiCreditsSubscription', 'aiCreditsPurchasedRewards', 'aiCreditsBuyAccessibility',
    'aiCreditsBuyTitle', 'aiCreditsTopUpOptions', 'aiCreditsExploreOptions', 'aiCreditsExpiryNotice',
    'aiCreditsHowTitle', 'aiCreditsHowBody', 'aiCreditsUnavailableNote', 'aiCreditsLoadError', 'aiCreditsRetry',
    'aiCreditsRecentGenerations', 'aiCreditsRecentFailed', 'aiCreditsNoGenerations', 'aiCreditsCost',
    'aiCreditsUnknownGeneration', 'aiCreditsHistory', 'aiCreditsNoHistory', 'aiCreditsLoading',
    'aiCreditsEntryGrant', 'aiCreditsEntryReferral', 'aiCreditsEntryLeaderboard', 'aiCreditsEntryReserve',
    'aiCreditsEntryRelease', 'aiCreditsEntryCharge', 'aiCreditsEntryExpire', 'aiCreditsStateReserved',
    'aiCreditsStateProcessing', 'aiCreditsStateCompleted', 'aiCreditsStateFailed', 'aiCreditsGenerationPegStory',
    'aiCreditsGenerationPalaceText', 'aiCreditsGenerationIllustration',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.numberPeg[key], `${key} is translated`);
      assert.notEqual(locale.numberPeg[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.numberPeg.aiCreditsExpiryNotice, { date: 'Dec 31, 2026' }), 'Some credits expire on Dec 31, 2026 and will be used first.');
  assert.equal(interpolateTranslation(translations.zh.numberPeg.aiCreditsRecentFailed, { count: 2 }), '最近有 2 次生成失败，未扣除积分。');
  assert.equal(interpolateTranslation(translations.en.numberPeg.aiCreditsWalletAccessibility, { available: 42 }), 'Open AI credit wallet. 42 credits available');
  assert.equal(interpolateTranslation(translations.zh.numberPeg.aiCreditsWalletAccessibility, { available: 42 }), '打开 AI 积分钱包，可用 42 积分');
});

test('AI credit purchase copy is translated and interpolated in both languages', () => {
  const keys = [
    'aiPurchaseTitle', 'aiPurchaseAvailable', 'aiPurchaseHeroTitle', 'aiPurchaseHeroBody', 'aiPurchaseCustomAmount',
    'aiPurchaseCustomAccessibility', 'aiPurchaseCreditUnit', 'aiPurchaseRange', 'aiPurchaseQuickTopUps',
    'aiPurchasePackUnit', 'aiPurchaseBuyCredits', 'aiPurchaseCheckoutConnectedTitle', 'aiPurchaseCheckoutConnectedBody',
    'aiPurchaseCheckoutUnavailable', 'aiPurchaseCheckoutHint', 'aiPurchaseNotLiveTitle', 'aiPurchaseNotLiveBody',
    'aiPurchaseComingSoon', 'aiPurchasePremium', 'aiPurchaseMonthlyCredits', 'aiPurchaseMonthlyCreditsUnavailable', 'aiPurchasePremiumBody',
    'aiPurchaseComparePlans', 'aiPurchaseLoadError', 'aiPurchaseFootnote',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.numberPeg[key], `${key} is translated`);
      assert.notEqual(locale.numberPeg[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.numberPeg.aiPurchaseRange, { min: 100, max: 1000, step: 50 }), '100–1000, in steps of 50');
  assert.equal(interpolateTranslation(translations.zh.numberPeg.aiPurchaseMonthlyCredits, { credits: '8,000' }), '每月 8,000 AI 积分');
});

test('Companion learning presence copy is complete in English and Chinese', () => {
  const keys = [
    'learningMessageHome', 'learningMessagePractice', 'learningMessageCorrect',
    'learningMessageWrong', 'learningMessageComplete', 'learningMessageThinking',
    'learningHighFive', 'learningHighFiveAccessibility', 'learningPetAccessibility',
    'learningGreat', 'learningTryAgain', 'learningName', 'learningVisit',
    'learningVisitAccessibility',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.companion[key], `${key} is translated`);
      assert.notEqual(locale.companion[key], key, `${key} does not fall back to its key`);
    }
  }
});

test('Learning preferences card copy is complete in English and Chinese', () => {
  const keys = [
    'learningPreferencesTitle', 'learningPreferencesInline', 'learningPreferencesCompact',
    'learningPreferencesCompactDetail', 'learningPreferencesDescription',
    'learningUiLoadingPreferences', 'learningPreferencesSummaryHint', 'learningPreferencesLoadError',
    'learningPreferencesSubjectPrompt', 'learningPreferencesStagePrompt',
    'learningPreferencesLanguagePrompt', 'learningPreferencesSaveError',
    'learningPreferencesSave', 'learningPreferencesKeepExploring',
  ];

  const source = educationCatalogSource();
  for (const key of keys) {
    const values = [...source.matchAll(new RegExp(`\\b${key}:\\s*'([^']*)'`, 'g'))].map(([, value]) => value);
    assert.equal(values.length, 2, `${key} is defined in both locales`);
    assert.notEqual(values[0], values[1], `${key} differs between locales`);
  }
});

test('Course overview and lesson preview copy is defined for both languages', () => {
  const keys = [
    'learningUiExploreWords',
    'courseUnitsStat', 'courseStudyCardsStat', 'courseProgressStat', 'courseMapEyebrow',
    'courseUnitsHeading', 'courseUnitFallback', 'courseUnitTitle', 'courseUnitSummary',
    'courseMemoryPractice', 'courseNoPublishedLessons', 'unitPreviewAction', 'courseContinueLearning',
    'courseViewLearningPath', 'lessonUsefulWords', 'lessonDiscoverPractice', 'lessonGetReady',
    'lessonWorkAtPace', 'lessonRepeatComplete', 'lessonResumePractice', 'lessonExploreRoom',
    'lessonExploreAndQuestions', 'lessonExploreCards', 'lessonWordGames', 'lessonStudyCards',
    'lessonQuestions', 'lessonSolvedQuestions', 'lessonMemoryPractice', 'lessonOpening',
    'lessonPracticeAgain', 'lessonResume', 'lessonStart',
  ];

  const source = educationCatalogSource();
  for (const key of keys) {
    const definitions = [...source.matchAll(new RegExp(`\\b${key}:`, 'g'))];
    assert.equal(definitions.length, 2, `${key} has an English and Chinese definition`);
  }
});

test('Draft practice preview copy is defined for both languages', () => {
  const keys = [
    'draftPreviewTry', 'draftPreviewNoProgress', 'draftPreviewUnit', 'draftPreviewCards', 'draftPreviewEditUnit',
    'draftPreviewEditStudyContent', 'draftPreviewMoveUnitUp', 'draftPreviewMoveUnitDown', 'draftPreviewEntriesWithMeanings',
  ];

  const source = educationCatalogSource();
  for (const key of keys) {
    assert.equal([...source.matchAll(new RegExp(`\\b${key}:`, 'g'))].length, 2, `${key} has an English and Chinese definition`);
  }
  assert.equal(translations.en.education.draftPreviewEntriesWithMeanings(2, 5), '2/5 entries have meanings or clues');
  assert.equal(translations.zh.education.draftPreviewEntriesWithMeanings(2, 5), '2/5 条已填写意思或提示');
});

test('interpolates double-braced localized values without leaving braces behind', () => {
  assert.equal(interpolateTranslation('{{count}} / {{target}} opted in', { count: 3, target: 10 }), '3 / 10 opted in');
});

test('Vocabulary screen copy is complete and interpolated in both supported languages', () => {
  const keys = Object.keys(translations.en.vocabulary);
  assert.ok(keys.length > 0);

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.vocabulary[key], `${key} has a translation`);
      assert.notEqual(locale.vocabulary[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.vocabulary.wordsExplored, { count: 4 }), '4 WORDS EXPLORED');
  assert.equal(interpolateTranslation(translations.zh.vocabulary.wordsExplored, { count: 4 }), '已探索 4 个词汇');
});

test('Weak Words screen copy is complete and interpolated in both supported languages', () => {
  const keys = Object.keys(translations.en.weakWords);
  assert.ok(keys.length > 0);

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.weakWords[key], `${key} has a translation`);
      assert.notEqual(locale.weakWords[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.weakWords.manyNeedBoost, { count: 5 }), '5 words need a boost');
  assert.equal(interpolateTranslation(translations.zh.weakWords.manyNeedBoost, { count: 5 }), '有 5 个词汇需要加强');
});

test('Review dashboard copy is complete and interpolated in both supported languages', () => {
  const keys = Object.keys(translations.en.reviewDashboard);

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.reviewDashboard[key], `${key} has a translation`);
      assert.notEqual(locale.reviewDashboard[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.reviewDashboard.roundCount, { count: 4 }), '4 rounds');
  assert.equal(interpolateTranslation(translations.zh.reviewDashboard.roundCount, { count: 4 }), '4 轮');
  assert.equal(interpolateTranslation(translations.en.reviewDashboard.wordsDue, { count: 2 }), '2 due');
  assert.equal(interpolateTranslation(translations.zh.reviewDashboard.wordsDue, { count: 2 }), '2 个词待复习');
  assert.equal(interpolateTranslation(translations.en.reviewDashboard.unit, { number: 3 }), 'Unit 3');
  assert.equal(interpolateTranslation(translations.zh.reviewDashboard.lesson, { number: 3 }), '第 3 课');
});

test('Tutorial screen copy is complete in both supported languages', () => {
  const keys = Object.keys(translations.en.tutorial);
  assert.ok(keys.length > 0);

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.tutorial[key], `${key} has a translation`);
      assert.notEqual(locale.tutorial[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(translations.en.tutorial.getStarted, 'Get Started');
  assert.equal(translations.zh.tutorial.getStarted, '开始学习');
});

test('Room creator copy is translated in both supported languages', () => {
  const keys = Object.keys(translations.en.palace).filter(key => key.startsWith('roomCreator') || key === 'roomChooseTemplate' || key === 'roomStartTemplate' || key === 'roomName' || key === 'roomOwnPhoto');

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.palace[key], `${key} is translated`);
      assert.notEqual(locale.palace[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.palace.roomCreatorLandmarksReady, { count: 5 }), '5 landmarks ready for your memories');
  assert.equal(interpolateTranslation(translations.zh.palace.roomCreatorUnlockLevel, { level: 4 }), '达到等级 4 即可解锁');
});

test('Memory Rooms copy is translated and interpolated in both supported languages', () => {
  const keys = [
    'roomsTitle', 'roomsEyebrow', 'roomsLoading', 'roomsLoadError', 'roomsEmpty',
    'roomsAllMemories', 'roomsMemoryCountOne', 'roomsMemoryCountMany', 'roomsReviewDue',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.palace[key], `${key} is translated`);
      assert.notEqual(locale.palace[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.palace.roomsMemoryCountOne, { count: 1 }), '1 word set');
  assert.equal(interpolateTranslation(translations.zh.palace.roomsMemoryCountMany, { count: 3 }), '3 组词语');
});

test('Room detail copy is translated and interpolated in both supported languages', () => {
  const keys = Object.keys(translations.en.palace).filter(key => key.startsWith('roomDetail'));
  assert.ok(keys.length > 0);

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.palace[key], `${key} is translated`);
      assert.notEqual(locale.palace[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.palace.roomDetailEyebrow, { memories: 4, landmarks: 12 }), '4 WORDS · 12 LANDMARKS');
  assert.equal(interpolateTranslation(translations.zh.palace.roomDetailEyebrow, { memories: 4, landmarks: 12 }), '4 个词 · 12 个地标');
});

test('Custom Palace editor copy is translated and interpolated in both supported languages', () => {
  const keys = ['createPhotoRoom', 'customEditorStepProgress', 'photoPickerError', 'invalidLocusPosition', 'draftUnavailable'];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.palace[key], `${key} is translated`);
      assert.notEqual(locale.palace[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.palace.customEditorStepProgress, { step: 2 }), 'STEP 2 OF 3');
  assert.equal(interpolateTranslation(translations.zh.palace.customEditorStepProgress, { step: 2 }), '第 2 步，共 3 步');
});

test('Scan Memory copy is translated in both supported languages', () => {
  const keys = Object.keys(translations.en.memoryComposer).filter(key => key.startsWith('scan'));
  assert.ok(keys.length > 0);

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.memoryComposer[key], `${key} is translated`);
      assert.notEqual(locale.memoryComposer[key], key, `${key} does not fall back to its key`);
    }
  }
});

test('Library entry and filter labels are translated in both supported languages', () => {
  const keys = ['memoryEntryTitle', 'workspaceTitle', 'aboutMemoryMethods', 'filterMemoryPractice'];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.library[key], `${key} is translated`);
      assert.notEqual(locale.library[key], key, `${key} does not fall back to its key`);
    }
  }
});

test('Memory Composer help copy is translated in both supported languages', () => {
  const keys = ['howThisWorks', 'makeContentMemorable', 'composerHowStepOne', 'composerHowStepTwo', 'composerHowStepThree'];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.memoryComposer[key], `${key} is translated`);
      assert.notEqual(locale.memoryComposer[key], key, `${key} does not fall back to its key`);
    }
  }
});

test('Predefined lesson collection actions are translated in both supported languages', () => {
  const keys = ['courseCollection', 'addingCollection', 'addCollectionToLibrary', 'collectionDownloadError'];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.practice[key], `${key} is translated`);
      assert.notEqual(locale.practice[key], key, `${key} does not fall back to its key`);
    }
  }
});

test('Word import flow copy is translated and interpolated in both supported languages', () => {
  const keys = Object.keys(translations.en.wordImport);
  assert.ok(keys.length > 0);
  assert.equal(translations.en.wordImport.titleMethod, 'Create course');
  assert.equal(translations.zh.wordImport.titleMethod, '制作课程');
  assert.equal(translations.en.wordImport.typeWordsHint, 'Add a word and translation per line');
  assert.equal(translations.en.wordImport.pasteListHint, 'Comma, tab and newline friendly');
  assert.equal(translations.en.wordImport.csvTxt, 'CSV and TXT are supported');
  assert.equal(translations.en.wordImport.scanPhoto, 'Scan photo');

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.wordImport[key], `${key} is translated`);
      assert.notEqual(locale.wordImport[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.wordImport.eyebrowOrganize, { words: 11, lessons: 2, lessonLabel: 'LESSONS' }), '11 WORDS · 2 LESSONS');
  assert.equal(interpolateTranslation(translations.zh.wordImport.wordCount, { count: 7, wordLabel: translations.zh.wordImport.pluralWords }), '7 个词');
});

test('Word list library copy is translated and interpolated in both supported languages', () => {
  const keys = Object.keys(translations.en.wordLists);
  assert.ok(keys.length > 0);

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.wordLists[key], `${key} is translated`);
      assert.notEqual(locale.wordLists[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.wordLists.wordCount, { count: 3, wordLabel: 'words' }), '3 words');
  assert.equal(interpolateTranslation(translations.zh.wordLists.wordCount, { count: 3, wordLabel: translations.zh.wordLists.pluralWords }), '3 个词');
});

test('Memory Academy copy is translated and interpolated in both supported languages', () => {
  const keys = Object.keys(translations.en.memoryAcademy);
  assert.ok(keys.length > 0);

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.memoryAcademy[key], `${key} is translated`);
      assert.notEqual(locale.memoryAcademy[key], key, `${key} does not fall back to its key`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.memoryAcademy.dueMany, { count: 6 }), '6 items due');
  assert.equal(interpolateTranslation(translations.zh.memoryAcademy.dueMany, { count: 6 }), '有 6 个条目待复习');
  assert.equal(interpolateTranslation(translations.en.memoryAcademy.recentCountOne, { count: 1, title: 'Words' }), '1 item · Words');
  assert.equal(interpolateTranslation(translations.zh.memoryAcademy.recentCountMany, { count: 3, title: '课文' }), '课文 · 3 个条目');
});

test('notification screen copy is translated and interpolated in both supported languages', () => {
  const keys = [
    'title', 'unread', 'earlier', 'recent', 'markAll', 'empty', 'selectedCount',
    'selectionHint', 'unreadCount', 'cancel', 'selectAll', 'unselectAll', 'newLabel',
    'noNotifications', 'emptyBody', 'removeCount', 'selectToRemove', 'removedCountOne',
    'removedCountMany', 'undo', 'partialRemoveFailedTitle', 'partialRemoveFailedBody',
    'removeFailedTitle', 'removeFailedBody', 'undoIncompleteTitle', 'undoIncompleteBody',
    'reviewReminderTitle', 'reviewReminderBody', 'dailyLearningTitle', 'dailyLearningBody',
    'reviewChannelName',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.notifications[key], `${key} has a translation`);
      assert.notEqual(locale.notifications[key], key, `${key} has translated copy`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.notifications.unreadCount, { count: 3 }), '3 unread messages');
  assert.equal(interpolateTranslation(translations.zh.notifications.unreadCount, { count: 3 }), '3 条未读消息');
  assert.equal(interpolateTranslation(translations.en.notifications.partialRemoveFailedBody, { count: 2 }), '2 notifications could not be removed.');
  assert.equal(interpolateTranslation(translations.zh.notifications.partialRemoveFailedBody, { count: 2 }), '2 条通知未能移除。');
  assert.equal(interpolateTranslation(translations.en.notifications.removedCountOne, { count: 1 }), '1 notification removed');
  assert.equal(interpolateTranslation(translations.zh.notifications.removedCountMany, { count: 3 }), '已移除 3 条通知');
});

test('continues to interpolate single-braced values', () => {
  assert.equal(interpolateTranslation('{count} points', { count: 15 }), '15 points');
});

test('keeps unknown placeholders intact', () => {
  assert.equal(interpolateTranslation('{{count}} / {{target}}', { count: 3 }), '3 / {{target}}');
});

test('profile overview copy is translated and interpolated in English and Chinese', () => {
  const keys = [
    'overviewTitle', 'overviewEyebrow', 'overviewLevel', 'overviewXp', 'overviewProgressOne',
    'overviewProgressMany', 'overviewEditProfile', 'overviewEditProfileBody',
    'overviewLearningPreferences', 'overviewLearningPreferencesBody', 'overviewNotifications',
    'overviewNotificationsBody', 'overviewFamilyProfiles', 'overviewFamilyProfilesBody',
    'overviewSettings', 'overviewSettingsBody', 'overviewLoading', 'overviewLoadFailed',
    'editTitle', 'editEyebrow', 'editPhotoFailed', 'editSaved', 'editSaveFailed',
    'editDiscardPhoto', 'editDisplayName', 'editEmail', 'editSaving', 'editSave', 'customizeCompanion',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.profile[key], `${key} has a translation`);
      assert.notEqual(locale.profile[key], key, `${key} has translated copy`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.profile.overviewLevel, { level: 4 }), 'Level 4');
  assert.equal(interpolateTranslation(translations.zh.profile.overviewLevel, { level: 4 }), '等级 4');
  assert.equal(interpolateTranslation(translations.en.profile.overviewProgressMany, { xp: 120, count: 3 }), '120 XP · 3 badges');
  assert.equal(interpolateTranslation(translations.zh.profile.overviewProgressOne, { xp: 120, count: 1 }), '120 经验值 · 1 枚徽章');
  assert.equal(translations.en.profile.editSave, 'Save Changes');
  assert.equal(translations.zh.profile.editSave, '保存更改');
});

test('course catalog copy is translated and interpolated in English and Chinese', () => {
  const keys = [
    'title', 'eyebrow', 'search', 'all', 'english', 'chinese', 'malay', 'memory', 'school',
    'loading', 'loadError', 'noResults', 'lessonOne', 'lessonMany', 'courseProgress',
    'viewCourse', 'moreFilters', 'moreFiltersBody', 'leaderboard',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.courseCatalog[key], `${key} has a translation`);
      assert.notEqual(locale.courseCatalog[key], key, `${key} has translated copy`);
    }
  }

  assert.equal(interpolateTranslation(translations.en.courseCatalog.lessonOne, { count: 1 }), '1 lesson');
  assert.equal(interpolateTranslation(translations.en.courseCatalog.lessonMany, { count: 4 }), '4 lessons');
  assert.equal(interpolateTranslation(translations.zh.courseCatalog.lessonMany, { count: 4 }), '4 节课');
});

test('memory techniques and their practice steps are translated in both supported languages', () => {
  const keys = Object.keys(translations.en.memoryAcademy).filter(key => key.startsWith('technique'));
  assert.ok(keys.length >= 60);

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.memoryAcademy[key], `${key} has a translation`);
      assert.notEqual(locale.memoryAcademy[key], key, `${key} has translated copy`);
    }
  }

  assert.equal(translations.en.memoryAcademy.techniquePalaceTitle, 'Memory Palace');
  assert.equal(translations.zh.memoryAcademy.techniquePalaceTitle, '记忆宫殿');
  assert.equal(translations.en.memoryAcademy.techniqueSpacingStep3Body, 'When a recall needs help, revisit it when it returns to Review.');
});

test('Learn dashboard copy is translated and interpolated in both supported languages', () => {
  const dashboardKeys = Object.keys(translations.en.home).filter(key => key.startsWith('dashboard'));
  assert.ok(dashboardKeys.length > 0);

  for (const key of dashboardKeys) {
    assert.ok(translations.zh.home[key], `${key} has a Chinese translation`);
    assert.notEqual(translations.en.home[key], key, `${key} has English copy`);
    assert.notEqual(translations.zh.home[key], key, `${key} has Chinese copy`);
  }

  assert.equal(interpolateTranslation(translations.en.home.dashboardLessonNumber, { number: 2 }), 'Lesson 2');
  assert.equal(interpolateTranslation(translations.zh.home.dashboardLessonNumber, { number: 2 }), '第 2 课');
  assert.equal(translations.en.home.dashboardXpEncouragement, 'Great start to your journey');
  assert.equal(translations.zh.home.dashboardXpEncouragement, '你的学习之旅开了个好头');
  assert.equal(interpolateTranslation(translations.en.home.dashboardMemoriesDue, { count: 3 }), '3 memories due');
  assert.equal(interpolateTranslation(translations.zh.home.dashboardMemoryCount, { count: 10 }), '10 项记忆');
});

test('calendar and statistics copy is translated in both supported languages', () => {
  const keys = [
    'achievementsTitle', 'achievementsEyebrow', 'achievementsLoading', 'achievementsRefreshError',
    'achievementsEmpty', 'achievementEarned', 'achievementLocked', 'achievementRewardHistory',
    'allBadgesEarned',
    'progressTitle', 'progressEyebrow', 'progressTotalXp', 'progressLevel', 'progressAccountLoadError',
    'progressDetailsError', 'progressLessons', 'progressWords', 'progressRecall', 'progressRooms',
    'progressCalendarTitle', 'progressCalendarSubtitle', 'progressAchievementsTitle',
    'progressAchievementsSubtitle', 'progressStatisticsTitle', 'progressStatisticsSubtitle',
    'calendarTitle', 'calendarPreviousMonth', 'calendarNextMonth', 'calendarLessons',
    'calendarReviews', 'calendarPractice', 'calendarLessonCountOne', 'calendarLessonCountMany',
    'calendarReviewCountOne', 'calendarReviewCountMany', 'calendarPracticeCountOne',
    'calendarPracticeCountMany', 'calendarNoActivity', 'calendarLoadError', 'calendarConnect',
    'calendarLoading', 'calendarNote', 'statisticsTitle', 'statisticsEyebrow',
    'statisticsPracticeResults', 'statisticsSessionsCompleted', 'statisticsMemoriesPracticed',
    'statisticsFirstAttemptRecall', 'statisticsPracticePrompt', 'statisticsReviewHistory',
    'statisticsReviewHistoryCaption', 'statisticsLoadError', 'statisticsConnect',
    'statisticsLoading', 'statisticsReviewLoadError', 'statisticsReviewConnect',
    'statisticsReviewLoading', 'statisticsReviewAccessibilityOne',
    'statisticsReviewAccessibility', 'statisticsNoReviews',
    'statisticsInterpretationNote',
  ];

  for (const locale of [translations.en, translations.zh]) {
    for (const key of keys) {
      assert.ok(locale.achievements[key], `${key} has a translation`);
      assert.notEqual(locale.achievements[key], key, `${key} has translated copy`);
    }
  }

  assert.equal(translations.en.achievements.calendarPracticeCountOne, '{count} practice session');
  assert.equal(translations.zh.achievements.calendarPracticeCountOne, '{count} 次练习');
  assert.equal(interpolateTranslation(translations.en.achievements.progressLevel, { level: 4 }), 'Level 4');
  assert.equal(interpolateTranslation(translations.zh.achievements.progressLevel, { level: 4 }), '等级 4');
});

test('a default unit name is not repeated in the course map', () => {
  assert.equal(translations.zh.education.courseUnitTitle(1, '单元 1'), '单元 1');
  assert.equal(translations.en.education.courseUnitTitle(1, 'Unit 1'), 'Unit 1');
  assert.equal(translations.en.education.courseUnitTitle(1, 'At the counter'), 'Unit 1 · At the counter');
});

test('daily plan and invitations preserve dynamic values across language changes', () => {
  for (const { home, referral, onboarding } of [translations.en, translations.zh]) {
    assert.match(interpolateTranslation(home.homeGoal, { count: 2, goal: 3 }), /2\/3/);
    assert.match(interpolateTranslation(home.homeWords, { count: 7 }), /7/);
    assert.match(interpolateTranslation(home.dashboardNextReviewDate, { date: '14:30' }), /14:30/);
    assert.ok(onboarding.guestPlan);
    const message = interpolateTranslation(referral.shareText, { code: 'ABC', url: 'example.test' });
    assert.match(message, /ABC.*example\.test/);
  }
});
