import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Box } from '@mui/material';

import { toUrl } from 'func/imageUrl';

import { findImage, isBrokenUrl } from '../imageCache';

const mediaSx = {
  display: 'block',
  maxWidth: '100%',
  maxHeight: 320,
  my: 1.25,
  borderRadius: 1,
};

export const placeholderSx = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 220,
  maxWidth: '100%',
  height: 130,
  my: 1.25,
  border: 1,
  borderStyle: 'dashed',
  borderColor: 'divider',
  borderRadius: 1,
  color: 'text.secondary',
  fontSize: 13,
};

// 축소본, 원래 주소의 순서로 보여준다.
function MediaPreview({ tag, url, poster }) {
  // null이면 찾는 중, type이 none이면 보여줄 것이 없음
  const [source, setSource] = useState(null);

  useEffect(() => {
    let active = true;
    let objectUrl = null;

    (async () => {
      const blob = await findImage(url);
      if (!active) return;
      if (blob) {
        objectUrl = URL.createObjectURL(blob);
        setSource({ type: 'image', src: objectUrl });
        return;
      }
      let next = { type: 'none' };
      try {
        if (!isBrokenUrl(url)) {
          const type = tag === 'video' ? 'video' : 'image';
          next = { type, src: toUrl(url).href };
        }
      } catch (_) {
        // 잘못된 주소는 보여주지 않는다.
      }
      setSource(next);
    })();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [tag, url]);

  if (!source) return <Box sx={placeholderSx} />;
  if (source.type === 'none') {
    return <Box sx={placeholderSx}>미리보기 없음</Box>;
  }

  return (
    <Box
      component={source.type === 'video' ? 'video' : 'img'}
      sx={mediaSx}
      src={source.src}
      onError={() => setSource({ type: 'none' })}
      {...(source.type === 'video'
        ? {
            muted: true,
            playsInline: true,
            controls: true,
            preload: 'metadata',
            poster: poster && !isBrokenUrl(poster) ? poster : undefined,
          }
        : { alt: '' })}
    />
  );
}

MediaPreview.propTypes = {
  tag: PropTypes.oneOf(['img', 'video']).isRequired,
  url: PropTypes.string.isRequired,
  poster: PropTypes.string,
};

export default MediaPreview;
