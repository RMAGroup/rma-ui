export function creatorOf(v) {
    return v.createdBy ? { id: v.createdById, name: v.createdBy } : null;
}
