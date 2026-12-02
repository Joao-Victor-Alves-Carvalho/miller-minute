import type { LearningModule } from '../data/modules';

/** Ícone do módulo (public/modules/<id>.svg). Todo módulo novo precisa do seu SVG. */
export function ModuleIcon({ module, size }: { module: LearningModule; size: number }) {
  return <img className="module-icon" src={`./modules/${module.id}.svg`} alt="" width={size} height={size} />;
}
