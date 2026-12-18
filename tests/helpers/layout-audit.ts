import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Page } from "playwright";

export type LayoutViolationKind =
  | "overflow-parent"
  | "horizontal-scroll"
  | "control-text-overflow"
  | "header-overflow";

export interface RectSnapshot {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface LayoutViolation {
  id: string;
  scope: string;
  kind: LayoutViolationKind;
  selector: string;
  parentSelector?: string;
  text: string;
  overflowRightPx: number;
  overflowLeftPx: number;
  scrollDeltaPx?: number;
  rect: RectSnapshot;
  parentRect?: RectSnapshot;
  detail: string;
}

export interface LayoutAuditOptions {
  scopes?: string[];
  tolerancePx?: number;
  annotate?: boolean;
}

export interface LayoutAuditResult {
  violations: LayoutViolation[];
  checkedElements: number;
  scopesFound: string[];
}

export interface AuditScenarioReport {
  scenario: string;
  locale: string;
  templateId: string;
  viewport: { width: number; height: number };
  activeSection?: string;
  panel?: string;
  checkedElements: number;
  violations: LayoutViolation[];
  screenshotPath?: string;
}

const DEFAULT_SCOPES = ["#resume-preview", "aside", "header"];
const DEFAULT_TOLERANCE_PX = 2;

export async function clearAuditAnnotations(page: Page): Promise<void> {
  await page.evaluate(`(() => {
    for (const badge of document.querySelectorAll("[data-layout-audit-badge]")) {
      badge.remove();
    }
    for (const el of document.querySelectorAll("[data-layout-audit-marked]")) {
      el.style.outline = el.dataset.layoutAuditPrevOutline || "";
      el.style.outlineOffset = el.dataset.layoutAuditPrevOutlineOffset || "";
      delete el.dataset.layoutAuditMarked;
      delete el.dataset.layoutAuditPrevOutline;
      delete el.dataset.layoutAuditPrevOutlineOffset;
    }
  })()`);
}

export async function runDomLayoutAudit(
  page: Page,
  options: LayoutAuditOptions = {}
): Promise<LayoutAuditResult> {
  const scopes = options.scopes?.length ? options.scopes : DEFAULT_SCOPES;
  const tolerancePx = options.tolerancePx ?? DEFAULT_TOLERANCE_PX;
  const annotate = Boolean(options.annotate);
  const payload = JSON.stringify({ scopes, tolerancePx, annotate });

  // Evaluate as a raw JS string so tsx/esbuild never injects __name(...) helpers into browser code.
  return page.evaluate(`((params) => {
      const targetScopes = params.scopes;
      const tol = params.tolerancePx;
      const shouldAnnotate = params.annotate;

      for (const badge of document.querySelectorAll("[data-layout-audit-badge]")) {
        badge.remove();
      }
      for (const el of document.querySelectorAll("[data-layout-audit-marked]")) {
        el.style.outline = el.dataset.layoutAuditPrevOutline || "";
        el.style.outlineOffset = el.dataset.layoutAuditPrevOutlineOffset || "";
        delete el.dataset.layoutAuditMarked;
        delete el.dataset.layoutAuditPrevOutline;
        delete el.dataset.layoutAuditPrevOutlineOffset;
      }

      function describeElement(el) {
        const tag = el.tagName.toLowerCase();
        const id = el.id ? "#" + el.id : "";
        const sectionId = el.getAttribute("data-resume-section-id");
        const sectionAttr = sectionId ? '[data-resume-section-id="' + sectionId + '"]' : "";
        const classes = Array.from(el.classList)
          .filter((c) => c && !c.includes(":") && c.length <= 28)
          .slice(0, 3)
          .map((c) => "." + c)
          .join("");
        return tag + id + sectionAttr + classes;
      }

      function roundRect(r) {
        return {
          left: Math.round(r.left * 10) / 10,
          top: Math.round(r.top * 10) / 10,
          right: Math.round(r.right * 10) / 10,
          bottom: Math.round(r.bottom * 10) / 10,
          width: Math.round(r.width * 10) / 10,
          height: Math.round(r.height * 10) / 10,
        };
      }

      function isHiddenOrIgnored(el) {
        if (el.closest("[data-layout-audit-ignore]")) return true;
        if (el.hasAttribute("data-layout-audit-badge")) return true;
        if (el instanceof SVGElement && el.tagName.toLowerCase() !== "svg") return true;
        const style = getComputedStyle(el);
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          style.opacity === "0"
        ) {
          return true;
        }
        if (
          style.clip === "rect(0px, 0px, 0px, 0px)" ||
          style.clipPath === "inset(50%)"
        ) {
          return true;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width <= 1.5 || rect.height <= 1.5) return true;
        return false;
      }

      function isIntentionalHorizontalScroller(el) {
        if (
          el.hasAttribute("data-radix-scroll-area-viewport") &&
          (el.closest(".whitespace-nowrap") ||
            (el.parentElement && el.parentElement.querySelector('[data-orientation="horizontal"]')))
        ) {
          return true;
        }
        const style = getComputedStyle(el);
        const overflowX = style.overflowX;
        if (overflowX !== "auto" && overflowX !== "scroll") return false;
        if (el.parentElement && el.parentElement.tagName === "ASIDE") return false;
        return true;
      }

      const violations = [];
      const seenKeys = new Set();
      const markedElements = [];
      let checkedElements = 0;
      const scopesFound = [];

      function addViolation(targetEl, entry, badgeText) {
        const key = entry.scope + "|" + entry.kind + "|" + entry.selector + "|" + (entry.parentSelector || "");
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        const id = "V" + (violations.length + 1);
        violations.push(Object.assign({ id }, entry));
        if (shouldAnnotate && targetEl) {
          markedElements.push({ el: targetEl, id, badgeText });
        }
      }

      for (const scopeSelector of targetScopes) {
        const scopeRoot = document.querySelector(scopeSelector);
        if (!scopeRoot || isHiddenOrIgnored(scopeRoot)) continue;
        scopesFound.push(scopeSelector);

        if (scopeSelector === "main") {
          const docDelta = document.documentElement.scrollWidth - window.innerWidth;
          if (docDelta > tol) {
            const docRect = document.documentElement.getBoundingClientRect();
            addViolation(
              document.documentElement,
              {
                scope: scopeSelector,
                kind: "horizontal-scroll",
                selector: "html",
                text: "",
                overflowRightPx: Math.round(docDelta),
                overflowLeftPx: 0,
                scrollDeltaPx: Math.round(docDelta),
                rect: roundRect(docRect),
                detail: "document.documentElement.scrollWidth (" + document.documentElement.scrollWidth + ") exceeds window.innerWidth (" + window.innerWidth + ") by " + Math.round(docDelta) + "px",
              },
              "doc +" + Math.round(docDelta) + "px"
            );
          }
        }

        if (scopeSelector === '[role="dialog"]') {
          const dRect = scopeRoot.getBoundingClientRect();
          const vpOverRight = dRect.right - window.innerWidth;
          const vpOverLeft = -dRect.left;
          if (vpOverRight > tol || vpOverLeft > tol) {
            addViolation(
              scopeRoot,
              {
                scope: scopeSelector,
                kind: "header-overflow",
                selector: describeElement(scopeRoot),
                text: (scopeRoot.textContent || "").trim().slice(0, 60),
                overflowRightPx: Math.max(0, Math.round(vpOverRight)),
                overflowLeftPx: Math.max(0, Math.round(vpOverLeft)),
                rect: roundRect(dRect),
                detail: "dialog exceeds viewport bounds (right=" + Math.round(vpOverRight) + "px, left=" + Math.round(vpOverLeft) + "px)",
              },
              "vp +" + Math.round(Math.max(vpOverRight, vpOverLeft)) + "px"
            );
          }
        }

        const scrollCandidates = [];
        if (scopeSelector === "aside") {
          const panelBody = scopeRoot.querySelector(":scope > div.overflow-auto");
          if (panelBody) scrollCandidates.push(panelBody);
        } else if (scopeSelector === "#resume-preview") {
          scrollCandidates.push(scopeRoot);
        } else if (scopeSelector === '[role="dialog"]') {
          scrollCandidates.push(scopeRoot);
          for (const sub of scopeRoot.querySelectorAll(":scope > div.overflow-y-auto, :scope > div.overflow-auto")) {
            scrollCandidates.push(sub);
          }
        }

        for (const scroller of scrollCandidates) {
          if (isHiddenOrIgnored(scroller)) continue;
          const scrollDelta = scroller.scrollWidth - scroller.clientWidth;
          if (scrollDelta > tol) {
            const sRect = scroller.getBoundingClientRect();
            addViolation(
              scroller,
              {
                scope: scopeSelector,
                kind: "horizontal-scroll",
                selector: describeElement(scroller),
                text: (scroller.textContent || "").trim().slice(0, 60),
                overflowRightPx: Math.round(scrollDelta),
                overflowLeftPx: 0,
                scrollDeltaPx: Math.round(scrollDelta),
                rect: roundRect(sRect),
                detail: "scrollWidth (" + scroller.scrollWidth + ") exceeds clientWidth (" + scroller.clientWidth + ") by " + Math.round(scrollDelta) + "px",
              },
              "scroll +" + Math.round(scrollDelta) + "px"
            );
          }
        }

        const elements = Array.from(scopeRoot.querySelectorAll("*"));
        for (const el of elements) {
          if (isHiddenOrIgnored(el)) continue;
          checkedElements += 1;

          const style = getComputedStyle(el);
          const rect = el.getBoundingClientRect();

          if (
            (el.tagName === "BUTTON" ||
              el.tagName === "A" ||
              el.getAttribute("role") === "combobox") &&
            style.whiteSpace === "nowrap" &&
            style.textOverflow !== "ellipsis"
          ) {
            const delta = el.scrollWidth - el.clientWidth;
            if (delta > tol) {
              addViolation(
                el,
                {
                  scope: scopeSelector,
                  kind: "control-text-overflow",
                  selector: describeElement(el),
                  text: (el.innerText || el.textContent || "").trim().slice(0, 60),
                  overflowRightPx: Math.round(delta),
                  overflowLeftPx: 0,
                  scrollDeltaPx: Math.round(delta),
                  rect: roundRect(rect),
                  detail: "nowrap control text exceeds box width by " + Math.round(delta) + "px",
                },
                "text +" + Math.round(delta) + "px"
              );
            }
          }

          if (style.position === "fixed" || style.position === "absolute") {
            continue;
          }

          if (scopeSelector === "header") {
            const vpOverflowRight = rect.right - window.innerWidth;
            const vpOverflowLeft = -rect.left;
            if (vpOverflowRight > tol || vpOverflowLeft > tol) {
              addViolation(
                el,
                {
                  scope: scopeSelector,
                  kind: "header-overflow",
                  selector: describeElement(el),
                  text: (el.innerText || el.textContent || "").trim().slice(0, 60),
                  overflowRightPx: Math.max(0, Math.round(vpOverflowRight)),
                  overflowLeftPx: Math.max(0, Math.round(vpOverflowLeft)),
                  rect: roundRect(rect),
                  detail: "header element exceeds viewport bounds (right=" + Math.round(vpOverflowRight) + "px, left=" + Math.round(vpOverflowLeft) + "px)",
                },
                "vp +" + Math.round(Math.max(vpOverflowRight, vpOverflowLeft)) + "px"
              );
            }
          }

          let ancestor = el.parentElement;
          let checkedImmediate = false;
          while (ancestor) {
            if (isIntentionalHorizontalScroller(ancestor)) {
              break;
            }
            const aStyle = getComputedStyle(ancestor);
            const isBoundaryAncestor =
              ancestor === scopeRoot ||
              ancestor.hasAttribute("data-resume-section-id") ||
              (!checkedImmediate &&
                aStyle.display !== "inline" &&
                aStyle.display !== "contents");

            if (isBoundaryAncestor) {
              if (ancestor !== scopeRoot && !ancestor.hasAttribute("data-resume-section-id")) {
                checkedImmediate = true;
              }
              const aRect = ancestor.getBoundingClientRect();
              if (aRect.width > 1.5 && aRect.height > 1.5) {
                let overRight = rect.right - aRect.right;
                let overLeft = aRect.left - rect.left;
                if (
                  ancestor === el.parentElement &&
                  ancestor !== scopeRoot &&
                  !ancestor.hasAttribute("data-resume-section-id")
                ) {
                  const negLeft = Math.max(0, -(parseFloat(style.marginLeft) || 0));
                  const negRight = Math.max(0, -(parseFloat(style.marginRight) || 0));
                  overRight -= negRight;
                  overLeft -= negLeft;
                }
                if (overRight > tol || overLeft > tol) {
                  addViolation(
                    el,
                    {
                      scope: scopeSelector,
                      kind: "overflow-parent",
                      selector: describeElement(el),
                      parentSelector: describeElement(ancestor),
                      text: (el.innerText || el.textContent || "").trim().slice(0, 60),
                      overflowRightPx: Math.max(0, Math.round(overRight)),
                      overflowLeftPx: Math.max(0, Math.round(overLeft)),
                      rect: roundRect(rect),
                      parentRect: roundRect(aRect),
                      detail: "exceeds " + describeElement(ancestor) + " (right=" + Math.round(overRight) + "px, left=" + Math.round(overLeft) + "px)",
                    },
                    "+" + Math.round(Math.max(overRight, overLeft)) + "px"
                  );
                  break;
                }
              }
            }

            if (ancestor === scopeRoot) break;
            ancestor = ancestor.parentElement;
          }
        }
      }

      if (shouldAnnotate && markedElements.length > 0) {
        for (const item of markedElements) {
          const el = item.el;
          if (!el.dataset.layoutAuditMarked) {
            el.dataset.layoutAuditPrevOutline = el.style.outline;
            el.dataset.layoutAuditPrevOutlineOffset = el.style.outlineOffset;
            el.dataset.layoutAuditMarked = "true";
            el.style.outline = "2px solid #ef4444";
            el.style.outlineOffset = "-1px";
          }
          const rect = el.getBoundingClientRect();
          const badge = document.createElement("div");
          badge.setAttribute("data-layout-audit-badge", "true");
          badge.textContent = item.id + " " + item.badgeText;
          badge.style.position = "fixed";
          badge.style.left = Math.max(4, Math.min(window.innerWidth - 110, rect.left)) + "px";
          badge.style.top = Math.max(4, rect.top - 18) + "px";
          badge.style.zIndex = "2147483647";
          badge.style.background = "#ef4444";
          badge.style.color = "#ffffff";
          badge.style.fontSize = "10px";
          badge.style.fontWeight = "700";
          badge.style.lineHeight = "1.2";
          badge.style.padding = "2px 5px";
          badge.style.borderRadius = "4px";
          badge.style.pointerEvents = "none";
          badge.style.boxShadow = "0 1px 4px rgba(0,0,0,0.35)";
          document.body.appendChild(badge);
        }
      }

      return {
        violations,
        checkedElements,
        scopesFound,
      };
    })(${payload})`) as Promise<LayoutAuditResult>;
}

export async function annotateViolationsOnPage(
  page: Page,
  options: LayoutAuditOptions = {}
): Promise<LayoutAuditResult> {
  return runDomLayoutAudit(page, { ...options, annotate: true });
}

export async function writeAuditReports(
  outputDir: string,
  reports: AuditScenarioReport[]
): Promise<{ jsonPath: string; mdPath: string }> {
  await mkdir(outputDir, { recursive: true });
  const jsonPath = path.join(outputDir, "report.json");
  const mdPath = path.join(outputDir, "report.md");

  const totalScenarios = reports.length;
  const failedScenarios = reports.filter((r) => r.violations.length > 0);
  const totalViolations = reports.reduce((sum, r) => sum + r.violations.length, 0);

  const summary = {
    generatedAt: new Date().toISOString(),
    totalScenarios,
    failedScenarios: failedScenarios.length,
    totalViolations,
    reports,
  };

  await writeFile(jsonPath, JSON.stringify(summary, null, 2), "utf8");

  const lines: string[] = [
    "# Layout Audit Report",
    "",
    `- Generated: ${summary.generatedAt}`,
    `- Scenarios checked: ${totalScenarios}`,
    `- Scenarios with violations: ${failedScenarios.length}`,
    `- Total violations: ${totalViolations}`,
    "",
  ];

  if (failedScenarios.length === 0) {
    lines.push("All audited scenarios passed with 0 layout violations.");
  } else {
    lines.push("## Violations", "");
    for (const report of failedScenarios) {
      lines.push(
        `### ${report.scenario} (${report.locale} / ${report.templateId} / ${report.viewport.width}x${report.viewport.height})`
      );
      if (report.screenshotPath) {
        lines.push(`- Screenshot: \`${report.screenshotPath}\``);
      }
      for (const v of report.violations) {
        lines.push(
          `- **${v.id}** [${v.scope} / ${v.kind}] \`${v.selector}\`${v.parentSelector ? ` inside \`${v.parentSelector}\`` : ""}: ${v.detail}${v.text ? ` (text: "${v.text}")` : ""}`
        );
      }
      lines.push("");
    }
  }

  await writeFile(mdPath, lines.join("\n"), "utf8");
  return { jsonPath, mdPath };
}
