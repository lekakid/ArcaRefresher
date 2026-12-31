import PropTypes from 'prop-types';
import { ButtonBase } from '@mui/material';

const LABEL_CLASS = 'ar-pill-label';

/** 아이콘, 문구, 개수를 담는 칩 모양 버튼. 모바일에서는 문구를 숨깁니다. */
function PillButton({ icon, label, count, active = false, sx, ...props }) {
  return (
    <ButtonBase
      type="button"
      focusRipple
      sx={[
        {
          flexShrink: 0,
          gap: '5px',
          height: 26,
          padding: '0 10px',
          borderRadius: '13px',
          fontFamily: 'inherit',
          fontSize: 13,
          fontWeight: 500,
          lineHeight: 1,
          whiteSpace: 'nowrap',
          color: active ? 'var(--color-bg-main)' : 'var(--color-text)',
          backgroundColor: active
            ? 'var(--color-text)'
            : 'var(--color-bg-focus)',
          '& svg': { fontSize: 15 },
          '&.Mui-focusVisible': {
            outline: '2px solid',
            outlineColor: 'primary.main',
          },
          '@media (max-width: 767px)': {
            height: 24,
            padding: '0 8px',
            [`& .${LABEL_CLASS}`]: { display: 'none' },
          },
        },
        sx,
      ]}
      {...props}
    >
      {icon}
      <span className={LABEL_CLASS}>{label}</span>
      <span>{count}</span>
    </ButtonBase>
  );
}

PillButton.propTypes = {
  icon: PropTypes.node,
  label: PropTypes.string,
  count: PropTypes.number,
  active: PropTypes.bool,
  sx: PropTypes.object,
};

export default PillButton;
