import { useState } from 'react';
import type { EntitiProject } from '../../types/project';
import type { CaptureFlowResponse, RuntimeResponse } from '../../types/message';
import { sendRuntimeMessage } from '../../messaging/messageBus';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { FlowProjectCard } from '../../ui/FlowProjectCard';
import { WarningBox } from '../../ui/WarningBox';

export function FlowTab({ project, onProject }: { project?: EntitiProject; onProject: (project: EntitiProject, message?: string) => void }) {
  const [manualUrl, setManualUrl] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');

  if (!project) return <EmptyState title="Chưa có project">Tạo plan trước khi gắn Google Flow project.</EmptyState>;
  const current = project;

  async function capture() {
    const result = (await sendRuntimeMessage<CaptureFlowResponse>({ type: 'CAPTURE_FLOW_PROJECT' })) as RuntimeResponse<CaptureFlowResponse>;
    if (!result.ok || !result.data) {
      setMessage(result.error ?? 'Không capture được Flow project.');
      return;
    }
    if (result.data.confidence !== 'project') {
      setMessage(result.data.message);
      return;
    }
    onProject({ ...current, status: 'flow_project_ready', flowProjectUrl: result.data.url, flowProjectTitle: result.data.title, flowProjectConfirmedAt: new Date().toISOString() }, 'Đã lưu Flow Project URL.');
  }

  function pasteManual() {
    if (!confirmed) {
      setMessage('Cần xác nhận đây là project Flow đúng cho TVC này.');
      return;
    }
    if (!manualUrl.startsWith('https://labs.google/fx/tools/flow')) {
      setMessage('URL phải thuộc https://labs.google/fx/tools/flow');
      return;
    }
    onProject({ ...current, status: 'flow_project_ready', flowProjectUrl: manualUrl, flowProjectConfirmedAt: new Date().toISOString() }, 'Đã lưu Flow Project URL thủ công.');
  }

  function clear() {
    if (!confirm('Clear Flow Project URL khỏi project này?')) return;
    const { flowProjectUrl, flowProjectTitle, flowProjectConfirmedAt, ...rest } = current;
    onProject({ ...rest, status: 'flow_project_needed' }, 'Đã clear Flow Project URL.');
  }

  return (
    <div className="space-y-3">
      <FlowProjectCard
        url={current.flowProjectUrl}
        onOpen={() => current.flowProjectUrl && sendRuntimeMessage({ type: 'OPEN_FLOW_PROJECT', flowProjectUrl: current.flowProjectUrl })}
        onClear={clear}
        onChange={() => setManualUrl(current.flowProjectUrl ?? '')}
      />
      {!current.flowProjectUrl ? (
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold">Bước bắt buộc đầu tiên: tạo hoặc mở Google Flow project.</h2>
          <p className="text-xs leading-5 text-white/55">
            Entiti sẽ lưu URL project Flow này vào project hiện tại. Sau đó mọi ảnh reference và video prompt mới được tạo theo đúng project.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => sendRuntimeMessage({ type: 'OPEN_FLOW_HOME' })}>Open Google Flow</Button>
            <Button variant="primary" onClick={capture}>Capture current Flow project</Button>
          </div>
          <div className="space-y-2">
            <input className="w-full rounded-md border border-white/10 bg-black/30 p-2 font-mono text-xs" placeholder="Paste Flow Project URL manually" value={manualUrl} onChange={(event) => setManualUrl(event.target.value)} />
            <label className="flex items-start gap-2 text-xs text-white/65">
              <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />
              Tôi xác nhận đây là project Flow đúng cho TVC này.
            </label>
            <Button onClick={pasteManual}>Save manual URL</Button>
          </div>
        </Card>
      ) : null}
      {message ? <WarningBox>{message}</WarningBox> : null}
    </div>
  );
}
