import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Box } from '@mui/material';

const CONCURRENCY = 5;
const DELAY_MS = 200;

let active = 0;
const queue = [];

function next() {
  if (active >= CONCURRENCY || queue.length === 0) return;
  active++;
  const { src, resolve, reject } = queue.shift();

  const img = new Image();
  const done = (fn) => () => {
    active--;
    setTimeout(next, DELAY_MS);
    fn(src);
  };
  img.onload = done(resolve);
  img.onerror = done(reject);
  img.src = src; // 여기서 실제 요청 발생 → 브라우저 캐시에 저장됨
}

function enqueue(src) {
  return new Promise((resolve, reject) => {
    queue.push({ src, resolve, reject });
    next();
  });
}

// 화면에 가까워지면 차례대로 불러오는 이미지. 부모를 가득 채운다.
function QueuedImage({ src, alt }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;

    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        enqueue(src)
          .then(() => !cancelled && setReady(true))
          .catch(() => {});
      },
      { rootMargin: '300px 0px' },
    );
    io.observe(el);

    return () => {
      cancelled = true;
      io.disconnect();
    };
  }, [src]);

  return (
    <Box
      component="img"
      ref={ref}
      src={ready ? src : undefined}
      alt={alt}
      sx={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        opacity: ready ? 1 : 0,
        transition: 'opacity 0.3s ease',
      }}
    />
  );
}

QueuedImage.propTypes = {
  src: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(URL)]),
  alt: PropTypes.string,
};

export default QueuedImage;
