import { App } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { educationAuthoringApi } from '../../../api/educationAuthoringApi';
import { extractApiErrorMessage } from '../../../lib/errorMessage';
import type { EducationQuestionRequest, EducationCourseAudienceRequest } from '../../../types/educationAuthoring';
import { useEducationText } from '../i18n/useEducationText';

export const educationAuthoringKeys = {
  courses: (userId: string) => ['education', userId, 'courses'] as const,
  objectives: (userId: string, courseId: string) => ['education', userId, 'courses', courseId, 'objectives'] as const,
  assessments: (userId: string, courseId: string) => ['education', userId, 'courses', courseId, 'assessments'] as const,
  assessment: (userId: string, id: string) => ['education', userId, 'assessments', id] as const,
};

export function useEducationCourses(userId: string) {
  const client = useQueryClient();
  const { message } = App.useApp();
  const { t, language } = useEducationText();
  const courses = useQuery({ queryKey: educationAuthoringKeys.courses(userId), queryFn: educationAuthoringApi.listCourses, enabled: !!userId });
  const onError = (error: unknown) => message.error(extractApiErrorMessage(error, 'Could not complete the request. Please try again.'));
  const createCourse = useMutation({ mutationFn: educationAuthoringApi.createCourse, onSuccess: async () => { await client.invalidateQueries({ queryKey: educationAuthoringKeys.courses(userId) }); message.success(language==='zh-Hans'?'课程已创建。':'Course created.'); }, onError, meta: { suppressGlobalErrorToast: true }, retry: false });
  const updateCourseTitle = useMutation({
    mutationFn: (input: { courseId: string; title: string }) => educationAuthoringApi.updateCourseTitle(input.courseId, input.title),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: educationAuthoringKeys.courses(userId) }); message.success(t('titleUpdated')); },
    onError, meta: { suppressGlobalErrorToast: true }, retry: false,
  });
  const updateCourseDescription = useMutation({
    mutationFn: (input: { courseId: string; description: string | null }) => educationAuthoringApi.updateCourseDescription(input.courseId, input.description),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: educationAuthoringKeys.courses(userId) }); message.success('Course description updated.'); },
    onError, meta: { suppressGlobalErrorToast: true }, retry: false,
  });
  const setCourseVisibility = useMutation({
    mutationFn: (input: { courseId: string; isPublic: boolean; notConfidentialExamContent: boolean }) => educationAuthoringApi.setCourseVisibility(input.courseId, input.isPublic, input.notConfidentialExamContent),
    onSuccess: async (_course, input) => {
      await client.invalidateQueries({ queryKey: educationAuthoringKeys.courses(userId) });
      message.success(language === 'zh-Hans' ? (input.isPublic ? '课程已公开' : '课程已取消公开') : (input.isPublic ? 'Course is now public.' : 'Course is no longer public.'));
    },
    onError,
    meta: { suppressGlobalErrorToast: true },
    retry: false,
  });
  const updateCourseAudience = useMutation({
    mutationFn: (input: { courseId: string; audience: EducationCourseAudienceRequest }) => educationAuthoringApi.updateCourseAudience(input.courseId, input.audience),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: educationAuthoringKeys.courses(userId) }); },
    onError, meta: { suppressGlobalErrorToast: true }, retry: false,
  });
  return { courses, createCourse, updateCourseTitle, updateCourseDescription, setCourseVisibility, updateCourseAudience };
}

export function useEducationCourse(userId: string, courseId: string, loadExtras = true) {
  const { language } = useEducationText();
  const zh = language === 'zh-Hans';
  const client = useQueryClient();
  const { message } = App.useApp();
  const objectives = useQuery({ queryKey: educationAuthoringKeys.objectives(userId, courseId), queryFn: () => educationAuthoringApi.listObjectives(courseId), enabled: !!userId && !!courseId });
  const memorySets = useQuery({ queryKey: ['community-memory-sets', 'education-recommendations', userId], queryFn: educationAuthoringApi.listRecommendableMemorySets, enabled: loadExtras && !!userId && !!courseId });
  const assessments = useQuery({ queryKey: educationAuthoringKeys.assessments(userId, courseId), queryFn: () => educationAuthoringApi.listAssessments(courseId), enabled: loadExtras && !!userId && !!courseId });
  const refresh = async () => Promise.all([
    client.invalidateQueries({ queryKey: educationAuthoringKeys.objectives(userId, courseId) }),
    client.invalidateQueries({ queryKey: educationAuthoringKeys.assessments(userId, courseId) }),
  ]);
  const onError = (error: unknown) => message.error(extractApiErrorMessage(error, 'Could not complete the request. Please try again.'));
  const createObjective = useMutation({ mutationFn: (input: { title: string; recommendedMemorySetId?: string; wordLesson?: boolean }) => educationAuthoringApi.createObjective(courseId, input.title, input.recommendedMemorySetId, input.wordLesson), onSuccess: async () => { await refresh(); message.success('Learning objective created.'); }, onError, meta: { suppressGlobalErrorToast: true }, retry: false });
  const updateObjectiveTitle = useMutation({
    mutationFn: ({ objectiveId, title }: { objectiveId: string; title: string }) => educationAuthoringApi.updateObjectiveTitle(courseId, objectiveId, title),
    onSuccess: async () => { await refresh(); message.success(zh ? '已更新名称' : 'Title updated.'); },
    onError, meta: { suppressGlobalErrorToast: true }, retry: false,
  });
  const setMemoryRecommendation = useMutation({
    mutationFn: (input: { objectiveId: string; recommendedMemorySetId: string | null }) =>
      educationAuthoringApi.setObjectiveMemoryRecommendation(courseId, input.objectiveId, input.recommendedMemorySetId),
    onSuccess: async () => { await refresh(); message.success('Memory recommendation updated.'); },
    onError, meta: { suppressGlobalErrorToast: true }, retry: false,
  });
  const createAssessment = useMutation({ mutationFn: (title: string) => educationAuthoringApi.createAssessment(courseId, title), onSuccess: async () => { await refresh(); message.success('Assessment created.'); }, onError, meta: { suppressGlobalErrorToast: true }, retry: false });
  const createRevisionDraft = useMutation({
    mutationFn: ({ assessmentId, expectedVersion }: { assessmentId: string; expectedVersion: number }) =>
      educationAuthoringApi.createAssessmentRevisionDraft(assessmentId, expectedVersion),
    onSuccess: async () => { await refresh(); message.success('Revision draft created.'); },
    onError, meta: { suppressGlobalErrorToast: true }, retry: false,
  });
  const setAssessmentPublicPractice = useMutation({
    mutationFn: ({ assessmentId, isPublicPractice, notConfidentialExamContent }: {
      assessmentId: string; isPublicPractice: boolean; notConfidentialExamContent: boolean;
    }) => educationAuthoringApi.setAssessmentPublicPractice(assessmentId, isPublicPractice, notConfidentialExamContent),
    onSuccess: async (_assessment, input) => {
      await refresh();
      message.success(input.isPublicPractice ? 'Assessment is visible for self-practice.' : 'Assessment was removed from self-practice.');
    },
    onError, meta: { suppressGlobalErrorToast: true }, retry: false,
  });
  return { objectives, assessments, memorySets, createObjective, updateObjectiveTitle, setMemoryRecommendation, createAssessment,
    createRevisionDraft, setAssessmentPublicPractice };
}

export function useEducationAssessment(userId: string, assessmentId: string) {
  const client = useQueryClient();
  const { message } = App.useApp();
  const queryKey = educationAuthoringKeys.assessment(userId, assessmentId);
  const assessment = useQuery({ queryKey, queryFn: () => educationAuthoringApi.getAssessment(assessmentId), enabled: !!userId && !!assessmentId });
  const onError = (error: unknown) => message.error(extractApiErrorMessage(error, 'Could not complete the request. Please try again.'));
  const update = useMutation({ mutationFn: (input: { expectedVersion: number; title: string; questions: EducationQuestionRequest[] }) => educationAuthoringApi.updateAssessment({ id: assessmentId, ...input }), onSuccess: async () => { await client.invalidateQueries({ queryKey }); message.success('Draft saved.'); }, onError, meta: { suppressGlobalErrorToast: true }, retry: false });
  const publish = useMutation({ mutationFn: (input: { version: number; isPublicPractice: boolean }) => educationAuthoringApi.publishAssessment(assessmentId, input.version, input.isPublicPractice), onSuccess: async () => { await client.invalidateQueries({ queryKey }); message.success('Assessment published.'); }, onError, meta: { suppressGlobalErrorToast: true }, retry: false });
  return { assessment, update, publish };
}
