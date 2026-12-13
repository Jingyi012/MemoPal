import { Button, Checkbox, Modal } from 'antd';
import { useState } from 'react';
import { useEducationText } from '../i18n/useEducationText';

type Visibility = { isPublic: boolean; notConfidentialExamContent: boolean };

export function CourseVisibilityButton({ isPublic, busy, onChange }: {
  isPublic: boolean; busy: boolean; onChange: (input: Visibility) => void;
}) {
  const { t } = useEducationText();
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const action = t(isPublic ? 'unpublish' : 'publish');
  return <>
    <Button type="primary" danger={isPublic} loading={busy} onClick={() => { setConfirmed(false); setOpen(true); }}>
      {action}
    </Button>
    <Modal open={open} title={t(isPublic ? 'privateCourse' : 'publicCourse')} okText={action} cancelText={t('cancel')}
      okButtonProps={{ disabled: !isPublic && !confirmed, danger: isPublic }} onCancel={() => setOpen(false)}
      onOk={() => {
        if (busy || (!isPublic && !confirmed)) return;
        onChange({ isPublic: !isPublic, notConfidentialExamContent: !isPublic && confirmed });
        setOpen(false);
      }}>
      {isPublic ? t('publicVisibilityOff') :
        <Checkbox checked={confirmed} onChange={event => setConfirmed(event.target.checked)}>{t('publishConfirm')}</Checkbox>}
    </Modal>
  </>;
}
