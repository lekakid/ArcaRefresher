import { memo, useCallback, useEffect, useId, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Dialog, useMediaQuery } from '@mui/material';

import { blockNotices } from 'components/Notice';

import info from '../info';
import { setGalleryOpen } from '../slice';
import GalleryManager from './GalleryManager';

function GalleryDialog() {
  const dispatch = useDispatch();
  // 전체 화면과 모바일 배치를 함께 정하는 기준
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('md'));
  const open = useSelector((state) => state[info.id].galleryOpen);
  const titleId = useId();
  // 폴더 메뉴를 창 안에 띄우기 위한 요소
  const [paper, setPaper] = useState(null);

  // 알림 카드가 갤러리를 가리지 않게 한다
  useEffect(() => {
    if (!open) return undefined;
    return blockNotices();
  }, [open]);

  const handleClose = useCallback(() => {
    dispatch(setGalleryOpen(false));
  }, [dispatch]);

  return (
    <Dialog
      fullScreen={mobile}
      fullWidth
      maxWidth={false}
      aria-labelledby={titleId}
      slotProps={{
        paper: {
          ref: setPaper,
          sx: {
            overflow: 'hidden',
            ...(!mobile && {
              m: 3,
              width: 'calc(100% - 48px)',
              maxWidth: 1200,
              height: 'calc(100% - 48px)',
              maxHeight: 820,
            }),
          },
        },
      }}
      open={open}
      onClose={handleClose}
    >
      <span id={titleId} hidden>
        자짤 갤러리
      </span>
      <GalleryManager mobile={mobile} container={paper} onClose={handleClose} />
    </Dialog>
  );
}

export default memo(GalleryDialog);
