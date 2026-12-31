import { cloneElement, useCallback, useSyncExternalStore } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';

import { useSnackbarAlert } from 'core/SnackbarAlert';
import { isSaveBlocked, subscribeSaveBlocked } from 'store/storage';
import { markUsed } from 'store/usage';

import { $addArticle, setCurrentSlot } from '../slice';
import info from '../info';

const getBlocked = () => isSaveBlocked(info.id);

function SaveButton({ editor, saveAs = false, ...btnPropsFromGroup }) {
  const dispatch = useDispatch();
  const blocked = useSyncExternalStore(subscribeSaveBlocked, getBlocked);
  const { currentSlot } = useSelector((state) => state[info.id]);
  const setSnack = useSnackbarAlert();

  const handleClick = useCallback(() => {
    if (!editor) return;

    const date = new Date();
    const timestamp = date.getTime();
    const title = editor.title.value || `${date.toLocaleString()}에 저장됨`;
    const content = editor.content.html.get(true);

    const slot = saveAs ? timestamp : currentSlot || timestamp;
    if (!currentSlot) dispatch(setCurrentSlot(slot));
    dispatch($addArticle({ slot, title, content }));
    markUsed(info.id, 'save');
    setSnack({ type: 'success', msg: '저장했습니다.' });
  }, [currentSlot, dispatch, editor, saveAs, setSnack]);

  const startIcon = !saveAs ? <SaveIcon /> : <AddIcon />;
  const saveText = blocked ? '저장할 수 없음' : '저장';
  const text = !saveAs ? saveText : '사본으로 저장';
  const btnProps = {
    ...btnPropsFromGroup,
    startIcon,
    disabled: blocked || (saveAs && !currentSlot),
    onClick: handleClick,
    children: text,
  };

  return cloneElement(<Button />, btnProps);
}

SaveButton.propTypes = {
  editor: PropTypes.object.isRequired,
  saveAs: PropTypes.bool,
};

export default SaveButton;
