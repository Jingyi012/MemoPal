import { isAxiosError } from 'axios';

const errors: Record<string, [string, string]> = {
  'workbook.structure': [
    'Check the language, lesson groups and word counts.',
    '请检查语言、课节分组和词数。',
  ],
  'workbook.confirm': [
    'Import new courses separately from additional units.',
    '请分开导入新课程和追加单元。',
  ],
  'workbook.words': ['Remove blank or duplicate words.', '请移除空白或重复的词语。'],
  'workbook.duplicate': ['Repeated course title.', '课程名称重复。'],
  'workbook.sequence': ['Check the unit number and order.', '请检查单元编号和顺序。'],
  'workbook.destination': [
    'Match one public course by name and language.',
    '请检查课程名称和语言，确保只匹配一门公开课程。',
  ],
  'workbook.conflict': [
    'Existing content differs. Refresh and compare the course before retrying.',
    '已有内容不一致，请刷新并核对课程后重试。',
  ],
  'workbook.picture': [
    'Add missing pictures to the library before importing.',
    '请先把缺失的图片添加到词图图库。',
  ],
  'workbook.busy': ['Another import is running. Wait for it to finish.', '已有导入任务，请等任务结束后再试。'],
  'workbook.draft': ['Check the existing draft before retrying.', '请先检查已有草稿。'],
};

const localErrors: Record<string, string> = {
  'Use plain values without formulas.': '请使用纯文本或数值，不要使用公式。',
  'Unexpected column': '列格式错误。',
  'Check the sheet headers against the template.': '请对照模板检查表头。',
  'Include one course.': '每份工作簿应包含一门课程。',
  'Course key, title and language are required.': '请填写课程编号、名称和语言。',
  'Include 1–50 words.': '每份工作簿需包含 1 至 50 个词。',
  'Check unit order, title and unique lesson keys.': '请检查单元顺序、标题和课节编号是否唯一。',
  'Empty or duplicate word': '有空白或重复的词语',
  'Empty lesson': '课节没有词语',
  'Check the lesson key on each word.': '请检查每个词的课节编号。',
  'Choose up to 12 workbooks per batch.': '每批最多导入 12 份工作簿。',
  'Repeated course key or title': '课程编号或标题重复',
  'Check lesson order and unit grouping': '请检查课节顺序及单元分组',
  'No workbook in ZIP.': '压缩包中没有 Excel 工作簿。',
  'Choose at least one workbook.': '请选择至少一份工作簿。',
  'Refresh the course before exporting.': '请先刷新课程再导出。',
  'This course has no word lessons to export.': '此课程没有可导出的词语课节。',
  'Archive too large': '压缩包过大。',
  'Expanded archive too large': '解压后的文件过大。',
  'Invalid archive': '无法读取压缩包。',
  'Invalid entry': '压缩包中的文件无效。',
  'Choose up to 30 workbooks.': '批量追加最多支持 30 份工作簿。',
  'Duplicate picture': '图片编号重复',
  'Picture key mismatch': '此图片已使用其他编号，请先核对图库。',
  'Missing picture': '缺少图片',
};

export function workbookError(error: unknown, zh: boolean) {
  const message: string = isAxiosError(error)
    ? error.response?.data?.message
    : error instanceof Error
      ? error.message
      : '';
  if (Object.hasOwn(errors, message)) return errors[message][zh ? 1 : 0];
  const [key, ...rest] = typeof message === 'string' ? message.split(' · ') : [];
  if (Object.hasOwn(localErrors, key)) return zh ? [localErrors[key], ...rest].join(' · ') : message;
  if (isAxiosError(error) && !error.response)
    return zh
      ? '连接中断。请先刷新课程确认结果，再用原文件重试。'
      : 'Connection interrupted. Refresh courses to check the result before retrying with the same files.';
  return zh
    ? '操作未完成，请检查工作簿格式、权限和网络后重试。'
    : 'Check the workbook, permissions and connection, then try again.';
}
