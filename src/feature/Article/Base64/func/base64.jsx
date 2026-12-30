const ByteEncoder = new TextEncoder();
const ByteDecoder = new TextDecoder();

export function encode(string) {
  const bytes = ByteEncoder.encode(string);
  const binString = String.fromCharCode(...bytes);
  return btoa(binString);
}

export function decode(base64) {
  const binString = atob(base64);
  const bytes = Uint8Array.from(binString, (m) => m.codePointAt(0));
  return ByteDecoder.decode(bytes);
}

const StrictByteDecoder = new TextDecoder('utf-8', { fatal: true });

// UTF-8이 아닌 바이트가 있으면 예외를 던진다.
export function decodeStrict(base64) {
  const binString = atob(base64);
  const bytes = Uint8Array.from(binString, (m) => m.codePointAt(0));
  return StrictByteDecoder.decode(bytes);
}
