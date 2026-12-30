import { memo } from 'react';
import { useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import { Box, LinearProgress, Typography } from '@mui/material';

import info from '../info';
import { errorColor, getRatio, progressSx } from './popupStyle';

const MB = 1024 * 1024;

// 0.1MB보다 작은 파일은 KB로 보여준다.
function formatSize(bytes, reference = bytes) {
  return reference < MB / 10
    ? `${(bytes / 1024).toFixed(0)}KB`
    : `${(bytes / MB).toFixed(1)}MB`;
}

// "3.8 / 7.1MB" 형식. 전체 크기를 모르면 받은 용량만 보여준다.
function formatProgress(loaded, total) {
  if (!(total > 0)) return formatSize(loaded);

  const current = formatSize(loaded, total).replace(/[KM]B$/, '');
  return `${current} / ${formatSize(total)}`;
}

function getTexts({ status, loaded, total }) {
  const percent =
    total > 0 ? `${Math.floor(getRatio(loaded, total) * 100)}%` : '';

  switch (status) {
    case 'get':
      return [formatProgress(loaded, total), percent];
    case 'retry':
      return ['연결이 끊겨 다시 시도하는 중', percent];
    case 'ok':
      return [formatSize(loaded), '완료'];
    case 'fail':
      return ['이미지를 받지 못했습니다', '실패'];
    default:
      return ['대기 중', ''];
  }
}

function DownloadPopupItem({ index }) {
  const item = useSelector((state) => state[info.id].download?.items[index]);
  if (!item) return null;

  const { thumb, status, loaded, total } = item;
  const [detail, label] = getTexts(item);
  const active = status === 'get' || status === 'retry';
  const failed = status === 'fail';

  return (
    <Box
      component="li"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        minHeight: 64,
        m: 0,
        px: 2,
        py: 1,
      }}
    >
      <Box
        component="img"
        src={thumb}
        alt=""
        loading="lazy"
        sx={{
          width: 48,
          height: 48,
          flex: 'none',
          objectFit: 'cover',
          borderRadius: '4px',
          opacity: status === 'wait' ? 0.45 : 1,
        }}
      />
      <Box sx={{ flex: 1, minWidth: 0, fontVariantNumeric: 'tabular-nums' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
          <Typography variant="body2">{index + 1}번 이미지</Typography>
          <Typography
            variant="body2"
            sx={{
              fontWeight: 600,
              ...(status === 'ok' && { color: 'primary.main' }),
              ...(failed && { color: errorColor }),
            }}
          >
            {label}
          </Typography>
        </Box>
        <Typography
          variant="caption"
          sx={{
            display: 'block',
            color: failed ? errorColor : 'text.secondary',
          }}
        >
          {detail}
        </Typography>
        {active && (
          <LinearProgress
            // 다시 만들지 않으면 막대가 가득 찬 상태에서 줄어드는 것처럼 보인다.
            key={total > 0 ? 'determinate' : 'indeterminate'}
            color="primary"
            variant={total > 0 ? 'determinate' : 'indeterminate'}
            value={total > 0 ? getRatio(loaded, total) * 100 : undefined}
            aria-label={`${index + 1}번 이미지 진행률`}
            sx={{ ...progressSx, mt: 0.5, borderRadius: '2px' }}
          />
        )}
      </Box>
    </Box>
  );
}

DownloadPopupItem.propTypes = {
  index: PropTypes.number.isRequired,
};

export default memo(DownloadPopupItem);
