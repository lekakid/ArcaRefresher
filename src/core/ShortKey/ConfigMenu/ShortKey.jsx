import { useEffect, useMemo, useState, memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import { createSelector } from '@reduxjs/toolkit';
import {
  Dialog,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Paper,
  Tooltip,
  Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';

import { KeyIcon } from 'components';
import {
  ConfigSection,
  CustomRow,
  SwitchRow,
} from 'core/ConfigMenu/components';

import { $setKey, $resetKey, $resetKeyMap } from '../slice';
import { actionList, sectionList } from '../actionList';
import keyFilter from '../keyFilter';
import { findConflicts, toKeyMap } from '../keyMap';
import info from '../info';

function KeyRow({ divider, inputKey, conflicts, children, onClick }) {
  return (
    <ListItem
      disablePadding
      divider={divider}
      secondaryAction={<KeyIcon title={inputKey} />}
    >
      <ListItemButton onClick={onClick}>
        <ListItemText
          secondary={
            conflicts.length > 0 && `키가 겹치는 동작: ${conflicts.join(', ')}`
          }
          slotProps={{ secondary: { sx: { color: 'warning.main' } } }}
        >
          {children}
        </ListItemText>
      </ListItemButton>
    </ListItem>
  );
}

KeyRow.propTypes = {
  divider: PropTypes.bool,
  inputKey: PropTypes.string,
  conflicts: PropTypes.arrayOf(PropTypes.string),
  children: PropTypes.node,
  onClick: PropTypes.func,
};

const getSectionKeywords = (section) => [
  '단축키 목록',
  section.title,
  ...section.actions.map(({ label }) => label),
];

// 제목 행은 어느 구역이 검색되어도 함께 보인다
const allKeywords = sectionList.flatMap(getSectionKeywords);

function formatKey(keyStr) {
  return keyStr
    .replace('Key', '')
    .replace('Numpad', 'Num ')
    .replace('Backquote', '`')
    .replace('Backslash', '\\')
    .replace('Add', '+')
    .replace('Subtract', '-')
    .replace('Minus', '-')
    .replace('Divide', '/')
    .replace('Multiply', '*')
    .replace('Equal', '=')
    .replace('Decimal', '.')
    .replace('ArrowUp', '↑')
    .replace('ArrowDown', '↓')
    .replace('ArrowLeft', '←')
    .replace('ArrowRight', '→')
    .replace('DISABLED', '비활성화');
}

const keyMapSelector = createSelector(
  (state) => state[info.id].storage.keyTable,
  toKeyMap,
);

function ShortKey() {
  const dispatch = useDispatch();
  const keyMap = useSelector(keyMapSelector);
  const [shortKeyAction, setShortKeyAction] = useState(undefined);
  const [error, setError] = useState(undefined);
  const conflictMap = useMemo(
    () => findConflicts(actionList, keyMap),
    [keyMap],
  );

  useEffect(() => {
    if (!shortKeyAction) return undefined;

    const keyInputEvent = (e) => {
      e.stopPropagation();

      if (e.code === 'Escape') {
        setShortKeyAction(undefined);
        return;
      }

      if (e.code === 'Backspace') {
        dispatch($resetKey({ action: shortKeyAction }));
        setShortKeyAction(undefined);
        return;
      }

      if (e.code === 'Delete') {
        dispatch($setKey({ action: shortKeyAction, key: 'DISABLED' }));
        setShortKeyAction(undefined);
        return;
      }

      if (keyFilter.test(e.code)) {
        setError('이 키는 사용할 수 없습니다.');
        return;
      }

      dispatch($setKey({ action: shortKeyAction, key: e.code }));
      setShortKeyAction(undefined);
      setError(undefined);
    };
    document.addEventListener('keyup', keyInputEvent, true);
    return () => document.removeEventListener('keyup', keyInputEvent, true);
  }, [shortKeyAction, dispatch]);

  const handleReset = () => {
    dispatch($resetKeyMap());
  };

  const handleClick = (action) => () => {
    setShortKeyAction(action);
    setError(undefined);
  };

  return (
    <>
      <ConfigSection>
        <SwitchRow divider primary="사용" name="enabled" />
      </ConfigSection>
      <ConfigSection title="키 설정">
        <CustomRow
          keywords={allKeywords}
          divider
          secondaryAction={
            <Tooltip title="초기화">
              <IconButton onClick={handleReset} size="large">
                <RefreshIcon />
              </IconButton>
            </Tooltip>
          }
        >
          <ListItemText>단축키 목록</ListItemText>
        </CustomRow>
        {sectionList.map((section) => (
          <CustomRow
            key={section.id}
            keywords={getSectionKeywords(section)}
            sx={{ display: 'block' }}
          >
            <Typography variant="subtitle2" gutterBottom>
              {section.title}
            </Typography>
            <Paper variant="outlined">
              <List disablePadding>
                {section.actions.map(({ action, label, defaultKey }, index) => {
                  const key = keyMap[action] || defaultKey;

                  return (
                    <KeyRow
                      key={action}
                      divider={index !== section.actions.length - 1}
                      inputKey={key ? formatKey(key).toUpperCase() : '미지정'}
                      conflicts={conflictMap[action]}
                      onClick={handleClick(action)}
                    >
                      {label}
                    </KeyRow>
                  );
                })}
              </List>
            </Paper>
          </CustomRow>
        ))}
      </ConfigSection>
      <Dialog open={!!shortKeyAction}>
        <DialogTitle>키 입력 대기 중...</DialogTitle>
        <DialogContent>
          <DialogContentText component="div">
            <Typography>
              키를 2개 이상 사용하는 단축키는 지원하지 않습니다
            </Typography>
            <Typography>Delete 키를 누르면 기능을 비활성화 합니다</Typography>
            <Typography>
              Backspace 키를 누르면 기본값으로 초기화됩니다
            </Typography>
            <Typography>ESC 키를 눌러 키 변경을 취소합니다</Typography>
            {error && <Typography>{`🚫 ${error}`}</Typography>}
          </DialogContentText>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default memo(ShortKey);
