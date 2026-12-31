import { createTheme } from '@mui/material/styles';
import { koKR } from '@mui/material/locale';

const components = {
  MuiButton: {
    defaultProps: {
      variant: 'outlined',
    },
  },
  MuiSelect: {
    defaultProps: {
      size: 'small',
    },
  },
  MuiSlider: {
    defaultProps: {
      size: 'small',
    },
  },
  MuiTextField: {
    defaultProps: {
      size: 'small',
    },
  },
  MuiInputBase: {
    styleOverrides: {
      input: {
        backgroundColor: 'inherit !important',
      },
    },
  },
  MuiFormControlLabel: {
    styleOverrides: {
      root: {
        marginBottom: 0,
      },
    },
  },
  MuiTableCell: {
    styleOverrides: {
      root: {
        padding: '4px 8px',
      },
    },
  },
  MuiTablePagination: {
    styleOverrides: {
      selectLabel: {
        marginBottom: 0,
      },
      displayedRows: {
        marginBottom: 0,
      },
    },
  },
};

// secondary를 비우면 MUI 기본 보라색이 되므로 primary와 같은 색을 넣는다
const lightPrimary = { main: '#3d414d' };
const darkPrimary = { main: '#d3d3d3' };

const light = createTheme(
  {
    components,
    palette: {
      mode: 'light',
      primary: lightPrimary,
      secondary: lightPrimary,
    },
  },
  koKR,
);

const dark = createTheme(
  {
    components,
    palette: {
      mode: 'dark',
      primary: darkPrimary,
      secondary: darkPrimary,
    },
  },
  koKR,
);

export { light, dark };
