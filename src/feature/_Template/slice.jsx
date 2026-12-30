import createConfigSlice from 'store/createConfigSlice';
import info from './info';

// 값을 그대로 바꾸는 설정은 여기에 추가하고 설정 메뉴의 Row에 name으로 지정하면 됩니다.
const defaultStorage = {
  enabled: true,
};

const slice = createConfigSlice(info, {
  defaultStorage,
  // 저장하지 않는 인터페이스 제어용 state
  initialState: {
    show: true,
  },
  reducers: {
    // 단순 대입이 아닌 처리가 필요할 때만 리듀서를 추가합니다.
    // storage 내부 제어 리듀서는 맨앞에 $를 추가하여 구분합니다.
    // 탭간의 Redux state 동기화 시 이름에 $가 포함되는지로 동기화 여부를 결정합니다.
    toggleShow(state) {
      state.show = !state.show;
    },
  },
});

export const { toggleShow } = slice.actions;

export default slice.entry;
