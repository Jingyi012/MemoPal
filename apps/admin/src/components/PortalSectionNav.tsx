import {useAdminLanguage} from '../i18n/adminLanguage';
import { NavLink } from 'react-router-dom';
import { portalMenu } from '../navigation/adminMenu';
import { adminPaths } from '../navigation/adminPaths';

export function PortalSectionNav() {
  const group = portalMenu(true,false,useAdminLanguage().language==='zh-Hans').find(item => item.path === adminPaths.referralsRoot);

  return (
    <nav className="portal-section-nav" aria-label={group?.name}>
      {group?.routes?.map((item) => (
        <NavLink key={item.path} to={item.path} end>{item.name}</NavLink>
      ))}
    </nav>
  );
}
