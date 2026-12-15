/**
 * Samples per pixel in every target the world's scenery is drawn into: the main scene target, the water's mirror
 * and the picture a sight's glass reflects. They share one number on purpose. Chrome and Safari draw WebGL on Apple
 * devices through Metal, which needs a separate pipeline for each shader on each kind of target, and keeps only so
 * many (docs/PIPELINE-BUDGET.md). Targets of the same kind share them.
 */
export const SCENE_SAMPLES = 4;
