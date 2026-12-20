import { adminPaths } from "./adminPaths";

export type AdminMenuIcon =
  "dashboard" | "users" | "learning" | "referral" | "moderation" | "reports" | "classes" | "subscriptions" | "credits" | "generic";

export interface AdminMenuItem {
  path: string;
  name: string;
  icon?: AdminMenuIcon;
  routes?: AdminMenuItem[];
}

const classroomRoutes = [
  { path: adminPaths.educationClassrooms, name: "Classrooms" },
  { path: `${adminPaths.education}/guardians`, name: "Guardian relationships" },
  { path: adminPaths.educationFamilyAssignments, name: "Family practice" },
];

const teachingMenu: AdminMenuItem = {
  path: adminPaths.education,
  name: "Teaching",
  icon: "learning",
  routes: [
    { path: adminPaths.educationHome, name: "Overview" },
    { path: adminPaths.educationCourses, name: "Courses" },
    ...classroomRoutes,
  ],
};

export const adminMenuItems: AdminMenuItem[] = [
  { path: adminPaths.dashboard, name: "Overview", icon: "dashboard" },
  { path: adminPaths.education, name: "Learning setup", icon: "learning" },
  { path: adminPaths.users, name: "Users", icon: "users" },
  { path: adminPaths.communityMemorySets, name: "Community Memory Sets", icon: "moderation" },
  { path: adminPaths.educationCourseReports, name: "Public Learning Reports", icon: "reports" },
  {
    path: "/education/people",
    name: "Classes & families",
    icon: "classes",
    routes: classroomRoutes,
  },
  {
    path: adminPaths.referralsRoot,
    name: "Referral Program",
    icon: "referral",
    routes: [
      { path: adminPaths.referralConfig, name: "Reward Config" },
      { path: adminPaths.referralUsers, name: "Referrer Users" },
    ],
  },
  { path: adminPaths.subscriptions, name: "Subscriptions", icon: "subscriptions" },
  { path: adminPaths.aiCredits, name: "AI Credits", icon: "credits" },
  { path: adminPaths.systemSettings, name: "System Settings", icon: "generic" },
];

export function portalMenu(isAdmin: boolean, guardian: boolean, zh: boolean): AdminMenuItem[] {
  return (isAdmin ? adminMenuItems : [teachingMenu]).map(item => ({
    ...item,
    name: zh && item.path === adminPaths.education
      ? (isAdmin ? "学习设置" : "教学")
      : item.name,
    routes: item.routes?.filter(route => guardian || route.path !== adminPaths.educationFamilyAssignments),
  }));
}
