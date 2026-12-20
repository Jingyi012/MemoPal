import { LevelConfigTab } from '../components/LevelConfigTab';
import { PortalPageContainer } from '../../../components/PortalPageContainer';

export default function LevelConfigsPage() {
  return (
    <PortalPageContainer title="Player levels" description="Set XP per level and the English and Chinese titles learners unlock." eyebrow="Progress & rewards">
      <LevelConfigTab />
    </PortalPageContainer>
  );
}

