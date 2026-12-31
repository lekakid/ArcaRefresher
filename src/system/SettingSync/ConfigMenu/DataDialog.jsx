import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

import { blockNotices } from 'components/Notice';
import { menuGroup } from 'core/group';
import { getModules } from 'store/sync';

import { getModuleName } from './messages';

const featureInfos = import.meta.glob(
  ['/src/feature/*/*/info.jsx', '!/src/feature/_*/**'],
  { eager: true, import: 'default' },
);
const groupInfos = import.meta.glob(
  ['/src/feature/*/group.jsx', '!/src/feature/_*/**'],
  { eager: true, import: 'default' },
);

// 분류 안의 순서. 없는 기능은 뒤에 붙는다.
const ORDER = [
  'SiteCustom',
  'ChannelManager',
  'Mute',
  'ThemeCustomizer',
  'BoardCustom',
  'AutoRefresher',
  'CategoryStyler',
  'ArticleCustom',
  'CommentCustom',
  'MediaBlocker',
  'ImageSearch',
  'ImageDownloader',
  'Base64',
  'ExifExplorer',
  'WriteCustom',
  'MyImage',
  'TemporarySave',
  'Memo',
  'UserProfile',
  'AnonymousNick',
  '__ArticleMenu__',
  '__ContextMenu__',
  '__ShortKey__',
];

const DESCRIPTIONS = {
  ChannelManager: '그룹과 그룹에 넣은 채널',
  Mute: '이용자, 키워드, 채널, 아카콘, 카테고리 목록',
  ThemeCustomizer: '직접 만든 테마',
  CategoryStyler: '채널별 카테고리 색상',
  MyImage: '이미지 주소와 폴더. 이미지 파일은 올리지 않습니다.',
  TemporarySave: '기능 설정만 동기화합니다. 저장한 글은 올리지 않습니다.',
  Memo: '메모한 이용자와 메모 내용',
  AnonymousNick: '익명 닉네임에 쓰는 단어',
  __ShortKey__: '바꾼 단축키',
};

const getOrder = (id) => {
  const index = ORDER.indexOf(id);
  return index < 0 ? ORDER.length : index;
};

// 기능은 폴더 경로의 분류를 따르고, 그 밖(core, system)은 리프레셔 메뉴로 묶는다.
function getGroups() {
  const groupById = new Map(
    Object.entries(featureInfos).map(([path, { id }]) => {
      const dir = path.split('/').slice(0, -2).join('/');
      return [id, groupInfos[`${dir}/group.jsx`]];
    }),
  );
  const groups = new Map();
  getModules()
    .filter(({ sync }) => sync)
    .sort((a, b) => getOrder(a.id) - getOrder(b.id))
    .forEach(({ id }) => {
      const group = groupById.get(id) ?? menuGroup;
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(id);
    });

  return [...groups].sort(([a], [b]) => a.order - b.order);
}

function Check({ label, description, ids, excluded, onToggle, sx }) {
  const count = ids.filter((id) => !excluded.includes(id)).length;

  return (
    <FormControlLabel
      sx={{ display: 'flex', alignItems: 'flex-start', mx: 0, ...sx }}
      control={
        <Checkbox
          size="small"
          checked={count === ids.length}
          indeterminate={count > 0 && count < ids.length}
          onChange={(e) => onToggle(ids, e.target.checked)}
        />
      }
      label={
        <Box sx={{ py: 0.75 }}>
          <Typography variant="body2">{label}</Typography>
          {description && (
            <Typography
              variant="caption"
              component="div"
              sx={{ color: 'text.secondary' }}
            >
              {description}
            </Typography>
          )}
        </Box>
      }
    />
  );
}

const idsType = PropTypes.arrayOf(PropTypes.string).isRequired;

Check.propTypes = {
  label: PropTypes.string.isRequired,
  description: PropTypes.string,
  ids: idsType,
  excluded: idsType,
  onToggle: PropTypes.func.isRequired,
  sx: PropTypes.object,
};

function Section({ title, items }) {
  return (
    <>
      <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
        {title}
      </Typography>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {items.map((item) => (
          <Typography key={item} component="li" variant="body2">
            {item}
          </Typography>
        ))}
      </Box>
    </>
  );
}

Section.propTypes = {
  title: PropTypes.string.isRequired,
  items: PropTypes.arrayOf(PropTypes.string).isRequired,
};

function Guide() {
  return (
    <Box sx={{ py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
      <Alert severity="warning">
        Drive에 저장한 파일은 암호화되지 않습니다. 메모 같은 개인적인 내용이
        그대로 보이니 &apos;Arca Refresher&apos; 폴더를 공유하지 마세요.
      </Alert>
      <Section
        title="동기화하면"
        items={[
          '현재 설정과 Drive의 설정이 다르면 마지막 수정 시각을 비교해 어느 쪽을 쓸지 고를 수 있습니다.',
          "'합치기'를 고르면 양쪽의 항목이 모두 남습니다. 단, 지난 동기화 이후 한쪽에서 지운 항목은 함께 지워집니다.",
          '적용한 뒤에는 되돌릴 수 없습니다.',
        ]}
      />
      <Section
        title="자동 동기화를 켜면"
        items={[
          '페이지를 열 때와 설정을 바꾼 뒤에 자동으로 동기화됩니다. 브라우저마다 따로 켜야 합니다.',
          '뮤트, 메모, 자짤처럼 목록이 있는 기능은 양쪽의 항목이 합쳐집니다. 같은 항목이 서로 다르면 나중에 수정한 쪽이 남습니다.',
          '그 밖의 기능이 양쪽에서 모두 바뀌었으면 알림이 표시되며, 직접 고를 때까지 동기화되지 않습니다.',
        ]}
      />
      <Section
        title="기능을 끄면"
        items={[
          'Drive에 이미 저장한 데이터는 남습니다.',
          '로그인되어 있는 다른 브라우저에서는 계속 동기화될 수 있습니다.',
        ]}
      />
      <Section
        title="Drive에 저장하는 파일"
        items={[
          "'Arca Refresher' 폴더에 최근 파일을 5개 정도 보관합니다.",
          '임시 저장한 글과 Google 로그인 정보는 저장하지 않습니다.',
          '본 스크립트는 Drive의 다른 파일에 접근할 수 없습니다.',
        ]}
      />
    </Box>
  );
}

// Dialog가 닫히면 언마운트되므로 열 때마다 안내는 접혀 있다.
function DataDialogBody({ excluded, onToggle, onClose }) {
  const [guideOpen, setGuideOpen] = useState(false);
  // 알림 카드가 창을 가리지 않게 한다
  useEffect(() => blockNotices(), []);

  const groups = getGroups();
  const allIds = groups.flatMap(([, ids]) => ids);

  return (
    <>
      <DialogTitle>동기화할 데이터</DialogTitle>
      <DialogContent>
        <Button
          fullWidth
          aria-expanded={guideOpen}
          sx={{ justifyContent: 'space-between' }}
          endIcon={
            <ExpandMoreIcon
              sx={{
                transform: guideOpen ? 'rotate(180deg)' : 'none',
                transition: 'transform .25s',
              }}
            />
          }
          onClick={() => setGuideOpen((value) => !value)}
        >
          동기화 안내
        </Button>
        <Collapse in={guideOpen}>
          <Guide />
        </Collapse>
        <Check
          label="전체 선택"
          ids={allIds}
          excluded={excluded}
          onToggle={onToggle}
          sx={{ mt: 1 }}
        />
        <Divider />
        {groups.map(([group, ids]) => (
          <Box key={group.id} sx={{ mt: 1 }}>
            <Check
              label={group.label}
              ids={ids}
              excluded={excluded}
              onToggle={onToggle}
              sx={{ '& p': { fontWeight: 'bold' } }}
            />
            {ids.map((id) => (
              <Check
                key={id}
                label={getModuleName(id)}
                description={DESCRIPTIONS[id]}
                ids={[id]}
                excluded={excluded}
                onToggle={onToggle}
                sx={{ ml: 3.5 }}
              />
            ))}
          </Box>
        ))}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>닫기</Button>
      </DialogActions>
    </>
  );
}

DataDialogBody.propTypes = {
  excluded: idsType,
  onToggle: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

function DataDialog({ open, excluded, onToggle, onClose }) {
  return (
    <Dialog open={open} fullWidth maxWidth="sm" onClose={onClose}>
      <DataDialogBody
        excluded={excluded}
        onToggle={onToggle}
        onClose={onClose}
      />
    </Dialog>
  );
}

DataDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  excluded: idsType,
  onToggle: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default DataDialog;
