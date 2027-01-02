import { useCallback, memo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box, MenuItem, Typography } from '@mui/material';

import {
  ConfigCollapse,
  ConfigSection,
  CustomRow,
  DataGridRow,
  FoldRow,
  SelectRow,
  SwitchRow,
  TextFieldRow,
} from 'core/ConfigMenu/components';
import { useContent } from 'core/ContentCollector';
import { StartTimingNotice } from 'core/StartTiming/component';

import info from '../info';
import {
  $setKeyword,
  $setUser,
  $setCategoryConfig,
  $setChannel,
  $setEmoticonList,
} from '../slice';
import { emoticonTableSelector } from '../selector';
import CategoryRow from './CategoryRow';

const columns = [{ field: 'name', headerName: '이름', flex: 1 }];

const CATEGORY_NOTICE = '현재 채널에만 적용됩니다.';

// 머리 행과 카테고리 행은 같은 열을 쓴다
const categoryTableSx = {
  width: '100%',
  '& > div': {
    display: 'grid',
    gridTemplateColumns: '1fr 72px 72px',
    alignItems: 'center',
    minHeight: 44,
    paddingLeft: 2,
    paddingRight: 1,
  },
  '& > div + div': { borderTop: 1, borderColor: 'divider' },
};

// 좁은 열에서 단어마다 줄을 바꾼다
const categoryHeadSx = {
  justifySelf: 'center',
  width: 'min-content',
  textAlign: 'center',
  wordBreak: 'keep-all',
};

function getSummary(count, dirty) {
  if (dirty) return '저장 안 됨';
  return count ? `${count}개` : '없음';
}

function Mute() {
  const dispatch = useDispatch();
  const { channel, category } = useContent();

  const {
    user: userList,
    keyword: keywordList,
    channel: channelList,
    muteAllEmot,
    category: { [channel.id]: categoryConfig },
  } = useSelector((state) => state[info.id].storage);
  const emotRows = useSelector(emoticonTableSelector);

  const handleSaveFormat = useCallback((value) => {
    const result = value.split('\n').filter((i) => i);
    RegExp(result.join('|'));
    return result;
  }, []);

  const handleMutedEmotChange = useCallback(
    (rows) => {
      const entries = rows.map(({ id, name, bundle, url }) => [
        id,
        { name, bundle, url },
      ]);
      dispatch($setEmoticonList(Object.fromEntries(entries)));
    },
    [dispatch],
  );

  const handleCategory = useCallback(
    (id, value) => {
      dispatch(
        $setCategoryConfig({
          channel: channel.id,
          category: id,
          config: value,
        }),
      );
    },
    [channel, dispatch],
  );

  const [userDirty, setUserDirty] = useState(false);
  const [keywordDirty, setKeywordDirty] = useState(false);
  const [channelDirty, setChannelDirty] = useState(false);

  const categories = Object.entries(category?.id2NameMap ?? {});
  const mutedCategoryCount = categories.filter(
    ([id]) =>
      categoryConfig?.[id]?.mutePreview || categoryConfig?.[id]?.muteArticle,
  ).length;

  return (
    <>
      <StartTimingNotice />
      <ConfigSection title="뮤트 목록">
        <FoldRow
          divider
          primary="닉네임"
          summary={getSummary(userList.length, userDirty)}
          warn={userDirty}
        >
          <TextFieldRow
            divider
            secondary="한 줄에 하나씩 입력합니다. 정규식을 쓸 수 있습니다."
            multiline
            minRows={3}
            manualSave
            value={userList.join('\n')}
            errorText="정규식 조건을 위반하는 항목이 있습니다."
            action={$setUser}
            saveFormat={handleSaveFormat}
            onDirtyChange={setUserDirty}
          />
        </FoldRow>
        <FoldRow
          divider
          primary="키워드"
          summary={getSummary(keywordList.length, keywordDirty)}
          warn={keywordDirty}
        >
          <TextFieldRow
            divider
            secondary="한 줄에 하나씩 입력합니다. 정규식을 쓸 수 있습니다."
            multiline
            minRows={3}
            manualSave
            value={keywordList.join('\n')}
            errorText="정규식 조건을 위반하는 항목이 있습니다."
            action={$setKeyword}
            saveFormat={handleSaveFormat}
            onDirtyChange={setKeywordDirty}
          />
        </FoldRow>
        <FoldRow
          divider
          primary="채널"
          summary={getSummary(channelList.length, channelDirty)}
          warn={channelDirty}
        >
          <TextFieldRow
            divider
            secondary="채널 이름이나 주소의 ID를 한 줄에 하나씩 입력합니다. 정규식을 쓸 수 있습니다."
            multiline
            minRows={3}
            manualSave
            value={channelList.join('\n')}
            errorText="정규식 조건을 위반하는 항목이 있습니다."
            action={$setChannel}
            saveFormat={handleSaveFormat}
            onDirtyChange={setChannelDirty}
          />
        </FoldRow>
        <FoldRow
          divider
          primary="아카콘"
          summary={muteAllEmot ? '모두 뮤트' : getSummary(emotRows.length)}
        >
          <SwitchRow divider primary="모든 아카콘 뮤트" name="muteAllEmot" />
          <ConfigCollapse in={!muteAllEmot}>
            <DataGridRow
              divider
              primary="뮤트한 아카콘"
              columns={columns}
              rows={emotRows}
              noRowsText="뮤트된 아카콘이 없습니다."
              onChangeRows={handleMutedEmotChange}
            />
          </ConfigCollapse>
        </FoldRow>
        <FoldRow
          primary="카테고리"
          summary={category?.id2NameMap ? getSummary(mutedCategoryCount) : ''}
        >
          <CustomRow
            disablePadding
            sx={{ paddingBottom: 1 }}
            keywords={[
              '카테고리',
              CATEGORY_NOTICE,
              '미리보기 뮤트',
              '게시물 뮤트',
              ...categories.map(([, label]) => label),
            ]}
          >
            {category?.id2NameMap ? (
              <Box sx={categoryTableSx}>
                <div>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {CATEGORY_NOTICE}
                  </Typography>
                  <Typography variant="caption" sx={categoryHeadSx}>
                    미리보기 뮤트
                  </Typography>
                  <Typography variant="caption" sx={categoryHeadSx}>
                    게시물 뮤트
                  </Typography>
                </div>
                {categories.map(([id, label]) => (
                  <CategoryRow
                    key={id}
                    id={id}
                    label={label}
                    initValue={categoryConfig?.[id]}
                    onChange={handleCategory}
                  />
                ))}
              </Box>
            ) : (
              <Typography align="center" sx={{ width: '100%', padding: 4 }}>
                카테고리를 확인할 수 없습니다.
              </Typography>
            )}
          </CustomRow>
        </FoldRow>
      </ConfigSection>
      <ConfigSection title="사이트 항목 숨김">
        <SwitchRow divider primary="이용자 광고 숨김" name="hideUserAd" />
        <SwitchRow
          divider
          primary="서비스 공지사항 숨김"
          name="hideServiceNotice"
        />
        <SwitchRow
          divider
          primary="운영 관련(권한 없음) 숨김"
          name="hideNoPermission"
        />
        <SwitchRow
          primary="식은딜 숨김"
          secondary="핫딜 채널에 적용됩니다."
          name="hideClosedDeal"
        />
      </ConfigSection>
      <ConfigSection title="뮤트 방식">
        <SelectRow divider primary="우클릭 메뉴 호출 범위" name="contextRange">
          <MenuItem value="articleItem">게시글</MenuItem>
          <MenuItem value="nickname">닉네임</MenuItem>
        </SelectRow>
        <SwitchRow
          divider
          primary="답글도 같이 뮤트"
          secondary="뮤트한 댓글에 달린 답글도 뮤트합니다."
          name="muteIncludeReply"
        />
        <SwitchRow
          divider
          primary="뮤트 개수 숨김"
          secondary="게시판과 댓글에 표시되는 뮤트 개수 버튼을 숨깁니다."
          name="hideCount"
        />
        <SwitchRow
          primary="뮤트 표시 숨김"
          secondary="댓글, 알림, 이용자 광고의 뮤트 처리 표시를 숨깁니다."
          name="hideMutedMark"
        />
      </ConfigSection>
    </>
  );
}

export default memo(Mute);
