import PropTypes from 'prop-types';
import { Box, ButtonBase, Checkbox, Chip, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import StarIcon from '@mui/icons-material/Star';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';

import ChannelDetail from './ChannelDetail';
import { bestColor, bestTextColor } from './util';

const optionSx = { display: 'inline-flex', alignItems: 'center', gap: 0.25 };

function ChannelRow({
  id,
  label,
  channel,
  groupList,
  mobile,
  selected,
  open,
  onSelect,
  onToggle,
}) {
  const { memo, groups, best, cut } = channel;
  const tags = groupList.filter((group) => groups.includes(group));

  const name = (
    <Typography variant="body2" noWrap sx={{ maxWidth: '100%' }}>
      {label}
      {memo && (
        <Box component="span" sx={{ color: 'text.secondary' }}>
          {` (${memo})`}
        </Box>
      )}
    </Typography>
  );

  const options = (best || cut > 0) && (
    <Typography
      component="span"
      variant="caption"
      sx={{
        display: 'inline-flex',
        gap: 1.25,
        color: bestTextColor,
        whiteSpace: 'nowrap',
      }}
    >
      {best && (
        <Box component="span" sx={optionSx}>
          <StarIcon sx={{ fontSize: 15, color: bestColor }} />
          개념글
        </Box>
      )}
      {cut > 0 && (
        <Box component="span" sx={optionSx}>
          <ThumbUpIcon sx={{ fontSize: 15, color: bestColor }} />
          {`${cut}+`}
        </Box>
      )}
    </Typography>
  );

  const chips = tags.map((group) => (
    <Chip key={group} component="span" size="small" label={group} />
  ));

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.5,
          px: 0.75,
          minHeight: 60,
          flexShrink: 0,
          borderBottom: 1,
          borderColor: open ? 'transparent' : 'divider',
          bgcolor: open ? 'action.hover' : undefined,
          '&:hover': { bgcolor: 'action.hover' },
        }}
      >
        <Checkbox
          color="primary"
          checked={selected}
          onChange={() => onSelect(id)}
          slotProps={{ input: { 'aria-label': `${label} 선택` } }}
        />
        <ButtonBase
          disableRipple
          aria-expanded={open}
          onClick={() => onToggle(id)}
          sx={{
            flex: 1,
            minWidth: 0,
            alignSelf: 'stretch',
            gap: 1.5,
            py: 1,
            pr: 1,
            textAlign: 'left',
            '&.Mui-focusVisible': { bgcolor: 'action.focus' },
          }}
        >
          <Box
            component="span"
            sx={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 0.25,
            }}
          >
            {name}
            {mobile ? (
              <Box
                component="span"
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  columnGap: 1,
                  rowGap: 0.5,
                }}
              >
                {options}
                {chips}
              </Box>
            ) : (
              options
            )}
          </Box>
          {!mobile && (
            <Box
              component="span"
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'flex-end',
                gap: 0.5,
                maxWidth: '50%',
              }}
            >
              {chips}
            </Box>
          )}
          <ExpandMoreIcon
            fontSize="small"
            sx={{
              color: 'text.secondary',
              transform: open ? 'rotate(180deg)' : 'none',
              transition: 'transform .15s',
            }}
          />
        </ButtonBase>
      </Box>
      {open && (
        <ChannelDetail
          id={id}
          channel={channel}
          groupList={groupList}
          mobile={mobile}
        />
      )}
    </>
  );
}

ChannelRow.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  channel: PropTypes.shape({
    memo: PropTypes.string.isRequired,
    groups: PropTypes.arrayOf(PropTypes.string).isRequired,
    best: PropTypes.bool.isRequired,
    cut: PropTypes.number.isRequired,
  }).isRequired,
  groupList: PropTypes.arrayOf(PropTypes.string).isRequired,
  mobile: PropTypes.bool.isRequired,
  selected: PropTypes.bool.isRequired,
  open: PropTypes.bool.isRequired,
  onSelect: PropTypes.func.isRequired,
  onToggle: PropTypes.func.isRequired,
};

export default ChannelRow;
