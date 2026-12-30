import { forwardRef, Fragment, useCallback, useState, memo } from 'react';
import PropTypes from 'prop-types';
import {
  Collapse,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

import { ColorPickerButton } from 'component';
import { useBackdropOpacity } from 'core/ConfigMenu/hooks';

const PresetEditor = forwardRef(
  ({ disabled, groupData, defaultPreset, preset, onChange }, ref) => {
    const [openGroup, setOpenGroup] = useState(() => ({}));
    const setOpacity = useBackdropOpacity();

    const handleOpen = useCallback(
      (key) => () => {
        setOpenGroup((prev) => ({ ...prev, [key]: !prev[key] }));
      },
      [],
    );
    const handleChange = useCallback(
      (key, color) => {
        const nextPreset = { ...preset };
        nextPreset[key] = color;
        onChange?.(nextPreset);
      },
      [onChange, preset],
    );

    return (
      <List ref={ref} disablePadding>
        {groupData.map(({ key: groupKey, text, rows }, groupIndex) => (
          <Fragment key={groupKey}>
            <ListItem
              disablePadding
              divider={
                groupIndex < groupData.length - 1 ||
                (groupIndex === groupData.length - 1 && openGroup[groupKey])
              }
              secondaryAction={
                openGroup[groupKey] ? <ExpandLessIcon /> : <ExpandMoreIcon />
              }
            >
              <ListItemButton onClick={handleOpen(groupKey)}>
                <ListItemText>{text}</ListItemText>
              </ListItemButton>
            </ListItem>
            <Collapse in={openGroup[groupKey]}>
              <List disablePadding>
                {rows.map(({ key, primary, secondary }, colorIndex) => (
                  <ListItem
                    key={key}
                    sx={(theme) => ({
                      opacity: disabled
                        ? theme.palette.action.disabledOpacity
                        : 'unset',
                    })}
                    divider={
                      groupIndex < groupData.length - 1 ||
                      colorIndex < rows.length - 1
                    }
                  >
                    <ListItemIcon>
                      <ColorPickerButton
                        disabled={disabled}
                        defaultColor={defaultPreset[key]}
                        color={preset[key]}
                        alpha
                        onOpen={() => setOpacity(0)}
                        onClose={() => setOpacity(1)}
                        onChange={(color) => handleChange(key, color)}
                      />
                    </ListItemIcon>
                    <ListItemText primary={primary} secondary={secondary} />
                  </ListItem>
                ))}
              </List>
            </Collapse>
          </Fragment>
        ))}
      </List>
    );
  },
);

PresetEditor.propTypes = {
  disabled: PropTypes.bool,
  groupData: PropTypes.array,
  defaultPreset: PropTypes.object,
  preset: PropTypes.object,
  onChange: PropTypes.func,
};

export default memo(PresetEditor);
