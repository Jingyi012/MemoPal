import { Alert, Button, Card, Space, Typography } from 'antd';
import { CheckCircleFilled } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { EducationCourseDto, EducationObjectiveDto } from '../../../types/educationAuthoring';
import { adminPaths } from '../../../navigation/adminPaths';
import { CourseVisibilityButton } from './CourseVisibilityButton';
import { lessonState } from '../utils/courseStudio';

export function CourseRelease({
  course,
  lessons,
  zh,
  busy,
  onChange,
  onContent,
}: {
  course: EducationCourseDto;
  lessons: EducationObjectiveDto[];
  zh: boolean;
  busy: boolean;
  onChange: (input: { isPublic: boolean; notConfidentialExamContent: boolean }) => void;
  onContent: () => void;
}) {
  const pending = lessons.filter((l) => !l.hasPublicPractice);
  const count = lessons.length - pending.length;
  const ready = count > 0;
  return (
    <div className="studio-release">
      <Card title={zh ? '课节练习' : 'Lesson practice'}>
        <Space>
          <CheckCircleFilled style={{ color: ready ? '#16856d' : '#a1afac' }} />
          <strong>
            {count} / {lessons.length} {zh ? '节课已发布练习' : 'lessons with published practice'}
          </strong>
        </Space>
        <Typography.Paragraph type="secondary" style={{ marginTop: 10 }}>
          {ready
            ? pending.length
              ? zh
                ? '下列课节还没有练习，可逐节补充。'
                : 'These lessons still need practice. Open one to finish it.'
              : zh
                ? '所有课节都已发布练习。'
                : 'All lessons have published practice.'
            : zh
              ? '至少发布一节课的练习，才能公开课程。其他课节可以稍后补充。'
              : 'Publish practice for at least one lesson before making the course public. You can finish the rest later.'}
        </Typography.Paragraph>
        {!lessons.length && <Button onClick={onContent}>{zh ? '去添加课节' : 'Add lessons'}</Button>}
        {!!pending.length && (
          <div className="studio-pending">
            {pending.map((lesson) => (
              <Link key={lesson.id} to={adminPaths.educationObjective(course.id, lesson.id) + '?from=publishing'}>
                <span>{lesson.title}</span>
                <strong>{lessonState(lesson, zh).action} →</strong>
              </Link>
            ))}
          </div>
        )}
      </Card>
      <Card title={zh ? '学习者可见范围' : 'Learner access'}>
        <Alert
          showIcon
          type={course.isPublic ? 'success' : 'info'}
          message={
            course.isPublic
              ? zh
                ? '已公开，学习者可以找到这门课。'
                : 'Public. Learners can find this course.'
              : zh
                ? '尚未公开，学习者无法在课程库找到这门课。'
                : 'Not public. This course is hidden from the catalog.'
          }
        />
        <div style={{ marginTop: 18 }}>
          {ready || course.isPublic ? (
            <CourseVisibilityButton isPublic={course.isPublic} busy={busy} onChange={onChange} />
          ) : (
            <Button type="primary" onClick={onContent}>
              {zh ? '先准备课节练习' : 'Prepare lessons first'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
