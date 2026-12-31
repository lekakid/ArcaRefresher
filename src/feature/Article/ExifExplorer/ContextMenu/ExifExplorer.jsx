import { useState } from 'react';
import { useSelector } from 'react-redux';
import InfoIcon from '@mui/icons-material/Info';

import { ARTICLE_IMAGES } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/components';
import { useContextMenu } from 'core/ContextMenu/hooks';

import info from '../info';
import ExifDialog from '../components/ExifDialog';

function ExifExplorer() {
  const { contextMenuEnabled } = useSelector((state) => state[info.id].storage);

  // session은 창을 열 때마다 내용을 새로 시작하게 한다.
  const [dialog, setDialog] = useState({ open: false, session: 0, url: '' });

  const target = useContextMenu(contextMenuEnabled ? ARTICLE_IMAGES : null);

  const showDialog = () => {
    // 화면에 표시 중인 주소를 그대로 받는다. 아직 불러오기 전이면 data-src를 쓴다.
    const src = target.src || target.dataset.src;
    setDialog(({ session }) => ({
      open: true,
      session: session + 1,
      url: src ? new URL(src, window.location.href).href : '',
    }));
  };

  return (
    <>
      {target && (
        <ContextMenuItem
          icon={<InfoIcon />}
          primary="EXIF 뷰어"
          usage={[info.id, 'open']}
          shortKey="KeyE"
          onClick={showDialog}
        />
      )}
      <ExifDialog
        {...dialog}
        onClose={() => setDialog((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}

export default ExifExplorer;
