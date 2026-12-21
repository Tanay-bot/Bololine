import type { ReactNode } from "react";
import { Badge } from "@/components/ui/Badge";
import { LanguageChip } from "@/components/ui/LanguageChip";
import { formatCaller, formatCallTime, asLanguage } from "@/lib/dashboard/format";
import { orderItems, type RequestLike } from "@/lib/dashboard/requests";

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** One request (message, booking or order): who, when, and what they asked for. */
export function RequestCard({
  request,
  timeZone,
  children,
}: {
  request: RequestLike;
  timeZone: string;
  children?: ReactNode;
}) {
  const details = request.details ?? {};
  const language = asLanguage(request.language);
  const name = request.caller_name?.trim() || "Caller";
  const phone = request.callback_number?.trim() || null;
  const items = request.kind === "order" ? orderItems(details) : [];
  const notes = text(details.notes);
  const statusLabel: Record<string, string> = {
    new: "New",
    confirmed: "Confirmed",
    declined: "Declined",
    done: "Done",
  };

  return (
    <article className="rounded-2xl border border-white/[0.07] bg-night-900/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        {request.urgent && <Badge tone="amber">Urgent</Badge>}
        {request.status !== "new" && <Badge tone="neutral">{statusLabel[request.status] ?? request.status}</Badge>}
        {language && <LanguageChip code={language} variant="solid" />}
        <span className="ml-auto text-xs text-haze">{formatCallTime(request.created_at, timeZone)}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-base font-bold text-moon">{name}</p>
        {phone ? (
          <a href={`tel:${phone}`} className="link-glow text-sm font-semibold">
            {formatCaller(phone)}
          </a>
        ) : (
          <span className="text-sm text-haze">No callback number</span>
        )}
      </div>

      <div className="mt-3 text-[15px] leading-relaxed text-mist">
        {request.kind === "order" && (
          <>
            {items.length > 0 && (
              <ul className="space-y-0.5">
                {items.map((item, i) => (
                  <li key={`${item.name}-${i}`} className="text-moon">
                    <span className="font-semibold">{item.name}</span>
                    <span className="text-mist"> ×{item.quantity}</span>
                  </li>
                ))}
              </ul>
            )}
            {text(details.pickup_time) && (
              <p className="mt-1.5">
                <span className="text-haze">Pickup:</span>{" "}
                <span className="font-semibold text-moon">{text(details.pickup_time)}</span>
              </p>
            )}
          </>
        )}

        {request.kind === "booking" && (
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
            {text(details.service) && (
              <>
                <dt className="text-haze">Service</dt>
                <dd className="font-semibold text-moon">{text(details.service)}</dd>
              </>
            )}
            {(text(details.preferred_day) || text(details.preferred_time)) && (
              <>
                <dt className="text-haze">Wants</dt>
                <dd className="font-semibold text-moon">
                  {[text(details.preferred_day), text(details.preferred_time)].filter(Boolean).join(", ")}
                </dd>
              </>
            )}
          </dl>
        )}

        {request.kind === "message" && <p className="text-moon">{text(details.reason) || "Message for the owner"}</p>}

        {notes && request.kind !== "message" && (
          <p className="mt-2 text-sm">
            <span className="text-haze">Note:</span> {notes}
          </p>
        )}
      </div>

      {children && <div className="mt-4">{children}</div>}
    </article>
  );
}
