import type { Code, Root } from "mdast";
import { visit } from "unist-util-visit";

/**
 * Converts ```mermaid fenced code blocks into <div class="mermaid-diagram" data-mermaid="...">
 * before rehype-pretty-code runs, so diagrams are rendered as theme-aware SVGs on the client
 * without being syntax-highlighted as code blocks.
 */
export function remarkMermaid() {
	return (tree: Root) => {
		visit(tree, "code", (node: Code, index, parent) => {
			if (node.lang !== "mermaid" || !parent || typeof index !== "number") {
				return;
			}

			parent.children[index] = {
				type: "paragraph",
				data: {
					hName: "div",
					hProperties: {
						className: ["mermaid-diagram"],
						"data-mermaid": node.value,
						role: "img",
						"aria-label": "Mermaid diagram",
					},
					hChildren: [],
				},
				children: [],
			};
		});
	};
}
