import { forwardRef } from 'react';
import PropTypes from 'prop-types';
import { Box, Button, Divider, IconButton, Toolbar } from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import CloseIcon from '@mui/icons-material/Close';

import { FolderAvatar, useFolderLabel } from '../FolderLabel';

// 지금 폴더 이름을 누르면 폴더 메뉴가 열리는 머리글. ref는 이름 버튼에 연결된다.
const GalleryHeader = forwardRef(function GalleryHeader(
  { folder, onOpenFolders, onClose },
  ref,
) {
  const getLabel = useFolderLabel();
  const { name, title } = getLabel(folder);

  return (
    <>
      <Toolbar sx={{ flexShrink: 0, gap: 1 }}>
        <Button
          ref={ref}
          variant="text"
          color="inherit"
          title={title}
          aria-haspopup="dialog"
          onClick={onOpenFolders}
          sx={{
            minWidth: 0,
            gap: 1,
            ml: -1,
            mr: 'auto',
            typography: 'h6',
            textTransform: 'none',
          }}
        >
          <FolderAvatar folder={folder} />
          <Box
            component="span"
            sx={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {name}
          </Box>
          <ArrowDropDownIcon sx={{ ml: -0.5 }} />
        </Button>
        <IconButton aria-label="닫기" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </Toolbar>
      <Divider />
    </>
  );
});

GalleryHeader.propTypes = {
  folder: PropTypes.string.isRequired,
  onOpenFolders: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default GalleryHeader;
