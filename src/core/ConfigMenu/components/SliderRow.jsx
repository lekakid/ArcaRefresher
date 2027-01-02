import { forwardRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';
import { ListItemText, Slider, Stack, Typography } from '@mui/material';

import BaseRow from './BaseRow';
import { useBackdropOpacity, useConfigValue } from '../hooks';

const SliderRow = forwardRef(
  (
    {
      divider,
      nested,
      primary,
      secondary,
      opacityOnChange,
      sliderProps,
      formatValue,
      onChange,
      ...config
    },
    ref,
  ) => {
    const dispatch = useDispatch();
    const [value, action] = useConfigValue(config);
    const setOpacity = useBackdropOpacity();

    const handleChange = useCallback(
      (_e, sliderValue) => {
        if (opacityOnChange) setOpacity(opacityOnChange);
        dispatch(action(sliderValue));
      },
      [dispatch, action, opacityOnChange, setOpacity],
    );

    const slider = (
      <Slider
        sx={{ minWidth: 160, width: '100%' }}
        {...sliderProps}
        value={value}
        onChange={onChange || handleChange}
        onChangeCommitted={opacityOnChange ? () => setOpacity(1) : undefined}
      />
    );

    return (
      <BaseRow
        ref={ref}
        divider={divider}
        nested={nested}
        column="sm"
        header={<ListItemText primary={primary} secondary={secondary} />}
      >
        {formatValue ? (
          <Stack
            direction="row"
            sx={{ width: '100%', alignItems: 'center', gap: 2 }}
          >
            <Typography
              variant="body2"
              sx={{ minWidth: 40, textAlign: 'right', color: 'text.secondary' }}
            >
              {formatValue(value)}
            </Typography>
            {slider}
          </Stack>
        ) : (
          slider
        )}
      </BaseRow>
    );
  },
);

const RowPropTypes = {
  divider: PropTypes.bool,
  nested: PropTypes.bool,
  primary: PropTypes.node,
  secondary: PropTypes.node,
  opacityOnChange: PropTypes.number,
  sliderProps: PropTypes.object,
  formatValue: PropTypes.func,
  name: PropTypes.string,
  value: PropTypes.number,
  action: PropTypes.func,
  onChange: PropTypes.func,
};

SliderRow.propTypes = RowPropTypes;
export default SliderRow;
