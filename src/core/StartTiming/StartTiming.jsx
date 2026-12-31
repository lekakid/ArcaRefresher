import { useEffect } from 'react';

import { recordStart } from './record';
import { startedLate } from './start';

function StartTiming() {
  // 중복 설치 시 실행권을 얻은 설치본만 기록하도록 마운트한 뒤에 기록한다.
  useEffect(() => {
    recordStart(startedLate);
  }, []);

  return null;
}

export default StartTiming;
