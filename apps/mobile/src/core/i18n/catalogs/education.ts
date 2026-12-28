import { en as authoringEn, zh as authoringZh } from './educationAuthoring.ts';
import { en as classroomEn, zh as classroomZh } from './educationClassroom.ts';
import { en as coursesEn, zh as coursesZh } from './educationCourses.ts';
import { en as studyEn, zh as studyZh } from './educationStudy.ts';
import { en as practiceEn, zh as practiceZh } from './educationPractice.ts';

export const en = { education: {
      ...authoringEn.education,
      ...classroomEn.education,
      ...coursesEn.education,
      ...studyEn.education,
      ...practiceEn.education,
  } } as const;

export const zh = { education: {
      ...authoringZh.education,
      ...classroomZh.education,
      ...coursesZh.education,
      ...studyZh.education,
      ...practiceZh.education,
  } } as const;
