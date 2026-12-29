import { forwardRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';
import { ListItemText, Slider } from '@mui/material';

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

    return (
      <BaseRow
        ref={ref}
        divider={divider}
        nested={nested}
        column="lg"
        header={<ListItemText primary={primary} secondary={secondary} />}
      >
        <Slider
          sx={{ minWidth: 160, width: '100%' }}
          {...sliderProps}
          value={value}
          onChange={onChange || handleChange}
          onChangeCommitted={opacityOnChange ? () => setOpacity(1) : undefined}
        />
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
  name: PropTypes.string,
  value: PropTypes.number,
  action: PropTypes.func,
  onChange: PropTypes.func,
};

SliderRow.propTypes = RowPropTypes;
export default SliderRow;
