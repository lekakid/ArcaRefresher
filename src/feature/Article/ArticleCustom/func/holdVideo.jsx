/**
 * 이용자가 직접 재생할 때까지 사이트의 자동 재생을 막습니다.
 *
 * 사이트는 로드할 때 autoplay를 켜고 load()를 부르며, 스크롤할 때 play()를 부릅니다.
 * 재생 버튼은 play()를 부르지 않으므로 막히지 않습니다.
 * @param {HTMLVideoElement} video  대상 영상
 * @return {function(): void}       차단을 해제하는 함수
 */
export default function holdVideo(video) {
  const removeAutoplay = () => {
    if (video.autoplay) video.autoplay = false;
  };
  const observer = new MutationObserver(removeAutoplay);

  const release = () => {
    observer.disconnect();
    video.removeEventListener('play', handlePlay);
    delete video.play;
  };

  function handlePlay() {
    // 막기 직전에 시작된 자동 재생의 이벤트가 늦게 도착한 경우
    if (video.paused) return;
    release();
  }

  observer.observe(video, {
    attributes: true,
    attributeFilter: ['autoplay'],
  });
  video.addEventListener('play', handlePlay);
  video.play = () => Promise.resolve();

  removeAutoplay();
  if (!video.paused) {
    video.pause();
    video.currentTime = 0;
  }

  return release;
}
