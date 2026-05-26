import {
  DiffLineType,
  getSyntaxDiffTemplate,
  getSyntaxLineTemplate,
  getPlainDiffTemplate,
  getPlainLineTemplate,
} from "@git-diff-view/core";
import { diffFontSizeName } from "@git-diff-view/utils";
import { NewLineSymbol } from "../compat";
import van from "vanjs-core";

import { DiffNoNewLine } from "./DiffNoNewLine";

import type { File, DiffFile, DiffLine } from "@git-diff-view/core";

const { div, span } = van.tags;

const createNoNewLineSymbol = (enableWrap?: boolean) => {
  return span(
    {
      "data-no-newline-at-end-of-file-symbol": "",
      class: enableWrap ? "block !text-red-500" : "inline-block align-middle !text-red-500",
      style: `width: var(${diffFontSizeName}); height: var(${diffFontSizeName})`,
    },
    DiffNoNewLine()
  );
};

const createTemplateSpan = (template: string) => {
  const el = span({ "data-template": "" });
  el.innerHTML = template;
  return el;
};

const createNodeListSpan = (nodeList: NonNullable<File["syntaxFile"][number]["nodeList"]>) => {
  return span(
    { class: "diff-line-syntax-raw" },
    ...nodeList.map(({ node, wrapper }) =>
      span(
        {
          "data-start": String(node.startIndex),
          "data-end": String(node.endIndex),
          ...(wrapper?.properties?.className ? { class: wrapper.properties.className.join(" ") } : {}),
          ...(wrapper?.properties?.style ? { style: wrapper.properties.style } : {}),
        },
        node.value
      )
    )
  );
};

const DiffString = (props: {
  rawLine: string;
  diffLine?: DiffLine;
  operator?: "add" | "del";
  plainLine?: File["plainFile"][number];
  enableWrap?: boolean;
}) => {
  // Initialize templates eagerly (equivalent to Solid createMemo side-effect)
  if (
    props.operator &&
    props.diffLine &&
    !props.diffLine?.plainTemplate &&
    typeof getPlainDiffTemplate === "function"
  ) {
    getPlainDiffTemplate({ diffLine: props.diffLine, rawLine: props.rawLine, operator: props.operator });
  }

  if (props.plainLine && !props.plainLine.template) {
    props.plainLine.template = getPlainLineTemplate(props.plainLine.value);
  }

  const newLineSymbol = props.diffLine?.changes?.newLineSymbol;

  if (props.diffLine?.changes?.hasLineChange) {
    // Has character-level changes
    if (props.diffLine?.plainTemplate) {
      return span(
        { class: "diff-line-content-raw" },
        createTemplateSpan(props.diffLine.plainTemplate),
        ...(newLineSymbol === NewLineSymbol.NEWLINE ? [createNoNewLineSymbol(props.enableWrap)] : [])
      );
    }
    // Fallback: raw line text
    return span({ class: "diff-line-content-raw" }, props.rawLine);
  }

  // No character-level changes
  if (props.plainLine?.template) {
    return span({ class: "diff-line-content-raw" }, createTemplateSpan(props.plainLine.template));
  }

  // Fallback: raw line text
  return span({ class: "diff-line-content-raw" }, props.rawLine);
};

const DiffSyntax = (props: {
  rawLine: string;
  diffFile: DiffFile;
  diffLine?: DiffLine;
  syntaxLine?: File["syntaxFile"][number];
  operator?: "add" | "del";
  enableWrap?: boolean;
}) => {
  // Initialize templates eagerly
  if (
    props.diffLine &&
    props.syntaxLine &&
    props.operator &&
    !props.diffLine?.syntaxTemplate &&
    typeof getSyntaxDiffTemplate === "function"
  ) {
    getSyntaxDiffTemplate({
      diffFile: props.diffFile,
      diffLine: props.diffLine,
      syntaxLine: props.syntaxLine,
      operator: props.operator,
    });
  }

  if (props.syntaxLine && !props.syntaxLine?.template) {
    props.syntaxLine.template = getSyntaxLineTemplate(props.syntaxLine);
  }

  // If no syntax line data, fall back to DiffString
  if (!props.syntaxLine) {
    return DiffString({
      rawLine: props.rawLine,
      diffLine: props.diffLine,
      operator: props.operator,
      enableWrap: props.enableWrap,
    });
  }

  const newLineSymbol = props.diffLine?.changes?.newLineSymbol;

  if (props.diffLine?.changes?.hasLineChange) {
    // Has character-level changes
    if (props.diffLine?.syntaxTemplate) {
      return span(
        { class: "diff-line-syntax-raw" },
        createTemplateSpan(props.diffLine.syntaxTemplate),
        ...(newLineSymbol === NewLineSymbol.NEWLINE ? [createNoNewLineSymbol(props.enableWrap)] : [])
      );
    }
    // Fallback: render node list without change highlighting
    return createNodeListSpan(props.syntaxLine?.nodeList || []);
  }

  // No character-level changes
  if (props.syntaxLine?.template) {
    return span({ class: "diff-line-syntax-raw" }, createTemplateSpan(props.syntaxLine.template));
  }

  // Fallback: render node list
  return createNodeListSpan(props.syntaxLine?.nodeList || []);
};

export const DiffContent = (props: {
  rawLine: string;
  plainLine?: File["plainFile"][number];
  syntaxLine?: File["syntaxFile"][number];
  diffLine?: DiffLine;
  diffFile: DiffFile;
  enableWrap: boolean;
  enableHighlight: boolean;
}) => {
  const isAdded = props.diffLine?.type === DiffLineType.Add;
  const isDelete = props.diffLine?.type === DiffLineType.Delete;
  const isMaxLineLengthToIgnoreSyntax = props.syntaxLine?.nodeList ? props.syntaxLine.nodeList.length > 150 : false;

  const contentChild =
    props.enableHighlight && props.syntaxLine && !isMaxLineLengthToIgnoreSyntax
      ? DiffSyntax({
          operator: isAdded ? "add" : isDelete ? "del" : undefined,
          rawLine: props.rawLine,
          diffFile: props.diffFile,
          diffLine: props.diffLine,
          syntaxLine: props.syntaxLine,
          enableWrap: props.enableWrap,
        })
      : DiffString({
          operator: isAdded ? "add" : isDelete ? "del" : undefined,
          rawLine: props.rawLine,
          diffLine: props.diffLine,
          plainLine: props.plainLine,
          enableWrap: props.enableWrap,
        });

  return div(
    {
      class: "diff-line-content-item pl-[2.0em]",
      style: `white-space: ${props.enableWrap ? "pre-wrap" : "pre"}; word-break: ${props.enableWrap ? "break-all" : "initial"}`,
    },
    span(
      {
        ...(isAdded ? { "data-operator": "+" } : isDelete ? { "data-operator": "-" } : {}),
        class: "diff-line-content-operator ml-[-1.5em] inline-block w-[1.5em] select-none indent-[0.2em]",
      },
      isAdded ? "+" : isDelete ? "-" : " "
    ),
    contentChild
  );
};
