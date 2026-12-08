"use client";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Download, Send, Trash2 } from "lucide-react";
import { autoclip, type Job } from "@/lib/autoclip";
import { btn } from "./ui";

/** Day 30: this video is about to be cleared from the app. Nothing is deleted until you press Delete. */
export function CleanupBanner({ job, onGone }: { job: Job; onGone?: () => void }) {
  const qc = useQueryClient();
  const done = () => { qc.invalidateQueries({ queryKey: ["autoclip"] }); qc.invalidateQueries({ queryKey: ["library"] }); };
  const keep = useMutation({ mutationFn: () => autoclip.keep(job.id, 30), onSuccess: done });
  const del = useMutation({ mutationFn: () => autoclip.remove(job.id), onSuccess: () => { done(); onGone?.(); } });
  const c = job.cleanup;
  if (!c?.due || job.busy) return null;
  const files = job.clips.filter((x) => x.file).length;
  const unposted = job.clips.filter((x) => x.file && !x.youtube_id).length;
  return (
    <div role="alert" className="space-y-3 border border-amber-500/60 bg-amber-500/10 p-4">
      <div className="flex items-start gap-3">
        <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
        <div className="text-sm">
          <p className="font-semibold">This video is {c.keep_days}+ days old and will be deleted from the app.</p>
          <p className="mt-1 text-muted-foreground">
            {unposted ? `${unposted} of its ${files} clip${files !== 1 ? "s are" : " is"} not posted yet. ` : ""}Post them or download them first. Nothing is deleted until you press Delete.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {files > 0 && <a className={btn} href={autoclip.clipsZip(job.id)} download><Download className="h-4 w-4" />Download all clips</a>}
        {unposted > 0 && <Link className={btn} href="/youtube"><Send className="h-4 w-4" />Post them</Link>}
        <button type="button" className={btn} disabled={keep.isPending} onClick={() => keep.mutate()}><CalendarClock className="h-4 w-4" />Keep 30 more days</button>
        <button type="button" className={btn + " border-red-500/50 text-red-400 hover:bg-red-500/10"} disabled={del.isPending}
          onClick={() => confirm(`Delete "${job.title}" and its ${files} clip${files !== 1 ? "s" : ""} from the app? Download them first if you want to keep them.`) && del.mutate()}>
          <Trash2 className="h-4 w-4" />Delete now
        </button>
      </div>
      {(keep.error || del.error) && <p className="text-xs text-red-400">{((keep.error || del.error) as Error).message}</p>}
    </div>
  );
}
