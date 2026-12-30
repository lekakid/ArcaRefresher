import { useCallback } from 'react';

import { isWritingComment } from 'func/comment';

import ConfirmDialog from './ConfirmDialog';
import useAsk from './useAsk';

/**
 * 새로고침해도 되는지 확인합니다. 작성 중인 댓글이 없으면 묻지 않습니다.
 *
 * @return {[function(): Promise<boolean>, React.ReactNode]}
 *  [확인 함수, 화면에 함께 그릴 확인 창]
 */
export default function useReloadConfirm() {
  const [confirm, confirmDialog] = useAsk(ConfirmDialog);

  const confirmReload = useCallback(async () => {
    if (!isWritingComment()) return true;

    return confirm({
      title: '새로고침하시겠습니까?',
      content:
        '작성 중인 내용이 사라질 수 있습니다. 먼저 등록하거나 복사해 두세요.',
      buttonList: [
        { label: '취소', value: false, key: 'Escape', variant: 'text' },
        { label: '새로고침', value: true, variant: 'contained' },
      ],
    });
  }, [confirm]);

  return [confirmReload, confirmDialog];
}
