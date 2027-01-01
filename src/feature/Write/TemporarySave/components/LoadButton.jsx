import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@mui/material';

import info from '../info';
import { setLoadOpen } from '../slice';

import LoadDialog from './LoadDialog';

function LoadButton({ editor, savedRef, fill }) {
  const dispatch = useDispatch();
  const { tempArticleList } = useSelector((state) => state[info.id].storage);
  const { loadOpen } = useSelector((state) => state[info.id]);
  const count = Object.keys(tempArticleList).length;

  return (
    <>
      <Button
        type="button"
        variant="outlined"
        sx={{ flex: fill ? 1 : undefined, whiteSpace: 'nowrap' }}
        onClick={() => dispatch(setLoadOpen(true))}
      >
        {count ? `불러오기 (${count})` : '불러오기'}
      </Button>
      <LoadDialog
        editor={editor}
        savedRef={savedRef}
        open={loadOpen}
        onClose={() => dispatch(setLoadOpen(false))}
      />
    </>
  );
}

LoadButton.propTypes = {
  editor: PropTypes.object.isRequired,
  savedRef: PropTypes.object.isRequired,
  fill: PropTypes.bool,
};

export default LoadButton;
