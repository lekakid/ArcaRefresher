import { memo } from 'react';
import { useSelector } from 'react-redux';

import {
  ConfigCollapse,
  ConfigSection,
  SwitchRow,
} from 'core/ConfigMenu/components';

import info from '../info';

function MediaBlocker() {
  const blockAll = useSelector((state) => state[info.id].storage.blockAll);

  return (
    <ConfigSection>
      <SwitchRow divider primary="모든 게시물의 이미지 차단" name="blockAll" />
      <ConfigCollapse in={!blockAll}>
        <SwitchRow
          primary="삭제·신고된 게시물 이미지 차단"
          secondary="채널 관리자 전용, 신고된 게시물은 신고 목록에서 이동했을 때 동작합니다."
          name="blockModerated"
        />
      </ConfigCollapse>
    </ConfigSection>
  );
}

export default memo(MediaBlocker);
