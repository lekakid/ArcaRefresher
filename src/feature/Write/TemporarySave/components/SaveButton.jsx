import { useState, useSyncExternalStore } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { Button, ButtonGroup, Menu, MenuItem } from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';

import { useSnackbarAlert } from 'core/SnackbarAlert';
import { isSaveBlocked, subscribeSaveBlocked } from 'store/storage';
import { markUsed } from 'store/usage';

import { parseContent } from '../content';
import { storeImages } from '../imageCache';
import info from '../info';
import { $addArticle, setCurrentSlot } from '../slice';

const getBlocked = () => isSaveBlocked(info.id);

function SaveButton({ editor, savedRef, fill }) {
  const dispatch = useDispatch();
  const blocked = useSyncExternalStore(subscribeSaveBlocked, getBlocked);
  const { currentSlot } = useSelector((state) => state[info.id]);
  const setSnack = useSnackbarAlert();
  const [anchor, setAnchor] = useState(null);

  const save = (saveAs) => {
    const date = new Date();
    const timestamp = date.getTime();
    const rawTitle = editor.title.value;
    const title = rawTitle || `${date.toLocaleString()}에 저장됨`;
    const content = editor.content.html.get(true);

    const slot = saveAs ? timestamp : currentSlot || timestamp;
    if (!currentSlot) dispatch(setCurrentSlot(slot));
    dispatch($addArticle({ slot, title, content, savedAt: timestamp }));
    // 사본을 저장해도 작성 중인 글의 자동 저장은 이어져야 한다.
    if (!saveAs) savedRef.current = { title: rawTitle, content };
    storeImages(parseContent(content).media);
    markUsed(info.id, 'save');
    setSnack({ type: 'success', msg: '저장했습니다.' });
  };

  const handleSaveAs = () => {
    setAnchor(null);
    save(true);
  };

  return (
    <>
      <ButtonGroup variant="outlined" sx={{ flex: fill ? 1 : undefined }}>
        <Button
          type="button"
          sx={{ flexGrow: fill ? 1 : 0, whiteSpace: 'nowrap' }}
          disabled={blocked}
          onClick={() => save(false)}
        >
          저장
        </Button>
        <Button
          type="button"
          sx={{ px: 0.5 }}
          aria-label="저장 방식"
          aria-haspopup="menu"
          disabled={blocked || !currentSlot}
          onClick={(e) => setAnchor(e.currentTarget)}
        >
          <ArrowDropDownIcon />
        </Button>
      </ButtonGroup>
      <Menu
        open={!!anchor}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <MenuItem disabled={blocked || !currentSlot} onClick={handleSaveAs}>
          사본으로 저장
        </MenuItem>
      </Menu>
    </>
  );
}

SaveButton.propTypes = {
  editor: PropTypes.object.isRequired,
  savedRef: PropTypes.object.isRequired,
  fill: PropTypes.bool,
};

export default SaveButton;
