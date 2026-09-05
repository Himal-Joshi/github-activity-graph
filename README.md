# Self-Hosted GitHub Activity Graph

A small Vercel Node.js function that fetches GitHub contribution data through the GraphQL API and renders a custom SVG activity graph.

It is designed to reproduce the look of the classic:

`github-readme-activity-graph.vercel.app`

style while keeping the renderer under your control.

## Features

- GitHub GraphQL `contributionsCollection`
- Last 31 contribution days
- Smooth SVG curve
- Yellow `#F5C518` line and points
- Black `#000000` background
- White labels
- Filled area
- Dotted grid
- Rounded corners
- HTTP/CDN caching
- No database required
- No frontend framework required
- Works directly inside GitHub README files

## 1. Create a GitHub token

Create a GitHub Personal Access Token and use it only as a server-side environment variable.

Do **not** put the token in your README, JavaScript sent to browsers, or public repository files.

For a public profile graph, keep the token's permissions as minimal as GitHub allows for your use case. If you later want private contribution data, the token must have the appropriate access.

## 2. Configure Vercel

Create a new Vercel project from this repository.

Then add:

```text
GITHUB_TOKEN=your_token_here
```

in:

`Vercel → Project → Settings → Environment Variables`

Redeploy after adding/changing the variable.

## 3. Test

After deployment:

```text
https://YOUR-PROJECT.vercel.app/api/graph?username=Himal-Joshi
```

The endpoint returns SVG directly.

## 4. Put it in your GitHub README

### Standard Embed (Recommended)

Paste this directly into your GitHub profile `README.md`:

```html
<!-- GitHub Activity Graph -->
<div align="center">
  <a href="https://github.com/Himal-Joshi">
    <img
      src="https://himal-github-activity-graph.vercel.app/api/graph?username=Himal-Joshi&radius=16&bg_color=000000&color=ffffff&line=F5C518&point=F5C518&area_color=F5C518&hide_border=true&area=true"
      height="300"
      alt="Himal Joshi's Activity Graph"
    />
  </a>
</div>
```

> **Note on GitHub README Interaction**:
> GitHub profile READMEs render external images inside standard `<img>` tags via GitHub's Camo proxy. Under web standards (W3C SVG specification), browsers isolate `<img>` tags to prevent script execution and do not route internal mouse pointer events into the image.
> When opened directly in a browser or embedded on a website/portfolio, the SVG is fully interactive with per-point tooltips, glowing hover rings, vertical guide lines, and progressive gold fill up to the hovered day.

## Supported query parameters

| Parameter | Example | Default | Description |
|---|---|---|---|
| `username` | `Himal-Joshi` | `Himal-Joshi` | GitHub username |
| `days` | `31` | `31` | Number of days to display (7–90) |
| `cache_seconds` | `0` | `0` | Cache time in seconds (0 = instant update on commit/push) |
| `radius` | `16` | `16` | Border radius in pixels (0–40) |
| `bg_color` | `000000` | `000000` | Background hex color |
| `color` | `ffffff` | `ffffff` | Text hex color |
| `line` | `F5C518` | `F5C518` | Line & guide line hex color |
| `point` | `F5C518` | `F5C518` | Point dots hex color |
| `area_color` | `F5C518` | `F5C518` | Gradient area hex color |
| `hide_border` | `true` | `true` | Hide outer card border |
| `area` | `true` | `true` | Show translucent area fill |
| `custom_title` | `Himal Joshi's Contribution Graph` | `<username>'s Contribution Graph` | Custom card header |

## Caching & Instant Updates

By default, the endpoint sets:

```text
Cache-Control: no-cache, no-store, must-revalidate, max-age=0, s-maxage=0
Pragma: no-cache
Expires: 0
```

This ensures that commits and pushes reflect immediately without waiting for CDN cache expiration. If you prefer edge caching to reduce API calls, specify `&cache_seconds=1800` (30 minutes).

## Local development

Install Vercel CLI:

```bash
npm i -g vercel
```

Create `.env`:

```text
GITHUB_TOKEN=your_token_here
```

Then:

```bash
vercel dev
```

Open:

```text
http://localhost:3000/api/graph?username=Himal-Joshi
```

## Architecture

```text
GitHub README
      |
      | <img src=".../api/graph">
      v
Vercel CDN / Function
      |
      | GraphQL
      v
GitHub API
      |
      v
Contribution Calendar
      |
      v
SVG Renderer
      |
      v
SVG response
```
