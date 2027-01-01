/**
 * 설치본 표기와 전환. 알림 카드와 설정 메뉴가 함께 쓴다.
 */
import { useEffect, useState } from 'react';

import {
  getInstances,
  markNoticed,
  observeInstances,
  selectInstance,
} from './lock';

const KIND_NAMES = { nightly: '나이틀리', release: '정식판' };

function getDetail({ handler, version }) {
  return [handler, version].filter(Boolean).join(' · ');
}

/**
 * 설치본 목록에 표기를 붙이고 실행 중인 것을 맨 앞에 둡니다.
 * 표기가 같은 설치본은 번호를 붙인다. 새로고침해도 번호가 같도록 ID 순서로 매긴다.
 *
 * @return {{id: string, name: string, handler: string, version: string, running: boolean}[]}
 */
export function describeInstances(list, runningId) {
  const getSignature = (i) => `${i.kind} ${getDetail(i)}`;

  return list
    .map((instance) => {
      const signature = getSignature(instance);
      const sameIds = list
        .filter((i) => getSignature(i) === signature)
        .map((i) => i.id)
        .sort();
      const number =
        sameIds.length < 2 ? '' : ` ${sameIds.indexOf(instance.id) + 1}`;

      return {
        id: instance.id,
        name: `${KIND_NAMES[instance.kind]}${number}`,
        handler: instance.handler,
        version: instance.version,
        running: instance.id === runningId,
      };
    })
    .sort((a, b) => b.running - a.running);
}

export function getFullName({ name, ...instance }) {
  const detail = getDetail(instance);
  return detail ? `${name} (${detail})` : name;
}

/**
 * 이용자가 정한 설치본을 기억하고 안내를 확인한 것으로 처리합니다.
 * 이후 다른 설치본이 추가돼도 바뀌지 않습니다.
 */
export function keepInstance(id) {
  selectInstance(id);
  markNoticed(getInstances().list.map((i) => i.id));
}

/**
 * 실행할 설치본을 바꾸고 새로고침합니다.
 */
export function switchInstance(id) {
  keepInstance(id);
  window.location.reload();
}

function readInstances() {
  // 개발 서버의 스크립트는 잠금에 참여하지 않는다
  if (import.meta.env.DEV) return { items: [], runningId: null };

  const { list, runningId } = getInstances();
  const items = describeInstances(list, runningId);
  const running = items.some((i) => i.running);
  return { items, runningId: running ? runningId : null };
}

/**
 * 이 페이지에서 감지한 설치본 목록을 반환합니다.
 */
export function useInstances() {
  const [instances, setInstances] = useState(readInstances);

  useEffect(() => {
    const update = () => setInstances(readInstances());
    const disconnect = observeInstances(update);
    update();
    return disconnect;
  }, []);

  return instances;
}
