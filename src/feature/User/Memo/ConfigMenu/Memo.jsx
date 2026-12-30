import { useCallback, useEffect, useMemo, useRef, useState, memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Button,
  ListItemText,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

import {
  ConfigSection,
  BaseRow,
  SelectRow,
  DataGridRow,
  SwitchRow,
} from 'core/ConfigMenu/component';
import { useOpenState } from 'core/ConfigMenu/hooks';
import { saveBlob } from 'func/download';
import { FOREGROUND, open } from 'func/window';

import cleanText from '../cleanText';
import info from '../info';
import { readNicks } from '../nicks';
import { $setMemo, $setMemoList } from '../slice';
import MemoColor from './MemoColor';

const HALF_ID = /^#[0-9]{8}$/;
const IP_ID = /^[0-9]{1,3}\.[0-9]{1,3}$/;

function userRenderer(params) {
  const { id, nick } = params.row;
  let uid = id;
  let hideBtn = false;
  if (HALF_ID.test(id)) {
    uid = `${nick}${id}`;
    // 프로필 주소에 닉네임이 필요하다.
    hideBtn = !nick;
  }
  if (IP_ID.test(id)) {
    uid = nick ? `${nick}(${id})` : id;
    hideBtn = true;
  }

  return (
    <Stack
      direction="row"
      sx={{
        width: '100%',
        height: '100%',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <Typography
        variant="body2"
        sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}
      >
        {uid}
      </Typography>
      {!hideBtn && (
        <Button
          sx={{ minWidth: 40, px: '3px' }}
          size="small"
          onClick={() =>
            open(`https://arca.live/u/@${uid.replace('#', '/')}`, FOREGROUND)
          }
        >
          <OpenInNewIcon />
        </Button>
      )}
    </Stack>
  );
}

const columns = [
  {
    field: 'id',
    headerName: '이용자',
    flex: 2,
    renderCell: userRenderer,
  },
  { field: 'msg', headerName: '메모 메세지', flex: 2, editable: true },
  {
    field: 'color',
    headerName: '메모 색상',
    flex: 1,
    renderCell: ({ row }) => <MemoColor row={row} />,
  },
];

function Memo() {
  const dispatch = useDispatch();

  const memoData = useSelector((state) => state[info.id].storage.memo);
  const isOpen = useOpenState();
  const [nicks, setNicks] = useState({});
  const inputRef = useRef();

  // 설정 창은 닫혀도 남아 있으므로 열 때마다 다시 읽는다.
  useEffect(() => {
    if (!isOpen) return undefined;

    let ignore = false;
    readNicks().then((value) => {
      if (!ignore) setNicks(value);
    });
    return () => {
      ignore = true;
    };
  }, [isOpen, memoData]);

  const memoRows = useMemo(
    () =>
      Object.entries(memoData).map(([key, { msg = '', color = '' }]) => ({
        id: key,
        // 예전에 저장된 메모에는 '::'가 있을 수 있다.
        msg: cleanText(msg),
        color: cleanText(color),
        nick: Object.hasOwn(nicks, key) ? nicks[key] : '',
      })),
    [memoData, nicks],
  );

  const handleImportMobile = useCallback(
    (e) => {
      const input = e.target;
      (async () => {
        try {
          const text = await input.files[0].text();
          const memoList = JSON.parse(text).data;

          const updateData = { ...memoData };
          memoList.forEach(({ userType, memoKey, memoText }) => {
            switch (userType) {
              case 1:
                updateData[`#${memoKey}`] = {
                  ...updateData[`#${memoKey}`],
                  msg: memoText,
                };
                break;
              case 0:
              case 2:
                updateData[memoKey] = { ...updateData[memoKey], msg: memoText };
                break;
              default:
                break;
            }
          });

          dispatch($setMemoList(updateData));
        } catch (error) {
          console.error(error);
        } finally {
          input.value = '';
        }
      })();
    },
    [dispatch, memoData],
  );

  const handleExportMobile = useCallback(() => {
    const data = memoRows.map(({ id, msg }) => {
      const row = {
        userType: 0,
        memoKey: id.replace('#', ''),
        memoText: msg,
      };

      if (IP_ID.test(id)) row.userType = 2;
      if (id.startsWith('#')) row.userType = 1;

      return row;
    });
    const mobileJson = {
      version: 1,
      data,
    };

    const blob = new Blob([JSON.stringify(mobileJson)], { type: 'text/plain' });
    saveBlob(blob, 'ArcaRefresher-memo.json');
  }, [memoRows]);

  const handleChangeMemoRow = useCallback(
    ({ id, msg, color }) => {
      dispatch($setMemo({ user: id, memo: { msg, color } }));
    },
    [dispatch],
  );

  const handleChangeMemoRows = useCallback(
    (updatedRows) => {
      const entries = updatedRows.map(({ id, msg, color }) => [
        id,
        { msg, color },
      ]);
      dispatch($setMemoList(Object.fromEntries(entries)));
    },
    [dispatch],
  );

  return (
    <ConfigSection>
      <SelectRow divider primary="우클릭 메뉴 호출 범위" name="contextRange">
        <MenuItem value="articleItem">게시글</MenuItem>
        <MenuItem value="nickname">닉네임</MenuItem>
      </SelectRow>
      <SelectRow divider primary="메모 모양" name="variant">
        <MenuItem value="badge">둥근 뱃지</MenuItem>
        <MenuItem value="text">텍스트</MenuItem>
        <MenuItem value="popper">마우스 호버 아이콘</MenuItem>
        <MenuItem value="none">없음</MenuItem>
      </SelectRow>
      <SwitchRow
        divider
        primary="메모 클릭 시 수정"
        secondary="메모를 클릭 하면 수정 메뉴를 보여줍니다."
        name="memoAsBtn"
      />
      <BaseRow
        divider
        column="lg"
        header={
          <ListItemText
            primary="공앱 메모 데이터"
            secondary="공앱 포맷에 맞는 파일로 내보내거나 가져옵니다."
          />
        }
      >
        <Stack direction="row" sx={{ minWidth: 180, width: '100%', gap: 1 }}>
          <Button
            sx={{ width: '100%' }}
            onClick={() => inputRef.current.click()}
          >
            가져오기
          </Button>
          <Button
            sx={{ width: '100%' }}
            disabled={memoRows.length === 0}
            onClick={handleExportMobile}
          >
            내보내기
          </Button>
        </Stack>
        <input
          ref={inputRef}
          type="file"
          accept=".json, .txt"
          onChange={handleImportMobile}
          style={{ display: 'none' }}
        />
      </BaseRow>
      <DataGridRow
        primary="저장된 메모"
        textEditable
        rows={memoRows}
        columns={columns}
        noRowsText="저장된 메모가 없습니다."
        onChangeRow={handleChangeMemoRow}
        onChangeRows={handleChangeMemoRows}
      />
    </ConfigSection>
  );
}

export default memo(Memo);
