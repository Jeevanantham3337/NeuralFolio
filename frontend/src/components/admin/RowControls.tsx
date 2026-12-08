import { ArrowDown, ArrowUp, Eye, EyeOff, Power, Star, Trash2 } from "lucide-react";
import {
  deleteAction,
  enabledAction,
  featuredAction,
  moveAction,
  statusAction,
} from "@/app/admin/(panel)/row-actions";
import type { Entity } from "@/server/admin/mutate";
import { ConfirmButton } from "./ConfirmButton";
import { btnIcon } from "./ui";

/** Reorder / publish / feature / enable / delete controls for one list row. */
export function RowControls({
  entity,
  id,
  label,
  first,
  last,
  status,
  featured,
  enabled,
}: {
  entity: Entity;
  id: string;
  label: string;
  first: boolean;
  last: boolean;
  status?: "draft" | "published";
  featured?: boolean;
  enabled?: boolean;
}) {
  return (
    <div className="flex items-center">
      <form action={moveAction.bind(null, entity, id, "up")}>
        <button className={btnIcon} disabled={first} title="Move up" aria-label={`Move ${label} up`}>
          <ArrowUp size={16} />
        </button>
      </form>
      <form action={moveAction.bind(null, entity, id, "down")}>
        <button className={btnIcon} disabled={last} title="Move down" aria-label={`Move ${label} down`}>
          <ArrowDown size={16} />
        </button>
      </form>
      {status && (
        <form action={statusAction.bind(null, entity, id, status === "published" ? "draft" : "published")}>
          <button
            className={btnIcon}
            title={status === "published" ? "Unpublish" : "Publish"}
            aria-label={`${status === "published" ? "Unpublish" : "Publish"} ${label}`}
          >
            {status === "published" ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </form>
      )}
      {featured !== undefined && (
        <form action={featuredAction.bind(null, id)}>
          <button
            className={`${btnIcon} ${featured ? "!text-amber-300" : ""}`}
            title={featured ? "Remove from featured" : "Mark as featured"}
            aria-label={`${featured ? "Unfeature" : "Feature"} ${label}`}
          >
            <Star size={16} fill={featured ? "currentColor" : "none"} />
          </button>
        </form>
      )}
      {enabled !== undefined && (
        <form action={enabledAction.bind(null, entity, id)}>
          <button
            className={`${btnIcon} ${enabled ? "!text-emerald-300" : ""}`}
            title={enabled ? "Disable" : "Enable"}
            aria-label={`${enabled ? "Disable" : "Enable"} ${label}`}
          >
            <Power size={16} />
          </button>
        </form>
      )}
      <form action={deleteAction.bind(null, entity, id)}>
        <ConfirmButton
          title={`Delete ${label}`}
          message={`Delete "${label}"? This cannot be undone.`}
          className={`${btnIcon} hover:!text-red-300`}
        >
          <Trash2 size={16} />
        </ConfirmButton>
      </form>
    </div>
  );
}
