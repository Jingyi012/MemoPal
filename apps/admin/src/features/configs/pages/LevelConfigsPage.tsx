import {useAdminLanguage} from '../../../i18n/adminLanguage';
import { LevelConfigTab } from '../components/LevelConfigTab';
import { PortalPageContainer } from '../../../components/PortalPageContainer';

export default function LevelConfigsPage() {
  const zh=useAdminLanguage().language==='zh-Hans';
  return (
    <PortalPageContainer title={zh ? '等级设置' : 'Player levels'} description={zh ? '设置各级经验门槛及中英文称号。' : 'Set XP per level and the English and Chinese titles learners unlock.'} eyebrow={zh ? '成长与奖励' : 'Progress & rewards'}>
      <LevelConfigTab />
    </PortalPageContainer>
  );
}

