import { isWordCourse } from '../utils/wordCourse';
import { PublishWordLessonButton } from '../components/PublishWordLessonButton';
import { EducationObjectiveTitleEditor } from '../components/EducationObjectiveTitleEditor';
import { Card, Result, Spin } from 'antd';
import { useState } from 'react';
import { Button, Modal } from 'antd';
import { useParams, useSearchParams } from 'react-router-dom';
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
  const [params] = useSearchParams();
  const [editingName, setEditingName] = useState(false);
  const unit = params.get('unit');
  const publishing = params.get('from') === 'publishing';
  const course = courses.courses.data?.find((item) => item.id === courseId);

  const wordCourse = !!isAdmin && isWordCourse(course);
  const data = useEducationCourse(userId, courseId, !!course && !wordCourse);
  const current = data.objectives.data?.find((item) => item.id === objectiveId);
  const zh = language === 'zh-Hans';
  return (
    <PortalPageContainer
      eyebrow={course?.title ?? t('courseEyebrow')}
      title={wordCourse ? (current?.title ?? (zh ? '课节' : 'Lesson')) : t('objectivePageTitle')}
      actions={
        wordCourse && course && data.objectives.data?.some((item) => item.id === objectiveId) ? (
          <>
            <Button onClick={() => setEditingName(true)}>{zh ? '修改课节名称' : 'Rename lesson'}</Button>
            <PublishWordLessonButton
              published={!!current?.hasPublicPractice}
              courseLanguage={course.languageCode}
              userId={userId}
              courseId={courseId}
              objectiveId={objectiveId}
              zh={zh}
            />
          </>
        ) : undefined
      }
      description={
        wordCourse
          ? current?.hasPublicPractice
            ? zh
              ? '练习已发布。修改词表后，点击「更新练习」同步给学习者。'
              : 'Practice is live. After editing the word list, select Update practice to apply changes.'
            : zh
              ? '先添加并发布词条，再用已发布的词条生成练习。'
              : 'Add and publish words, then use them to generate practice.'
          : t('objectivePageDescription')
      }
      navigation={
        <EducationBackLink
          to={
            adminPaths.educationCourse(courseId) +
            (publishing ? '?section=release' : unit ? '?unit=' + encodeURIComponent(unit) : '')
          }
        >
          {publishing ? (zh ? '返回发布管理' : 'Back to publishing') : t('backToCourse')}
        </EducationBackLink>
      }
    >
      <QueryState query={data.objectives} emptyText={t('objectiveEmpty')}>
        {(objectives) => {
          const objective = objectives.find((item) => item.id === objectiveId);
          if (!objective) return <Result status="404" title="404" subTitle={t('loadError')} />;
          const titleEditor = (
            <EducationObjectiveTitleEditor
              wordCourse={wordCourse}
              title={objective.title}
              loading={data.updateObjectiveTitle.isPending}
              onSave={async (title) => {
                await data.updateObjectiveTitle.mutateAsync({ objectiveId: objective.id, title });
                setEditingName(false);
              }}
            />
          );
          return (
            <>
              {wordCourse ? (
                <Modal
                  open={editingName}
                  onCancel={() => setEditingName(false)}
                  footer={null}
                  destroyOnHidden
                  title={zh ? '修改课节名称' : 'Rename lesson'}
                >
                  {titleEditor}
                </Modal>
              ) : (
                <Card style={{ marginBottom: 20 }}>{titleEditor}</Card>
              )}
              {!wordCourse && (
                <Card title={`${objective.title} · ${t('memoryRecommendation')}`} style={{ marginBottom: 20 }}>
                  <EducationObjectiveMemoryRecommendationEditor
                    objectiveId={objective.id}
                    currentId={objective.recommendedMemorySetId}
                    memorySets={data.memorySets.data ?? []}
                    loading={data.setMemoryRecommendation.isPending}
                    onSave={(id, recommendedMemorySetId) =>
                      data.setMemoryRecommendation.mutate({ objectiveId: id, recommendedMemorySetId })
                    }
                  />
                </Card>
              )}
              {course ? (
                <EducationObjectiveStudyEditor
                  courseId={courseId}
                  objective={objective}
                  isPublic={course.isPublic}
                  wordCourse={wordCourse}
                />
              ) : courses.courses.isPending ? (
                <Spin />
              ) : (
                <Result status="404" title="404" subTitle={t('loadError')} />
              )}
            </>
          );
        }}
      </QueryState>
    </PortalPageContainer>
  );
}
