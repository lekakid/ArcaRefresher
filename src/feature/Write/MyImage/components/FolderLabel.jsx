/**
 * 폴더를 화면에 표시하는 규칙.
 * 채널 폴더로 체크한 폴더만 폴더 이름(slug) 대신 채널 이름과 아이콘을 보여준다.
 */
import { useCallback } from 'react';
import { useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import { Box } from '@mui/material';
import FolderIcon from '@mui/icons-material/Folder';
import FolderSharedIcon from '@mui/icons-material/FolderShared';

import {
  toChannelLabel,
  useChannelIcon,
  useChannelNames,
} from 'core/ChannelName';

import info from '../info';

const SHARED = '_shared_';

/**
 * 폴더 이름을 받아 화면에 쓸 name과 title을 돌려주는 함수를 만듭니다.
 * @returns {function(string): { name: string, title: string }}
 */
export function useFolderLabel() {
  const { channelFolders } = useSelector((state) => state[info.id].storage);
  const channelNames = useChannelNames();

  return useCallback(
    (folder) => {
      if (folder === SHARED) return { name: '공용 폴더', title: '공용 폴더' };
      if (!channelFolders.includes(folder))
        return { name: folder, title: folder };

      return {
        name: Object.hasOwn(channelNames, folder)
          ? channelNames[folder]
          : folder,
        title: toChannelLabel(folder, channelNames),
      };
    },
    [channelFolders, channelNames],
  );
}

// 폴더 아이콘. 채널 아이콘은 폴더 아이콘과 같은 크기를 차지한다.
export function FolderAvatar({ folder }) {
  const { channelFolders } = useSelector((state) => state[info.id].storage);
  // 채널 폴더가 아니면 slug를 넘기지 않아 아이콘을 요청하지 않는다.
  const icon = useChannelIcon(
    channelFolders.includes(folder) ? folder : undefined,
  );

  if (folder === SHARED) return <FolderSharedIcon />;
  if (!icon) return <FolderIcon />;

  return (
    <Box
      component="img"
      src={icon}
      alt=""
      draggable={false}
      sx={{
        display: 'block',
        flexShrink: 0,
        width: (theme) => theme.typography.pxToRem(24),
        height: (theme) => theme.typography.pxToRem(24),
        objectFit: 'contain',
        borderRadius: '4px',
      }}
    />
  );
}

FolderAvatar.propTypes = {
  folder: PropTypes.string.isRequired,
};
