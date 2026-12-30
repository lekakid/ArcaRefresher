import { useEffect, useState } from 'react';

import { readSiteColors } from '../func/siteColors';

const RETRY_DELAY = 500;
const MAX_RETRY = 10;

/**
 * 사이트의 색 정보를 읽습니다. 스타일시트가 늦게 로드되면 다시 읽습니다.
 * @return {{siteColors: import('../func/siteColors').SiteColors, failed: boolean}}
 */
export default function useSiteColors() {
  const [siteColors, setSiteColors] = useState(readSiteColors);
  const [retry, setRetry] = useState(0);
  const empty = siteColors.names.length === 0;

  useEffect(() => {
    if (!empty) return undefined;

    const read = () => {
      const next = readSiteColors();
      if (next.names.length) setSiteColors(next);
    };
    window.addEventListener('load', read);
    const timer =
      retry < MAX_RETRY
        ? setTimeout(() => {
            read();
            setRetry((count) => count + 1);
          }, RETRY_DELAY)
        : undefined;
    return () => {
      clearTimeout(timer);
      window.removeEventListener('load', read);
    };
  }, [empty, retry]);

  return { siteColors, failed: empty && retry >= MAX_RETRY };
}
