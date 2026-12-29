import { useEffect, useState } from 'react';

import { getChannelIcon } from './icon';

/**
 * 채널 아이콘의 이미지 주소를 받아옵니다. 저장한 것이 없으면 받아옵니다.
 * @param {string} [slug]   채널 주소
 * @returns {string|undefined} object URL. 아직 없거나 받지 못하면 undefined
 */
export default function useChannelIcon(slug) {
  const [icon, setIcon] = useState();

  useEffect(() => {
    if (!slug) return undefined;

    let active = true;
    let url;
    getChannelIcon(slug).then((blob) => {
      if (!active || !blob) return;
      url = URL.createObjectURL(blob);
      setIcon({ slug, url });
    });

    return () => {
      active = false;
      // 해제한 주소가 다시 쓰이지 않게 비운다.
      setIcon(undefined);
      if (url) URL.revokeObjectURL(url);
    };
  }, [slug]);

  return slug && icon?.slug === slug ? icon.url : undefined;
}
