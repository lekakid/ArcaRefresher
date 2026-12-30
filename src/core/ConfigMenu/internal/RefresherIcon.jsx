// icon.png와 같은 모양. 모양을 바꾸면 icon.png도 함께 바꾼다.
export default function RefresherIcon(props) {
  return (
    <svg viewBox="-230 -217 460 460" aria-hidden="true" {...props}>
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="54"
        d="M-72-153-125-100 155 180M54-129 154-29M104-79 30-5M-30 55-155 180"
      />
      <g fill="currentColor">
        <circle cx="-172" cy="-53" r="28" />
        <circle cx="104" cy="-172" r="28" />
        <circle cx="197" cy="-79" r="28" />
      </g>
    </svg>
  );
}
