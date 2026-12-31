import { useCallback, memo } from 'react';
import { useSelector } from 'react-redux';

import { ConfigSection, TextFieldRow } from 'core/ConfigMenu/components';

import info from '../info';
import { $setPrefixList, $setSuffixList } from '../slice';

function AnonymousNick() {
  const { prefixList, suffixList } = useSelector(
    (state) => state[info.id].storage,
  );

  const handleSaveFormat = useCallback(
    (value) => value.split('\n').filter((v) => v),
    [],
  );

  return (
    <ConfigSection>
      <TextFieldRow
        divider
        primary="익명화 앞단어"
        multiline
        manualSave
        value={prefixList.join('\n')}
        action={$setPrefixList}
        saveFormat={handleSaveFormat}
      />
      <TextFieldRow
        divider
        primary="익명화 뒷단어"
        multiline
        manualSave
        value={suffixList.join('\n')}
        action={$setSuffixList}
        saveFormat={handleSaveFormat}
      />
      <TextFieldRow
        primary="익명화 보조단어"
        secondary="단어 조합보다 댓글이 더 많을 경우 사용됩니다."
        name="extraPrefix"
      />
    </ConfigSection>
  );
}

export default memo(AnonymousNick);
