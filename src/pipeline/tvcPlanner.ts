import type { EntitiProject, ProjectAsset, TVCBrief, TVCCharacter, TVCClip, TVCScene } from '../types/project';
import { createId } from '../utils/ids';
import { nowIso } from '../utils/time';
import { buildClips } from './clipBuilder';
import { buildCharacterImagePrompt, buildFlowVideoPrompt, buildProductImagePrompt, buildSceneImagePrompt } from './promptBuilder';

interface PlannerInput {
  input: string;
  inputMode: 'idea' | 'script';
  platform: EntitiProject['platform'];
  durationSeconds: number;
  aspectRatio: EntitiProject['aspectRatio'];
}

function inferTitle(input: string): string {
  const clean = input.replace(/\s+/g, ' ').trim();
  return clean.length > 44 ? `${clean.slice(0, 44)}...` : clean || 'TVC mới';
}

function buildBrief(input: string): TVCBrief {
  return {
    targetAudience: input.match(/dân văn phòng|mẹ bỉm|sinh viên|doanh nghiệp/i)?.[0] ?? 'Khách hàng mục tiêu trong brief',
    painPoint: 'Khách hàng cần hiểu vấn đề và lợi ích thật nhanh trong một bối cảnh đời thường có thể tin được.',
    benefit: 'Sản phẩm/dịch vụ được đặt ở trung tâm bằng ngôn ngữ hình ảnh rõ ràng: thấy sản phẩm, thấy tình huống, thấy lợi ích.',
    offer: input.match(/\d+k|ưu đãi|combo|giảm giá/i)?.[0] ?? 'Ưu đãi chính từ brief',
    cta: 'Đặt ngay / liên hệ ngay / ghé cửa hàng hôm nay',
    tone: input.match(/ấm áp|sang trọng|vui|trẻ trung|cao cấp/i)?.[0] ?? 'thực tế, rõ ràng, có tính thương mại',
    directorNote: 'Vai trò chuyên gia TVC 20 năm: biến brief thành kịch bản có hook, blocking, ánh sáng, camera, VO, SFX, âm nhạc và CTA rõ. Video đẹp chưa chắc bán được hàng; clip đầu phải rõ hook/sản phẩm trong 2 giây đầu.'
  };
}

const sceneBlueprints = [
  {
    name: 'Hook hero scene',
    location: 'Vietnamese commercial close-up setup with product visible in the first frame',
    lighting: 'high contrast but natural cinematic advertising key light, clean product highlights',
    props: 'hero product placement, clean foreground object, minimal clutter',
    mood: 'urgent, premium, attention-grabbing'
  },
  {
    name: 'Daily problem scene',
    location: 'believable everyday Vietnamese context matching the customer pain point',
    lighting: 'natural practical lighting with slight tension and realistic shadows',
    props: 'phone, bag, table items, time-pressure cues, product not yet dominant',
    mood: 'relatable, slightly tense, real-life'
  },
  {
    name: 'Product solution scene',
    location: 'same world as the problem scene but cleaner and more optimistic',
    lighting: 'warm commercial light lift, product detail highlight',
    props: 'product in hand or center frame, clean surface, supporting props',
    mood: 'clear, helpful, confident'
  },
  {
    name: 'Proof demo scene',
    location: 'practical demo environment where the product benefit can be seen',
    lighting: 'bright readable demo lighting, crisp product texture',
    props: 'before/after cues, action props, product close-up surface',
    mood: 'believable proof, satisfying, useful'
  },
  {
    name: 'Offer scene',
    location: 'clean promotional frame with customer and product together',
    lighting: 'commercial softbox look, readable product and offer space',
    props: 'product hero placement, simple offer visual space, brand-safe background',
    mood: 'persuasive, simple, valuable'
  },
  {
    name: 'CTA brand scene',
    location: 'final product hero frame suitable for end card composition',
    lighting: 'polished final packshot lighting with confident contrast',
    props: 'centered product, simple brand moment, uncluttered CTA area',
    mood: 'memorable, decisive, clean'
  }
];

function createScenes(product: string | undefined, tone: string, count: number): TVCScene[] {
  return sceneBlueprints.slice(0, count).map((blueprint, index) => {
    const scene: TVCScene = {
      id: `BC_${String(index + 1).padStart(2, '0')}`,
      name: blueprint.name,
      location: `${blueprint.location}${product ? ` for ${product}` : ''}`,
      lighting: blueprint.lighting,
      props: blueprint.props,
      mood: `${blueprint.mood}; overall tone: ${tone}`,
      imagePrompt: ''
    };
    scene.imagePrompt = buildSceneImagePrompt(scene);
    return scene;
  });
}

function enrichClipForBrief(project: EntitiProject, clip: TVCClip): TVCClip {
  const product = project.product ?? project.title;
  const scene = project.scenes.find((item) => item.id === clip.sceneId);
  const vietnameseDirection = [
    `Đạo diễn TVC 20 năm: clip ${clip.index} phải bán được hàng, không chỉ đẹp.`,
    `Sản phẩm/dịch vụ: ${product}.`,
    `Bối cảnh: ${scene?.name ?? 'cảnh TVC'} - ${scene?.location ?? 'commercial set'}.`,
    `Blocking: ${clip.visual}`,
    `Nhịp dựng: rõ chủ thể trong 0.5 giây đầu, không để người xem phải đoán.`,
    `Âm thanh: ${clip.soundNote}`
  ].join(' ');

  return {
    ...clip,
    visual: vietnameseDirection,
    voiceOver: `${clip.voiceOver} ${project.brief.benefit}`,
    onScreenText: clip.index === 1 ? `${project.product ?? 'Sản phẩm'} xuất hiện ngay` : clip.onScreenText,
    soundNote: `${clip.soundNote} Ambient sound phải khớp bối cảnh; thêm foley thật như bước chân, chạm sản phẩm, tiếng mở gói, tiếng thông báo hoặc tiếng phố/quán nếu phù hợp. Không dùng âm thanh giả rẻ tiền.`,
    flowVideoPrompt: buildFlowVideoPrompt(project, {
      ...clip,
      visual: vietnameseDirection,
      soundNote: `${clip.soundNote} Ambient sound must match the scene; add realistic foley such as footsteps, product touch, package opening, notification sound, street/cafe ambience if relevant.`
    })
  };
}

function splitScript(input: string): string[] {
  const byLine = input
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (byLine.length > 1) return byLine.slice(0, 8);
  return input
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 6);
}

const ROLE_BY_INDEX: TVCClip['role'][] = ['hook', 'problem', 'solution', 'proof', 'offer', 'cta'];

function fieldValue(block: string, labels: string[]): string | undefined {
  for (const label of labels) {
    const pattern = new RegExp(`(?:^|\\n)\\s*(?:[-*]\\s*)?${label}\\s*[:：]\\s*([\\s\\S]*?)(?=\\n\\s*(?:[-*]\\s*)?(?:Vai trò|Role|Thời lượng|Time|Hình ảnh|Visual|Blocking|Camera|Ánh sáng|Lighting|VO|Voice over|Text|On-screen|Âm thanh|Sound|SFX|Reference|Ảnh reference)\\s*[:：]|\\n\\s*#{0,3}\\s*CLIP\\s+\\d+|$)`, 'i');
    const match = block.match(pattern)?.[1]?.trim();
    if (match) return match.replace(/^["']|["']$/g, '').trim();
  }
  return undefined;
}

function parseRole(value: string | undefined, index: number): TVCClip['role'] {
  const normalized = value?.toLowerCase() ?? '';
  if (normalized.includes('problem') || normalized.includes('nỗi đau')) return 'problem';
  if (normalized.includes('solution') || normalized.includes('giải pháp')) return 'solution';
  if (normalized.includes('proof') || normalized.includes('demo') || normalized.includes('chứng minh')) return 'proof';
  if (normalized.includes('offer') || normalized.includes('ưu đãi')) return 'offer';
  if (normalized.includes('cta') || normalized.includes('kêu gọi')) return 'cta';
  return ROLE_BY_INDEX[index] ?? 'proof';
}

function parseClipTime(value: string | undefined): Pick<TVCClip, 'timeRange' | 'durationSeconds'> | undefined {
  if (!value) return undefined;
  const timeRangePattern = new RegExp('(\\d+(?:\\.\\d+)?)\\s*s?\\s*(?:-|–)\\s*(\\d+(?:\\.\\d+)?)\\s*s?', 'i');
  const match = value.match(timeRangePattern);
  if (!match) return undefined;
  const start = Number(match[1]);
  const end = Number(match[2]);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return undefined;
  return { timeRange: `${start}s-${end}s`, durationSeconds: Math.max(1, Math.round(end - start)) };
}

function parseScriptClipBlocks(input: string): Array<Partial<TVCClip>> {
  const matches = Array.from(input.matchAll(/(?:^|\n)\s*(?:#{1,3}\s*)?CLIP\s+(\d+)[^\n]*(?:\n|$)/gi));
  if (!matches.length) return [];

  return matches.map((match, index) => {
    const start = match.index ?? 0;
    const end = matches[index + 1]?.index ?? input.length;
    const heading = match[0].trim();
    const block = input.slice(start, end).trim();
    const titleFromHeading = heading
      .replace(/^#+\s*/g, '')
      .replace(/^CLIP\s+\d+\s*/i, '')
      .replace(/^\s*(?:-|:|–)\s*/, '')
      .trim();
    const time = parseClipTime(fieldValue(block, ['Thời lượng', 'Time']));
    const visualParts = [
      fieldValue(block, ['Hình ảnh/Blocking', 'Hình ảnh', 'Visual', 'Blocking']),
      fieldValue(block, ['Camera']),
      fieldValue(block, ['Ánh sáng', 'Lighting'])
    ].filter(Boolean);

    return {
      role: parseRole(fieldValue(block, ['Vai trò', 'Role']), index),
      title: titleFromHeading || fieldValue(block, ['Tiêu đề', 'Title']),
      ...time,
      visual: visualParts.join('\n'),
      voiceOver: fieldValue(block, ['VO', 'Voice over', 'Voice-over']),
      onScreenText: fieldValue(block, ['Text màn hình', 'On-screen text', 'Text']),
      soundNote: fieldValue(block, ['Âm thanh/SFX', 'Âm thanh', 'Sound design', 'Sound', 'SFX'])
    };
  });
}

export function createTVCPlanFromInput(options: PlannerInput): EntitiProject {
  const createdAt = nowIso();
  const product = options.input.match(/cho ([^,.]+)/i)?.[1]?.trim();
  const brief = buildBrief(options.input);
  const character: TVCCharacter = {
    id: 'NV_01',
    name: 'Nhân vật chính',
    role: 'Khách hàng mục tiêu',
    description: `A relatable Vietnamese customer for this TVC: ${brief.targetAudience}`,
    appearance: 'Natural, friendly, commercially believable',
    wardrobe: 'Clean everyday outfit suitable for the product category',
    imagePrompt: ''
  };
  character.imagePrompt = buildCharacterImagePrompt(character);

  const parsedScriptClipsForCount = options.inputMode === 'script' ? parseScriptClipBlocks(options.input) : [];
  const clipCount = parsedScriptClipsForCount.length
    ? Math.max(2, Math.min(6, parsedScriptClipsForCount.length))
    : options.inputMode === 'script'
      ? Math.max(2, Math.min(6, splitScript(options.input).length || 4))
      : options.durationSeconds <= 6
        ? 2
        : options.durationSeconds <= 15
          ? 4
          : 6;
  const scenes = createScenes(product, brief.tone, clipCount);

  const productAsset: ProjectAsset = {
    id: 'SP_01',
    type: 'product',
    name: product ? `Sản phẩm: ${product}` : 'Product reference',
    source: 'extension',
    createdAt
  };

  const project: EntitiProject = {
    id: createId('PRJ'),
    title: inferTitle(options.input),
    createdAt,
    updatedAt: createdAt,
    userInput: options.input,
    inputMode: options.inputMode,
    product,
    platform: options.platform,
    durationSeconds: options.durationSeconds,
    aspectRatio: options.aspectRatio,
    status: 'planned',
    brief,
    characters: [character],
    scenes,
    assets: [productAsset],
    clips: [],
    settings: {
      safeMode: true,
      autoUploadToFlowExperimental: false,
      autoClickGenerate: true,
      agentAutoDownload: true,
      defaultClipDurationSeconds: Math.max(2, Math.round(options.durationSeconds / 6))
    }
  };

  const parsedScriptClips = parsedScriptClipsForCount;
  project.clips = buildClips(project, clipCount).map((clip, index) => {
    const parsed = parsedScriptClips[index];
    if (!parsed) return clip;
    return {
      ...clip,
      ...parsed,
      title: parsed.title || clip.title,
      visual: parsed.visual || clip.visual,
      voiceOver: parsed.voiceOver || clip.voiceOver,
      onScreenText: parsed.onScreenText || clip.onScreenText,
      soundNote: parsed.soundNote || clip.soundNote
    };
  });
  const required = [productAsset.id];
  project.clips = project.clips.map((clip) => enrichClipForBrief(project, { ...clip, requiredAssetIds: required }));
  productAsset.dataUrl = buildProductImagePrompt(productAsset.name);
  return project;
}
