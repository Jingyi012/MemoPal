import {useAdminLanguage} from '../../../i18n/adminLanguage';
import { PortalPageContainer } from "../../../components/PortalPageContainer";
import FeatureLimitsTab from "../components/FeatureLimitsConfigTab";

export default function FeatureLimitsPage() {
  const zh=useAdminLanguage().language==='zh-Hans';
  return (
    <PortalPageContainer title={zh ? '权限与额度' : 'Access & limits'} description={zh ? '按会员方案设置课程与自建房间额度。' : 'Manage course creation and custom memory rooms by plan.'} eyebrow={zh ? '学习设置' : 'Learning setup'}>
      <FeatureLimitsTab zh={zh} />
    </PortalPageContainer>
  );
}
