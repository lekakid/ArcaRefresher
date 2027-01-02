import EditDialog from './components/EditDialog';
import StyleSheet from './components/StyleSheet';

// 편집 창의 상태가 바뀌어도 스타일시트를 다시 만들지 않도록 나눈다.
export default function CategoryStyler() {
  return (
    <>
      <StyleSheet />
      <EditDialog />
    </>
  );
}
