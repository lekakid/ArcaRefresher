import FormatBoldIcon from '@mui/icons-material/FormatBold';
import FormatStrikethroughIcon from '@mui/icons-material/FormatStrikethrough';
import NoMeetingRoomIcon from '@mui/icons-material/NoMeetingRoom';

export const DEFAULT_STYLE = {
  badge: '',
  bgcolor: '',
  bold: false,
  through: false,
  disableVisited: false,
};

// name은 버튼 아래와 표의 이름 줄에, title은 마우스를 올렸을 때와 aria-label에 쓴다.
export const COLOR_FIELDS = [
  { key: 'badge', name: '글머리', title: '글머리 색' },
  { key: 'bgcolor', name: '배경', title: '배경색' },
];

export const TOGGLE_FIELDS = [
  { key: 'bold', name: '굵게', title: '굵게', Icon: FormatBoldIcon },
  {
    key: 'through',
    name: '취소선',
    title: '취소선',
    Icon: FormatStrikethroughIcon,
  },
  {
    key: 'disableVisited',
    name: '방문 숨김',
    title: '방문 표시 안 함',
    Icon: NoMeetingRoomIcon,
  },
];

export const RESET_NAME = '초기화';
