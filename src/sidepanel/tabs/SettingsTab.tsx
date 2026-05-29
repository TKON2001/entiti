import type { EntitiProject } from '../../types/project';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { WarningBox } from '../../ui/WarningBox';
import { clearAssetBlobs } from '../../storage/indexedDb';
import { resetAllProjectData } from '../../storage/chromeStorage';
import { sendRuntimeMessage } from '../../messaging/messageBus';

export function SettingsTab({
  project,
  onProject,
  onProjectCleared
}: {
  project?: EntitiProject;
  onProject: (project: EntitiProject, message?: string) => void;
  onProjectCleared: () => void;
}) {
  function updateSettings(patch: Partial<EntitiProject['settings']>) {
    if (!project) return;
    onProject({ ...project, settings: { ...project.settings, ...patch } }, 'Đã cập nhật settings.');
  }

  async function resetData() {
    if (!confirm('Reset toàn bộ extension data? Hành động này xóa project metadata và asset blobs local.')) return;
    await resetAllProjectData();
    await clearAssetBlobs();
    onProjectCleared();
  }

  async function importBackup(file: File) {
    const text = await file.text();
    const parsed = JSON.parse(text) as EntitiProject;
    if (!parsed.id || !parsed.clips || !parsed.brief) throw new Error('Backup không đúng định dạng EntitiProject.');
    onProject({ ...parsed, updatedAt: new Date().toISOString() }, 'Đã import backup project.');
  }

  return (
    <div className="space-y-3">
      <WarningBox>Agent MVP có thể tự submit ChatGPT và tự bấm Generate trong Flow khi bạn bật quyền này. Nó không bypass login, captcha, quota, credit hoặc lỗi DOM của nền tảng.</WarningBox>
      <Card className="space-y-3">
        <label className="flex items-center justify-between gap-3 text-sm">
          Safe Mode
          <input type="checkbox" checked={project?.settings.safeMode ?? true} onChange={(event) => updateSettings({ safeMode: event.target.checked })} />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">
          Auto Upload To Flow Experimental
          <input type="checkbox" checked={project?.settings.autoUploadToFlowExperimental ?? false} onChange={(event) => updateSettings({ autoUploadToFlowExperimental: event.target.checked })} />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">
          Auto Click Generate
          <input type="checkbox" checked={project?.settings.autoClickGenerate ?? false} onChange={(event) => updateSettings({ autoClickGenerate: event.target.checked })} />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">
          Agent Auto Download
          <input type="checkbox" checked={project?.settings.agentAutoDownload ?? true} onChange={(event) => updateSettings({ agentAutoDownload: event.target.checked })} />
        </label>
        <label className="block text-sm">
          Default clip duration
          <input className="mt-2 w-full rounded-md border border-white/10 bg-black/30 p-2 text-xs" type="number" min={2} value={project?.settings.defaultClipDurationSeconds ?? 5} onChange={(event) => updateSettings({ defaultClipDurationSeconds: Number(event.target.value) })} />
        </label>
      </Card>
      <Card className="space-y-2">
        <Button onClick={() => project && sendRuntimeMessage({ type: 'EXPORT_FILE', filename: 'entiti-backup.json', mimeType: 'application/json', content: JSON.stringify(project, null, 2) })}>Export backup</Button>
        <label className="block">
          <input
            className="hidden"
            type="file"
            accept="application/json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              void importBackup(file).catch((error) => alert(error instanceof Error ? error.message : 'Không import được backup.'));
              event.target.value = '';
            }}
          />
          <span className="inline-flex min-h-8 w-full cursor-pointer items-center justify-center rounded-md border border-white/10 bg-transparent px-3 py-1.5 text-xs font-semibold text-white/70 hover:bg-white/5 hover:text-white">
            Import backup
          </span>
        </label>
        <Button variant="danger" onClick={resetData}>Reset extension data</Button>
      </Card>
    </div>
  );
}
