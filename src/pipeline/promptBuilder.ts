import type { EntitiProject, TVCCharacter, TVCClip, TVCScene } from '../types/project';

export const DEFAULT_NEGATIVE_PROMPT =
  'Avoid inconsistent character identity, distorted hands, unreadable text, fake logos, changing packaging, random extra people, generic AI look, unclear CTA.';

export function buildCharacterImagePrompt(character: TVCCharacter): string {
  return `Create a realistic commercial reference image of ${character.description}. Clean centered composition, consistent face, clear outfit (${character.wardrobe}), neutral background, natural expression, usable as a video reference across multiple TVC scenes. Style: realistic advertising production still, premium Vietnamese commercial casting. No text, no watermark.`;
}

export function buildSceneImagePrompt(scene: TVCScene): string {
  return `Create a realistic commercial reference image for a TVC scene: ${scene.location}. Show lighting (${scene.lighting}), props (${scene.props}), product placement, mood (${scene.mood}), and clean composition. No text unless explicitly requested. Style: realistic advertising production still.`;
}

export function buildProductImagePrompt(product: string): string {
  return `Create a realistic commercial product reference image for ${product}. Clean centered composition, clear packaging or product shape, neutral advertising studio background, accurate materials, usable as a video reference. No text unless explicitly requested. No watermark.`;
}

export function buildFlowVideoPrompt(project: EntitiProject, clip: TVCClip): string {
  const scene = project.scenes.find((item) => item.id === clip.sceneId);
  const characters = clip.characterIds
    .map((id) => project.characters.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join(', ');
  const assets = clip.requiredAssetIds
    .map((id) => project.assets.find((asset) => asset.id === id)?.name ?? id)
    .join(', ');

  return [
    `Objective: Create a polished commercial TVC clip for ${project.product || project.title}, directed like a 20-year senior advertising film director.`,
    `Scene role: ${clip.role} - ${clip.title}.`,
    `Subject: ${characters || 'main product and customer'}.`,
    `Action and blocking: ${clip.visual}`,
    `Location: ${scene?.location ?? 'commercial set'}.`,
    `Reference images to use: ${assets || 'uploaded product, character, and scene references'}.`,
    'Camera movement: precise commercial camera language, stable framing, intentional product reveal, no chaotic motion.',
    `Lighting: ${scene?.lighting ?? 'realistic advertising lighting'}.`,
    `Mood: ${scene?.mood ?? project.brief.tone}.`,
    `Product placement: make the product clearly visible and desirable without changing packaging or identity.`,
    `On-screen text: ${clip.onScreenText || 'none'}.`,
    `Voice-over: ${clip.voiceOver || 'none'}.`,
    `Sound design and SFX: ${clip.soundNote}. Include realistic ambient sound, transition accents, product handling sound, and music energy appropriate for the scene.`,
    `Duration: ${clip.durationSeconds} seconds.`,
    `Aspect ratio: ${project.aspectRatio}.`,
    'Continuity: keep the same character identity, wardrobe, product packaging, lighting direction, and brand mood from the reference images.'
  ].join('\n');
}
