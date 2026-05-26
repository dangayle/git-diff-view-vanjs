import van from "vanjs-core";

import { DiffSplitViewNormal } from "./DiffSplitViewNormal";
import { DiffSplitViewWrap } from "./DiffSplitViewWrap";

import type { DiffContext } from "./types";

export const DiffSplitView = (ctx: DiffContext) => {
  const { div } = van.tags;
  return div(
    () => (ctx.config.store.enableWrap ? DiffSplitViewWrap(ctx) : DiffSplitViewNormal(ctx))
  );
};
