import { memo } from 'react';
import { Box, Paper, Typography } from '@mui/material';

import { ConfigSection, CustomRow } from 'core/ConfigMenu/components';
import { useContent } from 'core/ContentCollector';

import CategoryRow from './CategoryRow';
import { COLOR_FIELDS, RESET_NAME, TOGGLE_FIELDS } from '../components/fields';
import { gridSx } from '../components/StyleControls';

const COLUMN_NAMES = [
  ...[...COLOR_FIELDS, ...TOGGLE_FIELDS].map(({ name }) => name),
  RESET_NAME,
];

// 표의 이름 줄. 버튼마다 aria-label이 있어 화면 낭독기에는 읽히지 않게 한다.
function TableHead() {
  return (
    <Box
      aria-hidden
      sx={{
        display: 'flex',
        position: 'sticky',
        // 설정 창 스크롤 영역의 안쪽 여백(3)만큼 올려, 위로 행이 비치지 않게 한다.
        top: (theme) => `-${theme.spacing(3)}`,
        zIndex: 1,
        minHeight: { xs: 38, sm: 36, lg: 32 },
        backgroundColor: 'background.paper',
        borderBottom: '1px solid',
        borderColor: 'divider',
        borderRadius: 'inherit',
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
      }}
    >
      <Box sx={{ flex: 1 }} />
      <Box sx={gridSx}>
        {COLUMN_NAMES.map((name) => (
          <Typography
            key={name}
            component="span"
            sx={{
              fontSize: 11,
              color: 'text.secondary',
              // 모바일은 칸이 좁아 띄어 쓴 이름을 두 줄로 나눈다.
              textAlign: 'center',
              lineHeight: { xs: '13px', sm: 1.5 },
              whiteSpace: { xs: 'normal', sm: 'nowrap' },
              wordBreak: 'keep-all',
            }}
          >
            {name}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}

function CategoryStyler() {
  const { category } = useContent();

  return (
    <ConfigSection>
      <CustomRow
        keywords={Object.values(category?.id2NameMap ?? {})}
        // 전체 화면 설정 창에서는 바깥 카드와 테두리가 겹치지 않게 한다.
        sx={(theme) => ({ [theme.breakpoints.down('lg')]: { padding: 0 } })}
      >
        <Paper
          sx={{
            width: '100%',
            borderWidth: { xs: 0, lg: 1 },
            // hidden은 이름 줄의 sticky가 동작하지 않게 하므로 clip을 쓴다.
            overflow: { xs: 'clip', lg: 'visible' },
          }}
          variant="outlined"
        >
          {category?.id2NameMap ? (
            <>
              <TableHead />
              <div>
                {Object.entries(category.id2NameMap).map(([id, label]) => (
                  <CategoryRow key={id} id={id} label={label} />
                ))}
              </div>
            </>
          ) : (
            <Typography align="center" sx={{ paddingY: { xs: 1, lg: 0 } }}>
              카테고리를 확인할 수 없습니다.
            </Typography>
          )}
        </Paper>
      </CustomRow>
    </ConfigSection>
  );
}

export default memo(CategoryStyler);
