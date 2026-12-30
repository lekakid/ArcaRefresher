import { ModuleLoadBoundary } from 'core/ModuleLoadBoundary';

const systemModules = import.meta.glob(['/src/system/*/index.jsx'], {
  eager: true,
  import: 'default',
});
const systemChildren = Object.values(systemModules).map(
  ({ Feature, info }) => ({
    Feature,
    moduleId: info.id,
  }),
);

function SystemWrapper() {
  return (
    <>
      {systemChildren.map(
        ({ Feature, moduleId }) =>
          Feature && (
            <ModuleLoadBoundary
              key={moduleId}
              moduleId={moduleId}
              text={`[${moduleId}] 핵심 기능에 오류가 발생해 해당 기능이 중단됐습니다.`}
            >
              <Feature />
            </ModuleLoadBoundary>
          ),
      )}
    </>
  );
}

export default SystemWrapper;
