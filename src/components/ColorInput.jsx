import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Button, Popover } from '@mui/material';

import ColorPicker from './ColorPicker';

const CHANGE_DELAY = 100;

const ColorInput = forwardRef(
  (
    {
      disabled,
      defaultColor = '',
      color,
      alpha = false,
      onOpen,
      onClose,
      onChange,
      renderButton,
      buttonProps,
      resettable = true,
    },
    ref,
  ) => {
    // 고르는 중인 색. null이면 부모의 color를 따른다.
    const [draft, setDraft] = useState(null);
    const [anchorEl, setAnchorEl] = useState(null);
    const pendingRef = useRef(null); // 아직 부모에 알리지 않은 색
    const timerRef = useRef();
    const onChangeRef = useRef(onChange);
    const shown = draft ?? color ?? defaultColor;

    // 타이머가 끝난 시점의 onChange를 부른다.
    useEffect(() => {
      onChangeRef.current = onChange;
    });

    const flush = useCallback(() => {
      clearTimeout(timerRef.current);
      const next = pendingRef.current;
      pendingRef.current = null;
      if (next === null || !onChangeRef.current) return;

      onChangeRef.current(next);
      setDraft(null);
    }, []);

    // 열린 채 사라져도 대기 중인 변경을 알린다.
    useEffect(() => flush, [flush]);

    // 드래그하는 동안 부모가 계속 갱신되지 않도록 변경이 멈추면 알린다.
    const handleChange = (hex) => {
      clearTimeout(timerRef.current);
      pendingRef.current = hex;
      setDraft(hex);
      timerRef.current = setTimeout(flush, CHANGE_DELAY);
    };

    const handleReset = () => {
      handleChange(defaultColor || '');
      flush();
    };

    const handleOpen = (e) => {
      onOpen?.();
      setAnchorEl(e.currentTarget);
    };

    const handleClose = () => {
      flush();
      onClose?.(shown);
      setDraft(null);
      setAnchorEl(null);
    };

    const {
      sx: buttonSx,
      style: buttonStyle,
      ...restProps
    } = buttonProps ?? {};

    return (
      <>
        {renderButton ? (
          renderButton({ ref, disabled, color: shown, onClick: handleOpen })
        ) : (
          <Button
            {...restProps}
            ref={ref}
            disabled={disabled}
            sx={[
              {
                margin: 0.5,
                minWidth: 32,
                minHeight: 32,
              },
              ...(Array.isArray(buttonSx) ? buttonSx : [buttonSx]),
            ]}
            // sx로 넣으면 드래그하는 동안 색마다 CSS 클래스가 새로 생긴다.
            style={{ ...buttonStyle, backgroundColor: shown }}
            onClick={handleOpen}
          />
        )}
        <Popover
          // 색을 고르면서 페이지를 스크롤해 볼 수 있게 한다.
          disableScrollLock
          open={!!anchorEl}
          anchorEl={anchorEl}
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'center',
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'center',
          }}
          slotProps={{
            paper: {
              elevation: 0,
              sx: {
                padding: 1,
                backgroundColor: 'unset',
                zIndex: 2300,
              },
            },
          }}
          onClose={handleClose}
        >
          <ColorPicker
            color={shown}
            alpha={alpha}
            onChange={handleChange}
            onReset={resettable ? handleReset : undefined}
          />
        </Popover>
      </>
    );
  },
);

ColorInput.propTypes = {
  disabled: PropTypes.bool,
  defaultColor: PropTypes.string,
  color: PropTypes.string,
  alpha: PropTypes.bool,
  onOpen: PropTypes.func,
  onClose: PropTypes.func,
  onChange: PropTypes.func,
  renderButton: PropTypes.func,
  // 기본 버튼에 전달할 속성. renderButton을 쓰면 무시한다.
  buttonProps: PropTypes.shape({
    id: PropTypes.string,
    title: PropTypes.string,
    'aria-label': PropTypes.string,
    style: PropTypes.object,
    sx: PropTypes.oneOfType([
      PropTypes.object,
      PropTypes.array,
      PropTypes.func,
    ]),
  }),
  resettable: PropTypes.bool,
};

export default ColorInput;
