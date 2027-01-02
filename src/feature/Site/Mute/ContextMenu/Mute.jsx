import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MenuItem } from '@mui/material';
import BlockIcon from '@mui/icons-material/Block';
import RedoIcon from '@mui/icons-material/Redo';

import { USER_CONTEXT_TARGET } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/components';
import { useContextMenu } from 'core/ContextMenu/hooks';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { getCategoryId } from 'func/site';
import { getTargetUser } from 'func/user';
import { useContent } from 'core/ContentCollector';

import {
  findMutedBundleId,
  getEmoticonList,
  getBundleId,
  isMutedEmoticon,
  readEmoticon,
} from '../func';
import {
  $addEmoticon,
  $addUser,
  $removeEmoticon,
  $removeUser,
  $setCategoryConfig,
} from '../slice';
import { filterSelector } from '../selector';
import info from '../info';

// 다른 특수문자는 들어올 수 없어 이스케이프하지 않는다. 닉네임은 한글, 영문, 숫자, _만 쓸 수 있다.
// '.'은 유동 IP(1.2)에 하나, '*'는 운영자 전용 계정의 맨 앞에 하나만 있어 첫 번째만 바꾸면 된다.
function makeRegex(id) {
  return `^${id.replace('.', '\\.').replace('*', '\\*')}$`;
}

const EMOTICON_SELECTOR =
  '.article-body .emoticon-wrapper.muted, :is(img, video)[class$="emoticon"]';
const CATEGORY_SELECTOR = '.board-category .item a';

function Mute() {
  const setSnack = useSnackbarAlert();
  const dispatch = useDispatch();

  const { channel } = useContent();
  const {
    contextRange,
    user,
    emoticon: emoticonStorage,
  } = useSelector((state) => state[info.id].storage);
  const filter = useSelector((state) => filterSelector(state, channel.id));

  const userSelector = USER_CONTEXT_TARGET[contextRange];
  const target = useContextMenu(
    `${userSelector}, ${EMOTICON_SELECTOR}, ${CATEGORY_SELECTOR}`,
  );

  const data = useMemo(() => {
    if (!target) return null;

    // 유저 선택
    if (target.matches(userSelector)) {
      const targetUser = getTargetUser(target);
      // 사용자 정보를 찾지 못함
      if (!targetUser) return null;

      const uid = targetUser.toUID();
      const regex = makeRegex(uid);

      return { type: 'user', uid, regex };
    }

    // 이모티콘을 고른 경우
    if (target.matches(EMOTICON_SELECTOR)) {
      let emoticon = target;

      if (target.matches('.emoticon-wrapper.muted')) {
        emoticon = target.querySelector('[class$="emoticon"]');
      }

      return {
        type: 'emoticon',
        bundleId: emoticon.dataset.storeId,
        ...readEmoticon(emoticon),
      };
    }

    // 카테고리를 고른 경우
    if (target.matches(CATEGORY_SELECTOR)) {
      const id = getCategoryId(target);
      const label =
        id !== '글머리없음' ? target.textContent.trim() : '글머리없음';

      return {
        type: 'category',
        id,
        label,
      };
    }

    return null;
  }, [target, userSelector]);

  const runWithAlert = async (task) => {
    try {
      await task();
    } catch (e) {
      setSnack({
        type: 'error',
        msg: `${e.message}\n개발자 도구(F12)의 콘솔(Console)창 캡쳐와 함께 문의바랍니다.`,
        time: 10000,
      });
      console.error(e);
    }
  };

  const handleMuteEmotBundle = () => {
    runWithAlert(async () => {
      const bundleId = data.bundleId || (await getBundleId(data.id));
      const { name, idList, urlList, needLogin } =
        await getEmoticonList(bundleId);

      if (idList.length === 0) {
        setSnack(
          needLogin
            ? {
                type: 'info',
                msg: '로그인해야 아카콘 묶음을 뮤트할 수 있습니다.',
              }
            : {
                type: 'error',
                msg: '아카콘 목록을 확인할 수 없어 묶음을 뮤트하지 못했습니다.',
              },
        );
        return;
      }

      dispatch(
        $addEmoticon({
          id: bundleId,
          emoticon: { name, bundle: idList, url: urlList },
        }),
      );
    });
  };

  const handleMuteSingleEmot = () => {
    runWithAlert(async () => {
      const bundleId = data.bundleId || (await getBundleId(data.id));
      const { name, idList, urlList } = await getEmoticonList(bundleId);
      // 본문 아카콘에는 번호가 없어 주소가 같은 것을 목록에서 찾는다.
      const emotId = data.id || idList[urlList.indexOf(data.url)] || -1;

      dispatch(
        $addEmoticon({
          id: bundleId,
          emoticon: { name, bundle: [emotId], url: [data.url ?? ''] },
        }),
      );
    });
  };

  const handleUnmuteEmotBundle = () => {
    const bundleId = findMutedBundleId(data, emoticonStorage);
    if (!bundleId) return;

    dispatch($removeEmoticon({ id: bundleId }));
  };

  const handleUnmuteSingleEmot = () => {
    const bundleId = findMutedBundleId(data, emoticonStorage);
    if (!bundleId) return;

    dispatch($removeEmoticon({ id: bundleId, emotId: data.id, url: data.url }));
  };

  const handleUser = () => {
    const { regex } = data;
    const exist = user.includes(regex);

    dispatch(exist ? $removeUser(regex) : $addUser(regex));
  };

  const handleCategory = (type) => () => {
    const config = filter.category?.[data.id];

    dispatch(
      $setCategoryConfig({
        channel: channel.id,
        category: data.id,
        config: {
          ...config,
          [type]: !config?.[type],
        },
      }),
    );
  };

  if (data?.type === 'emoticon') {
    const muted = isMutedEmoticon(data, filter.emoticon);

    return (
      <>
        <ContextMenuItem
          icon={<BlockIcon />}
          primary={`아카콘 묶음 뮤트${muted ? ' 해제' : ''}`}
          shortKey="KeyZ"
          onClick={muted ? handleUnmuteEmotBundle : handleMuteEmotBundle}
        />
        <ContextMenuItem
          icon={<BlockIcon />}
          primary={`이 아카콘만 뮤트${muted ? ' 해제' : ''}`}
          shortKey="KeyX"
          onClick={muted ? handleUnmuteSingleEmot : handleMuteSingleEmot}
        />
      </>
    );
  }

  if (data?.type === 'user') {
    const exist = user.includes(data.regex);
    return (
      <ContextMenuItem
        icon={exist ? <RedoIcon /> : <BlockIcon />}
        primary={exist ? '사용자 뮤트 해제' : '사용자 뮤트'}
        shortKey="KeyB"
        onClick={handleUser}
      />
    );
  }

  if (data?.type === 'category') {
    const config = filter.category?.[data.id];

    return (
      <>
        <MenuItem sx={{ opacity: '1 !important' }} dense disabled>
          [{data.label}]
        </MenuItem>
        <ContextMenuItem
          icon={config?.mutePreview ? <RedoIcon /> : <BlockIcon />}
          primary={config?.mutePreview ? '미리보기 뮤트 해제' : '미리보기 뮤트'}
          shortKey="KeyZ"
          onClick={handleCategory('mutePreview')}
        />
        <ContextMenuItem
          icon={config?.muteArticle ? <RedoIcon /> : <BlockIcon />}
          primary={config?.muteArticle ? '게시물 뮤트 해제' : '게시물 뮤트'}
          shortKey="KeyX"
          onClick={handleCategory('muteArticle')}
        />
      </>
    );
  }

  return null;
}

export default Mute;
