import { useState } from 'react';
import { useSelector } from 'react-redux';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';

import { ARTICLE_GIFS, ARTICLE_IMAGES } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/components';
import { useContextMenu } from 'core/ContextMenu/hooks';

import info from '../info';
import SaveDialog from './SaveDialog';

function MyImage() {
  const { enabled } = useSelector((state) => state[info.id].storage);

  // session은 창을 열 때마다 내용을 새로 시작하게 한다.
  const [dialog, setDialog] = useState({
    open: false,
    session: 0,
    url: '',
    src: '',
  });

  const target = useContextMenu(
    enabled ? `${ARTICLE_IMAGES}, ${ARTICLE_GIFS}` : null,
  );

  const showDialog = () => {
    const { src } = target;
    setDialog(({ session }) => ({
      open: true,
      session: session + 1,
      url: src.split('?')[0],
      src,
    }));
  };

  return (
    <>
      {target && (
        <ContextMenuItem
          icon={<PhotoLibraryIcon />}
          primary="자짤 저장…"
          shortKey="KeyF"
          onClick={showDialog}
        />
      )}
      <SaveDialog
        {...dialog}
        onClose={() => setDialog((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}

export default MyImage;
