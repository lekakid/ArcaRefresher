import { useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  ButtonGroup,
  Checkbox,
  FormControlLabel,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';

import { formatMeta, formatRelative } from '../time';
import MediaPreview, { placeholderSx } from './MediaPreview';

function ArticlePreview({ row, importTitle, onImportTitle, onRemove, onLoad }) {
  const { title, blocks, media, savedAt } = row;
  const [anchor, setAnchor] = useState(null);

  const meta = formatMeta(formatRelative(savedAt), media.length);

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
    >
      <Typography
        variant="caption"
        component="div"
        sx={{
          px: 2.25,
          py: 0.75,
          color: 'text.secondary',
          bgcolor: 'action.hover',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        미리보기는 실제 저장된 모양과 다를 수 있습니다. 불러오면 서식이 그대로
        적용됩니다.
      </Typography>
      <Box
        sx={{
          px: 2.25,
          py: 1.75,
          borderBottom: 1,
          borderColor: 'divider',
          overflowWrap: 'anywhere',
        }}
      >
        <Typography sx={{ fontWeight: 600 }}>{title}</Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {meta}
        </Typography>
      </Box>
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          px: 2.25,
          py: 1.75,
          overflowWrap: 'anywhere',
        }}
      >
        {blocks.length === 0 && <Typography>글자 없음</Typography>}
        {blocks.map((block, index) => {
          // 블록은 순서가 바뀌지 않는다.
          const key = `${index} ${block.url ?? ''}`;
          if (block.type === 'media') {
            return (
              <MediaPreview
                key={key}
                tag={block.tag}
                url={block.url}
                poster={block.poster}
              />
            );
          }
          if (block.type === 'embed') {
            return (
              <Box key={key} sx={placeholderSx}>
                삽입된 콘텐츠
              </Box>
            );
          }
          return (
            <Typography key={key} sx={{ whiteSpace: 'pre-wrap' }}>
              {block.text}
            </Typography>
          );
        })}
      </Box>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1,
          px: 1.75,
          py: 1.25,
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <Button
          variant="text"
          color="error"
          sx={{ mr: 'auto' }}
          onClick={onRemove}
        >
          삭제
        </Button>
        <FormControlLabel
          sx={{ mr: 0 }}
          label="제목 포함"
          control={
            <Checkbox
              size="small"
              checked={importTitle}
              onChange={(e) => onImportTitle(e.target.checked)}
            />
          }
        />
        <ButtonGroup variant="contained">
          <Button onClick={() => onLoad(false)}>불러오기</Button>
          <Button
            sx={{ px: 0.5 }}
            aria-label="불러오기 방식"
            aria-haspopup="menu"
            onClick={(e) => setAnchor(e.currentTarget)}
          >
            <ArrowDropDownIcon />
          </Button>
        </ButtonGroup>
        <Menu
          open={!!anchor}
          anchorEl={anchor}
          onClose={() => setAnchor(null)}
          anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
          transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <MenuItem onClick={() => onLoad(true)}>사본으로 불러오기</MenuItem>
        </Menu>
      </Box>
    </Box>
  );
}

ArticlePreview.propTypes = {
  row: PropTypes.shape({
    title: PropTypes.string,
    blocks: PropTypes.array.isRequired,
    media: PropTypes.array.isRequired,
    savedAt: PropTypes.number.isRequired,
  }).isRequired,
  importTitle: PropTypes.bool.isRequired,
  onImportTitle: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  onLoad: PropTypes.func.isRequired,
};

export default ArticlePreview;
