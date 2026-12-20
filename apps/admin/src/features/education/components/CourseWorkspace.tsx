import { RightOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { adminMediaApi } from '../../../api/adminMediaApi';
import { adminPaths } from '../../../navigation/adminPaths';
import { learningGroups } from '../../../navigation/learningSetup';
import { useEducationText } from '../i18n/useEducationText';
import { EducationStudyCourseDraftButton } from './EducationStudyCourseDraftButton';

export function CourseWorkspace() {
  const zh = useEducationText().language === 'zh-Hans';
  return <div className="learning-setup">
    <h1>{zh ? '学习设置' : 'Learning setup'}</h1>
    <section className="setup-courses">
      <div>
        <h2>{zh ? '课程内容' : 'Courses'}</h2>
        <p>{zh ? '导入词表，编排单元与课节，预览后发布。每门课自动应用通用练习规则。'
          : 'Add words, organize lessons into units, then preview and publish. Practice rules apply automatically.'}</p>
        <div className="setup-actions">
          <EducationStudyCourseDraftButton />
          <Link to={adminPaths.educationCourses}>{zh ? '管理课程' : 'Manage courses'} <RightOutlined aria-hidden /></Link>
        </div>
      </div>
      <img alt="" src={adminMediaApi.resolveMediaUrl('/assets/journey/garden.webp')} />
    </section>
    {learningGroups(zh).map(group => {
      const links = <div className="setup-grid">
        {group.items.map(({ path, title, detail, icon: Icon }) =>
          <Link key={path} to={path}>
            <Icon aria-hidden />
            <span><strong>{title}</strong>{detail}</span>
            <RightOutlined aria-hidden />
          </Link>)}
      </div>;
      return group.id === 'legacy'
        ? <details key={group.id}><summary>{group.name}</summary>{links}</details>
        : <section key={group.id} data-group={group.id}><h2>{group.name}</h2>{links}</section>;
    })}
  </div>;
}
