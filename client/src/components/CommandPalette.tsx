import { getRegisterDisplay, UI_STRINGS, type Lang } from "@/lib/i18n";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { REGISTER_DEFINITIONS, type RecordType } from "@shared/farmRecords";
import {
  BookOpen,
  CalendarDays,
  Gauge,
  Languages,
  Layers3,
  Moon,
  Plus,
  Search,
  Sheet,
  Sun,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

export type PaletteView = "dashboard" | "calendar" | "guide" | "sheets" | RecordType;

export type PaletteBatch = { id: number; batchId: string; name: string };

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  lang,
  batches,
  onNavigate,
  onAdd,
  onBatchChange,
  onToggleLang,
  onToggleTheme,
  isDark,
  registerIcons,
}: {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  batches: PaletteBatch[];
  onNavigate: (view: PaletteView) => void;
  onAdd: (type: RecordType) => void;
  onBatchChange: (batchId: string) => void;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  isDark: boolean;
  registerIcons: Record<RecordType, LucideIcon>;
}) {
  const s = UI_STRINGS[lang];
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useDialogFocus(open, onClose);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (view: PaletteView) => () => {
      onNavigate(view);
      onClose();
    };
    const add = (type: RecordType) => () => {
      onAdd(type);
      onClose();
    };
    const list: PaletteItem[] = [
      {
        id: "go-sheets",
        group: lang === "bn" ? "যান" : "Go to",
        label: lang === "bn" ? "Google Sheets সিঙ্ক" : "Google Sheets sync",
        icon: Sheet,
        run: go("sheets"),
      },
      {
        id: "go-dashboard",
        group: lang === "bn" ? "যান" : "Go to",
        label: s.overview,
        icon: Gauge,
        run: go("dashboard"),
      },
      {
        id: "go-calendar",
        group: lang === "bn" ? "যান" : "Go to",
        label: s.calendarNav,
        icon: CalendarDays,
        run: go("calendar"),
      },
      {
        id: "go-guide",
        group: lang === "bn" ? "যান" : "Go to",
        label: s.guideNav,
        icon: BookOpen,
        run: go("guide"),
      },
    ];
    (Object.keys(REGISTER_DEFINITIONS) as RecordType[])
      .filter(type => type !== "expenseCategory")
      .forEach(type => {
        const display = getRegisterDisplay(type, REGISTER_DEFINITIONS[type], lang);
        list.push({
          id: `go-${type}`,
          group: s.registers,
          label: display.navLabel,
          hint: display.title,
          icon: registerIcons[type],
          run: go(type),
        });
        list.push({
          id: `add-${type}`,
          group: lang === "bn" ? "দ্রুত যোগ" : "Quick add",
          label: `${s.addPrefix}${display.title.toLowerCase()}`,
          icon: Plus,
          run: add(type),
        });
      });
    batches.forEach(batch => {
      list.push({
        id: `batch-${batch.id}`,
        group: s.activeBatch,
        label: batch.name,
        icon: Layers3,
        run: () => {
          onBatchChange(batch.batchId);
          onClose();
        },
      });
    });
    list.push({
      id: "toggle-lang",
      group: lang === "bn" ? "সেটিংস" : "Settings",
      label: lang === "en" ? "Switch to বাংলা" : "Switch to English",
      icon: Languages,
      run: () => {
        onToggleLang();
        onClose();
      },
    });
    list.push({
      id: "toggle-theme",
      group: lang === "bn" ? "সেটিংস" : "Settings",
      label: isDark
        ? lang === "bn"
          ? "লাইট থিম"
          : "Light theme"
        : lang === "bn"
          ? "ডার্ক থিম"
          : "Dark theme",
      icon: isDark ? Sun : Moon,
      run: () => {
        onToggleTheme();
        onClose();
      },
    });
    return list;
  }, [lang, s, batches, isDark, onNavigate, onAdd, onBatchChange, onToggleLang, onToggleTheme, onClose, registerIcons]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(item =>
      `${item.label} ${item.hint ?? ""} ${item.group}`.toLowerCase().includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => setActive(0), [query]);

  if (!open) return null;

  const runItem = (item: PaletteItem | undefined) => {
    if (!item) return;
    item.run();
  };

  let lastGroup = "";

  return (
    <div
      className="palette-backdrop"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section ref={dialogRef} className="palette" role="dialog" aria-modal="true" aria-label={s.searchPlaceholder}>
        <div className="palette-input-row">
          <Search size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder={
              lang === "bn"
                ? "পেজ, রেকর্ড বা কাজ খুঁজুন…"
                : "Search pages, registers, actions…"
            }
            onKeyDown={event => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive(i => Math.min(i + 1, Math.max(filtered.length - 1, 0)));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive(i => Math.max(i - 1, 0));
              } else if (event.key === "Enter") {
                event.preventDefault();
                runItem(filtered[active]);
              } else if (event.key === "Escape") {
                onClose();
              }
            }}
          />
          <kbd>ESC</kbd>
        </div>
        <div className="palette-list" role="listbox">
          {filtered.length === 0 && (
            <p className="palette-empty">
              {lang === "bn" ? "কিছু পাওয়া যায়নি" : "Nothing found"}
            </p>
          )}
          {filtered.map((item, index) => {
            const Icon = item.icon;
            const showGroup = item.group !== lastGroup;
            lastGroup = item.group;
            return (
              <div key={item.id}>
                {showGroup && <p className="palette-group">{item.group}</p>}
                <button
                  type="button"
                  role="option"
                  aria-selected={index === active}
                  className={`palette-item${index === active ? " active" : ""}`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => runItem(item)}
                >
                  <span className="palette-item-icon">
                    <Icon size={16} />
                  </span>
                  <span className="palette-item-label">{item.label}</span>
                  {item.hint && <span className="palette-item-hint">{item.hint}</span>}
                </button>
              </div>
            );
          })}
        </div>
        <div className="palette-footer">
          <span>↑↓ {lang === "bn" ? "নেভিগেট" : "Navigate"}</span>
          <span>↵ {lang === "bn" ? "খুলুন" : "Open"}</span>
          <span>ESC {lang === "bn" ? "বন্ধ" : "Close"}</span>
        </div>
      </section>
    </div>
  );
}
