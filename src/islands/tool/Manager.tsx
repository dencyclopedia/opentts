import { useEffect, useState } from "react";
import { Sheet } from "../../components/react/Sheet";
import { formatBytes } from "../../tool/catalog";
import type { DownloadedModel } from "../../tool/controller";
import { TOOL_UI_EN, type ToolUi } from "../../i18n/tool-ui.en";
import { fill } from "./format";

interface Props {
  open: boolean;
  onClose: () => void;
  load: () => Promise<DownloadedModel[]>;
  remove: (modelId: string) => Promise<void>;
  text?: ToolUi;
}

/** Downloaded-voices manager: what is stored on this device, with sizes, and a way to delete it. */
export function Manager({
  open,
  onClose,
  load,
  remove,
  text: u = TOOL_UI_EN,
}: Props) {
  const [items, setItems] = useState<DownloadedModel[] | null>(null);

  useEffect(() => {
    if (open) void load().then(setItems);
  }, [open, load]);

  const total = items?.reduce((n, i) => n + i.bytes, 0) ?? 0;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={u.manager.title}
      closeLabel={u.closeLabel}
      side="right"
    >
      <p className="help">{u.manager.help}</p>
      {items === null && <p>{u.manager.loading}</p>}
      {items?.length === 0 && <p>{u.manager.empty}</p>}
      {items && items.length > 0 && (
        <ul className="manager">
          {items.map((i) => (
            <li key={i.modelId}>
              <span>
                {i.name}{" "}
                <span className="tabular help">
                  {i.bytes > 1 ? formatBytes(i.bytes) : ""}
                </span>
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                aria-label={fill(u.manager.deleteAria, { name: i.name })}
                onClick={() =>
                  void remove(i.modelId).then(() => load().then(setItems))
                }
              >
                {u.manager.delete}
              </button>
            </li>
          ))}
        </ul>
      )}
      {items && items.length > 0 && (
        <p className="help tabular">
          {fill(u.manager.total, { size: formatBytes(total) })}
        </p>
      )}
    </Sheet>
  );
}
