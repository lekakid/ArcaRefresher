import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

import { BOARD_ITEMS } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/components';
import { useContextMenu } from 'core/ContextMenu/hooks';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { useContent } from 'core/ContentCollector';
import { toggleScrap } from 'func/scrap';
import { BACKGROUND, open } from 'func/window';

import info from '../info';

// 우클릭 메뉴
function BoardCustom() {
  const setSnack = useSnackbarAlert();

  const { user, channel } = useContent();
  const { contextMenuEnabled } = useSelector((store) => store[info.id].storage);

  const target = useContextMenu(contextMenuEnabled ? BOARD_ITEMS : null);

  const data = useMemo(() => {
    if (!target) return null;

    const url = target.href || target.querySelector('a.title').href;
    const articleId = url.split('/').pop().split('?')[0];

    return {
      articleId,
      url,
    };
  }, [target]);

  const handleOpen = () => {
    open(data.url, BACKGROUND);
  };

  const handleScrap = async () => {
    try {
      const isScrap = await toggleScrap(channel.id, data.articleId);

      setSnack(
        isScrap
          ? { type: 'success', msg: '스크랩했습니다.' }
          : { type: 'info', msg: '스크랩을 취소했습니다.' },
      );
    } catch (error) {
      console.warn('[BoardCustom] 스크랩하지 못했습니다.', error);
      setSnack({ type: 'error', msg: '스크랩하지 못했습니다. (서버 오류?)' });
    }
  };

  if (!data) return null;
  return (
    <>
      <ContextMenuItem
        icon={<OpenInNewIcon />}
        primary="새 창으로 열기"
        usage={[info.id, 'openNew']}
        shortKey="KeyT"
        onClick={handleOpen}
      />
      {user && (
        <ContextMenuItem
          icon={<BookmarkIcon />}
          primary="게시물 스크랩"
          usage={[info.id, 'scrap']}
          shortKey="KeyS"
          onClick={handleScrap}
        />
      )}
    </>
  );
}

export default BoardCustom;
