import { useEffect } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';

import { parseContent } from '../content';
import { storeImages } from '../imageCache';
import info from '../info';
import { $addArticle } from '../slice';

function AutoSaver({ editor, savedRef }) {
  const dispatch = useDispatch();

  const { autoSaveTime } = useSelector((state) => state[info.id].storage);
  const { currentSlot, loadOpen } = useSelector((state) => state[info.id]);

  useEffect(() => {
    if (autoSaveTime === 0 || loadOpen) return undefined;
    if (!currentSlot) return undefined;

    const timer = setInterval(() => {
      const rawTitle = editor.title.value;
      const content = editor.content.html.get(true);
      if (
        rawTitle === savedRef.current.title &&
        content === savedRef.current.content
      )
        return;
      savedRef.current = { title: rawTitle, content };

      const date = new Date();
      const title = rawTitle || `${date.toLocaleString()}에 자동 저장됨`;

      // auto는 저장하지 않는 값으로, 저장 실패 알림에서 자동 저장을 구분한다
      dispatch(
        $addArticle({
          slot: currentSlot,
          title,
          content,
          savedAt: date.getTime(),
          auto: true,
        }),
      );
      storeImages(parseContent(content).media);
    }, autoSaveTime * 1000);

    return () => clearInterval(timer);
  }, [autoSaveTime, currentSlot, dispatch, editor, loadOpen, savedRef]);

  return null;
}

AutoSaver.propTypes = {
  editor: PropTypes.object,
  savedRef: PropTypes.object.isRequired,
};

export default AutoSaver;
