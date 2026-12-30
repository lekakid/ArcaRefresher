// 텍스트 항목과 EXIF를 AI 생성 형식으로 해석해 화면에 보일 구역을 만든다.

const GPS_FIELD = { label: 'GPS', value: '위치 정보 있음' };
const XMP_GPS = /gps|geo:(lat|long)/i;
// JSON 하나로 합쳐 저장한 것으로 보는 키
const BUNDLE_KEYS = [
  'prompt',
  'workflow',
  'parameters',
  'Software',
  'Comment',
  'Description',
];
// ComfyUI의 WebP 저장 방식. 'prompt:{...}' 형태로 제조사, 모델 태그 등에 넣는다.
const PREFIXED_JSON = /^(prompt|workflow):\s*(?=\{)/i;

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

function parseJson(text) {
  try {
    const value = JSON.parse(text);
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
}

function parseObject(text) {
  if (!text?.trimStart().startsWith('{')) return null;
  // 파이썬이 쓴 JSON에는 NaN 등이 섞일 수 있다. 형식 확인에만 바꿔 쓴다.
  return (
    parseJson(text) ??
    parseJson(text.replace(/-?\bInfinity\b|\bNaN\b/g, 'null'))
  );
}

// 문자열 리터럴은 통째로 건너뛰고 NaN 등과 숫자만 고른다.
const JSON_TOKEN =
  /"[^"\\]*(?:\\.[^"\\]*)*"|-?\bInfinity\b|\bNaN\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
const INTEGER = /^-?\d+$/;
// 안전한 범위를 넘는 정수를 잠시 문자열로 옮길 때 붙이는 표식
const BIG_MARK = '\u0001BigInt:';

// 화면 표시용 해석. 큰 정수(ComfyUI 시드 등)는 BigInt로 보존한다.
function parseExact(text) {
  let hasBig = false;
  const source = text.replace(JSON_TOKEN, (token) => {
    if (token[0] === '"') return token;
    if (token.endsWith('NaN') || token.endsWith('Infinity')) return 'null';
    if (!INTEGER.test(token) || Number.isSafeInteger(Number(token))) {
      return token;
    }
    hasBig = true;
    return JSON.stringify(BIG_MARK + token);
  });
  const root = parseJson(source);
  if (!root || !hasBig) return root;

  // 깊게 중첩된 값에서도 넘치지 않게 재귀 없이 되돌린다.
  const stack = [root];
  while (stack.length) {
    const parent = stack.pop();
    Object.keys(parent).forEach((key) => {
      const value = parent[key];
      if (value !== null && typeof value === 'object') stack.push(value);
      else if (typeof value === 'string' && value.startsWith(BIG_MARK)) {
        parent[key] = BigInt(value.slice(BIG_MARK.length));
      }
    });
  }
  return root;
}

// ComfyUI prompt의 노드 목록. 노드 모음이 아니면 빈 배열
function parseNodes(text) {
  return Object.entries(parseExact(text) ?? {})
    .filter(([, node]) => isObject(node) && typeof node.class_type === 'string')
    .map(([id, node]) => ({
      id,
      classType: node.class_type,
      title: typeof node._meta?.title === 'string' ? node._meta.title : '',
      inputs: isObject(node.inputs) ? node.inputs : {},
    }));
}

const stringify = (value) =>
  typeof value === 'string' ? value : JSON.stringify(value);

const textSection = (title, text) => ({ type: 'text', title, text });

const isNovelAIComment = (object) =>
  !!object && 'prompt' in object && 'uc' in object;

const isBundle = (object) =>
  !!object && BUNDLE_KEYS.some((name) => name in object);

// 합쳐 저장한 JSON이면 키별 항목으로 나눈다.
export function expand(key, text) {
  const object = parseObject(text);
  if (isNovelAIComment(object)) return [{ key: 'Comment', text }];
  if (isBundle(object)) {
    return Object.entries(object)
      .filter(([, value]) => value !== null && value !== '')
      .map(([name, value]) => ({ key: name, text: stringify(value) }));
  }
  if (!object && text.includes('Steps: ')) return [{ key: 'parameters', text }];
  return [{ key, text }];
}

// A1111 설정 줄을 key: value로 나눈다. 따옴표와 괄호 안의 쉼표는 나누지 않는다.
function splitSettings(line) {
  const parts = [];
  let start = 0;
  let depth = 0;
  let quoted = false;
  // 따옴표는 값의 첫 글자일 때만 여는 따옴표로 본다.
  let valueStart = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '\\') i += 1;
      else if (char === '"') quoted = false;
      continue;
    }
    if (char === '"' && valueStart) quoted = true;
    else if (char === '{' || char === '[') depth += 1;
    else if ((char === '}' || char === ']') && depth > 0) depth -= 1;
    else if (char === ',' && depth === 0) {
      parts.push(line.slice(start, i));
      start = i + 1;
    }
    if (char !== ' ') valueStart = char === ':';
  }
  parts.push(line.slice(start));

  const fields = [];
  parts.forEach((part) => {
    const colon = part.indexOf(':');
    if (colon < 0) {
      const last = fields[fields.length - 1];
      if (last && part.trim()) last.value += `,${part}`;
      return;
    }
    let value = part.slice(colon + 1).trim();
    if (value.startsWith('"') && value.endsWith('"')) {
      try {
        value = String(JSON.parse(value));
      } catch {
        value = value.slice(1, -1);
      }
    }
    fields.push({ label: part.slice(0, colon).trim(), value });
  });
  return fields;
}

// 'Steps: '로 시작하는 줄이 없으면 null
function parseA1111(text) {
  const lines = text.split(/\r?\n/);
  let settings = lines.length - 1;
  while (settings >= 0 && !lines[settings].startsWith('Steps: ')) settings -= 1;
  if (settings < 0) return null;

  const body = lines.slice(0, settings);
  const negative = body.findIndex((line) =>
    line.startsWith('Negative prompt:'),
  );
  const prompt = body
    .slice(0, negative < 0 ? body.length : negative)
    .join('\n')
    .trim();
  const sections = [];

  if (prompt) sections.push(textSection('Prompt', prompt));
  if (negative >= 0) {
    const value = body
      .slice(negative)
      .join('\n')
      .slice('Negative prompt:'.length)
      .trim();
    if (value) sections.push(textSection('Negative prompt', value));
  }
  sections.push({
    type: 'fields',
    title: '설정',
    fields: splitSettings(lines[settings]),
  });
  const rest = lines
    .slice(settings + 1)
    .join('\n')
    .trim();
  if (rest) sections.push(textSection('추가 정보', rest));

  return sections;
}

const captions = (prompt) => {
  const list = prompt?.caption?.char_captions;
  return Array.isArray(list)
    ? list.map((item) => item?.char_caption ?? '')
    : [];
};

// 생성에 걸린 시간(초). V4.5는 실제 시간으로 볼 수 없는 0.00003 정도의 값을 남겨 뺀다.
function formatGenerationTime(text) {
  const seconds = Number(text);
  if (!text || Number.isNaN(seconds)) return text;
  return seconds < 0.01 ? null : `${Number(seconds.toFixed(2))}초`;
}

// NovelAI 형식이면 구역을 만들고 사용한 항목을 entries에서 뺀다.
function takeNovelAI(entries, exifSoftware) {
  const find = (key) => entries.find((entry) => entry.key === key);
  const commentEntry = entries.find(
    (entry) =>
      entry.key === 'Comment' && isNovelAIComment(parseObject(entry.text)),
  );
  const softwareEntry = find('Software');
  const software = softwareEntry?.text ?? exifSoftware ?? '';
  if (!commentEntry && !software.startsWith('NovelAI')) return null;

  const jsonEntry = commentEntry ?? find('Comment');
  const comment = parseObject(jsonEntry?.text);
  const description = find('Description');
  if (!comment && !description) return null;

  const sections = [];
  const addText = (title, value) => {
    if (value) sections.push(textSection(title, stringify(value)));
  };
  addText(
    'Prompt',
    comment?.prompt ||
      description?.text ||
      comment?.v4_prompt?.caption?.base_caption,
  );
  addText(
    'Negative prompt',
    comment?.uc || comment?.v4_negative_prompt?.caption?.base_caption,
  );
  captions(comment?.v4_prompt).forEach((value, i) =>
    addText(`Character ${i + 1} prompt`, value),
  );
  captions(comment?.v4_negative_prompt).forEach((value, i) =>
    addText(`Character ${i + 1} negative prompt`, value),
  );

  const source = find('Source');
  // 표시용 이미지에는 키의 공백이 '_'로 바뀌어 들어 있다.
  const time = find('Generation time') ?? find('Generation_time');
  const { width, height } = comment ?? {};
  const fields = [
    ['Steps', comment?.steps],
    ['Scale', comment?.scale],
    ['Sampler', comment?.sampler],
    ['Seed', comment?.seed],
    ['Size', width && height ? `${width} x ${height}` : null],
    ['Source', source?.text],
    ['Software', software],
    ['Generation time', formatGenerationTime(time?.text)],
  ]
    .filter(
      ([, value]) => value !== undefined && value !== null && value !== '',
    )
    .map(([label, value]) => ({ label, value: stringify(value) }));
  if (fields.length) sections.push({ type: 'fields', title: '설정', fields });

  const used = new Set([
    softwareEntry,
    comment && jsonEntry,
    description,
    source,
    time,
    // 모든 파일에 똑같이 들어가는 제목
    entries.find(
      (entry) => entry.key === 'Title' && /generated image/.test(entry.text),
    ),
  ]);
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    if (used.has(entries[i])) entries.splice(i, 1);
  }

  return sections;
}

function formatExposure(seconds) {
  return seconds < 1
    ? `1/${Math.round(1 / seconds)}초`
    : `${Number(seconds.toFixed(1))}초`;
}

const formatDate = (text) =>
  text?.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');

function cameraFields(tags, hasGps) {
  const {
    make,
    model,
    lensModel,
    dateTimeOriginal,
    dateTime,
    exposureTime,
    fNumber,
    iso,
    focalLength,
    software,
    artist,
    copyright,
    description,
  } = tags;
  const fields = [
    ['Make', make],
    ['Model', model],
    ['LensModel', lensModel],
    dateTimeOriginal
      ? ['DateTimeOriginal', formatDate(dateTimeOriginal)]
      : ['DateTime', formatDate(dateTime)],
    ['ExposureTime', exposureTime && formatExposure(exposureTime)],
    ['FNumber', fNumber && `f/${Number(fNumber.toFixed(1))}`],
    ['ISO', iso && String(iso)],
    ['FocalLength', focalLength && `${Number(focalLength.toFixed(1))} mm`],
    ['Software', software],
    ['Artist', artist],
    ['Copyright', copyright],
    ['ImageDescription', description],
  ]
    .filter(([, value]) => value)
    .map(([label, value]) => ({ label, value }));
  if (hasGps) fields.push(GPS_FIELD);

  return fields;
}

/**
 * 이미지에서 읽은 항목의 이름은 옮기지 않고 원문이나 영어로 둔다.
 * @param {{key: string, text: string}[]} texts 컨테이너의 텍스트 항목
 * @param {{tags: object, userComments: string[], hasGps: boolean}} exif
 * @returns {{sections: object[], hasAi: boolean}} hasAi는 AI 생성 구역이 있는지
 */
export default function buildSections(texts, exif) {
  const tags = { ...exif.tags };
  let { hasGps } = exif;
  const collected = [];

  // JPEG 주석(COM)은 합쳐 저장한 JSON일 수 있다.
  texts.forEach(({ key, text }) => {
    if (key === 'COM') collected.push(...expand('JPEG comment', text));
    else collected.push({ key, text });
  });
  exif.userComments.forEach((comment) => {
    collected.push(...expand('UserComment', comment));
  });

  // EXIF 문자열 태그에 담긴 AI 정보는 촬영 정보에서 뺀다.
  Object.entries(exif.tags).forEach(([name, value]) => {
    if (typeof value !== 'string') return;
    const prefix = PREFIXED_JSON.exec(value);
    if (prefix) {
      collected.push({
        key: prefix[1].toLowerCase(),
        text: value.slice(prefix[0].length),
      });
      delete tags[name];
    } else if (
      name === 'description' &&
      (isBundle(parseObject(value)) || value.includes('Steps: '))
    ) {
      collected.push(...expand('Description', value));
      delete tags[name];
    }
  });

  // 같은 내용은 한 번만 다룬다. 위치 좌표가 담길 수 있는 항목은 버린다.
  const seen = new Set();
  const entries = collected.filter(({ key, text }) => {
    if (!text.trim()) return false;
    if (/gps/i.test(key) || (key === 'XMP' && XMP_GPS.test(text))) {
      hasGps = true;
      return false;
    }
    // ImageMagick이 EXIF 등을 16진수로 옮긴 것
    if (key.startsWith('Raw profile type')) return false;
    const id = `${key}\0${text}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  const novelAI = takeNovelAI(entries, tags.software);
  if (novelAI) {
    // NovelAI 구역에 이미 있는 값은 촬영 정보에 중복하지 않는다.
    if (tags.software?.startsWith('NovelAI')) delete tags.software;
    if (novelAI.some((section) => section.text === tags.description)) {
      delete tags.description;
    }
  }

  const comfy = [];
  const a1111 = [];
  const others = [];
  const parameters = new Set();
  entries.forEach(({ key, text }) => {
    if ((key === 'prompt' || key === 'workflow') && parseObject(text)) {
      const title = `ComfyUI ${key}`;
      const nodes = key === 'prompt' ? parseNodes(text) : [];
      comfy.push(
        nodes.length
          ? { type: 'nodes', title, text, nodes }
          : { type: 'copy', title, text },
      );
      return;
    }
    if (key !== 'XMP' && (key === 'parameters' || text.includes('Steps: '))) {
      if (parameters.has(text)) return;
      parameters.add(text);
      const sections = parseA1111(text);
      if (sections) {
        a1111.push(...sections);
        return;
      }
    }
    others.push(textSection(key, text));
  });

  // 저장된 순서와 상관없이 prompt, workflow 순으로 보인다.
  comfy.sort((a, b) => a.title.localeCompare(b.title));

  const fields = cameraFields(tags, hasGps);
  const camera = fields.length
    ? [{ type: 'fields', title: '촬영 정보', fields }]
    : [];

  const ai = [...(novelAI ?? []), ...a1111, ...comfy];

  return { sections: [...ai, ...camera, ...others], hasAi: ai.length > 0 };
}
