import van from "vanjs-core";
import { getElementRoot } from "../compat";

export type ObserveElement = HTMLElement & {
  __observeCallback?: Set<() => void>;
  __observeInstance?: ResizeObserver;
};

// Unlike Solid's hook which reads from context, this takes explicit params
// Returns a reactive van.state<number> for the observed width
export const useDomWidth = (args: {
  id: () => string;
  dom: () => HTMLElement | undefined;
  mounted: () => boolean;
  selector: () => string;
  enable: () => boolean;
}) => {
  const width = van.state(0);
  let currentCleanup: (() => void) | null = null;

  van.derive(() => {
    // Clean up previous observer
    if (currentCleanup) {
      currentCleanup();
      currentCleanup = null;
    }

    if (!args.mounted() || !args.enable()) return;

    const rootDocument = getElementRoot(args.dom());
    const container = rootDocument.querySelector(`#diff-root${args.id()}`);
    const wrapper = container?.querySelector(args.selector());

    if (!wrapper) return;

    const typedWrapper = wrapper as ObserveElement;

    const cb = () => {
      const rect = wrapper?.getBoundingClientRect();
      width.val = rect?.width ?? 0;
    };

    cb();

    const cleanCb = () => {
      typedWrapper?.__observeCallback?.delete(cb);
      if (typedWrapper?.__observeCallback?.size === 0) {
        typedWrapper.__observeInstance?.disconnect();
        typedWrapper.removeAttribute("data-observe");
        delete typedWrapper.__observeCallback;
        delete typedWrapper.__observeInstance;
      }
    };

    if (typedWrapper.__observeCallback) {
      typedWrapper.__observeCallback.add(cb);
      currentCleanup = cleanCb;
      return;
    }

    typedWrapper.__observeCallback = new Set();
    typedWrapper.__observeCallback.add(cb);

    const observer = new ResizeObserver(() => typedWrapper?.__observeCallback?.forEach?.((cb) => cb()));
    typedWrapper.__observeInstance = observer;
    observer.observe(typedWrapper);
    typedWrapper.setAttribute("data-observe", "height");

    currentCleanup = cleanCb;
  });

  return width;
};
