const shot = document.getElementById('terminal-shot');
const themes = document.querySelector('.themes fieldset');
function preview() {
  const choice = themes.querySelector(':checked');
  shot.src = `assets/${choice.value}.webp`;
  shot.alt = `Git log and the thread CLI diff summary in ${choice.labels[0].textContent}`;
}
themes.addEventListener('change', preview);
preview();

const copyIcon = document.getElementById('copy-icon');
for (const row of document.querySelectorAll('.commands li, .snippet')) {
  const code = row.querySelector('code');
  const compact = row.classList.contains('snippet');
  const label = compact ? code.textContent : row.querySelector('span').textContent;
  const button = document.createElement('button');
  button.type = 'button';
  let feedback = document.getElementById('copy-status');
  if (compact) {
    button.append(copyIcon.content.cloneNode(true));
    feedback = document.createElement('span');
    feedback.setAttribute('role', 'status');
    row.append(feedback);
  } else {
    button.textContent = 'Copy';
  }
  button.setAttribute('aria-label', `Copy command: ${label}`);
  let reset;
  button.addEventListener('click', async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(code.textContent);
      if (!compact) button.textContent = 'Copied';
      feedback.textContent = compact ? 'Copied' : `Copied: ${label}.`;
    } catch {
      window.getSelection().selectAllChildren(code);
      if (!compact) button.textContent = 'Selected';
      feedback.textContent = compact ? 'Selected for manual copy' : 'Clipboard unavailable. Use your device’s Copy action on the selected command.';
    }
    reset = setTimeout(() => {
      if (compact) feedback.textContent = '';
      else button.textContent = 'Copy';
    }, 2000);
  });
  row.append(button);
}
