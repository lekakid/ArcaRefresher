import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { markUsed } from 'store/usage';

import { encode } from './func/base64';
import info from './info';

function Cipher() {
  const { enabled } = useSelector((state) => state[info.id].storage);

  // 글작성 인코딩 기능
  useEffect(() => {
    if (!enabled) return undefined;

    const handler = (e) => {
      if (!e.target.matches('input, textarea, [contenteditable]')) return;
      if (!(e.ctrlKey && e.code === 'Space')) return;

      e.preventDefault();

      (async () => {
        if (e.target.matches('input, textarea')) {
          const { value, selectionStart, selectionEnd } = e.target;
          const selected = value.slice(selectionStart, selectionEnd);
          const content = (selected || (await navigator.clipboard.readText()))
            .replace(/[\u200B-\u200D\uFEFF]/g, '')
            .trim();
          e.target.value =
            value.substring(0, selectionStart) +
            encode(content) +
            value.substring(selectionEnd);
          if (content) markUsed(info.id, 'encode');
          return;
        }

        const selection = window.getSelection();
        let content = '';
        switch (selection.type) {
          case 'Range': {
            content = selection
              .toString()
              .replace(/[\u200B-\u200D\uFEFF]/g, '')
              .trim();
            break;
          }
          case 'Caret': {
            content = (await navigator.clipboard.readText())
              .replace(/[\u200B-\u200D\uFEFF]/g, '')
              .trim();
            break;
          }
          default:
            break;
        }

        const encoded = encode(content);

        const range = selection.getRangeAt(0);
        if (content) markUsed(info.id, 'encode');
        if (selection.type === 'Range') {
          if (
            range.commonAncestorContainer.parentElement.matches('a') &&
            range.commonAncestorContainer.parentElement.textContent === content
          ) {
            range.commonAncestorContainer.parentElement.replaceWith(encoded);
            return;
          }
          range.deleteContents();
        }
        const node = document.createTextNode(encoded);
        range.insertNode(node);
      })();
    };

    document.addEventListener('keydown', handler, true);
    return () => {
      document.removeEventListener('keydown', handler, true);
    };
  }, [enabled]);

  return null;
}

export default Cipher;
