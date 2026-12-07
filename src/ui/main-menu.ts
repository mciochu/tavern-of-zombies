import { element, byId } from './dom.ts';
export function bindMainMenu(actions: {
  newGame: () => void;
  load: () => void;
  resume: () => void;
  settings: () => void;
}) {
  const menu = element('main-menu', 'dialog');
  const close = () => menu.close();
  const open = () => {
    if (!menu.open) menu.showModal();
  };
  element('main-menu-toggle', 'button').onclick = open;
  for (const [id, action] of Object.entries(actions)) {
    element('menu-' + id, 'button').onclick = () => {
      close();
      action();
    };
  }
  element('menu-about', 'button').onclick = () => {
    const info = byId('menu-info');
    info.hidden = !info.hidden;
  };
  return { open, close, isOpen: () => menu.open };
}
