export default async function getBundleId(emotId) {
  const response = await fetch(`/api/emoticon/shop/${emotId}`, {
    method: 'HEAD',
  });
  // 비로그인이면 로그인 페이지로 넘어가지만 주소 끝에 묶음 번호가 남는다.
  const bundleId = response.redirected && response.url.match(/[0-9]+$/)?.[0];
  if (!bundleId)
    throw new Error(
      `이모티콘(${emotId})이 포함된 번들 페이지를 조회하는데 실패했습니다.`,
    );

  return bundleId;
}
