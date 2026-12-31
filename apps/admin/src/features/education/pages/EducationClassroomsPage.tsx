import { useEducationText } from '../i18n/useEducationText';
import { Card, Col, Row, Tag, Typography } from 'antd';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../auth/AuthContext';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { adminPaths } from '../../../navigation/adminPaths';
import { CreateClassroomButton } from '../components/RelationshipForms';
import { QueryState } from '../components/QueryState';
import { useEducationRelationships } from '../hooks/useEducationRelationships';

export default function EducationClassroomsPage() {
  const zh = useEducationText().language === 'zh-Hans';
  const { user } = useAuth();
  const relationships = useEducationRelationships(user?.id ?? '');

  return (
    <PortalPageContainer
      className="education-classrooms-page"
      eyebrow={zh ? '班级与家庭' : 'Classes & families'}
      title={zh ? '班级' : 'Classrooms'}
      description={
        zh
          ? '选择班级，管理成员、课程和作业，查看学习进度。'
          : 'Choose a classroom to manage its members, courses, classwork, and learning progress.'
      }
      actions={
        <CreateClassroomButton
          loading={relationships.createClassroom.isPending}
          onSubmit={(input) => relationships.createClassroom.mutateAsync(input)}
        />
      }
    >
      <QueryState
        query={relationships.classrooms}
        emptyText={
          zh
            ? '还没有班级。可以创建班级或接受邀请。'
            : 'No classrooms yet. Create a classroom or accept an invitation to get started.'
        }
      >
        {(classrooms) => (
          <Row gutter={[16, 16]}>
            {classrooms.map((classroom) => (
              <Col key={classroom.id} xs={24} sm={12} xl={8}>
                <Card
                  className="education-classroom-card"
                  title={<Link to={adminPaths.educationClassroom(classroom.id)}>{classroom.name}</Link>}
                >
                  <Tag
                    color={classroom.role === 'owner' ? 'blue' : classroom.role === 'teacher' ? 'green' : 'purple'}
                  >
                    {zh ? { owner: '创建者', teacher: '老师', student: '学生' }[classroom.role] : classroom.role}
                  </Tag>
                  <Typography.Text type="secondary" style={{ display: 'block', marginTop: 12 }}>
                    {zh ? '创建于' : 'Created'} {new Date(classroom.createdAt).toLocaleDateString()}
                  </Typography.Text>
                  <Link
                    to={adminPaths.educationClassroom(classroom.id)}
                    style={{ display: 'inline-block', marginTop: 20 }}
                  >
                    {zh ? '进入班级' : 'Open classroom'} →
                  </Link>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </QueryState>
    </PortalPageContainer>
  );
}
