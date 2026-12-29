import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';

import { ARTICLE_GIFS, ARTICLE_IMAGES } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/component';
import { useContextMenu } from 'core/ContextMenu/hooks';

import info from '../info';
import FolderCheckList from './FolderCheckList';

function MyImage() {
  const { enabled } = useSelector((state) => state[info.id].storage);

  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');

  const target = useContextMenu(
    enabled ? `${ARTICLE_IMAGES}, ${ARTICLE_GIFS}` : null,
  );

  const data = useMemo(() => {
    if (!target) return null;

    const url = target.src.split('?')[0];
    return { url };
  }, [target]);

  const showDialog = () => {
    setUrl(data.url);
    setOpen(true);
  };

  return (
    <>
      {data && (
        <ContextMenuItem
          icon={<PhotoLibraryIcon />}
          primary="자짤 관리"
          onClick={showDialog}
        />
      )}
      <FolderCheckList open={open} url={url} onClose={() => setOpen(false)} />
    </>
  );
}

export default MyImage;
