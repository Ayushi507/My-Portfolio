<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Portfolio architecture
- The 3D studio (src/components/studio/Studio.tsx) is lazy-loaded inside ClientOnly so WebGL never runs during SSR; page text stays server-rendered for SEO.
- Camera stops live in src/components/studio/sections.ts and must stay in the same order as the page sections with matching ids; scroll progress drives the camera.
- Portfolio copy comes from src/content/resume.ts (Ayushi's resume); edit content there, not in components.
- Scene objects are procedural three.js shapes, not downloaded models, to keep the room's unique hand-made look.
- The desk character (src/components/studio/Developer.tsx) never has facial features and her head yaw stays clamped (MAX_YAW), so her face is never shown; the owner wants to stay anonymous.
