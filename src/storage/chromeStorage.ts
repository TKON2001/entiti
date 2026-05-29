import type { EntitiProject } from '../types/project';
import { nowIso } from '../utils/time';

const PROJECTS_KEY = 'entiti.projects';
const ACTIVE_PROJECT_KEY = 'entiti.activeProjectId';
const SETTINGS_KEY = 'entiti.settings';

export async function getAllProjects(): Promise<EntitiProject[]> {
  const result = await chrome.storage.local.get(PROJECTS_KEY);
  return (result[PROJECTS_KEY] as EntitiProject[] | undefined) ?? [];
}

export async function getProject(id: string): Promise<EntitiProject | undefined> {
  const projects = await getAllProjects();
  return projects.find((project) => project.id === id);
}

export async function saveProject(project: EntitiProject): Promise<void> {
  const projects = await getAllProjects();
  const next = [project, ...projects.filter((item) => item.id !== project.id)];
  await chrome.storage.local.set({ [PROJECTS_KEY]: next, [ACTIVE_PROJECT_KEY]: project.id });
}

export async function updateProject(project: EntitiProject): Promise<void> {
  await saveProject({ ...project, updatedAt: nowIso() });
}

export async function setActiveProject(id: string): Promise<void> {
  await chrome.storage.local.set({ [ACTIVE_PROJECT_KEY]: id });
}

export async function getActiveProjectId(): Promise<string | undefined> {
  const result = await chrome.storage.local.get(ACTIVE_PROJECT_KEY);
  return result[ACTIVE_PROJECT_KEY] as string | undefined;
}

export async function getActiveProject(): Promise<EntitiProject | undefined> {
  const activeId = await getActiveProjectId();
  if (!activeId) return undefined;
  return getProject(activeId);
}

export async function resetAllProjectData(): Promise<void> {
  await chrome.storage.local.remove([PROJECTS_KEY, ACTIVE_PROJECT_KEY, SETTINGS_KEY]);
}

export async function exportProject(project: EntitiProject): Promise<string> {
  return JSON.stringify(project, null, 2);
}
