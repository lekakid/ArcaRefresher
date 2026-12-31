import { GM_info, GM_openInTab } from '$';
import { Alert, Button, Stack } from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

import { NOTICE_COUNT, getLateCount } from './record';

export function StartTimingNotice() {
  if (getLateCount() < NOTICE_COUNT) return null;

  const handleOpen = () => {
    const branch = GM_info.script.name.includes('Nightly')
      ? 'develop'
      : 'master';
    GM_openInTab(
      `https://github.com/lekakid/ArcaRefresher/blob/${branch}/docs/fast-start.md`,
    );
  };

  return (
    <Alert severity="info" sx={{ '& .MuiAlert-message': { width: '100%' } }}>
      {/* 좁은 화면에서는 버튼을 문구 아래에 둔다 */}
      <Stack
        sx={{
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <span>
          스크립트가 화면보다 늦게 실행되고 있습니다. Tampermonkey 설정을 바꾸면
          빨라지지만, 설치한 모든 스크립트에 영향을 주므로 안내를 먼저
          확인하세요.
        </span>
        <Button
          color="inherit"
          size="small"
          endIcon={<OpenInNewIcon />}
          sx={{ flexShrink: 0 }}
          onClick={handleOpen}
        >
          안내 보기
        </Button>
      </Stack>
    </Alert>
  );
}
