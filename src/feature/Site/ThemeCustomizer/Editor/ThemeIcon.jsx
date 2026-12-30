import PropTypes from 'prop-types';
import { Box } from '@mui/material';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import SpaceDashboardOutlinedIcon from '@mui/icons-material/SpaceDashboardOutlined';

import { useChannelIcon, useChannelNames } from 'core/ChannelName';

/** 테마의 아이콘. name이 없으면 기본 테마다. */
export default function ThemeIcon({ name }) {
  const channelNames = useChannelNames();
  // 아는 채널일 때만 아이콘을 요청한다.
  const icon = useChannelIcon(
    name !== undefined && Object.hasOwn(channelNames, name) ? name : undefined,
  );

  if (name === undefined) {
    return <SpaceDashboardOutlinedIcon sx={{ fontSize: 20, flexShrink: 0 }} />;
  }
  if (!icon) {
    return <PaletteOutlinedIcon sx={{ fontSize: 20, flexShrink: 0 }} />;
  }

  return (
    <Box
      component="img"
      src={icon}
      alt=""
      draggable={false}
      sx={{
        width: 20,
        height: 20,
        flexShrink: 0,
        objectFit: 'contain',
        borderRadius: '50%',
      }}
    />
  );
}

ThemeIcon.propTypes = {
  name: PropTypes.string,
};
