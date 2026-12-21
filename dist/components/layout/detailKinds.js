import { rmaUi } from '../../rmaUi';
// WHY: the table is the app's (configureRmaUi `detailKinds`): one key per detail page, each with its
// row in the app's naming-actions-and-pages kind-line table. A kind the app left out shows its key.
export function detailKindInfo(kind) {
    return rmaUi().detailKinds[kind] ?? { label: kind, icon: 'file' };
}
