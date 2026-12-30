import { useCallback, memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Grid,
  ListItemText,
  MenuItem,
  Paper,
  Typography,
} from '@mui/material';

import {
  ConfigCollapse,
  ConfigSection,
  CustomRow,
  DataGridRow,
  SelectRow,
  SwitchRow,
  TextFieldRow,
} from 'core/ConfigMenu/component';
import { useContent } from 'core/ContentCollector';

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

  // 카테고리 설정의 제목 행과 목록 행은 함께 검색된다
  const categoryKeywords = [
    '카테고리 설정',
    ...Object.values(category?.id2NameMap ?? {}),
  ];

  return (
    <>
      <ConfigSection>
        <SelectRow primary="우클릭 메뉴 호출 범위" name="contextRange">
          <MenuItem value="articleItem">게시글</MenuItem>
          <MenuItem value="nickname">닉네임</MenuItem>
        </SelectRow>
      </ConfigSection>
      <ConfigSection title="모양 설정">
        <SwitchRow
          divider
          primary="[공통] 뮤트 카운트 바 숨김"
          secondary="뮤트된 게시물이 몇개인지 표시되는 바를 제거합니다."
          name="hideCountBar"
        />
        <SwitchRow
          divider
          primary="[공통] 뮤트 표시 숨김"
          secondary="댓글, 알림, 이용자 광고의 뮤트 처리 표시를 숨깁니다."
          name="hideMutedMark"
        />
        <SelectRow
          divider
          primary="[게시판] 뮤트 카운트 바 위치"
          name="boardBarPos"
        >
          <MenuItem value="beforebegin">게시판 위</MenuItem>
          <MenuItem value="afterend">게시판 아래</MenuItem>
        </SelectRow>
        <SwitchRow primary="[댓글] 답글도 같이 뮤트" name="muteIncludeReply" />
      </ConfigSection>
      <ConfigSection title="특정 컨텐츠">
        <SwitchRow
          divider
          primary="[모든 채널] 이용자 광고 숨김"
          name="hideUserAd"
        />
        <SwitchRow
          divider
          primary="[모든 채널] 서비스 공지사항 숨김"
          name="hideServiceNotice"
        />
        <SwitchRow
          divider
          primary="[모든 채널] 운영 관련(권한 없음) 숨김"
          name="hideNoPermission"
        />
        <SwitchRow primary="[핫딜 채널] 식은딜 숨김" name="hideClosedDeal" />
      </ConfigSection>
      <ConfigSection title="뮤트 조건">
        <TextFieldRow
          divider
          primary="검사할 닉네임"
          multiline
          manualSave
          value={userList.join('\n')}
          errorText="정규식 조건을 위반하는 항목이 있습니다."
          action={$setUser}
          saveFormat={handleSaveFormat}
        />
        <TextFieldRow
          divider
          primary="검사할 키워드"
          multiline
          manualSave
          value={keywordList.join('\n')}
          errorText="정규식 조건을 위반하는 항목이 있습니다."
          action={$setKeyword}
          saveFormat={handleSaveFormat}
        />
        <TextFieldRow
          divider
          primary="검사할 채널"
          secondary="채널 slug(주소의 ai 등)나 이름의 일부만 같아도 뮤트됩니다. 정확히 지정하려면 ^ai$처럼 적으세요. 모음 게시판(베스트 라이브 등), 채널 목록, 상단 메뉴, 이용자 광고에 적용됩니다."
          multiline
          manualSave
          value={channelList.join('\n')}
          errorText="정규식 조건을 위반하는 항목이 있습니다."
          action={$setChannel}
          saveFormat={handleSaveFormat}
        />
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
        <CustomRow keywords={categoryKeywords}>
          <ListItemText>카테고리 설정</ListItemText>
        </CustomRow>
        <CustomRow keywords={categoryKeywords}>
          <Box sx={{ width: '100%' }}>
            <Paper variant="outlined">
              <Grid container>
                {category?.id2NameMap ? (
                  Object.entries(category.id2NameMap).map(
                    ([id, label], index) => (
                      <CategoryRow
                        key={id}
                        divider={index !== 0}
                        id={id}
                        label={label}
                        initValue={categoryConfig?.[id]}
                        onChange={handleCategory}
                      />
                    ),
                  )
                ) : (
                  <Grid size={{ xs: 12 }}>
                    <Typography
                      align="center"
                      sx={{
                        padding: 4,
                      }}
                    >
                      카테고리를 확인할 수 없습니다.
                    </Typography>
                  </Grid>
                )}
              </Grid>
            </Paper>
          </Box>
        </CustomRow>
      </ConfigSection>
    </>
  );
}

export default memo(Mute);
