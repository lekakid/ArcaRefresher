import { Box, Typography } from '@mui/material';

/** 동의하기 전에 공지사항 창에 보이는 안내 */
export default function ConsentView() {
  return (
    <Box sx={{ m: 'auto', p: 3, maxWidth: 440, wordBreak: 'keep-all' }}>
      <Typography sx={{ mb: 1.5, fontWeight: 'bold' }}>
        공지사항을 보려면 접속 정보 제공에 동의해 주세요.
      </Typography>
      <Typography variant="body2" sx={{ mb: 1.5, color: 'text.secondary' }}>
        동의하면 새 공지 알림이 켜져 1분마다 자동으로 공지 서버에 접속하며, 이
        과정에서 IP 주소와 브라우저 정보가 전달됩니다.
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        이 창에서 알림을 끄면 공지사항을 열 때만 접속합니다.
      </Typography>
    </Box>
  );
}
