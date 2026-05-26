/**
 * Utilities that exist in @git-diff-view/utils workspace (0.1.5) but are
 * not yet published to npm. Vendored here for standalone compatibility.
 * Remove once @git-diff-view/utils publishes these exports.
 */

export enum DiffModeEnum {
  // github like
  SplitGitHub = 1,
  // gitlab like
  SplitGitLab = 2,
  Split = 1 | 2,
  Unified = 4,
}

export const expandLineNumberColorName = "--diff-expand-lineNumber-color--";

export enum NewLineSymbol {
  CRLF = 1,
  CR = 2,
  LF = 3,
  NEWLINE = 4,
  NORMAL = 5,
}

export const getElementRoot = (element?: HTMLElement): Document | ShadowRoot => {
  if (element) {
    const root = element.getRootNode();
    if (root instanceof ShadowRoot) {
      return root;
    }
    return element.ownerDocument;
  }
  return document;
};

export const getDiffIdFromElement = (element?: HTMLElement): string | null | undefined => {
  if (element) {
    if (typeof element.closest === "function") {
      const diffRoot = element.closest('[data-component="git-diff-view"]');
      const ele = diffRoot?.querySelector?.(".diff-view-wrapper");
      return ele?.getAttribute?.("id");
    } else {
      let el: HTMLElement | null = element;
      while (el) {
        if (el.getAttribute && el.getAttribute("data-component") === "git-diff-view") {
          const ele = el.querySelector(".diff-view-wrapper");
          return ele?.getAttribute("id");
        }
        el = el.parentElement;
      }
    }
  }
  return undefined;
};
