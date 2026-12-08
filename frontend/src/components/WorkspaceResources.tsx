import { useEffect, useState } from 'react';
import { api, WorkspaceResource, WorkspaceResourceKind } from '../services/api.ts';
import { formatMarkdown } from '../utils/formatMarkdown.tsx';

export function WorkspaceResources({ workspaceId, kind, code, onOpenFile }: {
  workspaceId: string;
  kind: Exclude<WorkspaceResourceKind, 'notes'>;
  code: string;
  onOpenFile: (content: string) => void;
}) {
  const [resources, setResources] = useState<WorkspaceResource[]>([]);
  const [draft, setDraft] = useState<WorkspaceResource | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let active = true;
    api.sessions.listResources(workspaceId, kind).then(
      (items) => { if (active) setResources(items); },
      (failure) => { if (active) setError(failure.message); },
    ).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [workspaceId, kind]);

  async function save() {
    if (!draft?.title.trim() || busy) return;
    setBusy(true);
    setError('');
    try {
      const saved = await api.sessions.saveResource(workspaceId, kind, draft);
      setResources((items) => [...items.filter((item) => item.id !== saved.id), saved]);
      setDraft(saved);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'บันทึกไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  }

  async function generate() {
    setBusy(true);
    setError('');
    try {
      const lesson = await api.sessions.generateLesson(workspaceId);
      setResources((items) => [...items.filter((item) => item.id !== lesson.id), lesson]);
      setDraft(lesson);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'สร้างบทเรียนไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  }

  return <section className="max-h-[45vh] shrink-0 overflow-auto space-y-2 border-b p-3 text-sm">
    <h2 className="font-bold">{kind === 'lessons' ? 'สรุปทฤษฎี' : 'ไฟล์โค้ด'}</h2>
    {error && <p role="alert">{error}</p>}
    {busy && <p role="status">กำลังดำเนินการ…</p>}
    {!busy && !resources.length && <p>ยังไม่มีรายการในหัวข้อนี้</p>}
    <div className="flex flex-wrap gap-3">
      {kind === 'lessons' && !resources.some((item) => item.id === 'curriculum') &&
        <button disabled={busy} className="rounded border px-2 py-1" onClick={() => void generate()}>สร้างบทเรียนจากตำรา</button>}
      {resources.map((item) => <button key={item.id} disabled={busy} onClick={() => setDraft(item)}>{item.title}</button>)}
      <button disabled={busy} onClick={() => setDraft({
        id: crypto.randomUUID(), title: kind === 'files' ? 'main.py' : '', content: kind === 'files' ? code : '',
      })}>+ เพิ่มรายการ</button>
    </div>
    {draft?.id === 'curriculum' ? <div className="space-y-2">{formatMarkdown(draft.content)}</div> : draft && <div className="space-y-2">
      <input className="block w-full rounded border p-1" aria-label="ชื่อรายการ" value={draft.title}
        onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
      <textarea className="block w-full rounded border p-1" aria-label="เนื้อหา" value={draft.content}
        onChange={(event) => setDraft({ ...draft, content: event.target.value })} />
      <button disabled={busy || !draft.title.trim()} onClick={() => void save()}>บันทึก</button>
      {kind === 'files' && <button className="ml-3" onClick={() => onOpenFile(draft.content)}>เปิดใน Sandbox</button>}
      {kind === 'lessons' && formatMarkdown(draft.content)}
    </div>}
  </section>;
}
