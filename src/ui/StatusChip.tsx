import type { ClipStatus, ProjectStatus } from '../types/project';

type Status = ProjectStatus | ClipStatus | 'ready' | 'missing' | 'pending' | 'uploaded' | 'prompt_filled' | 'waiting_user';

const labels: Record<string, string> = {
  draft: 'Bản nháp',
  planned: 'Đã có plan',
  creating_images: 'Đang làm ảnh',
  images_ready: 'Ảnh sẵn sàng',
  flow_project_needed: 'Cần Flow',
  flow_project_ready: 'Flow sẵn sàng',
  creating_clips: 'Đang làm clip',
  completed: 'Hoàn tất',
  error: 'Lỗi',
  pending: 'Chờ xử lý',
  image_needed: 'Cần ảnh',
  image_ready: 'Ảnh sẵn sàng',
  prompt_ready: 'Prompt sẵn sàng',
  prompt_filled: 'Đã điền prompt',
  waiting_generate: 'Chờ Generate',
  generated: 'User đánh dấu Generated',
  downloaded: 'Đã tải',
  manual_done: 'Làm thủ công xong',
  ready: 'Sẵn sàng',
  missing: 'Thiếu',
  uploaded: 'Đã upload',
  waiting_user: 'Chờ người dùng'
};

const tones: Record<string, string> = {
  completed: 'border-green-400/30 bg-green-400/10 text-green-300',
  generated: 'border-green-400/30 bg-green-400/10 text-green-300',
  uploaded: 'border-green-400/30 bg-green-400/10 text-green-300',
  flow_project_ready: 'border-green-400/30 bg-green-400/10 text-green-300',
  planned: 'border-lime-300/30 bg-lime-300/10 text-lime-200',
  ready: 'border-lime-300/30 bg-lime-300/10 text-lime-200',
  warning: 'border-yellow-300/30 bg-yellow-300/10 text-yellow-200',
  error: 'border-red-400/30 bg-red-400/10 text-red-300'
};

export function StatusChip({ status }: { status: Status }) {
  const tone = status.includes('needed') || status === 'missing' ? tones.warning : tones[status] ?? 'border-white/10 bg-white/5 text-white/60';
  return <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tone}`}>{labels[status] ?? status}</span>;
}
