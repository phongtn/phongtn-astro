import type { Element, Root } from "hast";
import { visit } from "unist-util-visit";

/**
 * Wraps Markdown <table> elements in a horizontally scrollable container
 * so wide comparison tables never overflow narrow mobile viewports (375px/390px).
 */
export function rehypeTableWrapper() {
	return (tree: Root) => {
		visit(tree, "element", (node, index, parent) => {
			if (
				node.tagName !== "table" ||
				!parent ||
				typeof index !== "number" ||
				(parent.type === "element" &&
					Array.isArray(parent.properties?.className) &&
					parent.properties.className.includes("table-wrapper"))
			) {
				return;
			}

			const wrapper: Element = {
				type: "element",
				tagName: "div",
				properties: {
					className: ["table-wrapper"],
					tabIndex: 0,
					role: "region",
					"aria-label": "Scrollable data table",
				},
				children: [node],
			};

			parent.children[index] = wrapper;
		});
	};
}
