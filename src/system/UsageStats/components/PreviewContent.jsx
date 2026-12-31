import PropTypes from 'prop-types';
import { Box, Typography } from '@mui/material';

import ValueList from './ValueList';

const yesNo = (value) => (value ? '예' : '아니요');

function Heading({ children }) {
  return (
    <Typography
      component="h3"
      variant="body2"
      sx={{ mt: 2.5, mb: 0.5, fontWeight: 'bold' }}
    >
      {children}
    </Typography>
  );
}

Heading.propTypes = {
  children: PropTypes.node.isRequired,
};

function TextList({ items }) {
  return (
    <Box component="ul" sx={{ m: 0, pl: 2.5, color: 'text.secondary' }}>
      {items.map((item) => (
        <Typography key={item} component="li" variant="body2">
          {item}
        </Typography>
      ))}
    </Box>
  );
}

TextList.propTypes = {
  items: PropTypes.arrayOf(PropTypes.string).isRequired,
};

const NOT_SENT = [
  '아카라이브 계정과 닉네임',
  '방문한 채널과 게시물',
  '메모, 뮤트 목록, 자짤, 임시 저장한 글의 내용과 개수',
  '기능을 쓴 횟수와 시각, 기능을 쓴 대상',
  '파일 이름 형식처럼 직접 입력한 값',
];

const STORAGE = [
  '접속할 때 IP 주소가 서버에 전달되지만 저장하지 않습니다.',
  '보낸 내용은 다음 날 합계로 정산한 뒤 서버의 현재 데이터에서 삭제합니다.',
  'Cloudflare 정책에 따라 보낸 내용은 삭제 후에도 서버 자동 백업에 최대 7일 보관됩니다.',
  '합계는 최대 1년 보관됩니다.',
];

export default function PreviewContent({ payload, weekly, features }) {
  return (
    <>
      <Heading>하루 한 번</Heading>
      <ValueList
        rows={[
          ['스크립트 버전', payload.version],
          ['배포 종류', payload.channel === 'nightly' ? '나이틀리' : '정식'],
          ['이번 주 첫 접속', yesNo(payload.firstOfWeek)],
          ['이번 달 첫 접속', yesNo(payload.firstOfMonth)],
          ['중복 집계 방지용 임의 번호', '매일 새로 만듦'],
        ]}
      />

      <Heading>일주일에 한 번</Heading>
      <ValueList
        rows={[
          ['브라우저', weekly.browser],
          ['유저스크립트 관리자', weekly.manager],
        ]}
      />
      <Typography
        variant="body2"
        sx={{ mt: 1.5, mb: 0.5, color: 'text.secondary' }}
      >
        기능별로 설정값, 만들어 둔 것이 있는지, 지난번에 보낸 뒤 기능을 썼는지를
        보냅니다.
      </Typography>
      {features.map(({ id, name, rows }) => (
        <Box
          key={id}
          component="details"
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          <Typography
            component="summary"
            variant="body2"
            sx={{ py: 0.75, cursor: 'pointer', color: 'text.secondary' }}
          >
            {`${name} ${rows.length}개`}
          </Typography>
          <Box sx={{ pl: 2 }}>
            <ValueList rows={rows} />
          </Box>
        </Box>
      ))}

      <Heading>보내지 않는 것</Heading>
      <TextList items={NOT_SENT} />

      <Heading>보관</Heading>
      <TextList items={STORAGE} />
    </>
  );
}

PreviewContent.propTypes = {
  payload: PropTypes.shape({
    version: PropTypes.string,
    channel: PropTypes.string,
    firstOfWeek: PropTypes.bool,
    firstOfMonth: PropTypes.bool,
  }).isRequired,
  weekly: PropTypes.shape({
    browser: PropTypes.string,
    manager: PropTypes.string,
  }).isRequired,
  features: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string,
      name: PropTypes.string,
      rows: PropTypes.array,
    }),
  ).isRequired,
};
