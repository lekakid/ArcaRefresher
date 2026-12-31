import { memo, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { ListItemText } from '@mui/material';
import LaunchIcon from '@mui/icons-material/Launch';

import { ConfigSection, BaseRow, SwitchRow } from 'core/ConfigMenu/components';

import { setGalleryOpen } from '../slice';

function MyImage() {
  const dispatch = useDispatch();

  const handleGalleryOpen = useCallback(() => {
    dispatch(setGalleryOpen(true));
  }, [dispatch]);

  return (
    <ConfigSection>
      <SwitchRow
        divider
        primary="사용"
        secondary="이미지에서 우클릭 메뉴가 활성화됩니다."
        name="enabled"
      />
      <SwitchRow
        divider
        primary="자짤 강제로 덮어쓰기"
        secondary="작성하던 글이 있으면 강제로 덮어씁니다."
        name="forceLoad"
      />
      <BaseRow
        header={
          <ListItemText
            primary="자짤 갤러리"
            secondary="저장한 자짤과 폴더를 관리합니다."
          />
        }
        onClick={handleGalleryOpen}
      >
        <LaunchIcon />
      </BaseRow>
    </ConfigSection>
  );
}

export default memo(MyImage);
