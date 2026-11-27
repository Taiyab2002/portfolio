# MD. Taiyab Ur Rahman — Premium Emerald Portfolio

**Master Version · Emerald Visual Identity + Career Alignment**

This build combines the v7 multi-page project with the separately updated `style.css` and the italic `Taiyab` wordmark in every page header and footer. Phase 1 refines the emerald palette, atmospheric lighting, portrait depth, glass-like surfaces, card elevation, focus states, and reduced-motion behavior. The visual system and navigation are retained while the portfolio content is aligned with the owner’s stated direction: Machine Learning Engineering and Generative AI / LLM Engineering. Learning tools and future topics are clearly distinguished from professional proficiency. ResearchMate remains In Progress and SmartScholar remains Planned.

This is a multi-page portfolio with a shared emerald visual system, responsive navigation, scroll-reveal animations, 3D hover effects, and a small Node.js redirect/click-tracking server.

## Pages
- `index.html` — Home / hero and page directory
- `about.html` — About
- `interests.html` — ML, Deep Learning, Generative AI interests and learning toolkit
- `work.html` — Projects
- `learning-path.html` — Learning roadmap
- `credentials.html` — Education and courses
- `contact.html` — Contact

## Run locally
Requires Node.js 18 or newer.

```bash
npm start
```

Then open http://localhost:3000. Use the Node server, not VS Code Live Server, so `/go/...` redirect links and anonymous click tracking work.

## Profile photo
There is no public upload/change-photo control. Replace `assets/profile-placeholder.svg` with your own image file and update the `src` on the profile `<img>` in `index.html` to `assets/profile.jpg` (or your chosen filename). Keep the file in `assets/` and redeploy.

## Links and tracking
Edit `links.json` to maintain external destinations. Internal links such as `/go/researchmate` redirect through `server.js` and log only a timestamp and configured link key (no IP address or user-agent). The ResearchMate destination is:
https://github.com/Taiyab2002/ResearchMate

## Deploy
The project includes `render.yaml` and runs as a Node web service. On Render, use the included configuration or set the start command to `npm start`. For persistent click logs, configure a persistent disk and set `CLICK_LOG_PATH` to a path on that disk; otherwise logs may not survive service restarts.
