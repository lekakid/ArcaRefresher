import PropTypes from 'prop-types';
import { List, Paper, Typography } from '@mui/material';

import { SearchContext, useSearchScope } from '../hooks';

function ConfigSection({ title, children }) {
  const scope = useSearchScope(title);
  const searching = scope.tokens.length > 0;

  // 상위 Stack의 gap으로 간격을 두므로 Fragment를 다른 요소로 감싸지 않는다
  return (
    <>
      {title && (
        <Typography
          variant="subtitle2"
          sx={
            searching
              ? {
                  '&:not(:has(+ * [data-config-match]))': { display: 'none' },
                }
              : undefined
          }
        >
          {title}
        </Typography>
      )}
      <Paper
        sx={
          searching
            ? { '&:not(:has([data-config-match]))': { display: 'none' } }
            : undefined
        }
      >
        <SearchContext.Provider value={scope}>
          <List disablePadding>{children}</List>
        </SearchContext.Provider>
      </Paper>
    </>
  );
}

ConfigSection.propTypes = {
  title: PropTypes.string,
  children: PropTypes.node,
};

export default ConfigSection;
