// Keep labels in the document so diagrams reflow and remain readable without images.
export const diagrams = {
  workspace: `<figure class="diagram" aria-label="An example workspace layout">
    <div class="workspace-map"><b>Workspace · Website</b>
      <div><span>Tab · Develop</span><div class="pane-map"><span>Terminal</span><span>Browser</span></div></div>
      <div><span>Tab · Review</span><div class="pane-map"><span>Chat</span><span>Changes</span></div></div>
    </div>
    <figcaption>Switch to Review without stopping the server in Develop.</figcaption>
  </figure>`,
  persistence: `<figure class="diagram">
    <div class="lifetime"><span>Window open</span><span>Window closed</span><span>Reconnected</span>
      <strong>Background server (daemon) · shells and chats keep running</strong></div>
    <figcaption>Restarting the daemon or rebooting ends these processes.</figcaption>
  </figure>`,
  worktrees: `<figure class="diagram">
    <div class="fork"><b>One Git repository</b><div><strong>Claude Code</strong>Worktree A<br>Fix the login form</div><div><strong>OMP</strong>Worktree B<br>Update the docs</div></div>
    <figcaption>Review and merge each branch separately.</figcaption>
  </figure>`,
  notifications: `<figure class="diagram">
    <div class="fork"><b>Needs attention · Automatic delivery</b><div><strong>Compi is active</strong>In-app card</div><div><strong>In the background</strong>System notification</div><b>Click to return to the requesting pane</b></div>
    <figcaption>Permission requests, questions and sign-ins can trigger alerts. The focused pane stays quiet for 30 seconds after input by default.</figcaption>
  </figure>`,
};

function capture(file, width, height, alt, points) {
  const url = `/assets/${file}.webp`;
  return `<figure class="capture">
    <a class="capture-image" href="${url}" aria-label="Open full-size image: ${alt}">
      <img src="${url}" width="${width}" height="${height}" alt="${alt}" loading="lazy">
      ${points.map(([x,y],i) => `<span aria-hidden="true" style="left:${x}%;top:${y}%">${i+1}</span>`).join('')}
    </a>
    <figcaption><ol>${points.map(([, , text]) => `<li>${text}</li>`).join('')}</ol></figcaption>
  </figure>`;
}

export const captures = {
  first: capture('files-browser', 1424, 916, 'A Markdown file above a terminal, with a Browser pane on the right', [
    [39, 26, '<strong>Files:</strong> read your notes.'],
    [43, 89, '<strong>Terminal:</strong> run commands.'],
    [91, 83, '<strong>Browser:</strong> check docs or preview your app.'],
  ]),
  agents: capture('worktrees', 1480, 588, 'Two OMP threads with a floating checklist and a Mermaid diagram', [
    [36, 32, '<strong>Release notes:</strong> read the draft in the left pane.'],
    [44, 57, '<strong>Checklist:</strong> click the task count or press Alt+P to toggle it.'],
    [86, 34, '<strong>Diagram:</strong> choose Enlarge to inspect the build pipeline.'],
  ]),
  review: capture('review-detail', 760, 424, 'A read-only diff of a memory calculation in totals.rs', [
    [61, 13, '<strong>Commit:</strong> the revision under review.'],
    [8, 55, '<strong>Removed:</strong> the old calculation.'],
    [82, 76, '<strong>Added:</strong> a check for division by zero.'],
  ]),
};
