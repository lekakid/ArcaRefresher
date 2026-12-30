import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';
import { Box } from '@mui/material';
import ImageIcon from '@mui/icons-material/Image';

import { $setSource } from '../slice';
import { findArticle, getThumbnail } from '../thumbnail';

function ImagePreview({ item }) {
  const dispatch = useDispatch();
  const ref = useRef(null);
  const [src, setSrc] = useState(null);
  // '미리보기 없음'으로 확정된 출처. 출처가 바뀌면 다시 시도한다.
  const [missingOrigin, setMissingOrigin] = useState(null);
  const origin = `${item.url} ${findArticle(item)}`;
  const missing = missingOrigin === origin;

  // 메모처럼 출처와 무관한 변경으로는 다시 요청하지 않음
  const itemRef = useRef(item);
  useEffect(() => {
    itemRef.current = item;
  }, [item]);

  // 화면에 보이는 동안만 불러옴
  useEffect(() => {
    if (src || missing) return undefined;

    let controller = null;
    const observer = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) {
        controller?.abort();
        controller = null;
        return;
      }
      if (controller) return;

      controller = new AbortController();
      const { signal } = controller;
      const target = itemRef.current;
      getThumbnail(target, { signal }).then((result) => {
        if (signal.aborted) return;
        observer.disconnect();
        if (!result) {
          setMissingOrigin(origin);
          return;
        }
        if (result.source) {
          dispatch($setSource({ url: target.url, source: result.source }));
        }
        setSrc(URL.createObjectURL(result.blob));
      });
    });
    observer.observe(ref.current);

    return () => {
      observer.disconnect();
      controller?.abort();
    };
  }, [dispatch, missing, origin, src]);

  useEffect(() => {
    if (!src) return undefined;
    return () => URL.revokeObjectURL(src);
  }, [src]);

  return (
    <Box
      ref={ref}
      sx={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        fontSize: '0.75rem',
        color: 'text.secondary',
      }}
    >
      {src && (
        <Box
          component="img"
          src={src}
          alt=""
          sx={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
          }}
        />
      )}
      {!src && missing && (
        <Box sx={{ display: 'grid', justifyItems: 'center', gap: 0.5 }}>
          <ImageIcon />
          미리보기 없음
        </Box>
      )}
    </Box>
  );
}

ImagePreview.propTypes = {
  item: PropTypes.shape({
    url: PropTypes.string.isRequired,
    memo: PropTypes.string,
    source: PropTypes.string,
  }).isRequired,
};

export default ImagePreview;
