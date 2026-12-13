import { isWordCourse } from '../utils/wordCourse';
import { PublishWordLessonButton } from '../components/PublishWordLessonButton';
import { EducationObjectiveTitleEditor } from '../components/EducationObjectiveTitleEditor';
import { Card, Result, Spin } from 'antd';
import { useParams } from 'react-router-dom';
import { EducationBackLink } from '../components/EducationBackLink';
import { useAuth } from '../../../auth/AuthContext';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { adminPaths } from '../../../navigation/adminPaths';
import { QueryState } from '../components/QueryState';
import { EducationObjectiveMemoryRecommendationEditor } from '../components/EducationObjectiveMemoryRecommendationEditor';
import { EducationObjectiveStudyEditor } from '../components/EducationObjectiveStudyEditor';
import { useEducationCourse, useEducationCourses } from '../hooks/useEducationAuthoring';
import { useEducationText } from '../i18n/useEducationText';

export default function EducationObjectivePage() {
  const { courseId = '', objectiveId = '' } = useParams();
  const { user, isAdmin } = useAuth();
  const { t, language } = useEducationText();
  const userId = user?.id ?? '';
  const courses = useEducationCourses(userId);
  const data = useEducationCourse(userId, courseId);
  const course = courses.courses.data?.find(item => item.id === courseId);

  const wordCourse = !!isAdmin && isWordCourse(course);
  const zh = language === 'zh-Hans';
  return <PortalPageContainer
    eyebrow={course?.title ?? t('courseEyebrow')}
    title={wordCourse ? (zh ? '词条与练习' : 'Words & practice') : t('objectivePageTitle')}
    actions={wordCourse && course && data.objectives.data?.some(item => item.id === objectiveId) ?
      <PublishWordLessonButton courseLanguage={course.languageCode} userId={userId} courseId={courseId} objectiveId={objectiveId} zh={zh} /> : undefined}
    description={wordCourse ? (zh ? '发布词条后生成听说读写练习。释义可用于辨义题，拼写和书写由服务器评分。' : 'Publish the words, then generate practice. Meanings enable extra questions. Spelling and writing are scored.') : t('objectivePageDescription')}
    navigation={<EducationBackLink to={adminPaths.educationCourse(courseId)}>{t('backToCourse')}</EducationBackLink>}
  >
    <QueryState query={data.objectives} emptyText={t('objectiveEmpty')}>{objectives => {
      const objective = objectives.find(item => item.id === objectiveId);
      if (!objective) return <Result status="404" title="404" subTitle={t('loadError')} />;
      return <>
        <Card style={{ marginBottom: 20 }}>
          <EducationObjectiveTitleEditor wordCourse={wordCourse} title={objective.title} loading={data.updateObjectiveTitle.isPending} onSave={async title => { await data.updateObjectiveTitle.mutateAsync({objectiveId: objective.id, title}); }} />
        </Card>
        {!wordCourse && <Card title={`${objective.title} · ${t('memoryRecommendation')}`} style={{ marginBottom: 20 }}>
          <EducationObjectiveMemoryRecommendationEditor
            objectiveId={objective.id}
            currentId={objective.recommendedMemorySetId}
            memorySets={data.memorySets.data ?? []}
            loading={data.setMemoryRecommendation.isPending}
            onSave={(id, recommendedMemorySetId) => data.setMemoryRecommendation.mutate({ objectiveId: id, recommendedMemorySetId })}
          />
        </Card>}
        {course ? <EducationObjectiveStudyEditor courseId={courseId} objective={objective} isPublic={course.isPublic} wordCourse={wordCourse} />
          : courses.courses.isPending ? <Spin /> : <Result status="404" title="404" subTitle={t('loadError')} />}
      </>;
    }}</QueryState>
  </PortalPageContainer>;
}
