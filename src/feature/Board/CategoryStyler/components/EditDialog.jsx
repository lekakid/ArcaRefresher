import { useId, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

import { useContent } from 'core/ContentCollector';

import { setEditing } from '../slice';
import info from '../info';
import StyleControls from './StyleControls';
import StylePreview from './StylePreview';
import useCategoryStyle from './useCategoryStyle';

function Editor({ id, label }) {
  const { style, styled, update } = useCategoryStyle(id);

  return (
    <>
      <StylePreview
        label={label}
        value={style}
        sx={{
          minHeight: 46,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: '4px',
          marginBottom: '10px',
        }}
      />
      <StyleControls
        label={label}
        value={style}
        styled={styled}
        onChange={update}
      />
    </>
  );
}

Editor.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string,
};

// 우클릭한 글머리 하나의 스타일을 편집하는 창. 바꾼 값은 바로 적용된다.
function EditDialog() {
  const dispatch = useDispatch();
  const titleId = useId();
  const { category } = useContent();
  const editing = useSelector((state) => state[info.id].editing);
  const [shown, setShown] = useState(editing);

  // 닫히는 동안 내용이 사라지지 않도록 새 글머리가 들어올 때만 바꾼다.
  if (editing !== null && editing !== shown) setShown(editing);

  const close = () => dispatch(setEditing(null));
  const label = category?.id2NameMap[shown];

  return (
    <Dialog
      open={editing !== null}
      onClose={close}
      maxWidth={false}
      // 게시판을 보면서 편집하도록 배경을 어둡게 하지 않고 스크롤도 막지 않는다.
      disableScrollLock
      aria-labelledby={titleId}
      slotProps={{
        backdrop: { invisible: true },
        paper: { sx: { width: 322 } },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          p: '12px 12px 12px 24px',
        }}
      >
        <span id={titleId}>카테고리 스타일</span>
        <IconButton aria-label="닫기" onClick={close}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: '0 24px 14px' }}>
        {label !== undefined && (
          <Box key={shown}>
            <Editor id={shown} label={label} />
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default EditDialog;
