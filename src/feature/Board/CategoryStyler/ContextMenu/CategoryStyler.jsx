import { useDispatch } from 'react-redux';
import ColorizeIcon from '@mui/icons-material/Colorize';

import { BOARD_CATEGORY_ITEMS, BOARD_ITEMS } from 'constants/selector';
import { useContent } from 'core/ContentCollector';
import { ContextMenuItem } from 'core/ContextMenu/components';
import { useContextMenu } from 'core/ContextMenu/hooks';
import { getCategoryId } from 'func/site';

import { setEditing } from '../slice';

// 글머리 탭과 게시물 목록의 글머리 배지
const SELECTOR = `${BOARD_CATEGORY_ITEMS}, :is(${BOARD_ITEMS}) .badge`;

// 현재 채널의 글머리 목록에 없으면 null
function findCategoryId(target, category) {
  if (!target || !category) return null;

  let id;
  if (target.matches(BOARD_CATEGORY_ITEMS)) {
    id = getCategoryId(target);
  } else if (Object.hasOwn(category.name2IdMap, target.textContent)) {
    id = category.name2IdMap[target.textContent];
  }

  return id && Object.hasOwn(category.id2NameMap, id) ? id : null;
}

function CategoryStyler() {
  const dispatch = useDispatch();
  const { category } = useContent();
  const target = useContextMenu(SELECTOR);
  const id = findCategoryId(target, category);

  if (id === null) return null;

  return (
    <ContextMenuItem
      icon={<ColorizeIcon />}
      primary="카테고리 스타일 편집"
      shortKey="KeyR"
      onClick={() => dispatch(setEditing(id))}
    />
  );
}

export default CategoryStyler;
