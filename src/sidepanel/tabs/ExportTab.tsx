import type { EntitiProject } from '../../types/project';
import { sendRuntimeMessage } from '../../messaging/messageBus';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';

function productionNotes(project: EntitiProject): string {
  return [
    `Entiti OnePrompt Production Notes`,
    `Project: ${project.title}`,
    `Project ID: ${project.id}`,
    `Flow Project URL: ${project.flowProjectUrl ?? 'Not set'}`,
    '',
    'BRIEF',
    JSON.stringify(project.brief, null, 2),
    '',
    'CHARACTERS',
    ...project.characters.map((item) => `- ${item.id}: ${item.name} | ${item.description}`),
    '',
    'SCENES',
    ...project.scenes.map((item) => `- ${item.id}: ${item.location} | ${item.mood}`),
    '',
    'ASSETS',
    ...project.assets.map((item) => `- ${item.id}: ${item.name} | ${item.type} | ${item.blobKey ? 'local blob saved' : 'metadata only'}`),
    '',
    'CLIPS',
    ...project.clips.map((clip) => [`## ${clip.index}. ${clip.title}`, `Status: ${clip.status}`, clip.flowVideoPrompt, `Negative: ${clip.negativePrompt}`].join('\n'))
  ].join('\n');
}

function imagePrompts(project: EntitiProject): string {
  return [
    ...project.characters.map((item) => `# ${item.id} ${item.name}\n${item.imagePrompt}`),
    ...project.scenes.map((item) => `# ${item.id} ${item.name}\n${item.imagePrompt}`)
  ].join('\n\n');
}

function flowPrompts(project: EntitiProject): string {
  return project.clips.map((clip) => `# Clip ${clip.index}: ${clip.title}\n${clip.flowVideoPrompt}\n\nNegative prompt: ${clip.negativePrompt}`).join('\n\n');
}

export function ExportTab({ project }: { project?: EntitiProject }) {
  if (!project) return <EmptyState title="Chưa có dữ liệu export">Tạo project trước khi export.</EmptyState>;

  function exportFile(filename: string, mimeType: string, content: string) {
    void sendRuntimeMessage({ type: 'EXPORT_FILE', filename, mimeType, content });
  }

  return (
    <Card className="space-y-2">
      <h2 className="text-sm font-semibold">Export</h2>
      <Button onClick={() => exportFile('entiti-project.json', 'application/json', JSON.stringify(project, null, 2))}>Export Project JSON</Button>
      <Button onClick={() => exportFile('entiti-image-prompts.txt', 'text/plain', imagePrompts(project))}>Export Image Prompts TXT</Button>
      <Button onClick={() => exportFile('entiti-flow-prompts.txt', 'text/plain', flowPrompts(project))}>Export Flow Prompts TXT</Button>
      <Button onClick={() => exportFile('entiti-timeline.json', 'application/json', JSON.stringify(project.clips.map(({ index, title, timeRange, durationSeconds, status }) => ({ index, title, timeRange, durationSeconds, status })), null, 2))}>Export Timeline JSON</Button>
      <Button variant="primary" onClick={() => exportFile('entiti-production-notes.txt', 'text/plain', productionNotes(project))}>Export Production Notes TXT</Button>
    </Card>
  );
}
