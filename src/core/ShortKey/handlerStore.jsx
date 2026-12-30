// 함수는 직렬화할 수 없으므로 Redux가 아닌 모듈에 보관한다
const handlers = new Map();

export function addHandler(name, handler) {
  handlers.set(name, handler);

  return () => {
    // 다른 곳에서 덮어 등록한 핸들러는 남긴다
    if (handlers.get(name) === handler) handlers.delete(name);
  };
}

export function getHandler(name) {
  return handlers.get(name);
}
