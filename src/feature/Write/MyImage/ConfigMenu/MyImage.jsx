import { memo } from 'react';
import { useSelector } from 'react-redux';
import { ListItemText } from '@mui/material';

import { ConfigSection, BaseRow, SwitchRow } from 'core/ConfigMenu/component';

import info from '../info';
import GalleryManager from './GalleryManager';

function MyImage() {
  const { imgList } = useSelector((state) => state[info.id].storage);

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
        column="always"
        header={
          <ListItemText
            primary="자짤 목록"
            secondary="채널 slug와 같은 이름을 가진 폴더는 글 작성 시 이미지가 자동으로 첨부됩니다."
          />
        }
      >
        <GalleryManager gallery={imgList} />
      </BaseRow>
    </ConfigSection>
  );
}

export default memo(MyImage);
