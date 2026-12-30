const declarations = import.meta.glob(
  ['/src/feature/*/*/ShortKey.jsx', '!/src/feature/_*/**'],
  { eager: true, import: 'default' },
);
const groupInfos = import.meta.glob(
  ['/src/feature/*/group.jsx', '!/src/feature/_*/**'],
  { eager: true, import: 'default' },
);

// 그룹 이름과 다르게 보여줄 제목
const SECTION_TITLES = { Site: '탐색' };

const sectionMap = new Map();
Object.entries(declarations).forEach(([path, { id, actions }]) => {
  const group = groupInfos[path.replace(/[^/]+\/ShortKey\.jsx$/, 'group.jsx')];
  if (!sectionMap.has(group)) {
    sectionMap.set(group, {
      id: group.id,
      title: SECTION_TITLES[group.id] ?? group.label,
      actions: [],
    });
  }
  sectionMap
    .get(group)
    .actions.push(
      ...actions.map((item) => ({ ...item, action: `${id}/${item.action}` })),
    );
});

export const sectionList = [...sectionMap]
  .sort(([a], [b]) => a.order - b.order)
  .map(([, section]) => section);

export const actionList = sectionList.flatMap(({ actions }) => actions);
