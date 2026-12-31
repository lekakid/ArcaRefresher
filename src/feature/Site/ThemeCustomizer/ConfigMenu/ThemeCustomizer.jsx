import { memo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, ListItemText } from '@mui/material';

import { BaseRow, ConfigSection, SwitchRow } from 'core/ConfigMenu/components';
import { setOpen } from 'core/ConfigMenu/slice';

import { getAppliedName } from '../func/channel';
import { createDraft } from '../func/draft';
import { getSiteMode } from '../func/themeView';
import info from '../info';
import { setDraft } from '../slice';

function ThemeCustomizer() {
  const dispatch = useDispatch();
  const storage = useSelector((state) => state[info.id].storage);

  const handleEdit = useCallback(() => {
    const draft = createDraft(storage, {
      target: getAppliedName(storage),
      mode: getSiteMode(),
    });
    dispatch(setOpen(false));
    dispatch(setDraft(draft));
  }, [dispatch, storage]);

  return (
    <ConfigSection>
      <SwitchRow divider primary="사용" name="enabled" />
      <BaseRow
        header={
          <ListItemText
            primary="테마 편집"
            secondary="전체 적용할 테마를 고르고, 화면을 보면서 색상을 바꿉니다."
          />
        }
      >
        <Button
          variant="contained"
          sx={{ flexShrink: 0, whiteSpace: 'nowrap' }}
          onClick={handleEdit}
        >
          테마 편집
        </Button>
      </BaseRow>
    </ConfigSection>
  );
}

export default memo(ThemeCustomizer);
