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
  { path: adminPaths.aiCredits, name: "Monetization", icon: "credits" },
  { path: adminPaths.systemSettings, name: "System Settings", icon: "generic" },
];

const chineseLabels: Record<string, string> = {
  Overview: '概览', 'Learning setup': '学习设置', Teaching: '教学', Courses: '课程',
  Users: '用户', 'Community Memory Sets': '社区记忆集', 'Public Learning Reports': '公开课程举报',
  'Classes & families': '班级与家庭', Classrooms: '班级', 'Guardian relationships': '监护关系',
  'Family practice': '家庭练习', 'Referral Program': '邀请计划', 'Reward Config': '奖励设置',
  'Referrer Users': '邀请人', Monetization: '积分与订阅', 'System Settings': '系统设置',
};

export function portalMenu(isAdmin: boolean, guardian: boolean, zh: boolean): AdminMenuItem[] {
  const localize = (item: AdminMenuItem): AdminMenuItem => ({
    ...item,
    name: zh ? chineseLabels[item.name] ?? item.name : item.name,
    routes: item.routes?.filter(route => guardian || route.path !== adminPaths.educationFamilyAssignments).map(localize),
  });
  return (isAdmin ? adminMenuItems : [teachingMenu]).map(localize);
}
