import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';

import { ColorPickerButton } from 'components';

import { $setMemo } from '../slice';

function MemoColor({ row: { id, msg, color } }) {
  const dispatch = useDispatch();

  // 드래그하는 동안 계속 저장되지 않도록 선택 창을 닫을 때 저장한다.
  const handleClose = (next) => {
    if (next !== (color ?? '')) {
      dispatch($setMemo({ user: id, memo: { msg, color: next } }));
    }
  };

  return <ColorPickerButton color={color} onClose={handleClose} />;
}

MemoColor.propTypes = {
  row: PropTypes.shape({
    id: PropTypes.string,
    msg: PropTypes.string,
    color: PropTypes.string,
  }),
};

export default MemoColor;
