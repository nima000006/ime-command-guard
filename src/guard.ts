export type KeySnapshot = {key:string; isComposing:boolean; keyCode:number; shiftKey?:boolean};
export function decide(event: KeySnapshot, mode: 'guarded'|'buggy', staleComposition: boolean) {
  if (event.key !== 'Enter' && event.key !== 'Escape') return 'ignore';
  const composing = mode === 'guarded' ? event.isComposing || event.keyCode === 229 : event.key === 'Escape' ? staleComposition : event.isComposing;
  if (composing) return 'IME owns key';
  if (event.key === 'Escape') return 'dismiss';
  return event.shiftKey ? 'newline' : 'send';
}
