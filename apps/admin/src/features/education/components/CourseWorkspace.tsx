import { Card, Col, Row } from 'antd';
import { Link } from 'react-router-dom';
import { adminMediaApi } from '../../../api/adminMediaApi';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { adminPaths } from '../../../navigation/adminPaths';
import { useEducationText } from '../i18n/useEducationText';
import { EducationStudyCourseDraftButton } from './EducationStudyCourseDraftButton';

export function CourseWorkspace() {
  const zh = useEducationText().language === 'zh-Hans';
  const destinations = [
    { path: adminPaths.educationCourses, image: 'garden', title: zh ? '课程库' : 'Courses',
      body: zh ? '编辑封面和单元，用已发布的词条生成练习。' : 'Edit covers and lessons, then build practice from published words.' },
    { path: adminPaths.educationClassrooms, image: 'classroom', title: zh ? '课堂' : 'Classrooms',
      body: zh ? '管理班级和课堂作业。' : 'Manage classes and assignments.' },
    { path: adminPaths.educationFamilyAssignments, image: 'memory-room', title: zh ? '家庭练习' : 'Family practice',
      body: zh ? '查看和管理家庭练习任务。' : 'Review and manage family assignments.' },
  ];
  return <PortalPageContainer eyebrow={zh ? '教学工作区' : 'Teaching workspace'} title={zh ? '课程与练习' : 'Courses & practice'}
    description={zh ? '从一份词表开始，生成听、说、读、写练习。' : 'Turn a word list into listening, speaking, reading and writing practice.'}
    actions={<EducationStudyCourseDraftButton />}>
    <Row gutter={[16, 16]}>{destinations.map(item => <Col key={item.path} xs={24} md={8}>
      <Link to={item.path}><Card hoverable style={{ height: '100%' }} cover={<img alt="" style={{ height: 168, objectFit: 'cover' }}
        src={adminMediaApi.resolveMediaUrl('/assets/journey/' + item.image + '.webp')} />}>
        <Card.Meta title={item.title} description={item.body} />
      </Card></Link>
    </Col>)}</Row>
  </PortalPageContainer>;
}
