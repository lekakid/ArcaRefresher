import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { setGroup, setOpen, setSelection } from '../slice';

/** 특정 모듈의 설정 화면을 여는 함수를 반환합니다. */
export default function useOpenConfig() {
  const dispatch = useDispatch();

  return useCallback(
    (id, groupId) => {
      dispatch(setSelection(id));
      if (groupId) dispatch(setGroup(groupId));
      dispatch(setOpen(true));
    },
    [dispatch],
  );
}
