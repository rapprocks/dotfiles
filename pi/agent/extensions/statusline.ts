/**
 * Status line footer (port of ~/.claude/statusline.sh).
 * [model] 📁 dir | 🌿 branch | ██████░░░░ 62% | ↑in ↓out $cost
 * Colors come from the active theme (success/warning/error/accent/dim).
 */

import type { AssistantMessage } from "@earendil-works/pi-ai";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { truncateToWidth, visibleWidth } from "@earendil-works/pi-tui";
import * as path from "node:path";

const fmt = (n: number) => (n < 1000 ? `${n}` : n < 1e6 ? `${(n / 1000).toFixed(1)}k` : `${(n / 1e6).toFixed(2)}M`);

export default function (pi: ExtensionAPI) {
	pi.on("session_start", async (_event, ctx) => {
		ctx.ui.setFooter((tui, theme, footerData) => {
			const unsub = footerData.onBranchChange(() => tui.requestRender());
			const color = (pct: number) => (pct >= 90 ? "error" : pct >= 70 ? "warning" : "success");

			return {
				dispose: unsub,
				invalidate() {},
				render(width: number): string[] {
					let input = 0,
						output = 0,
						cost = 0;
					for (const e of ctx.sessionManager.getBranch()) {
						if (e.type === "message" && e.message.role === "assistant") {
							const m = e.message as AssistantMessage;
							input += m.usage.input;
							output += m.usage.output;
							cost += m.usage.cost.total;
						}
					}

					const sep = theme.fg("dim", " | ");
					const parts: string[] = [];
					parts.push(theme.fg("accent", `[${ctx.model?.name ?? ctx.model?.id ?? "no-model"}]`) + ` 📁 ${path.basename(ctx.cwd)}`);

					const branch = footerData.getGitBranch();
					if (branch) parts.push(`🌿 ${branch}`);

					const usage = ctx.getContextUsage();
					const pct = Math.round(usage?.percent ?? 0);
					const filled = Math.max(0, Math.min(10, Math.floor(pct / 10)));
					const bar = "█".repeat(filled) + "░".repeat(10 - filled);
					const c = color(pct);
					parts.push(theme.fg(c, bar) + ` ${usage?.percent == null ? "?" : pct}%`);

					parts.push(theme.fg("dim", `↑${fmt(input)} ↓${fmt(output)} `) + theme.fg("accent", `$${cost.toFixed(3)}`));

					// Statuses set by other extensions via ctx.ui.setStatus()
					const extra = [...footerData.getExtensionStatuses().values()].join(" ");
					const line = parts.join(sep) + (extra ? sep + extra : "");
					return [truncateToWidth(line, width)];
				},
			};
		});
	});
}
