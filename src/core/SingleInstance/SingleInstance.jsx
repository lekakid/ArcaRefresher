import { useCallback, useState } from 'react';
import {
  Box,
  Button,
  FormControlLabel,
  Radio,
  RadioGroup,
  Typography,
} from '@mui/material';
import LayersIcon from '@mui/icons-material/Layers';

import { NoticeCard, NOTICE_PRIORITY } from 'component';
import { useReloadConfirm } from 'func/reload';

import { markCurrentNoticed, switchInstance, useInstances } from './instances';
import { getNoticedIds } from './lock';

export default function SingleInstance() {
  const { items, runningId } = useInstances();
  // 기억하지 못하는 환경에서도 확인하면 닫히도록 상태로도 갖고 있는다
  const [confirmed, setConfirmed] = useState([]);
  const [picked, setPicked] = useState(null);
  const [confirmReload, confirmDialog] = useReloadConfirm();

  const selected = picked ?? runningId;

  const handleConfirm = useCallback(() => {
    markCurrentNoticed();
    setConfirmed(items.map((i) => i.id));
  }, [items]);

  const handleSwitch = useCallback(async () => {
    if (await confirmReload()) switchInstance(selected);
  }, [confirmReload, selected]);

  const noticed = [...getNoticedIds(), ...confirmed];
  const needNotice =
    !!runningId &&
    items.length > 1 &&
    items.some((i) => !noticed.includes(i.id));

  return (
    <>
      <NoticeCard
        open={needNotice}
        priority={NOTICE_PRIORITY.duplicateInstall}
        icon={<LayersIcon />}
        title="리프레셔가 중복 설치되어 있습니다"
        width={440}
        actions={
          selected === runningId ? (
            <Button variant="contained" onClick={handleConfirm}>
              확인
            </Button>
          ) : (
            <Button variant="contained" onClick={handleSwitch}>
              변경 후 새로고침
            </Button>
          )
        }
      >
        하나만 실행됩니다. 사용할 것을 고르고 나머지는 삭제해 주세요. 메모와
        설정은 서로 공유되지 않습니다.
        <RadioGroup
          aria-label="실행할 리프레셔"
          sx={{ mt: 1 }}
          value={selected ?? ''}
          onChange={(e) => setPicked(e.target.value)}
        >
          {items.map((item) => (
            <FormControlLabel
              key={item.id}
              value={item.id}
              control={<Radio size="small" color="primary" />}
              sx={{ mx: 0 }}
              disableTypography
              label={
                <Box
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ color: 'text.primary' }}>
                      {item.handler
                        ? `${item.name} (${item.handler})`
                        : item.name}
                    </Typography>
                    {item.version && (
                      <Typography variant="caption" component="div">
                        {item.version}
                      </Typography>
                    )}
                  </Box>
                  {item.running && (
                    <Typography
                      variant="caption"
                      sx={{ color: 'primary.main' }}
                    >
                      실행 중
                    </Typography>
                  )}
                </Box>
              }
            />
          ))}
        </RadioGroup>
      </NoticeCard>
      {confirmDialog}
    </>
  );
}
