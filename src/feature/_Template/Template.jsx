// import React from 'react';

import { useShortKey } from 'core/ShortKey/hooks';

import info from './info';

// 기능 이름에 맞춰서 컴포넌트 이름을 변경 할 것
export default function Feature() {
  // ShortKey.jsx에 선언한 동작에 함수를 연결합니다. null을 넘기면 등록하지 않습니다.
  useShortKey(info.id, 'open', () => {
    // 단축키를 눌렀을 때 동작 작성
  });

  return null;
}
