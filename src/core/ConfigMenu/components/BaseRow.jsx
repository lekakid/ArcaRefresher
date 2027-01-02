import { forwardRef, isValidElement } from 'react';
import PropTypes from 'prop-types';
import { ListItem, ListItemButton, Stack, useMediaQuery } from '@mui/material';

import { useSearchRow } from '../hooks';

// header 요소에서 검색 대상 문구를 모은다
function collectText(node) {
  if (typeof node === 'string' || typeof node === 'number') {
    return [String(node)];
  }
  if (Array.isArray(node)) return node.flatMap(collectText);
  if (!isValidElement(node)) return [];

  const { primary, secondary, children } = node.props;
  return collectText([primary, secondary, children]);
}

const BaseRow = forwardRef(
  ({ divider, nested, column, header, children, expanded, onClick }, ref) => {
    const isColumn = useMediaQuery((theme) => {
      let value = column;
      if (!column) value = 1;
      if (column === 'always') value = 99999;
      return theme.breakpoints.down(value);
    });
    const { searchSx, matchProps } = useSearchRow(collectText(header), divider);

    const content = (
      <Stack
        sx={{ width: '100%', alignItems: isColumn ? 'flex-start' : 'center' }}
        direction={isColumn ? 'column' : 'row'}
      >
        <Stack
          sx={{
            width: '100%',
            justifyContent: 'space-between',
          }}
          direction="row"
        >
          {header}
        </Stack>
        <Stack
          sx={{ width: isColumn ? '100%' : undefined, alignItems: 'center' }}
        >
          {children}
        </Stack>
      </Stack>
    );

    return (
      <ListItem
        ref={ref}
        disablePadding={!!onClick}
        divider={divider}
        sx={[
          !onClick &&
            nested && {
              paddingLeft: 4,
            },
          searchSx,
        ]}
        {...matchProps}
      >
        {onClick ? (
          <ListItemButton
            sx={
              onClick && nested
                ? {
                    paddingLeft: 4,
                  }
                : undefined
            }
            aria-expanded={expanded}
            onClick={onClick}
          >
            {content}
          </ListItemButton>
        ) : (
          content
        )}
      </ListItem>
    );
  },
);

const RowPropTypes = {
  divider: PropTypes.bool,
  nested: PropTypes.bool,
  column: PropTypes.oneOf(['xs', 'sm', 'md', 'lg', 'xl', 'always']),
  header: PropTypes.element,
  children: PropTypes.node,
  expanded: PropTypes.bool,
  onClick: PropTypes.func,
};

BaseRow.propTypes = RowPropTypes;
export default BaseRow;
