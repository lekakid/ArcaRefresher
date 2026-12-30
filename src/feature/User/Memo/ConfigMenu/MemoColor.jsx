import { useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';

import { ColorPickerButton } from 'component';

import { $setMemo } from '../slice';

function MemoColor({ row: { id, msg, color } }) {
  const dispatch = useDispatch();
  const [draft, setDraft] = useState(null);

  // 드래그하는 동안 계속 저장되지 않도록 선택 창을 닫을 때 저장한다.
  const handleClose = () => {
    if (draft !== null && draft !== color) {
      dispatch($setMemo({ user: id, memo: { msg, color: draft } }));
    }
    setDraft(null);
  };

  return (
    <ColorPickerButton
      color={draft ?? color}
      onChange={setDraft}
      onClose={handleClose}
    />
  );
}

MemoColor.propTypes = {
  row: PropTypes.shape({
    id: PropTypes.string,
    msg: PropTypes.string,
    color: PropTypes.string,
  }),
};

export default MemoColor;
