import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Box, Button, ButtonBase, Stack, TextField } from '@mui/material';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

import findColors from '../func/findColors';
import ColorRow, { LockedRow } from './ColorRow';
import { groupColors, labels, OPEN_GROUPS } from './colorGroups';

// 사용 횟수가 이보다 많으면 고른 곳 말고도 바뀐다고 알린다.
const SHARED_USES = 2;

const sectionSx = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  px: 1.75,
  pt: 1.25,
  pb: 0.5,
  typography: 'caption',
  color: 'text.secondary',
  gridColumn: '1 / -1',
};

// 아래에 고정하면 여러 열로 보여 준다.
const listSx = (wide) =>
  wide
    ? {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
        alignContent: 'start',
      }
    : undefined;

function Empty({ children }) {
  return (
    <Box
      sx={{
        px: 3,
        py: 3,
        textAlign: 'center',
        color: 'text.secondary',
        fontSize: 14,
        gridColumn: '1 / -1',
      }}
    >
      {children}
    </Box>
  );
}

Empty.propTypes = {
  children: PropTypes.node.isRequired,
};

// 두 목록이 함께 쓰는 색 한 줄
function SiteColorRow({ colorKey, role, palette }) {
  const { siteColors, defaults, colors, disabled, rowKey, onChange } = palette;
  const label = labels[colorKey];
  const uses = siteColors.uses.get(colorKey) ?? 0;

  let secondary;
  if (role) secondary = [label ?? colorKey];
  else secondary = label ? [] : ['사이트 색상'];
  if (!uses) secondary.push('사용처 미확인');
  else if (role && uses > SHARED_USES) {
    secondary.push('여러 곳에서 함께 쓰는 색');
  }

  return (
    <ColorRow
      // 다른 테마나 모드에 대기 중인 색이 적용되지 않게 새로 만든다.
      key={rowKey}
      colorKey={colorKey}
      primary={role ?? label ?? colorKey}
      secondary={secondary.join(' · ')}
      color={colors[colorKey] ?? defaults[colorKey]}
      defaultColor={defaults[colorKey]}
      edited={Object.hasOwn(colors, colorKey)}
      disabled={disabled}
      onChange={onChange}
    />
  );
}

SiteColorRow.propTypes = {
  colorKey: PropTypes.string.isRequired,
  role: PropTypes.string,
  palette: PropTypes.shape({
    siteColors: PropTypes.object.isRequired,
    defaults: PropTypes.object.isRequired,
    colors: PropTypes.object.isRequired,
    disabled: PropTypes.bool.isRequired,
    rowKey: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
  }).isRequired,
};

function GroupHeader({ title, open, edited, onToggle }) {
  const Icon = open ? ExpandLessIcon : ExpandMoreIcon;

  return (
    <ButtonBase
      aria-expanded={open}
      sx={{
        ...sectionSx,
        width: '100%',
        py: 0.75,
        '&:hover': { bgcolor: 'action.hover' },
        '&.Mui-focusVisible': { bgcolor: 'action.focus' },
      }}
      onClick={onToggle}
    >
      <span>{title}</span>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5 }}>
        {/* 접힌 그룹에 바꾼 색이 있다는 것을 알린다 */}
        {!open && edited > 0 && <span>{`${edited}개 변경됨`}</span>}
        <Icon fontSize="small" />
      </Stack>
    </ButtonBase>
  );
}

GroupHeader.propTypes = {
  title: PropTypes.string.isRequired,
  open: PropTypes.bool.isRequired,
  edited: PropTypes.number.isRequired,
  onToggle: PropTypes.func.isRequired,
};

export function ColorList({ palette, query, wide, onQuery }) {
  const [openGroups, setOpenGroups] = useState(OPEN_GROUPS);
  const { siteColors, colors } = palette;
  const groups = groupColors(siteColors, colors, query);
  const searching = !!query.trim();

  const toggle = (title) =>
    setOpenGroups((prev) =>
      prev.includes(title)
        ? prev.filter((item) => item !== title)
        : [...prev, title],
    );

  return (
    <>
      <Box sx={{ px: 1.75, pt: 1.25, pb: 0.5 }}>
        <TextField
          fullWidth
          type="search"
          placeholder="색상 이름 검색"
          value={query}
          slotProps={{ htmlInput: { 'aria-label': '색상 이름 검색' } }}
          onChange={(e) => onQuery(e.target.value)}
        />
      </Box>
      {groups.map(({ title, keys }) => {
        // 검색 결과는 접힌 그룹의 색도 보여 준다.
        const open = searching || openGroups.includes(title);
        return (
          <Box key={title} sx={listSx(wide)}>
            {searching ? (
              <Box sx={sectionSx}>{title}</Box>
            ) : (
              <GroupHeader
                title={title}
                open={open}
                edited={keys.filter((key) => Object.hasOwn(colors, key)).length}
                onToggle={() => toggle(title)}
              />
            )}
            {open &&
              keys.map((key) => (
                <SiteColorRow
                  key={`${palette.rowKey} ${key}`}
                  colorKey={key}
                  palette={palette}
                />
              ))}
          </Box>
        );
      })}
      {groups.length === 0 && <Empty>일치하는 색상이 없습니다.</Empty>}
    </>
  );
}

ColorList.propTypes = {
  palette: SiteColorRow.propTypes.palette,
  query: PropTypes.string.isRequired,
  wide: PropTypes.bool.isRequired,
  onQuery: PropTypes.func.isRequired,
};

export function PickedColors({ element, mode, palette, wide, onPick }) {
  const [result, setResult] = useState(null);
  const { siteColors } = palette;

  // 라이트/다크 클래스가 바뀐 뒤에 읽어야 하므로 다음 프레임에 읽는다.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setResult(
        element?.isConnected
          ? { element, ...findColors(element, siteColors) }
          : null,
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [element, mode, siteColors]);

  if (!element || result?.element !== element) {
    return <Empty>화면에서 색을 바꿀 곳을 고르세요.</Empty>;
  }

  const parent = element.parentElement;
  const hasParent = !!parent && parent !== document.documentElement;

  return (
    <>
      <Box sx={listSx(wide)}>
        <Stack direction="row" sx={sectionSx}>
          <span>현재 색상</span>
          {hasParent && (
            <Button
              size="small"
              variant="text"
              color="info"
              sx={{ py: 0 }}
              onClick={() => onPick(parent)}
            >
              바깥 영역 선택
            </Button>
          )}
        </Stack>
        {result.now.map(({ key, role, color }) =>
          key ? (
            <SiteColorRow
              key={`${palette.rowKey} ${role} ${key}`}
              colorKey={key}
              role={role}
              palette={palette}
            />
          ) : (
            <LockedRow key={`${role} ${color}`} role={role} color={color} />
          ),
        )}
      </Box>
      {result.near.length > 0 && (
        <Box sx={listSx(wide)}>
          <Box sx={sectionSx}>상태별 색상</Box>
          {result.near.map(({ key, role }) => (
            <SiteColorRow
              key={`${palette.rowKey} ${role} ${key}`}
              colorKey={key}
              role={role}
              palette={palette}
            />
          ))}
        </Box>
      )}
    </>
  );
}

PickedColors.propTypes = {
  element: PropTypes.instanceOf(Element),
  mode: PropTypes.oneOf(['light', 'dark']).isRequired,
  palette: SiteColorRow.propTypes.palette,
  wide: PropTypes.bool.isRequired,
  onPick: PropTypes.func.isRequired,
};
