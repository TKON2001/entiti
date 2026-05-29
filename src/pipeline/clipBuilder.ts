import type { EntitiProject, TVCClip } from '../types/project';
import { createId } from '../utils/ids';
import { DEFAULT_NEGATIVE_PROMPT, buildFlowVideoPrompt } from './promptBuilder';

const ROLE_TITLES: Array<Pick<TVCClip, 'role' | 'title' | 'visual' | 'voiceOver' | 'onScreenText' | 'soundNote'>> = [
  {
    role: 'hook',
    title: 'Hook: sản phẩm xuất hiện trong 2 giây đầu',
    visual: 'Open with a tight hero shot: the main character notices the product immediately, product is visible in foreground, quick reaction close-up, then a clean reveal of why it matters.',
    voiceOver: 'Có những lúc chỉ cần một lựa chọn đúng là cả ngày nhẹ hơn.',
    onScreenText: 'Giải pháp trong 2 giây',
    soundNote: 'Instant attention hit, clean whoosh transition, light ambient room tone, subtle product reveal sparkle, confident modern beat starts.'
  },
  {
    role: 'problem',
    title: 'Problem: nỗi đau đời thường',
    visual: 'Show the customer in a believable daily moment: small frustration, time pressure, hesitation, or unmet need. Keep acting natural, not exaggerated.',
    voiceOver: 'Khi việc nhỏ cứ lặp lại, nó lấy mất thời gian và cảm hứng của bạn.',
    onScreenText: 'Vấn đề quen thuộc',
    soundNote: 'Soft tension bed, realistic environmental ambience, small foley details like phone tap, footsteps, packaging rustle, no dramatic overacting.'
  },
  {
    role: 'solution',
    title: 'Solution: sản phẩm giải quyết vấn đề',
    visual: 'Introduce the product as the clear answer. Use a medium shot of the character interacting with it, then cut to product detail with readable shape and packaging.',
    voiceOver: 'Đây là cách đơn giản để giải quyết nhanh hơn, rõ hơn và dễ chọn hơn.',
    onScreenText: 'Giải pháp rõ ràng',
    soundNote: 'Music lifts warmer, product handling foley, soft confirmation chime, clean cut synced to product reveal.'
  },
  {
    role: 'proof',
    title: 'Proof: demo lợi ích nhìn thấy được',
    visual: 'Show the product/service working in a real situation. Include before/after feeling through expression, body language, and a clear benefit moment.',
    voiceOver: 'Lợi ích phải nhìn thấy được ngay trong tình huống thật.',
    onScreenText: 'Thấy ngay lợi ích',
    soundNote: 'Rhythmic demo beats, natural foley from the action, positive ambience, no fake crowd noise unless scene requires it.'
  },
  {
    role: 'offer',
    title: 'Offer: ưu đãi dễ hiểu',
    visual: 'Frame the product and satisfied character together. Keep offer moment clean, not cluttered. Make value clear through gesture and composition.',
    voiceOver: 'Ưu đãi hôm nay giúp bạn bắt đầu dễ hơn.',
    onScreenText: 'Ưu đãi hôm nay',
    soundNote: 'Persuasive but restrained music accent, cash/register/notification sound only if relevant, clean pause for offer readability.'
  },
  {
    role: 'cta',
    title: 'CTA: hành động cuối rõ ràng',
    visual: 'End with product hero frame, confident character satisfaction, simple final composition, brand/product centered, no distracting extra people.',
    voiceOver: 'Đặt ngay hôm nay để nhận ưu đãi.',
    onScreenText: 'Đặt ngay',
    soundNote: 'Memorable end hit, short brand sting, music resolves confidently, final ambience fades cleanly.'
  }
];

export function buildClips(project: EntitiProject, count: number): TVCClip[] {
  const roles = count === 2 ? [ROLE_TITLES[0], ROLE_TITLES[5]] : count === 4 ? [ROLE_TITLES[0], ROLE_TITLES[2], ROLE_TITLES[3], ROLE_TITLES[5]] : ROLE_TITLES;
  const clipDuration = Math.max(2, Math.round(project.durationSeconds / roles.length));

  return roles.map((template, index) => {
    const clip: TVCClip = {
      id: createId('CLIP'),
      index: index + 1,
      role: template.role,
      title: template.title,
      timeRange: `${index * clipDuration}s-${Math.min(project.durationSeconds, (index + 1) * clipDuration)}s`,
      durationSeconds: clipDuration,
      sceneId: project.scenes[index]?.id ?? project.scenes[0]?.id ?? 'BC_01',
      characterIds: project.characters.map((character) => character.id),
      requiredAssetIds: [],
      visual: template.visual,
      voiceOver: template.voiceOver,
      onScreenText: template.onScreenText,
      soundNote: template.soundNote,
      flowVideoPrompt: '',
      negativePrompt: DEFAULT_NEGATIVE_PROMPT,
      status: 'image_needed'
    };
    clip.flowVideoPrompt = buildFlowVideoPrompt(project, clip);
    return clip;
  });
}
