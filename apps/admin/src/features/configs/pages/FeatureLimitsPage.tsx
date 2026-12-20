import { PortalPageContainer } from "../../../components/PortalPageContainer";
import FeatureLimitsTab from "../components/FeatureLimitsConfigTab";

export default function FeatureLimitsPage() {
  return (
    <PortalPageContainer title="Access & limits" description="Manage course creation and custom memory rooms by plan." eyebrow="Learning setup">
      <FeatureLimitsTab />
    </PortalPageContainer>
  );
}
