import van from "vanjs-core";

export const useTextWidth = (args: {
  text: () => string;
  font: () => { fontSize: string; fontFamily: string };
}) => {
  const width = van.state(0);

  van.derive(() => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (context) {
      const f = args.font();
      context.font = `${f.fontSize} ${f.fontFamily}`;
      width.val = context.measureText(args.text()).width;
    } else {
      width.val = 0;
    }
  });

  return width;
};
