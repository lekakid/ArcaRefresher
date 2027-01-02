import { memo } from 'react';
import { MenuItem } from '@mui/material';

import {
  ConfigSection,
  SelectRow,
  SwitchRow,
} from 'core/ConfigMenu/components';

import FormatTextFieldRow from './FormatTextFieldRow';

function ImageDownloader() {
  return (
    <>
      <ConfigSection title="동작 설정">
        <SwitchRow
          divider
          primary="다운로더 사용"
          secondary="사이트에서 제공하는 다운로드 기능을 대체합니다."
          name="enabled"
        />
        <SwitchRow
          divider
          primary="우클릭 메뉴 사용"
          name="contextMenuEnabled"
        />
        <SwitchRow
          divider
          primary="우클릭 저장 시 원본 이미지 저장"
          name="downloadOrigin"
        />
        <SwitchRow
          divider
          primary="클립보드 복사 시 원본이미지 사용"
          name="originToClipboard"
        />
      </ConfigSection>
      <ConfigSection title="저장될 이름 설정">
        <SwitchRow
          divider
          primary="숫자 0부터 사용"
          secondary="%num% 변수 사용 시 0부터 카운트 됩니다"
          name="startWithZero"
        />
        <FormatTextFieldRow
          divider
          primary="우클릭 저장 시 이미지 이름"
          selectableList={[
            'CHANNEL',
            'CHANNEL_ID',
            'TITLE',
            'CATEGORY',
            'AUTHOR',
            'ARTICLE_ID',
            'DATE',
            'TIME',
            'URL',
            'ORIG',
          ]}
          name="fileName"
        />
        <FormatTextFieldRow
          divider
          primary="일괄 다운로드 시 압축파일 이름"
          selectableList={[
            'CHANNEL',
            'CHANNEL_ID',
            'TITLE',
            'CATEGORY',
            'AUTHOR',
            'ARTICLE_ID',
            'DATE',
            'TIME',
            'URL',
          ]}
          name="zipName"
        />
        <SelectRow
          divider
          primary="일괄 다운로드 시 압축파일 확장자"
          name="zipExtension"
        >
          <MenuItem value="zip">zip</MenuItem>
          <MenuItem value="cbz">cbz</MenuItem>
        </SelectRow>
        <FormatTextFieldRow
          primary="일괄 다운로드 시 압축파일 내 이미지 이름"
          selectableList={[
            'CHANNEL',
            'CHANNEL_ID',
            'TITLE',
            'CATEGORY',
            'AUTHOR',
            'ARTICLE_ID',
            'DATE',
            'TIME',
            'URL',
            'ORIG',
            'NUMBER',
          ]}
          name="zipImageName"
        />
      </ConfigSection>
    </>
  );
}

export default memo(ImageDownloader);
