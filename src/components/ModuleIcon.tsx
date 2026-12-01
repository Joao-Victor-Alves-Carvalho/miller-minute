import type { LearningModule } from '../data/modules';

export function ModuleIcon({ module, size }: { module: LearningModule; size: number }) {
  if (!module.cases?.length) {
    return <img className="module-icon" src={`./modules/${module.id}.svg`} alt="" width={size} height={size} />;
  }

  return (
    <span className="module-icon module-emoji" aria-hidden="true" style={{
      width: size,
      height: size,
      background: `linear-gradient(145deg, ${module.colors.join(', ')})`,
    }}>
      {module.emoji}
    </span>
  );
}
