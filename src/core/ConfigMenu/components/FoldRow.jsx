import { useCallback, useState } from 'react';
import PropTypes from 'prop-types';
import { Collapse, ListItemText, Stack, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

import BaseRow from './BaseRow';
import { useSearching } from '../hooks';

// 요약은 검색 대상에서 빠지도록 children 대신 text로 받는다
function Summary({ text, warn, expanded }) {
  return (
    <Stack
      direction="row"
      sx={{
        flexShrink: 0,
        alignItems: 'center',
        gap: 1,
        minHeight: 36,
        whiteSpace: 'nowrap',
      }}
    >
      <Typography
        variant="body2"
        sx={{ color: warn ? 'error.main' : 'text.secondary' }}
      >
        {text}
      </Typography>
      <ExpandMoreIcon
        sx={{
          color: 'action.active',
          transform: expanded ? 'rotate(180deg)' : 'none',
          transition: (theme) => theme.transitions.create('transform'),
        }}
      />
    </Stack>
  );
}

Summary.propTypes = {
  text: PropTypes.string,
  warn: PropTypes.bool,
  expanded: PropTypes.bool,
};

// 누르면 하위 설정이 펼쳐지는 행
function FoldRow({ divider, primary, summary, warn, children }) {
  const [open, setOpen] = useState(false);
  const searching = useSearching();
  const expanded = open || searching;

  const handleClick = useCallback(() => {
    // 검색 중에는 항상 펼쳐 두고, 검색 전의 상태를 바꾸지 않는다
    if (!searching) setOpen((prev) => !prev);
  }, [searching]);

  // 검색 CSS가 행과 바로 뒤의 Collapse를 형제로 찾는다
  return (
    <>
      <BaseRow
        divider={divider && !expanded}
        expanded={expanded}
        header={
          <>
            <ListItemText sx={{ alignSelf: 'center' }} primary={primary} />
            <Summary text={summary} warn={warn} expanded={expanded} />
          </>
        }
        onClick={handleClick}
      />
      <Collapse data-config-collapse in={expanded}>
        {children}
      </Collapse>
    </>
  );
}

FoldRow.propTypes = {
  divider: PropTypes.bool,
  primary: PropTypes.node,
  summary: PropTypes.string,
  warn: PropTypes.bool,
  children: PropTypes.node,
};

export default FoldRow;
