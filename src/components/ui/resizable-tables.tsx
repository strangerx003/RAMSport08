"use client";

import { useEffect } from "react";

const MIN_COLUMN_WIDTH = 28;
const MAX_COLUMN_WIDTH = 420;
const MIN_ROW_HEIGHT = 24;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function enhanceTable(table: HTMLTableElement) {
  if (table.closest("[data-no-table-resize]")) return;
  table.dataset.resizableTable = "true";
  table.classList.add("resizable-table");
  const headings = Array.from(table.tHead?.rows[0]?.cells ?? []);
  if (!headings.length) return;

  let columns = table.querySelector(":scope > colgroup");
  if (!columns) {
    columns = document.createElement("colgroup");
    for (let index = 0; index < headings.length; index += 1) columns.append(document.createElement("col"));
    table.insertBefore(columns, table.firstChild);
  }
  const columnElements = Array.from(columns.children) as HTMLTableColElement[];

  headings.forEach((heading, index) => {
    // Tables that own their resize behaviour (Data Register, FMECA, Weibull)
    // already render a handle; adding a second one makes the two fight over
    // the column width. Filler columns opt out with data-no-resize so they
    // keep absorbing spare space instead of being locked to a pixel width.
    if (heading.hasAttribute("data-no-resize")) return;
    if (heading.querySelector(":scope > .table-column-resizer") || heading.querySelector(":scope > .col-resizer") || heading.querySelector(":scope > .fmeca-column-resizer") || heading.querySelector(":scope > .weibull-column-resizer")) return;
    const column = columnElements[index];
    if (!column) return;
    const initialWidth = clamp(Math.round(heading.getBoundingClientRect().width), MIN_COLUMN_WIDTH, MAX_COLUMN_WIDTH);
    if (!column.style.width) column.style.width = `${initialWidth}px`;
    const handle = document.createElement("span");
    handle.className = "table-column-resizer";
    handle.setAttribute("role", "separator");
    handle.setAttribute("aria-orientation", "vertical");
    handle.setAttribute("aria-label", `Resize ${heading.textContent?.trim() || `column ${index + 1}`}`);
    handle.setAttribute("aria-valuemin", String(MIN_COLUMN_WIDTH));
    handle.setAttribute("aria-valuemax", String(MAX_COLUMN_WIDTH));
    handle.setAttribute("aria-valuenow", String(initialWidth));
    handle.tabIndex = 0;
    handle.title = "Drag to resize this column · double-click to fit content";
    const setWidth = (width: number) => {
      const next = clamp(width, MIN_COLUMN_WIDTH, MAX_COLUMN_WIDTH);
      column.style.width = `${next}px`;
      handle.setAttribute("aria-valuenow", String(Math.round(next)));
    };
    const fitContent = () => {
      column.style.width = "1px";
      requestAnimationFrame(() => {
        const widest = Math.max(...Array.from(table.rows).map(row => row.cells[index]?.scrollWidth ?? 0));
        setWidth(widest + 18);
      });
    };
    handle.addEventListener("pointerdown", event => {
      event.preventDefault();
      const startX = event.clientX;
      const startWidth = column.getBoundingClientRect().width || initialWidth;
      handle.setPointerCapture(event.pointerId);
      const move = (pointer: PointerEvent) => { setWidth(startWidth + pointer.clientX - startX); };
      const end = () => {
        handle.removeEventListener("pointermove", move);
        handle.removeEventListener("pointerup", end);
        handle.removeEventListener("pointercancel", end);
      };
      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", end);
      handle.addEventListener("pointercancel", end);
    });
    handle.addEventListener("dblclick", fitContent);
    handle.addEventListener("keydown", event => {
      if (event.key === "Enter") { event.preventDefault(); fitContent(); return; }
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      setWidth((column.getBoundingClientRect().width || initialWidth) + (event.key === "ArrowRight" ? 8 : -8));
    });
    heading.append(handle);
  });

  // A trailing filler column (one without an explicit width) absorbs spare
  // space. Tables without one keep a fixed minimum width, so Chrome spreads a
  // compressed column across every neighbour to keep the table full. Dropping
  // that minimum lets the table shrink like an Excel sheet instead.
  // `fit-content` (not `max-content`) is important: max-content lets long,
  // nowrap cell text impose a min width and the column then refuses to shrink.
  const hasMeasuredWidth = headings.some(heading => heading.getBoundingClientRect().width > 0);
  if (hasMeasuredWidth) {
    const hasFiller = columnElements.some(column => !column.style.width);
    table.style.width = "fit-content";
    if (!hasFiller) table.style.minWidth = "0";
  }

  Array.from(table.tBodies).forEach(body => Array.from(body.rows).forEach(row => {
    if (row.querySelector(":scope > * > .table-row-resizer")) return;
    const cell = row.cells[row.cells.length - 1];
    if (!cell) return;
    const handle = document.createElement("span");
    handle.className = "table-row-resizer";
    handle.setAttribute("role", "separator");
    handle.setAttribute("aria-orientation", "horizontal");
    handle.setAttribute("aria-label", "Resize row height");
    handle.setAttribute("aria-valuemin", String(MIN_ROW_HEIGHT));
    handle.setAttribute("aria-valuenow", String(Math.round(row.getBoundingClientRect().height)));
    handle.tabIndex = 0;
    handle.title = "Drag to resize this row · double-click to reset";
    const setHeight = (height: number) => {
      const next = Math.max(MIN_ROW_HEIGHT, height);
      row.style.height = `${next}px`;
      Array.from(row.cells).forEach(cell => { cell.style.height = `${next}px`; });
      handle.setAttribute("aria-valuenow", String(Math.round(next)));
    };
    handle.addEventListener("pointerdown", event => {
      event.preventDefault();
      const startY = event.clientY;
      const startHeight = row.getBoundingClientRect().height;
      handle.setPointerCapture(event.pointerId);
      const move = (pointer: PointerEvent) => { setHeight(startHeight + pointer.clientY - startY); };
      const end = () => {
        handle.removeEventListener("pointermove", move);
        handle.removeEventListener("pointerup", end);
        handle.removeEventListener("pointercancel", end);
      };
      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", end);
      handle.addEventListener("pointercancel", end);
    });
    handle.addEventListener("dblclick", () => {
      row.style.removeProperty("height");
      Array.from(row.cells).forEach(cell => cell.style.removeProperty("height"));
    });
    handle.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        row.style.removeProperty("height");
        Array.from(row.cells).forEach(cell => cell.style.removeProperty("height"));
        return;
      }
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      setHeight(row.getBoundingClientRect().height + (event.key === "ArrowDown" ? 4 : -4));
    });
    cell.append(handle);
  }));
}

export function ResizableTables() {
  useEffect(() => {
    let frame = 0;
    const pending = new Set<HTMLTableElement>();
    const flush = () => { frame = 0; for (const table of pending) enhanceTable(table); pending.clear(); };
    const queueTable = (table: HTMLTableElement) => {
      pending.add(table);
      if (!frame) frame = requestAnimationFrame(flush);
    };
    const queueNode = (node: Node) => {
      if (!(node instanceof Element) || node.matches(".table-column-resizer,.table-row-resizer")) return;
      if (node instanceof HTMLTableElement) queueTable(node);
      node.querySelectorAll<HTMLTableElement>("table").forEach(queueTable);
      const parentTable = node.closest<HTMLTableElement>("table");
      if (parentTable) queueTable(parentTable);
    };
    document.querySelectorAll<HTMLTableElement>("table").forEach(queueTable);
    const observer = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(queueNode)));
    observer.observe(document.body, { childList: true, subtree: true });
    return () => { observer.disconnect(); if (frame) cancelAnimationFrame(frame); };
  }, []);
  return null;
}
