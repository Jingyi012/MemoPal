import {useAdminLanguage} from '../../../i18n/adminLanguage';
import { XpConfigTab } from '../components/XpConfigTab';
import { PortalPageContainer } from '../../../components/PortalPageContainer';

export default function XpConfigsPage() {
  const zh=useAdminLanguage().language==='zh-Hans';
  return (
    <PortalPageContainer title={zh ? '经验值奖励' : 'XP rewards'} description={zh ? '设置学习、练习和复习可获得的经验值。' : 'Shape how learning, reviews and practice reward progress.'} eyebrow={zh ? '成长与奖励' : 'Progress & rewards'}>
      <XpConfigTab />
    </PortalPageContainer>
  );
}

