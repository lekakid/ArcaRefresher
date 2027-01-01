import { GM_openInTab } from '$';
import PropTypes from 'prop-types';
import { Box, ButtonBase, ListItemText, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

import {
  SearchContext,
  useSearchRow,
  useSearchScope,
} from 'core/ConfigMenu/hooks';

function LinkTile({ Icon, iconSx, name, description, url }) {
  // searchSx는 행의 아래 테두리를 지우므로 쓰지 않고 직접 숨긴다
  const { searchSx, matchProps } = useSearchRow([name, description]);
  const hidden = !!searchSx && !matchProps;

  return (
    <ButtonBase
      focusRipple
      {...matchProps}
      sx={[
        {
          display: 'flex',
          justifyContent: 'flex-start',
          gap: 1.5,
          minWidth: 0,
          padding: 2,
          textAlign: 'left',
          border: '1px solid',
          borderColor: (theme) => alpha(theme.palette.text.primary, 0.23),
          borderRadius: 1,
          bgcolor: 'background.paper',
          '&:hover': { bgcolor: 'action.hover' },
          '&.Mui-focusVisible': { bgcolor: 'action.focus' },
        },
        hidden && { display: 'none' },
      ]}
      onClick={() => GM_openInTab(url)}
    >
      <Box
        sx={[
          {
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
            width: 40,
            height: 40,
            borderRadius: '50%',
          },
          iconSx,
        ]}
      >
        <Icon />
      </Box>
      <ListItemText
        sx={{ margin: 0, overflowWrap: 'anywhere' }}
        primary={name}
        secondary={description}
      />
      <OpenInNewIcon sx={{ flexShrink: 0, color: 'text.secondary' }} />
    </ButtonBase>
  );
}

const linkPropTypes = {
  Icon: PropTypes.elementType.isRequired,
  iconSx: PropTypes.oneOfType([PropTypes.object, PropTypes.func]).isRequired,
  name: PropTypes.string.isRequired,
  description: PropTypes.string.isRequired,
  url: PropTypes.string.isRequired,
};

LinkTile.propTypes = linkPropTypes;

// ConfigSection과 같은 제목 아래에 외부 링크 칸을 늘어놓는다
function LinkTiles({ title, items }) {
  const scope = useSearchScope(title);
  const searching = scope.tokens.length > 0;

  // 상위 Stack의 gap으로 간격을 두므로 Fragment를 다른 요소로 감싸지 않는다
  return (
    <>
      <Typography
        variant="subtitle2"
        sx={
          searching
            ? { '&:not(:has(+ * [data-config-match]))': { display: 'none' } }
            : undefined
        }
      >
        {title}
      </Typography>
      <Box
        sx={[
          {
            display: 'grid',
            gridTemplateColumns: {
              xs: 'minmax(0, 1fr)',
              sm: 'repeat(2, minmax(0, 1fr))',
            },
            gap: 1,
          },
          searching && {
            '&:not(:has([data-config-match]))': { display: 'none' },
          },
        ]}
      >
        <SearchContext.Provider value={scope}>
          {items.map((item) => (
            <LinkTile key={item.url} {...item} />
          ))}
        </SearchContext.Provider>
      </Box>
    </>
  );
}

LinkTiles.propTypes = {
  title: PropTypes.string.isRequired,
  items: PropTypes.arrayOf(PropTypes.shape(linkPropTypes)).isRequired,
};

export default LinkTiles;
