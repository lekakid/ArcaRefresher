import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import {
  DialogContentText,
  Divider,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import CheckBoxIcon from '@mui/icons-material/CheckBox';
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank';
import SettingsIcon from '@mui/icons-material/Settings';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';

import { ConfirmDialog, PillButton, useAsk } from 'components';
import CommentTitleSlot from 'components/CommentTitleSlot';
import { useOpenConfig } from 'core/ConfigMenu/hooks';

import group from '../../group.jsx';
import { $set } from '../slice';
import info from '../info';

// 메뉴에 보이는 순서이기도 하다.
const TypeString = {
  all: '전체',
  user: '사용자',
  keyword: '키워드',
  emoticon: '아카콘',
  category: '카테고리',
  channel: '채널',
};
const TYPES = Object.keys(TypeString);

const getClassName = (key) =>
  key === 'all' ? 'show-filtered' : `show-filtered-${key}`;

function CheckIcon({ checked }) {
  return (
    <ListItemIcon>
      {checked ? <CheckBoxIcon /> : <CheckBoxOutlineBlankIcon />}
    </ListItemIcon>
  );
}

CheckIcon.propTypes = {
  checked: PropTypes.bool,
};

function CountChip({ type, container, controlTarget, count }) {
  const dispatch = useDispatch();
  const openConfig = useOpenConfig();
  const { hideCount, hideMutedMark } = useSelector(
    (state) => state[info.id].storage,
  );
  const [shown, setShown] = useState({});
  const [anchor, setAnchor] = useState(null);
  const [confirm, confirmDialog] = useAsk(ConfirmDialog);

  const visible = !hideCount && count?.all > 0;
  // 표시를 숨기면 되돌릴 방법이 없으므로 잠시 보기도 끈다.
  if (hideCount && Object.values(shown).some(Boolean)) setShown({});
  if (!visible && anchor) setAnchor(null);

  // 댓글 새로고침으로 대상이 바뀌어도 다시 붙인다.
  useLayoutEffect(() => {
    if (!controlTarget) return;

    TYPES.forEach((key) =>
      controlTarget.classList.toggle(getClassName(key), !!shown[key]),
    );
  }, [controlTarget, shown]);

  const handleHideCount = async () => {
    setAnchor(null);
    const result = await confirm({
      title: '뮤트 표시 숨기기',
      content: (
        <DialogContentText>
          리프레셔 설정 &gt; 뮤트 &gt; [공통] 뮤트 개수 숨김에서 다시 복원할 수
          있습니다.
        </DialogContentText>
      ),
    });

    if (result) {
      dispatch($set({ key: 'hideCount', value: true }));
    }
  };

  const handleOpenConfig = () => {
    setAnchor(null);
    openConfig(info.id, group.id);
  };

  let chip = null;
  if (visible) {
    chip = (
      <PillButton
        icon={<VisibilityOffIcon />}
        label="뮤트"
        count={count.all}
        active={TYPES.some((key) => shown[key] && count[key] > 0)}
        sx={{ order: 2 }}
        aria-label={`뮤트 ${count.all}개`}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        onClick={(e) => setAnchor(e.currentTarget)}
      />
    );
  }

  const target = type === 'board' ? '게시물' : '댓글';

  return (
    <>
      {type === 'board' && createPortal(chip, container)}
      {type === 'comment' && chip && (
        <CommentTitleSlot>{chip}</CommentTitleSlot>
      )}
      {visible && (
        <Menu
          anchorEl={anchor}
          open={!!anchor}
          onClose={() => setAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        >
          <ListSubheader>{`뮤트한 ${target} 잠시 보기`}</ListSubheader>
          {TYPES.filter((key) => count[key] > 0).map((key) => (
            <MenuItem
              key={key}
              role="menuitemcheckbox"
              aria-checked={!!shown[key]}
              onClick={() =>
                setShown((prev) => ({ ...prev, [key]: !prev[key] }))
              }
            >
              <CheckIcon checked={!!shown[key]} />
              <ListItemText>{TypeString[key]}</ListItemText>
              <Typography
                variant="body2"
                sx={{ marginLeft: 3, color: 'text.secondary' }}
              >
                {count[key]}
              </Typography>
            </MenuItem>
          ))}
          <Divider />
          {type === 'comment' && (
            <MenuItem
              role="menuitemcheckbox"
              aria-checked={!hideMutedMark}
              onClick={() =>
                dispatch($set({ key: 'hideMutedMark', value: !hideMutedMark }))
              }
            >
              <CheckIcon checked={!hideMutedMark} />
              <ListItemText>[뮤트됨] 표시</ListItemText>
            </MenuItem>
          )}
          <MenuItem onClick={handleOpenConfig}>
            <ListItemIcon>
              <SettingsIcon />
            </ListItemIcon>
            <ListItemText>뮤트 설정 열기</ListItemText>
          </MenuItem>
          <MenuItem onClick={handleHideCount}>
            <ListItemIcon>
              <VisibilityOffIcon />
            </ListItemIcon>
            <ListItemText>이 표시 숨기기</ListItemText>
          </MenuItem>
        </Menu>
      )}
      {confirmDialog}
    </>
  );
}

CountChip.propTypes = {
  type: PropTypes.oneOf(['board', 'comment']).isRequired,
  container: PropTypes.object,
  controlTarget: PropTypes.object,
  count: PropTypes.object,
};

export default CountChip;
