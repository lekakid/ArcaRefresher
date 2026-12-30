import { useSelector } from 'react-redux';
import info from './info';

/**
 * 게시판 및 게시물 정보를 받아옵니다.
 * 수집하기 전이거나 수집에 실패한 값은 undefined입니다.
 * @returns {{
 *  user: {
 *    id: string,
 *  } | undefined,
 *  channel: {
 *    id: string,
 *    name: string | undefined,
 *  },
 *  category: {
 *    id2NameMap: Object<string, string>,
 *    name2IdMap: Object<string, string>,
 *  } | undefined,
 *  article: {
 *    id: string,
 *    category: string,
 *    title: string,
 *    author: string,
 *    date: string,
 *    time: string,
 *    url: string,
 *  } | undefined,
 * }}
 */
export default function useContent() {
  const content = useSelector((state) => state[info.id]);
  return content;
}
