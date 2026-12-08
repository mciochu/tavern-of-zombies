import { byId, element } from './dom.ts';
import { categories, tools, phaseCategories, disabledReason } from './tool-registry.ts';
import type { Category, Tool } from './tool-registry.ts';
import type { GameSession } from '../simulation/game.ts';
import { toolIcon } from './icons.ts';
export class ToolPanel {
  private category: Category = 'inspect';
  private selected: Tool = 'inspect';
  private last = '';
  constructor(onSelect: (tool: Tool) => void, onCategory: (category: Category) => void) {
    for (const [id, label] of Object.entries(categories)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.category = id;
      b.textContent = label;
      b.setAttribute('aria-pressed', 'false');
      b.onclick = () => onCategory(id as Category);
      byId('tool-categories').append(b);
    }
    for (const [tool, spec] of Object.entries(tools) as [Tool, (typeof tools)[Tool]][]) {
      let b: HTMLButtonElement;
      if (spec.button) {
        b = element(spec.button, 'button');
        b.prepend(toolIcon(tool));
      } else {
        b = document.createElement('button');
        b.dataset.kind = tool;
        b.append(toolIcon(tool), document.createTextNode(spec.label + ' · ' + spec.cost));
        byId('tools').append(b);
      }
      b.dataset.tool = tool;
      b.setAttribute('aria-pressed', 'false');
      if (!['move', 'editZone', 'deleteZone'].includes(tool)) b.onclick = () => onSelect(tool);
    }
  }
  select(tool: Tool) {
    this.selected = tool;
    this.category = tools[tool].category;
  }
  show(category: Category) {
    this.category = category;
  }
  update(game: GameSession) {
    const available = phaseCategories(game.phase);
    if (!available.includes(this.category)) this.category = available[0];
    const signature = [game.phase, !!game.ground, game.budget, this.category, this.selected].join(
      ':',
    );
    if (this.last === signature) return;
    this.last = signature;
    for (const b of byId('tool-categories').querySelectorAll<HTMLButtonElement>('button')) {
      const category = b.dataset.category as Category;
      b.hidden = !available.includes(category);
      b.setAttribute('aria-pressed', String(category === this.category));
    }
    for (const b of document.querySelectorAll<HTMLButtonElement>('[data-tool]')) {
      const tool = b.dataset.tool as Tool,
        spec = tools[tool];
      const reason = disabledReason(tool, game.phase, !!game.ground, game.budget);
      if (!['move', 'editZone', 'deleteZone'].includes(tool))
        b.hidden = spec.category !== this.category || !spec.phases.includes(game.phase);
      b.disabled = !!reason;
      b.title = reason ?? spec.hint + (spec.shortcut ? ' [' + spec.shortcut + ']' : '');
      b.classList.toggle('active', tool === this.selected);
      b.setAttribute('aria-pressed', String(tool === this.selected));
    }
    byId('tools').hidden = !['defense', 'zones'].includes(this.category);
    byId('plan-tools').hidden = this.category !== 'edit' || game.phase !== 'plan';
    byId('category-report').hidden = this.category !== 'report';
    byId('tool-active').textContent = tools[this.selected].label;
    byId('tool-hint').textContent = tools[this.selected].hint;
    const costs = Object.values(tools).filter(
      (s) => s.category === this.category && s.cost !== undefined,
    );
    byId('category-note').textContent =
      this.category === 'inspect'
        ? 'Kliknij obiekt lub licznik populacji, aby go odnaleźć.'
        : this.category === 'command'
          ? 'Sterowanie istniejącymi bramami.'
          : costs.length
            ? 'Wybierz konstrukcję. Koszt podano na przycisku.'
            : this.category === 'edit'
              ? 'Zmiany planu nie zmieniają mapy źródłowej.'
              : 'Podsumowanie zakończonej operacji.';
  }
}
