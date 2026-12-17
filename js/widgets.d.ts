export type DensityMode = 'medium' | 'compact';

export function initTabs(root?: ParentNode): void;
export function openDialog(target: string | HTMLDialogElement | null): HTMLDialogElement | null;
export function closeDialog(target: string | HTMLDialogElement | null, returnValue?: string): HTMLDialogElement | null;
export function initDialogs(root?: ParentNode): void;
export function initSortableTables(root?: ParentNode): void;
export function setDensity(density: DensityMode, target?: HTMLElement): void;
export function initDensityToggles(root?: ParentNode, target?: HTMLElement): void;
export function initWidgets(root?: ParentNode): void;
