export type { TabItem, TabRouteConfig, TabsOrientation } from '../../navigation/tabs';
import { type TabItem, type TabRouteConfig, type TabsOrientation } from '../../navigation/tabs';
interface Props {
    storageId: string;
    tabs: TabItem[];
    activeTab?: TabItem | undefined;
    orientation?: TabsOrientation;
    collapsible?: boolean;
    isCollapsed?: boolean;
    routeBasePath?: string;
    tabRoutes?: TabRouteConfig;
    /** WHY: separate from `tabs`, so a caller whose counts change can pass a stable `tabs` array
     *  and the mount $effect (keyed on the `tabs` reference) does not re-run per count. */
    counts?: Record<string, number | null | undefined>;
    /** WHY: never persisted: only a user click writes the remembered tab, so following a deep link
     *  does not change what the plain page restores. */
    initialKey?: string;
    /** WHY: names what the tab column holds (Master Data), beside its collapse button, as vp-client's section menu does. */
    heading?: string;
}
declare const Tabs: import("svelte").Component<Props, {}, "activeTab" | "isCollapsed">;
type Tabs = ReturnType<typeof Tabs>;
export default Tabs;
