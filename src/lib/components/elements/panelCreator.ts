export interface PanelCreator {
  id: number | null | undefined;
  name: string;
}

export function creatorOf(v: { createdBy?: string | null; createdById?: number | null }): PanelCreator | null {
  return v.createdBy ? { id: v.createdById, name: v.createdBy } : null;
}
