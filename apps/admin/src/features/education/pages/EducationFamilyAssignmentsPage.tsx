import { useEducationText } from '../i18n/useEducationText';
import { useAuth } from '../../../auth/AuthContext';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { FamilyAssignments } from '../components/FamilyAssignments';
import { useSearchParams } from 'react-router-dom';

export default function EducationFamilyAssignmentsPage() {
  const zh = useEducationText().language === 'zh-Hans';
  const { user } = useAuth();
  const [params] = useSearchParams();
  return (
    <PortalPageContainer
      eyebrow={zh ? '班级与家庭' : 'Classes & families'}
      title={zh ? '家庭练习' : 'Family practice'}
      description={
        zh
          ? '为已验证的孩子安排练习，查看学习进度。'
          : 'Assign learning activities to verified children and review their progress.'
      }
    >
      <FamilyAssignments
        key={`${user?.id}:${params.get('courseId')}:${params.get('assessmentId')}`}
        userId={user?.id ?? ''}
        initialCourseId={params.get('courseId') ?? ''}
        initialAssessmentId={params.get('assessmentId') ?? ''}
      />
    </PortalPageContainer>
  );
}
