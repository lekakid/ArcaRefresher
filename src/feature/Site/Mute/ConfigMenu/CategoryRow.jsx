import { memo, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { IconButton, Tooltip } from '@mui/material';
import BrokenImageIcon from '@mui/icons-material/BrokenImage';
import ImageIcon from '@mui/icons-material/Image';
import VolumeOffIcon from '@mui/icons-material/VolumeOff';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';

const DEFAULT_CATEGORY_CONFIG = { mutePreview: false, muteArticle: false };

function CategoryRow({ id, label, initValue, onChange }) {
  const value = useMemo(
    () => ({ ...DEFAULT_CATEGORY_CONFIG, ...initValue }),
    [initValue],
  );

  const handleBool = useCallback(
    (type) => () => {
      onChange(id, { ...value, [type]: !value[type] });
    },
    [value, onChange, id],
  );

  const { mutePreview, muteArticle } = value;

  return (
    <div>
      <span className="badge text-bg-success" style={{ justifySelf: 'start' }}>
        {label}
      </span>
      <Tooltip title="미리보기 뮤트">
        <IconButton
          sx={{ justifySelf: 'center' }}
          aria-label={`${label} 미리보기 뮤트`}
          aria-pressed={mutePreview}
          onClick={handleBool('mutePreview')}
        >
          {mutePreview ? <BrokenImageIcon /> : <ImageIcon />}
        </IconButton>
      </Tooltip>
      <Tooltip title="게시물 뮤트">
        <IconButton
          sx={{ justifySelf: 'center' }}
          aria-label={`${label} 게시물 뮤트`}
          aria-pressed={muteArticle}
          onClick={handleBool('muteArticle')}
        >
          {muteArticle ? <VolumeOffIcon /> : <VolumeUpIcon />}
        </IconButton>
      </Tooltip>
    </div>
  );
}

CategoryRow.propTypes = {
  id: PropTypes.string,
  label: PropTypes.string,
  initValue: PropTypes.object,
  onChange: PropTypes.func,
};

export default memo(CategoryRow);
